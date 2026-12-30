// Gems, runes and rune words: what they are, what they do in an item, and what fits where. The tables are in numbers.js and names.js.
// No game state here except the pouch and the item it is given. sim.js decides who may do it and what it costs.
import * as N from './numbers.js';
import * as T from './names.js';
import { BASES, offhandKind } from './content.js'; import { TENTHS } from './rebal.js';
import { rollFx, checkFx } from './effects.js';
import { blessingsOf, wordGives } from './ascend-data.js';
// What a corrupted item gains. Dead Skin counts as `ward`, inside the limit for physical damage (Oki, 30 Dec 2026), but items save it as `less`.
export const corGives = it => 'less' in (it.cor?.st || {}) ? { ward: it.cor.st.less } : it.cor?.st; import { gradeSpecial } from './itemscore.js';

const R = N.SOCKETS;
// Low to high. next: what three of them become. need: hero level to use it. from: the lowest monster that drops it.
export const STONES = [
  ...Object.entries(N.GEMS).flatMap(([type, gem]) => R.gemFrom.map((from, i) => ({ id: type + (i + 1), kind: 'gem', family: type, level: i + 1, name: `${T.GEMS.tiers[i]} ${T.GEMS.types[type]}`, need: R.gemNeed[i], from, col: gem.col, next: i + 1 < R.gemFrom.length ? type + (i + 2) : null, pic: `gem-${type}-${i + 1}` }))),
  ...N.RUNES.map((r, i) => ({ id: r.id, kind: 'rune', family: r.id, level: i + 1, name: T.RUNES[i], need: r.need, from: r.from, col: '#cdb8ff', next: N.RUNES[i + 1]?.id || null, pic: `rune-${r.id}` })),
];
const byId = Object.fromEntries(STONES.map(s => [s.id, s])), runeById = Object.fromEntries(N.RUNES.map(r => [r.id, r]));
export const WORDS = N.WORDS.map(w => ({ ...w, name: T.WORDS[w.id], need: Math.max(...w.runes.map(r => runeById[r].need)) }));
const wordById = Object.fromEntries(WORDS.map(w => [w.id, w]));
export const stoneOf = id => byId[id], wordOf = id => wordById[id];
export const placeOf = it => it.slot === 'weapon' ? 'weapon' : it.slot === 'offhand' ? 'shield' : 'armour';

// What one gives in a weapon, armour or a shield, as { stat: number }. The texts are those of the item modifiers.
export function stoneGives(id, where) {
  const s = byId[id]; if (!s) return {}; if (s.kind === 'rune') return { ...runeById[id][where] };
  return Object.fromEntries(Object.entries(N.GEMS[s.family][where]).map(([k, tiers]) => [k, tiers[s.level - 1]]));
}
export const stoneText = () => ''; // every effect has its own line in STATS

// All an item gives: its own modifiers, what sits in its sockets, and its rune word.
export function given(it) {
  if (!it.set?.length && !it.wordSt && !it.own && !it.cor?.st && !it.asc?.bless) return it.st; const st = { ...it.st }, add = o => { for (const k in o) st[k] = Math.round(((st[k] || 0) + o[k]) * 1e4) / 1e4; };
  if (it.own) add(it.own); for (const id of it.set || []) add(stoneGives(id, placeOf(it))); if (it.wordSt) add(wordGives(it, N.BEYOND.grows)); if (it.cor?.st) add(corGives(it)); for (const b of blessingsOf(it)) for (const k of b.k) add({ [k]: b.v }); return st;
}

