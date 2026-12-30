// How a great find is shown: stars and a sparkle on its picture, motes around it on the ground, and what it is great for. How good it is comes from appraise.js.
// Ivory white and never a rarity color, so the color of the frame still says the rarity.
import { tierOf, peek, appraise } from './appraise.js';

export const GLINTS = { move: ['Moving', 'Stars and a sparkle on the best 1 in 20 finds, more for the rarer ones'], still: ['Still', 'Only the stars, nothing moves'], off: ['Off', 'No stars, no sparkle, no sound and no message. The item card still tells how good a find is'] };
const IVORY = '#fff8e2'; let asks = () => 'move'; export const plugGlint = f => { asks = f; };
export const glintHow = () => { let k; try { k = asks(); } catch { /* no hero yet */ } return GLINTS[k] ? k : 'move'; };
// The tier as shown: 0 while the setting is off.
export const shines = it => !it || glintHow() === 'off' ? 0 : tierOf(it);
// The same for pictures: those of items not judged yet follow a moment later.
const shown = it => !it || glintHow() === 'off' ? 0 : peek(it) || 0;

const STAR = 'M6 0 7.3 4.7 12 6 7.3 7.3 6 12 4.7 7.3 0 6 4.7 4.7Z';
const stars = n => `<svg class="glstars" viewBox="0 0 12 ${n * 12}" style="--n:${n}" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<path d="${STAR}" transform="translate(0 ${i * 12})"/>`).join('')}</svg>`;
const NAMES = ['', 'Great find', 'Superb find', 'Extraordinary find'];
export const glintSays = it => { const t = shown(it); return t ? `, ${NAMES[t].toLowerCase()}` : ''; };
// Sits inside the frame of a picture. Each item twinkles at its own time.
export function glint(it) {
  const t = shown(it); if (!t) return ''; const bits = glintHow() === 'move' ? Array.from({ length: t + 1 }, (_, i) => `<svg class="glbit" viewBox="0 0 12 12" style="--x:${[68, 34, 78, 50][i]}%;--y:${[26, 62, 60, 18][i]}%;--d:-${((it.id || 0) * 7 + i * 13) % 40 / 10}s"><path d="${STAR}"/></svg>`).join('') : '';
  return `<span class="glint gl${t}" aria-hidden="true">${stars(t)}${bits}</span>`;
}
export const glintKey = n => `<span class="glkey">${stars(1).replace('glstars', 'glone').repeat(n)}</span>`;

const KIND = { weapon: 'weapons', offhand: 'offhand items', helm: 'helms', body: 'body armor', hands: 'gloves', belt: 'belts', feet: 'boots', amulet: 'amulets', ring: 'rings', charm: 'charms' };
const beats = p => p >= 1 ? `${100 - Math.ceil(p)} of 100` : p >= .1 ? `${1000 - Math.ceil(p * 10)} of 1,000` : '999 of 1,000', pct = p => p < .1 ? 'top 0.1%' : `top ${p < 1 ? Math.ceil(p * 10) / 10 : Math.ceil(p)}%`;
// The box on item cards. short: beside another item, where only the best build fits.
export function appraisal(it, esc, short) {
  const t = tierOf(it); if (!t) return ''; const head = `<strong class="apname">${glintKey(t)}${NAMES[t]}</strong>`;
  if (it.hid) return `<div class="apbox">${head}<p>Something exceptional. Reveal it to see for which build.</p></div>`;
  const a = appraise(it); if (!a) return ''; const l = a.builds.slice(0, short ? 1 : 4), more = a.builds.length - l.length;
  if (short) return `<div class="apbox">${head}${l.length ? `<p>${pct(l[0].top).replace('t', 'T')} for ${esc(l[0].name)}${more > 0 ? `, and good for ${more} more build${more > 1 ? 's' : ''}` : ''}</p>` : ''}</div>`;
  return `<div class="apbox">${head}<p>Better than ${beats(a.top)} ${it.slot === 'charm' ? '' : 'rare and unique '}${KIND[it.slot] || 'items'} of its level.</p>${l.length ? `<ul>${l.map(b => `<li><span>${esc(b.name)}</span><b>${pct(b.top)}</b></li>`).join('')}</ul>${more > 0 ? `<p class="soft">and ${more} more build${more > 1 ? 's' : ''}</p>` : ''}` : ''}</div>`;
}

// ---------- on the ground ----------
const cross = (c, x, y, r) => { c.fillRect(x - r, y - r / 6, r * 2, r / 3); c.fillRect(x - r / 6, y - r, r / 3, r * 2); c.fillRect(x - r / 3, y - r / 3, r / 1.5, r / 1.5); };
const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)'); // rising motes, placed by the clock alone, so nothing has to be kept
export function motes(c, it, x, y, time) {
  const t = shown(it); if (!t) return; const was = c.globalAlpha; c.fillStyle = IVORY;
  if (glintHow() === 'still' || calm?.matches) for (let i = 0; i < t; i++) cross(c, x + 18, y - 10 + i * 11, 5);
  else for (let i = 0, n = 2 + t * 4; i < n; i++) { const q = (time * (.38 + i % 3 * .07) + i * .618) % 1, a = i * 2.4 + time * .5; c.globalAlpha = was * Math.sin(q * 3.14); cross(c, x + Math.cos(a) * (12 + i % 4 * 3), y + 12 - q * (34 + t * 12), 2.4 + i % 3 * .9 + t * .4); }
  c.globalAlpha = was;
}
// Of what just fell at one place: the best tier not told before.
const told = new WeakSet();
export function fell(items, e) { let best = 0; for (const o of items || []) if (o.it && o.x === e.x && o.y === e.y && !told.has(o.it)) { told.add(o.it); best = Math.max(best, shines(o.it)); } return best; }
