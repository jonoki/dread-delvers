// Chance, distance and events: the small things every other part of the rules uses. It needs nothing from the game.
// All chance comes from the generators saved in the game, so the order of the calls is part of what a seed plays.
export function seedRng(seed, stream) {
  let x = (seed ^ Math.imul(stream + 1, 0x9e3779b9)) >>> 0;
  const mix = () => { x = (x + 0x9e3779b9) >>> 0; let z = x; z = Math.imul(z ^ z >>> 16, 0x85ebca6b); z = Math.imul(z ^ z >>> 13, 0xc2b2ae35); return (z ^ z >>> 16) >>> 0; };
  const s = [mix(), mix(), mix(), 1];
  for (let i = 0; i < 12; i++) rnd(s);
  return s;
}
export function rnd(s) {
  const t = ((s[0] + s[1] | 0) + s[3]) | 0;
  s[3] = s[3] + 1 >>> 0; s[0] = (s[1] ^ s[1] >>> 9) >>> 0; s[1] = s[2] + (s[2] << 3) >>> 0;
  s[2] = ((s[2] << 21 | s[2] >>> 11) >>> 0) + t >>> 0;
  return (t >>> 0) / 4294967296;
}
export const int = (s, a, b) => Number.isInteger(a) && Number.isInteger(b) ? a + Math.floor(rnd(s) * (b - a + 1)) : int(s, Math.round(a * 10), Math.round(b * 10)) / 10; // in tenths when an end isn't whole
export const pick = (s, a) => a[Math.floor(rnd(s) * a.length)];
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const dist = (a, b) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
export function weighted(r, list, w) { let x = rnd(r) * list.reduce((n, a) => n + w(a), 0); for (const a of list) if ((x -= w(a)) < 0) return a; return list.at(-1); }
// Tells the screen what happened. Nobody listens during time away.
export const emit = (g, e) => { if (g.ev) g.ev.push(e); };
