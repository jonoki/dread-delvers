// Attack and casting speed on item cards: how long an attack or a spell takes, and how much more speed the next step asks for.
import * as S from './sim.js'; import { SKILLS } from './content.js';
const secs = v => `${v.toFixed(2)} s`, pct = v => `${Math.ceil(v * 10 - 1e-6) / 10}%`, sign = v => Math.abs(v) < .05 ? '0%' : `${v < 0 ? '−' : '+'}${Math.round(Math.abs(v) * 10) / 10}%`;
const KINDS = {
  hit: { steps: S.attackSteps, line: t => `Weapon attacks take ${t}`, title: 'Attack speed', one: 'An attack takes', speed: 'attack speed', end: 'More attack speed does nothing with this weapon.', note: 'Each kind of weapon has its own steps. Spells follow casting speed.' },
  cast: { steps: S.castSteps, line: (t, f) => `${f.only ? `${SKILLS[f.only].name} takes` : 'Spells take'} ${t}`, title: 'Casting speed', one: 'A spell takes', speed: 'casting speed', end: 'More casting speed does nothing.', note: 'The steps are the same with every weapon. A few skills keep their own time.' },
};
export const speedName = kind => KINDS[kind].title;
const without = (g, slot) => { const gear = { ...g.hero.gear }; delete gear[slot]; return gear; }, worn = (g, slot, it) => { const gear = { ...g.hero.gear, [slot]: it }; if (S.twoHanded(it)) delete gear.offhand; return gear; };
const from = (g, slot, it, k) => k.steps(g, it === g.hero.gear[slot] ? g.hero.gear : worn(g, slot, it));
const next = f => f.next ? `next step ${secs(f.next.sec)} at <b>+${pct(f.next.more)}</b>` : 'as fast as it gets';
// The lines on a card. old: what is worn there now. ref: what the button and the tooltip carry after the kind.
export function paceLine(g, slot, it, old, ref) {
  if (!it || it.hid || it !== g.hero.gear[slot] && S.canWear(g, it)) return ''; const on = it === g.hero.gear[slot];
  return Object.entries(KINDS).map(([kind, k]) => {
    const f = from(g, slot, it, k); if (!f) return ''; const was = k.steps(g), bare = k.steps(g, without(g, slot)).pct;
    if (!(kind === 'hit' && slot === 'weapon') && f.pct === bare && (!old || was.pct === bare)) return ''; const d = on ? 0 : was.sec - f.sec;
    return `<button class="pace" data-do="aspeed" data-v="${kind}:${ref}" data-tip="pace:${kind}:${ref}"><span>${k.line(`<b class="${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${secs(f.sec)}</b>`, f)}${on ? '' : d ? `, now ${secs(was.sec)}` : ', same as now'}</span><small>With all your gear, ${next(f)}</small></button>`;
  }).join('');
}
// Every step, from the slowest that matters to the fastest.
export function paceTip(g, slot, it, kind = 'hit') {
  const k = KINDS[kind], f = k && from(g, slot, it, k); if (!f) return ''; const i = f.list.findIndex(x => x.sec === f.sec), l = f.list.slice(Math.max(0, i - 2)), half = Math.ceil(l.length / 2);
  return `<div class="pacetip"><p class="tthead"><strong>${k.title} steps</strong><span class="soft">${it === g.hero.gear[slot] ? 'With the gear you wear' : 'If you wear this'}: ${sign(f.pct)} in all</span></p><p class="soft small">${k.one} whole steps of 0.05 s. ${k.title} between two steps changes nothing yet.</p>
  <div>${[l.slice(0, half), l.slice(half)].filter(x => x.length).map(x => `<ul>${x.map(y => `<li class="${y.sec === f.sec ? 'mine' : f.next?.sec === y.sec ? 'later' : ''}"><b>${secs(y.sec)}</b><span>${y === f.list[0] ? 'slowest' : `from ${sign(y.at)}`}</span></li>`).join('')}</ul>`).join('')}</div>
  <p class="soft small">${f.next ? `${pct(f.next.more)} more ${k.speed} brings you to ${secs(f.next.sec)}.` : k.end} ${k.note}</p></div>`;
}
