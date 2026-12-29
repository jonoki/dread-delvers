// The third act, "The White Hush". Off by itself only with ?act3=0 in the address, or ACT3=0 for the tests. It goes on from the second act, so without that one it stays off too.
// Loaded by content.js after act2.js and before the tables are joined. The boss, the named ones, their items, texts and music come from act3-stag-data.js, which runs after this file.
import * as N from './numbers.js';
import * as T from './names.js';
import { ACT2 } from './act2.js'; import { RIFT, RIFT_TEXT } from './replay.js';
const asked = () => { try { return globalThis.process?.env?.ACT3 !== '0' && new URLSearchParams(globalThis.location?.search || '').get('act3') !== '0'; } catch { return true; } };
export const ACT3 = { on: ACT2.on && asked() };
// Three more pieces of ground. Same letters as in maps.js.
export const PIECES = {
  ledge: ['####.####', '##.....##', '...p.....', '.....c...', '##.....##', '...?.....', '.....p...', '..s......', '##..u..##'],
  floe: ['.........', '..#...?..', '....p....', '.........', '.c.....s.', '.........', '....p....', '..?...#..', '....u....'],
  feast: ['.........', '.#.....#.', '...###...', '.p.....p.', '....c....', '.........', '...###...', '.#..s..#.', '....u....'],
};
const ZONES = [
  [{ lvl: 27, theme: 'stair', mons: ['drifthound', 'pikeman', 'snowgnaw', 'rimearcher'], packs: 14, pits: 'slide' }, ['Avalanche Stair', 'A pilgrim road into the mountains. Watch for shadows on the snow: they are not clouds.']],
  [{ lvl: 30, theme: 'tarn', mons: ['pikeman', 'palehusk', 'rimearcher', 'drifthound'], packs: 13, pits: 'crack' }, ['Glass Tarn', 'The army came home over the ice. The ice did not hold, and they are still under it.']],
  [{ lvl: 33, theme: 'court', mons: ['piper', 'hangfrost', 'palehusk', 'gravebound'], packs: 13, pits: 'guest' }, ['Court of Held Breath', 'The feast stopped between two mouthfuls. Not every guest is a statue.']],
  [{ lvl: 36, theme: 'throne', mons: ['stag'], boss: true, packs: 1 }, ['The Drowned Throne', 'The king told the year to stop. The stag that drew his sleigh still carries him around.']],
];
export const KINDS = ['pikeman', 'drifthound', 'hangfrost', 'piper', 'snowgnaw', 'palehusk', 'rimearcher', 'gravebound'];
if (ACT3.on) {
  // Twelve zones for each peril: they would climb too fast with the steps for eight, and early levels have to come quickly for longer.
  N.PERIL.steps = [2, 4 / 3]; N.QUICK.to = 32; N.QUICK.until = 60;
  for (const [z, words] of ZONES) { N.ZONES.push({ ...z, act: 3 }); T.ZONES.push(words); }
  // The court has a gate straight back to the stair, which opens from its own side.
  N.LINKS.push(['foundry', 'stair'], ['stair', 'tarn'], ['tarn', 'court'], ['court', 'stair', 'court'], ['court', 'throne']);
  N.MAPS.stair = { rooms: [12, 14], path: [7, 9], loops: [1, 3], door: 5, pieces: ['ledge', 'ledge', 'field', 'hollow', 'bend'], chests: [1, 3], shrines: [1, 2] };
  N.MAPS.tarn = { rooms: [12, 14], path: [6, 8], loops: [2, 4], door: 7, pieces: ['floe', 'floe', 'field', 'hollow', 'floe'], chests: [1, 3], shrines: [1, 2] };
  N.MAPS.court = { rooms: [11, 13], path: [6, 9], loops: [1, 3], door: 3, pieces: ['feast', 'feast', 'hall', 'pillars', 'chapel'], chests: [2, 4], shrines: [1, 2] };
  // What the strong attacks do (`how`) and what makes each kind special is in act3-ways.js. No monster of this act is immune to anything, and none shrugs off more than half.
  // row: shields that cover each other. dives: travels under the snow. hangs: waits on the ceiling. rings: surrounds before it attacks. sets: freezes solid once, at this part of its life.
  // Only the court's own shrug off cold: with more of them a hero with nothing but cold spells fell far behind.
  const M = N.MONSTERS;
  Object.assign(M, {
    pikeman: { weak: 'fire', hp: .85, dmg: 1, spd: 1.8, r: .42, ai: 'melee', reach: 1, el: 'phys', xp: 1.3, pack: [3, 5], art: 'husk', act3: 1, row: 1.9, strong: { id: 'pikeman-row', how: 'row', every: 4, x: 1.3, r: 1.35, wait: 22 } },
    drifthound: { weak: 'fire', hp: .95, dmg: .95, spd: 2.7, r: .45, ai: 'melee', el: 'phys', xp: 1.3, pack: [2, 4], art: 'gnaw', act3: 1, dives: 3.2, strong: { id: 'drifthound-burst', how: 'burst', every: 3, x: 1.8, r: 1.15, wait: 20 } },
    hangfrost: { weak: 'fire', hp: 1.7, dmg: 1.3, spd: 1.8, r: .5, ai: 'melee', reach: .4, el: 'phys', half: ['cold'], xp: 2.4, pack: [1, 2], art: 'brute', cripple: 20, act3: 1, buried: true, hangs: 1.3, shot: 9, strong: { id: 'hangfrost-fan', how: 'fan', every: 3, x: .9, r: .22, wait: 20, spread: .38 } },
    piper: { weak: 'fire', hp: 1.2, dmg: .9, spd: 1.8, r: .42, ai: 'ranged', el: 'cold', half: ['cold'], xp: 2, pack: [1, 1], joins: ['palehusk', 'gravebound'], shot: 9, art: 'witch', act3: 1, strong: { id: 'piper-tune', how: 'tune', every: 2, x: .55, r: 3.4, wait: 32, brisk: 5, far: 7 } },
    snowgnaw: { ...M.gnaw, weak: 'fire', xp: .7, pack: [6, 9], tint: 'snowgnaw', act3: 1, rings: 2.3, strong: { ...M.gnaw.strong, id: 'snowgnaw-pounce' } },
    palehusk: { ...M.husk, xp: 1.2, tint: 'palehusk', act3: 1, sets: .5, strong: { ...M.husk.strong, id: 'palehusk-smash' } },
    rimearcher: { ...M.thorn, xp: 1.3, tint: 'rimearcher', act3: 1, strong: { id: 'rimearcher-burst', how: 'frost', every: 4, x: 1.5, r: 1.2, wait: 22, stay: 80 } },
    gravebound: { ...M.brute, weak: 'fire', half: ['cold'], tint: 'gravebound', act3: 1, strong: { id: 'gravebound-spikes', how: 'spikes', every: 2, x: .95, r: .65, wait: 20, spikes: 5 } },
  });
  Object.assign(T.MONSTERS, { pikeman: 'Rime Pikeman', drifthound: 'Drift Hound', hangfrost: 'Hangfrost', piper: 'Frost Piper', snowgnaw: 'Snow Gnawer', palehusk: 'Pale Husk', rimearcher: 'Rime Archer', gravebound: 'Gravebound Brute' });
  const tells = {
    'pikeman-jab': ['pikeman', 'jab with a pike'], 'pikeman-row': ['pikeman', 'step forward in a row and thrust together', 'Pike row'],
    'drifthound-bite': ['drifthound', 'bite'], 'drifthound-burst': ['drifthound', 'burst out of the snow', 'Snow burst'],
    'hangfrost-stab': ['hangfrost', 'stab with its front legs'], 'hangfrost-drop': ['hangfrost', 'drop from the ceiling', 'Ceiling drop'], 'hangfrost-fan': ['hangfrost', 'spray a fan of icicles', 'Icicle fan'],
    'piper-shard': ['piper', 'hit you with a shard of ice'], 'piper-tune': ['piper', 'play a chilling tune', 'Chilling tune'],
    'snowgnaw-bite': ['snowgnaw', 'bite'], 'snowgnaw-pounce': ['snowgnaw', 'pounce', 'Snow pounce'], 'palehusk-claw': ['palehusk', 'claw'], 'palehusk-smash': ['palehusk', 'smash down with both fists', 'Pale smash'],
    'rimearcher-arrow': ['rimearcher', 'hit you with an arrow'], 'rimearcher-burst': ['rimearcher', 'shoot an arrow that bursts into ice', 'Ice burst'], 'gravebound-cuff': ['gravebound', 'punch'], 'gravebound-spikes': ['gravebound', 'send a line of ice spikes ahead', 'Ice spikes'],
  };
  for (const [id, [kind, text, src]] of Object.entries(tells)) { N.TELLS[id] = { kind, ...(src ? { src } : {}) }; T.TELLS[id] = text; }
  Object.assign(T.HABITS, {
    pikeman: ['Jabs from further away than other enemies', 'While two or more stand side by side, their shields halve damage from the front. Stun them, thin the row or hit it from the side', 'The whole row steps forward and thrusts together'],
    drifthound: ['Travels under the snow and takes half damage there', 'Bites and runs on', 'Bursts out of the snow where you stand'],
    hangfrost: ['Waits on the ceiling. A circle on the floor shows where it drops', 'Stabs with its front legs', 'Sprays three icicles in a fan'],
    piper: ['Blows shards of ice from a distance', 'Its tune chills everyone near and makes other enemies attack faster for a few seconds. Kill it first, or stun it while it plays'],
    snowgnaw: ['Runs in large packs that surround you before they attack', 'Pounces where you stand'],
    palehusk: ['Walks up and claws', 'Freezes solid for a moment at half life and takes half damage until it thaws', 'Winds up a heavy smash'],
    rimearcher: ['Shoots fast arrows from a distance', 'Its strong arrow bursts into ice and leaves a patch of frost that chills'],
    gravebound: ['Hits hard but slowly', 'Its slam sends a line of ice spikes ahead, with room to step aside'],
  });
  // What may stand around in each place. How big it is and how often it comes is in hush/zones.json.
  Object.assign(N.SCENERY, { stair: ['snowpine', 'wayshrine', 'pilgrim', 'cairn', 'sledge', 'snowboulder', 'milestone', 'ragline', 'snowdrift'], tarn: ['icewagon', 'warbanner', 'icespears', 'iceridge', 'frostreeds', 'icehorse', 'shieldpile', 'birchstump', 'icehole'],
    court: ['courtpillar', 'feasttable', 'fallenchair', 'icefountain', 'frozenlord', 'frozenlady', 'candelabra', 'chandelier', 'frozenwine'], throne: ['kingstatue', 'icepillar', 'bannerheap', 'icespears'] });
  // The rift opens behind the last boss of Peril 1 and starts at that boss's level. A floor pays what the old floor of the same level paid.
  Object.assign(RIFT, { from: 36, after: 'stag', glass: { ...RIFT.glass, floor: 4 } }); RIFT_TEXT.shut = 'Behind the drowned throne the ice has split. The crack has no bottom.';
}

