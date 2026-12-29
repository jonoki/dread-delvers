// Timed effects: the status bar of the hero, the small rows of the mercenary and teammates, and the icons over enemies.
// Every effect looks the same: an icon under a clock. A dark wedge grows clockwise from the top, and the icon is covered when the time is over.
// Good effects are eight-sided, harmful ones end in a point below, so nobody has to tell them apart by color.
import * as S from './sim.js';
import * as Content from './content.js';
import { TPS, SKILLS, SHRINES, SHRINE_TEXT } from './content.js';
import { INK } from './icons-ink.js';
import { ICONS } from './icons.js';
import { FONT, ink } from './sprites.js';
import { STATE, rankOf } from './plates.js';
const HELP = '#7fd6bb', HARM = '#ff8a78', DARK = '#120e12';
// icon and color. An effect without a line here uses its own `icon`, or a general one.
const LOOKS = { ...STATE, wet: ['drench', '#8fd6ff'], roar: ['roar', '#ffb45e'], keen: ['dodge', HELP], escape: ['tough', '#ffd98a'], coat: ['coat', '#cfe0ea'], net: ['mod-swift', '#c9b48a'], tag: ['near', '#f2c14e'], taunt: ['roar', '#f2c14e'], speed: ['mod-swift', HELP], haste: ['mod-swift', HELP], damage: ['attack', '#ffb45e'], guard: ['tough', HELP], heal: ['healer', HELP], spirit: ['spirit', '#8fb6ff'] };
export const lookOf = e => LOOKS[e.id] || [e.icon && (INK[e.icon] || ICONS[e.icon]) ? e.icon : INK[e.id] || ICONS[e.id] ? e.id : 'always', e.good ? HELP : HARM];
// The game's own list, or what can be read from a figure that has none.
export function effectsOf(g, e) {
  if (!e) return []; if (S.effects) return S.effects(g, e);
  const l = (S.states?.(e) || []).map(x => ({ id: x.k, good: false, n: x.n, left: x.left, of: x.of })), t = (id, v, of, more) => v > 0 && l.unshift({ id, good: true, n: 1, left: v / TPS, of: Math.max(of, v / TPS), ...more });
  if (e === g.hero) { t('keen', e.keen, Content.DODGE.boost); t('coat', e.coatT, 8, { from: { skill: 'coat' } }); t('roar', e.buff, 8, { from: { skill: 'roar' } }); if (e.bless) t(e.bless.id, e.bless.t, SHRINES[e.bless.id].sec || 30, { from: { shrine: e.bless.id } }); }
  return l;
}
export function textOf(g, e) {
  const own = S.effectText?.(e.id, g, e.from?.merc && g.run?.ally); if (own) return own; const st = Content.STATE_TEXT?.[e.id];
  if (Array.isArray(st)) return { name: st[0], text: st.slice(1).join(' ') };
  if (e.id === 'keen') return { name: 'Perfect dodge', text: `You deal ${S.stats(g).aceDmg}% more damage.` };
  if (SHRINE_TEXT[e.id]) return { name: SHRINE_TEXT[e.id][0], text: SHRINE_TEXT[e.id][1](SHRINES[e.id].n) };
  if (SKILLS[e.id]) return { name: SKILLS[e.id].name, text: SKILLS[e.id].text && typeof SKILLS[e.id].text === 'string' ? SKILLS[e.id].text : '' };
  return { name: e.id[0].toUpperCase() + e.id.slice(1), text: '' };
}
export const sourceOf = e => !e.from ? '' : e.from.item ? `From ${e.from.item}` : e.from.skill ? `From ${SKILLS[e.from.skill]?.name || 'a skill'}` : e.from.shrine ? 'From a shrine' : '';
export const resting = e => !(e.left > 0) && e.left !== null && e.cool > 0;
const gone = e => resting(e) ? Math.min(1, e.cool / (e.coolOf || e.cool)) : e.left === null ? 0 : 1 - Math.min(1, e.left / (e.of || e.left)); // the covered part
const order = l => [...l.filter(e => e.good && !resting(e)), ...l.filter(e => !e.good && !resting(e)), ...l.filter(resting)];
export const clockOf = (e, icon) => { const [k, col] = lookOf(e), t = resting(e) ? e.cool : e.left; return `<span class="fx ${e.good ? 'good' : 'bad'} ${resting(e) ? 'rest' : ''}" data-id="${e.id}" style="--c:${col};--gone:${gone(e).toFixed(3)}"><i>${icon(k)}</i>${e.n > 1 ? `<sup>${e.n}</sup>` : ''}<b>${t === null ? '' : t < 10 ? Math.ceil(t) : Math.round(t)}</b></span>`; };
// Draws the row into `el`. Icons that stay are only turned further, so that the hand moves smoothly.
export function row(el, g, list, icon, most = 8) {
  const l = order(list), show = l.slice(0, l.length > most ? most - 1 : most), sign = show.map(e => e.id + e.n + e.good + resting(e)).join() + l.length;
  if (el.sign !== sign) { el.sign = sign; el.innerHTML = show.map(e => clockOf(e, icon)).join('') + (l.length > show.length ? `<span class="fx more">+${l.length - show.length}</span>` : ''); show.forEach((e, i) => { const t = textOf(g, e); el.children[i].title = [t.name, resting(e) ? 'recharging' : '', t.text, sourceOf(e)].filter(Boolean).join('. '); }); }
  else show.forEach((e, i) => { const n = el.children[i], t = resting(e) ? e.cool : e.left, s = t === null ? '' : String(t < 10 ? Math.ceil(t) : Math.round(t)), was = n.style.getPropertyValue('--gone'), p = gone(e).toFixed(3); n.classList.toggle('jump', Math.abs(p - was) > .3); n.style.setProperty('--gone', p); if (n.lastChild.textContent !== s) n.lastChild.textContent = s; });
  el.setAttribute('aria-label', l.length ? `Effects: ${l.map(e => textOf(g, e).name).join(', ')}` : '');
}
// ---------- over the figures in the fight ----------
export const WHOSE = { main: ['Important only', 'On your target, champions, uniques and bosses'], all: ['All enemies', 'On everyone, also in a crowd'], off: ['Off', 'No icons over enemies. A boss still shows them at its bar'] };
const marks = { mode: 'main', target: null, game: null };
export const setMarks = v => Object.assign(marks, v);
const paths = new Map(), path = k => { if (!paths.has(k)) paths.set(k, ink ? [new Path2D(INK[k] || INK.always)] : (ICONS[k] || ICONS.always).map(p => new Path2D(p))); return paths.get(k); };
// x, y: the middle of the lower edge of the row.
export function drawMarks(c, m, x, y, friend) {
  const g = marks.game; if (!g || (!friend && (marks.mode === 'off' || (marks.mode === 'main' && m !== marks.target && !['boss', 'unique', 'nemesis', 'leader', 'champion'].includes(rankOf(m)))))) return;
  const l = order(effectsOf(g, m).filter(e => !resting(e))).slice(0, 5); if (!l.length) return; const s = 15, gap = s + 4, w = l.length * gap - 4; c.save();
  l.forEach((e, i) => {
    const [k, col] = lookOf(e), x0 = Math.round(x - w / 2 + i * gap), y0 = Math.round(y - s), mid = x0 + s / 2, r = s / 2 + 1, shape = q => { c.beginPath(); for (const [a, b] of e.good ? [[-1, -.45], [-.45, -1], [.45, -1], [1, -.45], [1, .45], [.45, 1], [-.45, 1], [-1, .45]] : [[-1, -1], [1, -1], [1, .4], [0, 1.25], [-1, .4]]) c.lineTo(mid + a * (r + q), y0 + s / 2 + b * (r + q)); c.closePath(); };
    shape(1); c.fillStyle = col; c.fill(); shape(-.5); c.fillStyle = DARK; c.fill(); c.save(); shape(-.5); c.clip();
    c.save(); c.translate(x0 + 1.5, y0 + 1); c.scale((s - 3) / (ink ? 512 : 24), (s - 3) / (ink ? 512 : 24)); const [a, d, hi] = path(k); c.fillStyle = col; c.fill(a); if (hi) c.fill(hi); if (d) { c.fillStyle = '#0005'; c.fill(d); } c.restore();
    const p = gone(e) * Math.PI * 2; if (p > 0) { c.fillStyle = '#120e12cc'; c.beginPath(); c.moveTo(mid, y0 + s / 2); c.arc(mid, y0 + s / 2, s, -Math.PI / 2, p - Math.PI / 2); c.closePath(); c.fill(); c.strokeStyle = '#fff6e2'; c.lineWidth = 1; c.beginPath(); c.moveTo(mid, y0 + s / 2); c.lineTo(mid + Math.sin(p) * s, y0 + s / 2 - Math.cos(p) * s); c.stroke(); } c.restore();
    if (e.n > 1) { c.font = `${FONT[0]} 12px ${FONT[1]}`; c.textAlign = 'center'; c.lineWidth = 3; c.lineJoin = 'round'; c.strokeStyle = DARK; c.strokeText(e.n, x0 + s, y0 + 4); c.fillStyle = '#fff6e2'; c.fillText(e.n, x0 + s, y0 + 4); }
  }); c.restore();
}
// ---------- special effects of uniques and rune words ----------
// They never roll as modifiers, so they stand apart from them. x: an item, or the entry of a unique or a rune word. who: the mercenary it is shown for, whose note comes with it.
export const specialBox = (x, who) => ((who ? S.hiredSpecial?.(who, x) : S.special?.(x)) || []).map(e => `<div class="special"><svg class="i" viewBox="0 0 512 512" aria-hidden="true"><path d="${INK.brand}"/></svg><div><strong>${e.name || 'Special effect'}</strong><p>${e.text}</p>${e.note ? `<p class="${e.idle ? 'down' : 'soft'}">${e.note}</p>` : ''}${e.range ? `<small class="soft">${e.range}</small>` : ''}</div></div>`).join('');
