// What the special effects of uniques and rune words do for a mercenary: which of them work on whom, what the item card says about it, and how much they are worth.
// No game state here. sim.js sets them off with the same function as the hero's, only on the mercenary itself.
import { EFFECTS, F, HIRED, HIRED_FX, MERCS, MERC_TEXT, PULSE } from './content.js';
import { mean, special } from './effects.js';

const can = (id, on) => HIRED.does.all.includes(on) || !!HIRED.does[id]?.includes(on);
const takes = (id, k) => HIRED.gives.includes(k) || k === 'p' + MERCS[id].el;
// Why an effect does nothing on this mercenary, as a key of HIRED_FX.no, or null when it works.
export function idle(id, fx) { const e = EFFECTS[fx]; return !e.on.some(on => can(id, on)) ? e.on[0] : e.give && !e.give.some(k => takes(id, k)) ? e.give[0] : null; }
const calling = id => MERC_TEXT[id][0].replace('Old ', '').split(' ')[0];
// special() for an item this mercenary would wear: `idle` when it does nothing there, and `note` where it works differently from what the text says.
export function hiredSpecial(id, it) {
  const name = calling(id), say = HIRED_FX;
  return special(it).map(o => { const e = EFFECTS[o.id], why = idle(id, o.id); if (why) return { ...o, idle: true, note: say.none(name, say.no[why] || say.no.other) };
    const note = [e.on.includes('cast') && say.cast(name), e.on.includes('flask') && say.flask(name), e.spirit && say.spirit(name), e.give && !takes(id, e.give[0]) && e.give.includes('move') && say.move(name)].filter(Boolean).join(' '); return note ? { ...o, note } : o; });
}

// ---------- worth ----------
// How often a second something happens to a mercenary with these numbers.
const pulse = (s, on, { id }) => {
  if (!can(id, on)) return 0; const k = MERCS[id], hits = (k.blast ? PULSE.swings : 1) / s.every, once = HIRED.each[on];
  switch (on) { case 'crit': return hits * Math.min(100, s.crit) / 100; case 'block': return HIRED.blows * s.block / 100; case 'cast': return 1 / s.every; case 'fire': return hits * (k.kindles || 0); case 'blight': return k.venom ? 1 / s.every / k.venom : 0; default: return once ? 1 / once : 0; }
};
// What the effects add on average, as stats for mercStats(). Getting ready sooner never saves more than the wait for the next attack.
export const hiredMean = (s, id, lvl) => mean(s, lvl, { id, pulse, spells: !!MERCS[id].blast, haste: (sec, starts, s) => Math.min(sec, s.every) * starts * 100 });
// How strong a mercenary with these numbers is.
export const hiredWorth = s => ({ dps: s.dmg * (1 + s.crit * s.critd / 1e4) / s.every * (1 + s.more / 100) + s.blast, tough: s.max / Math.max(1 - F.physCap / 100, (1 - s.cut / 100) * (1 - HIRED.caught * s.block / 100)) / (1 - Math.min(HIRED.less, s.less) / 100) * (1 + s.res / 200) * (1 + s.leech / 50 + s.regen / 40), life: s.max });
