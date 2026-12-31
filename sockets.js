// Gems, runes and rune words: what they are, what they do in an item, and what fits where. The tables are in numbers.js and names.js.
// No game state here except the pouch and the item it is given. sim.js decides who may do it and what it costs.
import * as N from './numbers.js';
import * as T from './names.js';
import { BASES, offhandKind, tagAt, AFFIXES, RETIRED, openTiers, spanAt } from './content.js'; import { TENTHS } from './rebal.js';
import { rollFx, checkFx } from './effects.js';
import { blessingsOf, wordGives } from './ascend-data.js';
// What a corrupted item gains. Dead Skin counts as `ward`, inside the limit for physical damage (Oki, 30 Dec 2026), but items save it as `less`.
export const corGives = it => 'less' in (it.cor?.st || {}) ? { ward: it.cor.st.less } : it.cor?.st; import { gradeSpecial } from './itemscore.js';

const R = N.SOCKETS;
// Low to high. next: what some of them become, by `makes`. need: hero level to use it. from: the lowest monster that drops it, null when it is only made.
export const STONES = [
  ...Object.entries(N.GEMS).flatMap(([type, gem]) => R.gemFrom.map((from, i) => ({ id: type + (i + 1), kind: 'gem', family: type, level: i + 1, name: `${T.GEMS.tiers[i]} ${T.GEMS.types[type]}`, need: R.gemNeed[i], from, col: gem.col, next: i + 1 < R.gemFrom.length ? type + (i + 2) : null, pic: `gem-${type}-${i + 1}` }))),
  ...N.RUNES.map((r, i) => ({ id: r.id, kind: 'rune', family: r.id, level: i + 1, name: T.RUNES[i], need: r.need, from: R.runeFrom[Math.floor(i / 2)], col: '#cdb8ff', next: N.RUNES[i + 1]?.id || null, pic: `rune-${r.id}`, ...(r.up ? { up: r.up } : {}) })),
];
const byId = Object.fromEntries(STONES.map(s => [s.id, s])), runeById = Object.fromEntries(N.RUNES.map(r => [r.id, r]));
export const WORDS = N.WORDS.map(w => ({ ...w, name: T.WORDS[w.id], need: Math.max(...w.runes.map(r => runeById[r].need)) }));
const wordById = Object.fromEntries(WORDS.map(w => [w.id, w]));
export const stoneOf = id => byId[id], wordOf = id => wordById[id];
export const placeOf = it => it.slot === 'weapon' ? 'weapon' : it.slot === 'offhand' ? 'shield' : 'armour';

// What one gives in a weapon, armour or a shield, as { stat: number }. The texts are those of the item modifiers.
export function stoneGives(id, where) {
  const s = byId[id]; if (!s) return {}; if (s.kind === 'rune') return { ...runeById[id][where] };
  return Object.fromEntries(Object.entries(N.GEMS[s.family][where]).map(([k, tiers]) => [k, tiers[s.level - 1]]).filter(([, v]) => v));
}
// What it takes to make the next one: { id: number }, or null for the last of a kind.
export const makes = id => { const s = byId[id]; return s?.next ? { [id]: s.kind === 'gem' ? R.gemMerge : R.runeMerge, ...s.up } : null; };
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
// What the sockets from `have` up to `to` cost, the first `free` of them left out: { stones: { id: number }, glass }.
export function holeCost(have, to, free = 0) {
  const out = { stones: {}, glass: 0 }, add = (id, n) => { out.stones[id] = (out.stones[id] || 0) + n; };
  for (let i = have + free; i < to; i++) { const c = R.cost[i]; for (const s of STONES) if (s.kind === 'gem' && s.level === R.keep) add(s.id, c.gems); if (c.rune) add(c.rune, 1); out.glass += c.glass || 0; } return out;
}
export const plain = it => it.rar === 0 && it.holes > 0; // the only kind that takes rune words
const suits = (it, w) => w.cls ? !!it.sk && N.SKILLS[it.sk[0]].hero === w.cls && it.slot === 'weapon' : w.on.includes(it.slot) || (it.slot === 'weapon' && w.on.includes(BASES.weapon[it.b][5])) || w.on.includes(placeOf(it));
export const wordFits = (it, w) => !!w && plain(it) && !it.hid && !it.cor && !it.word && it.holes === w.runes.length && suits(it, w) && (it.set || []).every((id, i) => id === w.runes[i]);
// The word an item spells now, once every socket is filled in the right order.
export const spelled = it => !it.word && it.set?.length === it.holes ? WORDS.find(w => wordFits(it, w)) : undefined;