// ---------- heroes from before this act ----------
// Eight zones a peril, as it was: 1 to 24, then steps of 2, 1.5 and 1, and level 100 everywhere from Peril 10.
const OLD = [1, 5, 9, 12, 15, 18, 21, 24], oldLevel = (z, p) => { if (p >= 10) return 90 + p; if (p <= 1) return OLD[z]; let l = 24; for (let q = 2; q < p; q++) l += Math.round(([2, 1.5][q - 2] ?? 1) * 8); return l + Math.round(([2, 1.5][p - 2] ?? 1) * (z + 1)); };
export const beforeAct3 = oldLevel;
// The rift used to start at level 12 behind the first boss. Whoever had it keeps it, and every floor keeps its level: old floor 40 is floor 16 now. Floors above the new first one are forgotten.
// A descent under way ends, and the hero is back in its zone with all it found.
export const FLOORS = 24;
function below(g) {
  const r = g.rift; if (!(g.bossKills > 0)) return; if (!r) { g.rift = { kept: 1, on: false, depth: 1, seed: 1, start: 'auto', again: true, glass: 0, deep: 0, best: { rules: null, hand: null, group: null }, runs: [], now: null, back: null }; return; }
  const up = d => Math.max(0, (d || 0) - FLOORS), run = x => x && up(x.to) ? { ...x, from: Math.max(1, up(x.from)), to: up(x.to) } : null; r.kept = 1;
  if (r.on) { g.zone = Math.min(r.back?.zone ?? 0, g.unlocked); g.run = null; Object.assign(r, { on: false, now: null, back: null }); }
  r.depth = 1; r.deep = up(r.deep); r.bossed = up(r.bossed); if (r.start !== 'auto') r.start = Math.max(1, up(r.start)); r.runs = (r.runs || []).map(run).filter(Boolean); r.last = run(r.last);
  for (const k in r.best) if (r.best[k]) r.best[k] = up(r.best[k].d) ? { ...r.best[k], d: up(r.best[k].d) } : null;
}
// What the route rules remember (road.js): how far the hero has come, zones chosen for one peril, and the wins they are read from. All of it by level, so that nobody has to clear old ground again or is sent far ahead.
function roads(g, level, open, near, fits) {
  const mid = p => p > 1 && p < 10; for (const l of Object.values(g.records || {})) if (Array.isArray(l)) for (const r of l) if (r && mid(r.peril) && r.z < 8) { let p = r.peril; while (p > 1 && level(r.z, p) > oldLevel(r.z, r.peril)) p--; r.peril = p; }
  const R = g.road, f = R?.front; if (!R || typeof R !== 'object') return;
  if (f && Array.isArray(f.done) && mid(f.p)) {
    const L = f.done.length ? oldLevel(Math.min(7, Math.max(...f.done)), f.p) : oldLevel(7, f.p - 1); let p = 1; while (p < open && level(0, p + 1) <= L + 1) p++;
    R.front = { p, done: [0, 1, 2, 3, 4, 5, 6, 7].filter(z => level(z, p) <= L) };
  }
  for (const r of Array.isArray(R.rules) ? R.rules : []) if (r?.a === 'zones' && mid(r.p) && Array.isArray(r.list) && r.list.length) {
    const at = near(oldLevel(Math.min(7, r.list[0]), r.p), Array.from({ length: Math.min(open, 9) }, (_, i) => i + 1), fits); if (!at) continue;
    const was = r.p; r.list = [...new Set(r.list.filter(z => z < 8).map(z => near(oldLevel(z, was), [at.p], fits)?.z).filter(z => z != null))].sort((a, b) => a - b); r.p = at.p;
  }
  for (const k of ['at', 'go', 'lap', 'n']) delete R[k]; R.low = 0;
}
// Opened perils stay open, and whoever beat the Bellfounder may go on to this act at once. Below Peril 10 the hero goes to the open zone whose level is closest to the one it was in, with its route and its maps.
// From Peril 10 on it stays where it is. level: the new zone level for (zone, peril).
export function moveIn(g, level) {
  if (!ACT3.on || g.acts >= 3) return g; g.acts = 3; const FIRST = 8, open = Math.max(1, g.perils || 1);
  if (g.unlocked >= FIRST - 1 && ((g.bosses?.founder || 0) > 0 || open > 1)) g.unlocked = Math.max(g.unlocked, FIRST);
  below(g);
  const top = Math.min(g.unlocked, N.ZONES.length - 1), fits = z => z <= top && !N.ZONES[z].boss, near = (l, ps, ok) => { let b = null, far = 1e9; for (const p of ps) for (let z = 0; z < N.ZONES.length; z++) if (ok(z)) { const d = Math.abs(level(z, p) - l) + (level(z, p) > l ? .5 : 0); if (d < far) { far = d; b = { z, p }; } } return b; };
  const perils = Array.from({ length: Math.min(open, 9) }, (_, i) => i + 1);
  if (g.peril < 10 && !(g.peril === 1 && g.zone < FIRST)) {
    const at = near(oldLevel(Math.min(g.zone, FIRST - 1), g.peril), perils, fits), was = g.peril; if (at) {
      g.route = [...new Set((g.route || []).filter(z => z < FIRST).map(z => near(oldLevel(z, was), [at.p], fits)?.z).filter(z => z != null))].sort((a, b) => a - b); g.peril = at.p; g.zone = at.z; g.losses = 0; if (g.policy === 'route' && !g.route.length) g.route = [at.z];
    }
  }
  roads(g, level, open, near, fits);
  // A map keeps its level, wherever that is now.
  const map = m => { if (!m || !(m.peril < 10) || m.peril === 1) return m; const to = near(oldLevel(m.z, m.peril), perils, z => !N.ZONES[z].boss && z <= top); return to ? { ...m, z: to.z, peril: to.p } : m; };
  if (Array.isArray(g.charts)) g.charts = g.charts.map(map); if (g.chart) { g.chart = map(g.chart); if (g.chart.back) g.chart.back = { zone: g.zone, peril: g.peril }; }
  return g;
}
