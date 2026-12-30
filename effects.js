// The special effects that only uniques and rune words have: which item has which, their rolls, their texts and how much they are worth.
// No game state here. The rows are in numbers.js and names.js, and sim.js sets them off.
import { EFFECTS, PULSE, F, STATES } from './content.js';

const byItem = {}; for (const e of Object.values(EFFECTS)) (byItem[e.from] ||= []).push(e);
// What brings an item its effects: the id of a unique, or of the rune word in it.
const key = it => it.rar === 3 ? it.u : it.word;
export const effectsOf = from => byItem[from] || [];
export const rollFx = (from, roll) => Object.fromEntries(effectsOf(from).map(e => [e.id, roll(...e.v)])); // roll(lo, hi) gives a whole number
const middle = (lo, hi) => Math.round((lo + hi) / 2);
// Items from before there were effects get a middle roll. A roll outside a range that has changed since moves to its end.
// Rolls that were lowered (Oki, 30 Dec 2026), as they were. None of them is also a roll of today, so an older item is known by it and keeps its place in the range.
const WAS = { 'knocks-back': [40, 60], 'going-round': [12, 15] };
const today = (id, v, lo, hi) => { const [a, b] = WAS[id] || []; return v >= a && v <= b ? Math.round(lo + (v - a) / (b - a) * (hi - lo)) : v; };
export function bestow(it) { const from = it && key(it); if (from && byItem[from] && !checkFx(it.fx, from)) it.fx = Object.fromEntries(byItem[from].map(e => { const [lo, hi] = e.v, v = today(e.id, it.fx?.[e.id], lo, hi); return [e.id, Number.isInteger(v) ? Math.max(lo, Math.min(hi, v)) : middle(lo, hi)]; })); return it; }
// Whether rolls from somebody else are ones this game could have made. Without a unique or a word there must be none.
export function checkFx(fx, from) { const own = effectsOf(from); return !own.length ? fx == null : !!fx && typeof fx === 'object' && Object.keys(fx).length === own.length && own.every(e => Number.isInteger(fx[e.id]) && fx[e.id] >= e.v[0] && fx[e.id] <= e.v[1]); }
// The effects somebody carries, { id: number }, or null. The same one from two items counts once, with the better roll.
export function carried(gear, both) { let out = null; for (const k in gear) { const fx = !(both && k === 'offhand') && gear[k]?.fx; if (fx) for (const id in fx) if (EFFECTS[id]) (out ||= {})[id] = Math.max(out[id] || 0, fx[id]); } return out; }

const shown = (e, v) => e.haste ? v / 10 : v;
export const effectSays = (id, v) => EFFECTS[id].say(shown(EFFECTS[id], v));
// For the card of an item: [{ id, name, text, range }]. Also takes an entry of UNIQUES or WORDS, whose text then holds the whole range.
export function special(it) {
  if (!it || it.hid) return []; const entry = Array.isArray(it) ? it[6] : it.runes ? it.id : null;
  return effectsOf(entry || key(it)).map(e => { const [lo, hi] = e.v.map(v => shown(e, v)), unit = e.haste ? ' seconds' : '%'; return { id: e.id, name: e.name, text: entry ? e.say(`${lo}-${hi}`) : effectSays(e.id, it.fx?.[e.id] ?? middle(...e.v)), range: `${lo} to ${hi}${unit}` }; });
}

// ---------- worth ----------
// How often a second something happens to a hero with these numbers. who: { cast: spells a second, spells: a caster, whose attacks are spells, leaps: knows a skill that leaps }.
function pulse(s, on, { cast, spells, leaps }) {
  const hits = (spells ? cast : s.aps) * PULSE.swings, once = PULSE.each[on];
  switch (on) {
    case 'crit': return hits * Math.min(100, spells ? s.scrit : s.crit) / 100;
    case 'block': return PULSE.blows * s.block / 100; case 'evade': return PULSE.blows * Math.min(66, s.dodge) / 100;
    case 'fire': return hits * (s.kindle / 100 + (s.fire ? STATES.fire.chance : 0)); case 'cold': return hits * (s.cold ? 1 : s.chillp / 100); case 'bleed': return hits * (s.gash + (s.wound?.chance || 0)) / 100;
    case 'cripple': return spells ? 0 : hits * s.cripple / 100; case 'wet': return spells ? 1 / PULSE.soak : 0; case 'blight': return 1 / PULSE.blight;
    case 'leap': return leaps ? 1 / once : 0; default: return once ? 1 / once : 0;
  }
}
// The share of a fight an effect works, how often it adds up on average, and how often a second it starts.
// who.pulse: somebody else's way to count how often a second something happens.
export function uptime(id, s, who) {
  const e = EFFECTS[id]; if (e.on.includes('still')) return { share: PULSE.still, n: PULSE.still, starts: 0 };
  const r = e.on.reduce((n, on) => n + (who.pulse || pulse)(s, on, who), 0) * (e.chance ?? 100) / 100 / (e.every || 1); if (!r) return { share: 0, n: 0, starts: 0 };
  const starts = 1 / ((e.cool || 0) + 1 / r), share = !e.sec ? 0 : e.cool ? Math.min(1, e.sec * starts) : 1 - Math.exp(-r * e.sec); return { share, n: e.most ? Math.min(e.most, r * e.sec) : share, starts };
}
// What the effects add on average, as stats for derive(): so everything that judges gear counts them the way it counts the rest. `blast` is damage a second.
export function mean(s, lvl, who) {
  const out = {}, add = (k, n) => { out[k] = (out[k] || 0) + n; }, life = F.monLife(lvl), crowd = PULSE.crowd[who.spells ? 1 : 0];
  for (const id in s.fx) {
    const e = EFFECTS[id], v = s.fx[id], { share, n, starts } = uptime(id, s, who);
    const need = e.on[0] === 'low' ? PULSE.clutch : 1;
    for (const k of e.give || []) add(k, v * n * (k === 'less' ? need : 1)); if (e.blast) add('blast', life * v / 100 * crowd * starts * (e.blast.bleed || e.blast.el === 'blight' ? PULSE.slow : 1)); if (e.weak) add('less', v * share * .8);
    if (e.shield) add('renew', v * starts * .7 * need); if (e.heal) add('renew', v * starts); if (e.haste) add('more', who.haste ? who.haste(v / 10, starts, s) : v / 10 * starts * 20);
  }
  return out;
}