// What a rune word adds to an item of this kind and level, as { stat: [least, most] }. A modifier has the newest tier it could have on a rare item of that level. One that this kind of item never rolls takes the numbers of another kind.
const rowOf = (k, tag) => AFFIXES.findLastIndex((a, i) => a[0] === k && !RETIRED[i] && !a[5] && (tag ? a[1].includes(tag) : a[1].length)), known = new Map();
export function wordSpans(w, it) {
  const tag = tagAt(it.slot, it.b), il = it.il || 1, key = `${w.id} ${tag} ${il}`; if (known.has(key)) return known.get(key); const p = N.WORD_ROLLS[w.id], out = {};
  for (const k of p.roll) { const i = rowOf(k, tag) < 0 ? AFFIXES.findIndex((a, i) => a[0] === k && !RETIRED[i] && !a[5] && a[1].length) : rowOf(k, tag), a = AFFIXES[i]; if (a) out[k] = spanAt(k, a[4][openTiers(a[4], il).at(-1) ?? 0], il); }
  Object.assign(out, p.keep); known.set(key, out); return out;
}

// Copies of an item with one more stone or a word in it, for previews. `at` is where between the least and the most the word rolls.
export const withStone = (it, id) => ({ ...it, set: [...(it.set || []), id] });
export const withWord = (it, id, at) => { const w = wordById[id]; return { ...it, set: [...w.runes], word: id, wordSt: Object.fromEntries(Object.entries(wordSpans(w, it)).map(([k, [lo, hi]]) => [k, TENTHS.includes(k) ? Math.round(10 * (lo + (hi - lo) * at)) / 10 : Math.round(lo + (hi - lo) * at)])), fx: rollFx(id, (lo, hi) => Math.round(lo + (hi - lo) * at)) }; };
export function finish(it, w, roll) { // roll(lo, hi) gives a whole number, or tenths when an end is not whole
  const spans = wordSpans(w, it); it.wordSt = {}; for (const k in spans) it.wordSt[k] = roll(...spans[k]);
  it.wt = 1; it.word = w.id; it.fx = rollFx(w.id, roll); it.name = w.name; it.gr = gradeSpecial(it, spans, it.wordSt); return it;
}

// ---------- what falls ----------
// How likely each stone of a kind is from a monster of this level: [[id, share]], the shares adding up to 1.
// Higher monsters drop higher gems and only few low ones. Runes start at the highest open group, which keeps a small share and hands the rest down, so low ones don't flood the pouch (both Oki, 30 Dec 2026).
export function gemShares(lvl) {
  const open = R.gemFrom.filter(l => l != null && l <= lvl).length || 1, few = R.gemShare[open - 1]; if (few) return few.map(n => n / 100);
  const { from, to, lo, hi } = R.gemTop, top = (lo + (hi - lo) * Math.max(0, Math.min(1, (lvl - from) / (to - from)))) / 100; return Array.from({ length: open }, (_, i) => i === open - 1 ? top : (1 - top) / (open - 1));
}
export function runeShares(lvl) {
  const all = R.runeIn[0] + R.runeIn[1], out = []; let left = 1; for (let i = R.runeFrom.filter(l => l <= lvl).length - 1; i >= 0; i--) { const mine = left * R.runeKeep[i]; left -= mine; out[2 * i] = mine * R.runeIn[0] / all; out[2 * i + 1] = mine * R.runeIn[1] / all; } return out;
}
export function stoneOdds(lvl) {
  const gems = gemShares(lvl), runes = runeShares(lvl), kinds = Object.keys(N.GEMS).length;
  return { gem: STONES.filter(s => s.kind === 'gem' && gems[s.level - 1]).map(s => [s.id, gems[s.level - 1] / kinds]), rune: STONES.filter(s => s.kind === 'rune' && runes[s.level - 1]).map(s => [s.id, runes[s.level - 1]]) };
}
export function pickStone(kind, lvl, x) { const l = stoneOdds(lvl)[kind]; x *= l.reduce((n, [, w]) => n + w, 0); return (l.find(([, w]) => (x -= w) < 0) || l.at(-1))[0]; }

// Checks sockets that came from another player. Writes the good parts on `out`, or gives false.
export function checkSockets(o, out) {
  const n = o.holes ?? 0; if (!n) return !o.set?.length && !o.word; if (!Number.isInteger(n) || n < 1 || n > maxHoles(out)) return false;
  if (out.rar ? n !== (out.st.holes || 1) : false) return false; const set = o.set ?? []; if (!Array.isArray(set) || set.length > n || !set.every(id => typeof id === 'string' && Object.hasOwn(byId, id))) return false;
  out.holes = n; if (set.length) out.set = [...set]; if (o.word == null) return true;
  const w = Object.hasOwn(wordById, o.word) && wordById[o.word], spans = w && wordSpans(w, out); if (!w || !set.length || set.length !== n || !wordFits(out, w) || !o.wordSt || Object.keys(o.wordSt).length !== Object.keys(spans).length || !checkFx(o.fx, w.id)) return false;
  for (const [k, [lo, hi]] of Object.entries(spans)) if (!Number.isInteger(o.wordSt[k]) && !TENTHS.includes(k) || o.wordSt[k] < lo || o.wordSt[k] > hi) return false;
  finish(out, w, () => 0); out.fx = { ...o.fx }; for (const k in spans) out.wordSt[k] = o.wordSt[k]; out.gr = gradeSpecial(out, spans, out.wordSt); return true;
}
