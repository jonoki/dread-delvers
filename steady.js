// Sine, cosine and the like, worked out with nothing but + - * / and the square root. Those give the same last digit in every browser and on
// the server. The built-in ones do not: two versions of the same engine already differ, and one last digit is enough to turn a whole fight.
const HI = 1.5707963267341256, LO = 6.077100506506192e-11; // a quarter turn in two parts, so that turning back many times stays exact
const s0 = (x, z = x * x) => x + x * z * (-1 / 6 + z * (1 / 120 + z * (-1 / 5040 + z * (1 / 362880 + z * (-1 / 39916800 + z / 6227020800)))));
const c0 = (x, z = x * x) => 1 - z / 2 + z * z * (1 / 24 + z * (-1 / 720 + z * (1 / 40320 + z * (-1 / 3628800 + z * (1 / 479001600 - z / 87178291200)))));
function turn(x, q) { const k = Math.floor(x / 1.5707963267948966 + .5), r = x - k * HI - k * LO, n = (((k + q) % 4) + 4) % 4; return n === 0 ? s0(r) : n === 1 ? c0(r) : n === 2 ? -s0(r) : -c0(r); }
export const sin = x => turn(x, 0), cos = x => turn(x, 1), hypot = (...l) => { let s = 0; for (const x of l) s += x * x; return Math.sqrt(s); };
function atan(x) { // halves the angle three times, then a short series
  const flip = Math.abs(x) > 1; let y = flip ? 1 / x : x; for (let i = 0; i < 3; i++) y = y / (1 + Math.sqrt(1 + y * y)); const z = y * y; let s = 0; for (let n = 15; n >= 1; n -= 2) s = 1 / n - z * s; const a = 8 * y * s; return flip ? (x > 0 ? 1.5707963267948966 : -1.5707963267948966) - a : a;
}
export const atan2 = (y, x) => x > 0 ? atan(y / x) : x < 0 ? atan(y / x) + (y >= 0 ? Math.PI : -Math.PI) : y > 0 ? Math.PI / 2 : y < 0 ? -Math.PI / 2 : 0;
export function exp(x) { if (x > 709) return Infinity; if (x < -740) return 0; const k = Math.floor(x / Math.LN2 + .5), r = (x - k * Math.LN2) / 8; let s = 1; for (let n = 12; n >= 1; n--) s = 1 + s * r / n; s *= s; s *= s; s *= s; for (let i = Math.abs(k); i > 0; i--) s = k > 0 ? s * 2 : s / 2; return s; }
export function log(x) { if (!(x > 0)) return x === 0 ? -Infinity : NaN; let k = 0; while (x > 1.5) { x /= 2; k++; } while (x < .75) { x *= 2; k--; } const t = (x - 1) / (x + 1), z = t * t; let s = 0; for (let n = 25; n >= 1; n -= 2) s = 1 / n + z * s; return 2 * t * s + k * Math.LN2; }
export function pow(a, b) { if (Number.isInteger(b)) { let r = 1; for (let i = Math.abs(b); i > 0; i--) r *= a; return b < 0 ? 1 / r : r; } return a === 0 ? 0 : exp(b * log(a)); }
export const acos = x => atan2(Math.sqrt(Math.max(0, 1 - x * x)), x), asin = x => atan2(x, Math.sqrt(Math.max(0, 1 - x * x)));
// The game's rules call Math.sin and the others in dozens of places, and so do its pictures. While a daily dungeon is open these take their place, for all of the page,
// and afterwards the built-in ones come back. They agree to about 15 digits, so nothing on screen changes. Calls may be nested.
const OURS = { sin, cos, hypot, atan2, acos, asin, exp, log, pow }, THEIRS = Object.fromEntries(Object.keys(OURS).map(k => [k, Math[k]])); let deep = 0;
export const steadyNow = () => deep > 0;
export function steady(on) { deep = Math.max(0, deep + (on ? 1 : -1)); Object.assign(Math, deep ? OURS : THEIRS); }
export function steadily(does) { steady(true); try { return does(); } finally { steady(false); } }
