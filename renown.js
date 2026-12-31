// Renown: what experience is good for at the highest level. It fills ranks without an end, and each rank gives a point for a board of small bonuses. Every hero has its own.
// It has nothing to do with the mastery of enemy kinds, which comes from kills of that kind.
// sim.js imports this file, so it never imports sim.js.
import { HERO } from './content.js';

// nerve and foot are stats of their own: they multiply with what gear gives against the same attacks, so together they never reach 100%.
// on: the switch. Off, experience at the highest level is only stored, as before, and becomes ranks once this is on.
// cost: the experience for the next rank. xp: how many times its usual experience a monster gives a hero at the highest level. Both rise like levels do, the cost a little faster, so a hero in zones of its own strength gains ranks almost steadily.
// board: stat, what each point gives, and `most` for the ones that end. mixes: what automatic spending aims for, as shares.
export const RENOWN = {
  on: true, cost: rank => Math.round(180000 * Math.pow(1 + .0085 * rank, 4.4)), xp: lvl => Math.pow(Math.max(1, lvl / 100), 3),
  board: {
    force: { stat: 'more', each: .1 }, giant: { stat: 'big', each: .25 },
    endure: { stat: 'life', each: 4 }, hide: { stat: 'def', each: 2 }, steady: { stat: 'nerve', each: .25, most: 200 }, brace: { stat: 'foot', each: .25, most: 200 },
    well: { stat: 'spirit', each: 2 }, stride: { stat: 'move', each: .25, most: 40 },
    eye: { stat: 'find', each: .1 }, purse: { stat: 'gold', each: .1 }, study: { stat: 'learn', each: .1 },
  },
  mixes: { damage: { force: 3, giant: 1 }, survive: { endure: 3, hide: 2, steady: 1, brace: 1 }, even: { force: 3, endure: 3, giant: 1, hide: 1, steady: 1, brace: 1 }, loot: { eye: 2, purse: 1, study: 1 } },
};
export const RENOWN_TEXT = {
  groups: { Attack: ['force', 'giant'], Defense: ['endure', 'hide', 'steady', 'brace'], Body: ['well', 'stride'], Fortune: ['eye', 'purse', 'study'] },
  board: {
    force: ['Force', n => `${n}% more damage`], giant: ['Giantfeller', n => `+${n}% damage to champions, leaders and bosses`], endure: ['Endurance', n => `+${n} life`], hide: ['Weathered hide', n => `+${n} armor`],
    steady: ['Steady nerves', n => `Champions, leaders and bosses strike you for ${n}% less`], brace: ['Firm footing', n => `${n}% less damage from direct hits of charged attacks`], well: ['Deep well', n => `+${n} spirit`], stride: ['Long stride', n => `+${n}% movement speed`],
    eye: ['Keen eye', n => `+${n}% magic find`], purse: ['Heavy purse', n => `+${n}% gold`], study: ['Quick study', n => `+${n}% experience`],
  },
  mixes: { me: 'I choose', damage: 'Damage', survive: 'Survival', even: 'Balanced', loot: 'Loot' },
};
// A save from before the cost rose: the rank stays, and so does the share of the next one that was done.
export function recost(g) { if (atTop(g)) g.hero.xp = Math.floor(Math.min(1, Math.max(0, g.hero.xp / (150000 + 5000 * renownOf(g).rank))) * RENOWN.cost(renownOf(g).rank)); }
const round = n => Math.round(n * 100) / 100, whole = n => Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
const fresh = () => ({ rank: 0, put: {}, how: 'even' });

export const atTop = g => g.hero.lvl >= HERO.maxLevel;
export const renownOpen = g => RENOWN.on && (atTop(g) || !!g.renown?.rank);
export const renownOf = g => g.renown || fresh();
export const freeRenown = g => { const r = renownOf(g); return Math.max(0, r.rank - Object.keys(RENOWN.board).reduce((n, k) => n + whole(r.put[k]), 0)); };
export const worthOf = (k, n) => round(RENOWN.board[k].each * n);
// What the board adds, by stat.
export function renownStats(r) { const out = {}; if (RENOWN.on && r) for (const k in RENOWN.board) { const o = RENOWN.board[k], n = Math.min(o.most ?? Infinity, whole(r.put?.[k])); if (n) out[o.stat] = round((out[o.stat] || 0) + o.each * n); } return out; }

const room = (r, k) => (RENOWN.board[k].most ?? Infinity) - whole(r.put[k]);
// Puts n points, or as many as there are and fit. Says how many went in.
export function putRenown(g, k, n = 1) {
  if (!RENOWN.on || !Object.hasOwn(RENOWN.board, k)) return 0; const r = g.renown ||= fresh(), x = Math.min(whole(n), freeRenown(g), room(r, k)); if (x > 0) { r.put[k] = whole(r.put[k]) + x; g.d = null; } return Math.max(0, x);
}
export function resetRenown(g) { if (!g.renown) return; g.renown.put = {}; g.renown.how = 'me'; g.d = null; }
// Automatic spending: the next point goes where the share of the mix is behind the most. One that is full is passed over, and with all of them full the points wait.
export function spendRenown(g) {
  const r = g.renown, mix = r && RENOWN.mixes[r.how]; if (!RENOWN.on || !mix) return;
  for (let free = freeRenown(g); free > 0; free--) { const k = Object.keys(mix).filter(k => room(r, k) > 0).sort((a, b) => whole(r.put[a]) / mix[a] - whole(r.put[b]) / mix[b])[0]; if (!k) return; putRenown(g, k); }
}
export function setRenown(g, how) { if (how !== 'me' && !RENOWN.mixes[how]) return; (g.renown ||= fresh()).how = how; spendRenown(g); }
// Turns the experience of a hero at the highest level into ranks. Says how many came.
export function climb(g) {
  if (!RENOWN.on || !atTop(g)) return 0; const h = g.hero, was = renownOf(g).rank; if (h.xp < RENOWN.cost(was)) return 0; const r = g.renown ||= fresh();
  while (h.xp >= RENOWN.cost(r.rank)) h.xp -= RENOWN.cost(r.rank++);
  spendRenown(g); g.ev?.push({ k: 'renown', rank: r.rank, n: r.rank - was, free: freeRenown(g) }); return r.rank - was;
}
