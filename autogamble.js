// Gambling for the player on automatic town visits: when it starts and stops, and what it gambles for. No screen code here.
//   g.autogamble = { on, above: gold that has to be there before it starts, how: 'pick' (in turn, whatever is in `what`: kinds or slots) or 'low' (the worn slot with the lowest item level), trip: whether the hero goes to town for it, high: high stakes while there are gems, turn: whose turn is next, log: the last items won }
// The gold that always stays is the reserve of "Buy matches for me", and buying goes first.
import * as S from './sim.js';
import { reserve, whole } from './buyer.js';
import { AUTOGAMBLE as A } from './content.js';

export const CHOICES = [...S.GAMBLES, ...S.GAMBLE_SLOTS];
export function gambler(g) {
  const a = g.autogamble ||= { on: false }; a.on = a.on === true; a.above = whole(a.above ?? A.above, A.above); if (a.how !== 'low') a.how = 'pick';
  a.trip = a.trip !== false; a.high = a.high === true; a.what = (Array.isArray(a.what) ? a.what : ['armour']).filter((k, i, l) => CHOICES.includes(k) && l.indexOf(k) === i); a.turn = whole(a.turn); if (!Array.isArray(a.log)) a.log = []; return a;
}
// The worn slots from the lowest item level up, as [{ slot, kind, il }]. An empty one counts as level 0. A locked item stays on, so its slot is left out, and so are charms, which only take places in the bag.
const KINDS = { weapon: 'weapon', offhand: 'offhand', helm: 'helm', body: 'body', hands: 'hands', belt: 'belt', feet: 'feet', amulet: 'amulet', ring: 'ring', ring2: 'ring' };
export function lowest(g) {
  const gear = g.hero.gear; return Object.entries(KINDS).filter(([k]) => !gear[k]?.lock && !(k === 'offhand' && S.twoHanded(gear.weapon))).map(([slot, kind]) => ({ slot, kind, il: gear[slot]?.il || 0 })).sort((a, b) => a.il - b.il);
}
// What to gamble for next, or null. won: items from this visit that are not worn yet, which already count for their slot when they are of a higher level and the hero can wear them.
export function nextKind(g, won = []) {
  const a = gambler(g); if (a.how === 'pick') return a.what.length ? a.what[a.turn % a.what.length] : null;
  const l = lowest(g); for (const it of won) { if (S.canWear(g, it)) continue; const s = l.find(x => x.kind === it.slot && x.il < it.il); if (s) { s.il = it.il; l.sort((x, y) => x.il - y.il); } } return l[0]?.kind || null;
}
// High stakes, as long as the player wants them and has a gem and the gold. Otherwise it gambles the usual way.
const risks = (g, k, keep) => gambler(g).high && S.highOpen(g) && k !== 'charm' && !!S.stakeGem(g) && g.gold - S.gamblePrice(g, k, true) >= keep;
// Why it would not gamble now, or null: 'off', 'none' (nothing chosen), 'gold' (not above the amount yet), 'keep' (the reserve is in the way), 'full' (too few places left in the bag).
export function waits(g) {
  const a = gambler(g), k = nextKind(g); return !a.on ? 'off' : !k ? 'none' : g.gold < a.above ? 'gold' : g.gold - S.gamblePrice(g, k) < reserve(g) ? 'keep' : S.bagSize(g) - g.bag.length <= A.free ? 'full' : null;
}
// One automatic visit. It leaves some places in the bag free and stops after a few, so the bag can be sorted in between.
export function spin(g, at = Date.now()) {
  if (!g.town || waits(g)) return []; const a = gambler(g), keep = reserve(g), won = [], was = g.gold;
  while (won.length < A.most && S.bagSize(g) - g.bag.length > A.free) {
    const k = nextKind(g, won), high = k && risks(g, k, keep), price = k && S.gamblePrice(g, k, high); if (!k || g.gold - price < keep) break; const it = S.gamble(g, k, high); if (!it) break;
    won.push(it); a.turn = (a.turn + 1) % 5040; a.log.unshift({ at, name: it.name, rar: it.rar, il: it.il, slot: it.slot, price });
  }
  a.log.length = Math.min(a.log.length, A.log); if (won.length) { const top = won.reduce((x, y) => y.rar > x.rar ? y : x); g.ev?.push({ k: 'gambled', n: won.length, gold: was - g.gold, name: top.name, rar: top.rar }); } return won;
}
// Many heroes hardly ever need the town, so at the end of a zone this asks for a trip when there is something to gamble. The hero opens its portal once nobody is near. Not in a room, where the others would have to wait.
export function plan(g) { g.spree = !g.manual && !g.town && !g.mates && !g.guest && gambler(g).trip && !waits(g); return g.spree; }
