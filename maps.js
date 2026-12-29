// Builds a zone's map from hand-made pieces. The same zone and seed always give the same map.
import { ZONES, MAPS, SCENERY } from './content.js';
import { PIECES as MORE } from './act2.js'; import { PIECES as HUSH } from './act3.js';
export const SIZE = 46;
const N = SIZE * SIZE, BOARD = 4, CELL = 11;
// Pieces are 9 by 9. # wall, . floor, ? wall about half the time. The letters are places that may or may not be used:
// p a pack, c a chest, s a shrine, u a named monster. Pieces get turned and mirrored, so each has eight looks.
export const PIECES = {
  field: ['.........', '.?.....c.', '...p.....', '......?..', '..s...p..', '.?.......', '....p....', '......?..', '.u.......'],
  grove: ['..#...#..', '....p....', '#..#...#.', '......c..', '..p.#....', '#......#.', '...#.p...', '.s.....#.', '..#..u...'],
  hollow: ['###...###', '#.......#', '...p.....', '....?.c..', '..?...?..', '.....p...', '..s.?....', '#.......#', '###.u.###'],
  hall: ['.........', '..p...p..', '.........', '....s....', '.........', '..p...p..', '.........', '.c.....u.', '.........'],
  pillars: ['.........', '.##...##.', '.##.p.##.', '.........', '..p.c.p..', '.........', '.##.p.##.', '.##...##.', '....u...s'],
  cross: ['###...###', '###.p.###', '##.....##', '.........', '.p..?..u.', '.........', '##.....##', '#c#.p.#s#', '###...###'],
  ring: ['.........', '.p.....u.', '..#####..', '..#...#..', '..#.c....', '..#...#..', '..#####..', '.s.....p.', '.........'],
  cells: ['....#....', '.p..#..c.', '....#....', '.........', '#...#...#', '.........', '....#....', '.s..#..p.', '....#..u.'],
  aisle: ['#.......#', '#.#.p.#.#', '#.......#', '..#...#..', '....s....', '..#.p.#..', '#.......#', '#.#...#.#', '#c..u...#'],
  bend: ['......###', '.p....###', '......#c#', '.........', '....?....', '...p.....', '###......', '#s....u..', '###......'],
  chapel: ['####.####', '##.....##', '#...s...#', '.........', '..#.p.#..', '.........', '..#...#..', '.p.....c.', '....u....'],
  burial: ['.........', '.#.#.#.#.', '....p....', '.#.#.#.#.', '.........', '.#.#.#.#.', '..p...u..', '.#.#.#.#.', '.c.....s.'],
  yard: ['##.....##', '#.......#', '..?.p.?..', '.........', '.c..#..s.', '.........', '..?.p.?..', '#.......#', '##..u..##'],
  start: ['.........', '.........', '...?.....', '.........', '.........', '.........', '.....?...', '.........', '.........'],
};
Object.assign(PIECES, MORE, HUSH);
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6d2b79f5 >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const SIDES = [[1, 0], [0, 1], [-1, 0], [0, -1]], key = (x, y) => y * BOARD + x, inside = (x, y) => x >= 0 && y >= 0 && x < BOARD && y < BOARD;

// The same list in a random order. It always takes the same count of random numbers. Sorting by chance doesn't: browsers compare a
// different number of times, and players in a room would get different floors from one seed.
function mixed(list, r) { const l = [...list]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }
// Which board squares are used and how they join: a winding way from the entrance to the exit, side rooms, and a few loops.
function plan(m, r) {
  const int = ([a, b]) => a + Math.floor(r() * (b - a + 1)), want = int(m.path), total = Math.max(want, int(m.rooms));
  const way = [], used = new Set(), corner = [[0, 0], [3, 0], [0, 3], [3, 3]][Math.floor(r() * 4)];
  const walk = (x, y) => {
    way.push([x, y]); used.add(key(x, y)); if (way.length === want) return true;
    for (const [dx, dy] of mixed(SIDES, r)) if (inside(x + dx, y + dy) && !used.has(key(x + dx, y + dy)) && walk(x + dx, y + dy)) return true;
    way.pop(); used.delete(key(x, y)); return false;
  };
  walk(...corner);
  const rooms = way.map(([x, y], i) => ({ x, y, side: false, deep: i })), doors = new Set(); for (let i = 1; i < way.length; i++) doors.add(key(...way[i - 1]) + '-' + key(...way[i]));
  for (let tries = 0; rooms.length < total && tries < 200; tries++) {
    const from = rooms[1 + Math.floor(r() * (rooms.length - 1))], [dx, dy] = SIDES[Math.floor(r() * 4)], x = from.x + dx, y = from.y + dy;
    if (!inside(x, y) || used.has(key(x, y))) continue; used.add(key(x, y)); rooms.push({ x, y, side: true, deep: from.deep + 1 }); doors.add(key(from.x, from.y) + '-' + key(x, y));
  }
  for (let left = int(m.loops), tries = 0; left > 0 && tries < 60; tries++) {
    const a = rooms[1 + Math.floor(r() * (rooms.length - 1))], [dx, dy] = SIDES[Math.floor(r() * 4)], k = [key(a.x, a.y), key(a.x + dx, a.y + dy)];
    if (!inside(a.x + dx, a.y + dy) || !used.has(k[1]) || k[1] === key(...way[0]) || doors.has(k.join('-')) || doors.has(k[1] + '-' + k[0])) continue; doors.add(k.join('-')); left--;
  }
  return { rooms, doors, exit: want - 1 };
}
function turn(rows, how) { let g = rows.map(l => [...l]); if (how & 4) g = g.map(l => l.reverse()); for (let i = 0; i < (how & 3); i++) g = g[0].map((_, x) => g.map(l => l[x]).reverse()); return g; }
function flood(grid, from) { const d = new Int16Array(N).fill(-1), q = [from]; d[from] = 0; for (let i = 0; i < q.length; i++) for (const n of [q[i] + 1, q[i] - 1, q[i] + SIZE, q[i] - SIZE]) if (grid[n] && d[n] < 0) { d[n] = d[q[i]] + 1; q.push(n); } return d; }