export const maxHoles = it => offhandKind(it) !== it.slot ? 0 : it.slot === 'weapon' ? R.most[BASES.weapon[it.b][5]] || 0 : R.most[it.slot] || 0;
// Sockets by item level: one more at each of these, up to the most of the kind.
export const openHoles = it => { const m = maxHoles(it); return Math.min(m, R.at.filter(l => l <= it.il).length); };
export const noSet = it => !(it.holes > (it.set?.length || 0));
export const plain = it => it.rar === 0 && it.holes > 0; // the only kind that takes rune words
const suits = (it, w) => w.cls ? !!it.sk && N.SKILLS[it.sk[0]].hero === w.cls && it.slot === 'weapon' : w.on.includes(it.slot) || (it.slot === 'weapon' && w.on.includes(BASES.weapon[it.b][5])) || w.on.includes(placeOf(it));
export const wordFits = (it, w) => !!w && plain(it) && !it.hid && !it.cor && !it.word && it.holes === w.runes.length && suits(it, w) && (it.set || []).every((id, i) => id === w.runes[i]);
// The word an item spells now, once every socket is filled in the right order.
export const spelled = it => !it.word && it.set?.length === it.holes ? WORDS.find(w => wordFits(it, w)) : undefined;

// Copies of an item with one more stone or a word in it, for previews. `at` is where between the least and the most the word rolls.
export const withStone = (it, id) => ({ ...it, set: [...(it.set || []), id] });
export const withWord = (it, id, at) => { const w = wordById[id]; return { ...it, set: [...w.runes], word: id, wordSt: Object.fromEntries(Object.entries(w.st).map(([k, [lo, hi]]) => [k, TENTHS.includes(k) ? Math.round(10 * (lo + (hi - lo) * at)) / 10 : Math.round(lo + (hi - lo) * at)])), fx: rollFx(id, (lo, hi) => Math.round(lo + (hi - lo) * at)) }; };
export function finish(it, w, roll) { // roll(lo, hi) gives a whole number
  it.wordSt = {}; for (const [k, [lo, hi]] of Object.entries(w.st)) it.wordSt[k] = roll(lo, hi);
  it.word = w.id; it.fx = rollFx(w.id, roll); it.name = w.name; it.gr = gradeSpecial(it, w.st, it.wordSt); return it;
}

// ---------- what falls ----------
// The rarer kinds only fall from stronger monsters. Gems lean to the best tier a monster can have, runes get rarer one by one.
export const stoneOdds = lvl => ({ gem: STONES.filter(s => s.kind === 'gem' && s.from <= lvl).map(s => [s.id, 1 + (s.level > 1 ? R.lean * (s.level - 1) : 0)]), rune: STONES.filter(s => s.kind === 'rune' && s.from <= lvl).map(s => [s.id, Math.pow(R.rarer, s.level - 1)]) });
export function pickStone(kind, lvl, x) { const l = stoneOdds(lvl)[kind]; x *= l.reduce((n, [, w]) => n + w, 0); return (l.find(([, w]) => (x -= w) < 0) || l.at(-1))[0]; }

// Checks sockets that came from another player. Writes the good parts on `out`, or gives false.
export function checkSockets(o, out) {
  const n = o.holes ?? 0; if (!n) return !o.set?.length && !o.word; if (!Number.isInteger(n) || n < 1 || n > maxHoles(out)) return false;
  if (out.rar ? n !== (out.st.holes || 1) : false) return false; const set = o.set ?? []; if (!Array.isArray(set) || set.length > n || !set.every(id => typeof id === 'string' && Object.hasOwn(byId, id))) return false;
  out.holes = n; if (set.length) out.set = [...set]; if (o.word == null) return true;
  const w = Object.hasOwn(wordById, o.word) && wordById[o.word]; if (!w || !set.length || set.length !== n || !wordFits(out, w) || !o.wordSt || Object.keys(o.wordSt).length !== Object.keys(w.st).length || !checkFx(o.fx, w.id)) return false;
  for (const [k, [lo, hi]] of Object.entries(w.st)) if (!Number.isInteger(o.wordSt[k]) && !TENTHS.includes(k) || o.wordSt[k] < lo || o.wordSt[k] > hi) return false;
  finish(out, w, () => 0); out.fx = { ...o.fx }; for (const k in w.st) out.wordSt[k] = o.wordSt[k]; out.gr = gradeSpecial(out, w.st, out.wordSt); return true;
}