// Cuts a gateway two cells wide into the outer side of a room. Gates sit on the far sides, so nothing stands in front of them.
function gateway(grid, used, o, taken) {
  for (const side of o.x0 > o.y0 ? ['w', 'n'] : ['n', 'w']) {
    const n = side === 'n', bx = n ? o.bx : o.bx - 1, by = n ? o.by - 1 : o.by; if (taken.has(o.bx + ',' + o.by + side) || (inside(bx, by) && used.has(key(bx, by)))) continue;
    taken.add(o.bx + ',' + o.by + side); for (const w of [4, 5]) for (let i = -1; i < 7; i++) { const at = n ? (o.y0 + i) * SIZE + o.x0 + w : (o.y0 + w) * SIZE + o.x0 + i; if (i >= 0 && grid[at]) break; grid[at] = 1; }
    return n ? { side, x: o.x0 + 5, y: o.y0 - .5, cell: (o.y0 - 1) * SIZE + o.x0 + 4 } : { side, x: o.x0 - .5, y: o.y0 + 5, cell: (o.y0 + 4) * SIZE + o.x0 - 1 };
  }
  return null;
}
// A wall cell with floor on all eight sides. An object stands on each of these, so people have to walk around it.
const alone = (grid, x, y) => !grid[y * SIZE + x] && [-1, 0, 1].every(j => [-1, 0, 1].every(i => (!i && !j) || grid[(y + j) * SIZE + x + i]));
// Takes away the ones that would be in the way: near the road, a door or anything to use, close to a wall, or close to each other.
function thin(grid, keep) {
  const kept = [], G = MAPS.gap, all = []; for (let y = 2; y < SIZE - 2; y++) for (let x = 2; x < SIZE - 2; x++) if (alone(grid, x, y)) all.push([x, y]);
  for (const [x, y] of all) {
    let free = kept.length < MAPS.objects && kept.every(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - y)) > G.object) && keep.every(p => Math.hypot(p.x - x - .5, p.y - y - .5) > p.far);
    for (let j = -G.wall; free && j <= G.wall; j++) for (let i = -G.wall; i <= G.wall; i++) if ((i || j) && !grid[(y + j) * SIZE + x + i] && !all.some(([a, b]) => a === x + i && b === y + j)) { free = false; break; }
    if (free) kept.push([x, y]); else grid[y * SIZE + x] = 1;
  }
}
function attempt(m, r, zone) {
  const { rooms, doors, exit } = plan(m, r), grid = new Uint8Array(N), spots = []; let last = '';
  for (const [i, o] of rooms.entries()) {
    let name = i ? m.pieces[Math.floor(r() * m.pieces.length)] : 'start'; if (name === last) name = m.pieces[Math.floor(r() * m.pieces.length)]; last = name;
    const x0 = 1 + o.x * CELL + 1, y0 = 1 + o.y * CELL + 1; o.piece = name; o.bx = o.x; o.by = o.y; o.x0 = x0; o.y0 = y0;
    turn(PIECES[name], Math.floor(r() * 8)).forEach((row, y) => row.forEach((c, x) => { const solid = c === '#' || (c === '?' && r() < .5); if (solid) return; grid[(y0 + y) * SIZE + x0 + x] = 1; if ('pcsu'.includes(c)) spots.push({ k: c, x: x0 + x + .5, y: y0 + y + .5, room: i, side: o.side }); }));
  }
  // Doors run through the two walls between neighbours and on until they meet floor on both sides.
  for (const d of doors) {
    const [a, b] = d.split('-').map(Number), [ax, ay, bx, by] = [a % BOARD, a / BOARD | 0, b % BOARD, b / BOARD | 0], flat = ay === by, cx = 1 + Math.min(ax, bx) * CELL + (flat ? CELL : 5), cy = 1 + Math.min(ay, by) * CELL + (flat ? 5 : CELL), half = m.door >> 1;
    for (let w = -half; w <= half; w++) for (const dir of [-1, 1]) for (let i = dir < 0 ? 1 : 0; i < 6; i++) { const x = flat ? cx + dir * i : cx + w, y = flat ? cy + w : cy + dir * i, at = y * SIZE + x; if (i > 1 && grid[at]) break; grid[at] = 1; }
  }
  // The way back is at the entrance, the way on in the last room, and any others in rooms off the path.
  const used = new Set(rooms.map(o => key(o.bx, o.by))), taken = new Set(), gates = [], sides = rooms.map((o, i) => i).filter(i => i && i !== exit).sort((a, b) => rooms[b].side - rooms[a].side || rooms[b].deep - rooms[a].deep);
  for (const l of ZONES[zone].links) { const back = l.to < zone && l.shut == null, on = l.to > zone && l.shut == null; let gate = null; for (const i of back ? [0] : on ? [exit] : sides) if ((gate = gateway(grid, used, rooms[i], taken))) break; if (!gate) return null; gates.push({ ...l, ...gate, on }); }
  // The middle of each room, or the nearest floor to it.
  for (const o of rooms) { let b = null, bd = 99; for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) if (grid[(o.y0 + y) * SIZE + o.x0 + x]) { const d = Math.abs(x - 4) + Math.abs(y - 4); if (d < bd) { bd = d; b = [o.x0 + x, o.y0 + y]; } } [o.x, o.y] = b; o.w = o.h = 9; }
  const steps = flood(grid, rooms[0].y * SIZE + rooms[0].x);
  // Cut-off corners become wall, and a map that lost a room or offers too few places is thrown away.
  for (let i = 0; i < N; i++) if (grid[i] && steps[i] < 0) grid[i] = 0;
  const at = p => steps[(p.y | 0) * SIZE + (p.x | 0)], good = spots.filter(p => at(p) >= 0); if (rooms.some(o => at(o) < 0)) return null;
  // Chests and shrines: some of the possible places, side rooms more often, never close together.
  const things = []; for (const [k, name, range] of [['c', 'chest', m.chests], ['s', 'shrine', m.shrines]]) {
    const want = range[0] + Math.floor(r() * (range[1] - range[0] + 1)); let list = good.filter(p => p.k === k && p.room).map(p => ({ p, w: Math.pow(r(), 1 / (p.side ? 3 : 1)) })).sort((a, b) => b.w - a.w), n = 0; if (list.length < range[1]) return null;
    for (const { p } of list) { if (n >= want) break; if (things.some(t => Math.hypot(t.x - p.x, t.y - p.y) < 7)) continue; things.push({ k: name, x: p.x, y: p.y, side: p.side }); n++; } if (n < range[0]) return null;
  }
  // The road follows the shortest way out.
  const road = new Uint8Array(N); const front = gates.find(o => o.on); for (let c = front ? front.cell : rooms[exit].y * SIZE + rooms[exit].x; steps[c] > 0;) { road[c] = 1; c = [c + 1, c - 1, c + SIZE, c - SIZE].find(n => grid[n] && steps[n] === steps[c] - 1); }
  // The main path is at least three cells wide all the way, except in the gateways themselves.
  for (let c = 0; c < N; c++) if (road[c]) { const x = c % SIZE, y = c / SIZE | 0; if (gates.some(t => Math.hypot(t.x - x - .5, t.y - y - .5) < 4)) continue; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (x + i > 0 && y + j > 0 && x + i < SIZE - 1 && y + j < SIZE - 1) grid[c + j * SIZE + i] = 1; }
  const way = standing(grid, rooms[0], gates), keep = [{ ...way, far: 3 }, ...gates.map(t => ({ x: t.x, y: t.y, far: 5 })), ...things.map(t => ({ x: t.x, y: t.y, far: 2.6 }))];
  for (let c = 0; c < N; c++) if (road[c]) keep.push({ x: c % SIZE + .5, y: (c / SIZE | 0) + .5, far: 2.6 });
  thin(grid, keep); return { grid, rooms, exit, spots: good, things, road, gates, way };
}
// The waypoint: beside the entrance, on open floor away from the gates.
export function standing(grid, o, gates) { const free = [[-2, 1], [2, -2], [2, 2], [-2, -2], [1, 2], [-1, 2], [0, 2], [2, 0], [0, 1]].map(([i, j]) => [o.x + i, o.y + j]).filter(([x, y]) => grid[y * SIZE + x] && gates.every(t => Math.hypot(t.x - x, t.y - y) > 2.5)); const [x, y] = free[0] || [o.x, o.y]; return { x: x + .5, y: y + .5 }; }
// Objects that block stand only on single wall cells, and the ones people can walk over only on floor, so what looks solid is.
// They stand off the road and are the same each time for one map.
// set: the zone's art lists { big, tall, small, camp }. lone: whether a cell is a single wall with floor around it.
export function scenery(run, theme, set, lone) {
  const ok = l => (l || []).filter(k => SCENERY[theme]?.includes(k)), tall = ok(set.tall || set.big), low = ok(set.small), some = ok(set.camp).filter(k => set.base?.[k] > 0), soft = ok(set.camp).filter(k => !set.base?.[k]), one = (l, h) => l[Math.floor(h * l.length)], out = [];
  const busy = (x, y) => [...run.things, ...(run.gates || []), ...(run.way ? [run.way] : [])].some(t => Math.hypot(t.x - x - .5, t.y - y - .5) < 1.6), hash = (x, y) => { let h = Math.imul(x * 374761393 + y * 668265263, 1274126177); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
  for (let y = 1; y < SIZE - 1; y++) for (let x = 1; x < SIZE - 1; x++) {
    const h = hash(x + run.seed % 977, y), h2 = hash(y, x + run.seed % 991), at = y * SIZE + x;
    if (lone(x, y)) { out.push({ k: one(h < .8 || !some.length ? tall : some, h2), x, y, solid: 1 }); continue; }
    if (!run.grid[at] || run.road?.[at] || busy(x, y)) continue; const wall = !run.grid[at - 1] || !run.grid[at - SIZE];
    if (wall && h < .13) out.push({ k: one(h < .05 && soft.length ? soft : low, h2), x, y }); else if (h > .985) out.push({ k: one(low, h2), x, y });
  }
  return out.filter(d => d.k);
}
export function layout(zone, seed) {
  const m = MAPS[ZONES[zone].theme];
  for (let i = 0; ; i++) { const out = attempt(m, rng(seed + i * 7919), zone); if (out) return out; }
}

// ---------- the village ----------
// Laid out by hand. `ground` is where there is floor to draw, `grid` where somebody can walk, `people` are the ones to talk to.
const WIDE = { bargehouse: 1, longhouse: 1 }; // these cover three by three cells
export function village() {
  const ground = new Uint8Array(N), road = new Uint8Array(N), grid = new Uint8Array(N), fill = (g, x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g[y * SIZE + x] = 1; };
  // The dry canal basin with its stepped banks, and the lock passage out to the wilds.
  fill(ground, 16, 16, 31, 29); fill(ground, 14, 19, 32, 27); fill(ground, 18, 15, 29, 30); fill(ground, 33, 21, 38, 24);
  fill(road, 20, 22, 38, 23); fill(road, 20, 22, 21, 27); fill(road, 26, 20, 27, 22); fill(road, 17, 21, 21, 22); grid.set(ground);
  const props = [['bargehouse', 19, 18], ['longhouse', 27, 18], ['stall', 15, 21], ['board', 23, 16], ['tent', 30, 20], ['well', 24, 25], ['crates', 22, 17], ['crates', 30, 25], ['net', 28, 29], ['crates', 15, 26], ['lamppost', 22, 20], ['lamppost', 33, 21], ['lamppost', 18, 29], ['stash', 15, 24]];
  for (const [k, x, y] of props) { const r = WIDE[k] || 0; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) grid[(y + j) * SIZE + x + i] = 0; }
  const people = [{ who: 'merchant', art: 'merchant', x: 17, y: 22, flip: true }, { who: 'hire', art: 'hire', x: 25, y: 20 }, { who: 'lost', art: 'lost', x: 29, y: 26 }, { who: 'stash', art: 'keeper', x: 17, y: 24 }, { who: 'portal', art: 'portal', x: 20, y: 28 }].map(p => ({ ...p, id: p.who, x: p.x + .5, y: p.y + .5 }));
  for (const p of people) grid[(p.y | 0) * SIZE + (p.x | 0)] = 0;
  people.push({ who: 'road', id: 'road', x: 37.5, y: 23 }); // the lock passage, out to the wilds
  return { town: true, seed: 1, gates: [{ to: 0, side: 'w', x: 37, y: 23 }], ground, grid, road, props: props.map(([k, x, y]) => ({ k, x, y })), people, start: { x: 21.5, y: 27.5 }, rooms: [], things: [], mons: [], marks: [], fields: [], shots: [], items: [], ally: null };
}
