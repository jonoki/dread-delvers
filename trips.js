// Expeditions: heroes that wait go out for materials, by the clock on the wall, so they also walk while the game is closed. The list stands in g.village.trips, shared like the village itself.
// Every function that needs the time gets it as `now`, in milliseconds. A trip is { cls, kind, hours, start, n, again }: n is what it brings, settled when it starts.
import { HOME, tripsOn, TRIPS } from './home.js'; import { villageOf, villageOpen, levelOf, give } from './village.js';
const HOUR = 3600e3;
export { tripsOn };
const list = g => (villageOf(g).trips ||= []);
export const tripPlaces = g => tripsOn() && villageOpen(g) ? TRIPS.places[levelOf(g, 'wayhouse')] : 0;
export const tripOpen = (g, kind) => !!TRIPS.kinds[kind] && levelOf(g, 'wayhouse') >= TRIPS.kinds[kind].at;
export const canRepeat = g => levelOf(g, 'wayhouse') >= TRIPS.again;
export const trips = g => tripsOn() ? g.village?.trips || [] : [];
export const tripOf = (g, cls) => trips(g).find(t => t.cls === cls) || null;
// What a hero of this class and level would bring.
export function tripHaul(g, cls, lvl, kind, hours) { const k = TRIPS.kinds[kind]; return Math.max(1, Math.round((k.base + k.each * lvl) * hours * TRIPS.hours[hours] * (k.good === cls ? TRIPS.good : 1) * (levelOf(g, 'wayhouse') >= 3 ? TRIPS.last : 1))); }
// From 0 to 1, and the milliseconds that are left. A clock that was set back starts the trip again instead of making it endless.
export function tripAt(t, now) { const len = t.hours * HOUR, gone = Math.max(0, now - t.start); return { part: Math.min(1, gone / len), left: Math.max(0, Math.min(len, len - gone)) }; }
// waiting: the classes that could go, as [{ cls, lvl }]. The hero in play is never one of them.
export function sendTrip(g, waiting, { cls, kind, hours, again }, now) {
  const w = waiting.find(x => x.cls === cls), l = tripsOn() && villageOpen(g) ? list(g) : []; if (!w || cls === g.hero.cls || !tripOpen(g, kind) || !(TRIPS.kinds[kind].hours || Object.keys(TRIPS.hours).map(Number)).includes(hours) || l.length >= tripPlaces(g) || l.some(t => t.cls === cls)) return null;
  const t = { cls, kind, hours, start: now, n: tripHaul(g, cls, w.lvl, kind, hours) }; if (again && canRepeat(g)) t.again = 1; l.push(t); return t;
}
export function setRepeat(g, cls, on) { const t = tripOf(g, cls); if (!t || !canRepeat(g)) return false; if (on) t.again = 1; else delete t.again; return true; }
// Comes back early, with the share of the materials that is gathered by then.
export function recallTrip(g, cls, now) {
  if (!tripsOn() || !tripOf(g, cls)) return null; const l = list(g), t = tripOf(g, cls), n = Math.floor(t.n * tripAt(t, now).part), mat = TRIPS.kinds[t.kind].mat; l.splice(l.indexOf(t), 1); if (n) give(g, mat, n); return { cls, mat, n, early: 1 };
}
// Brings in what is done. A hero that goes again by itself does so for a day at most, then waits at the wayhouse until somebody looks. Trips of heroes that are gone end without anything.
export function landTrips(g, waiting, now) {
  if (!trips(g).length) return []; const l = list(g), out = [];
  for (const t of [...l]) {
    const w = waiting.find(x => x.cls === t.cls); if (!w || !TRIPS.kinds[t.kind]) { l.splice(l.indexOf(t), 1); continue; }
    const len = t.hours * HOUR; if (t.start > now) t.start = now; const done = Math.floor((now - t.start) / len); if (!done) continue; const mat = TRIPS.kinds[t.kind].mat;
    if (!t.again || !canRepeat(g)) { l.splice(l.indexOf(t), 1); give(g, mat, t.n); out.push({ cls: t.cls, mat, n: t.n, times: 1 }); continue; }
    const most = Math.floor(TRIPS.day / t.hours), times = Math.min(most, done); give(g, mat, t.n * times); out.push({ cls: t.cls, mat, n: t.n * times, times, again: 1, rested: done > most ? 1 : 0 });
    t.start = done > most ? now : t.start + done * len; t.n = tripHaul(g, t.cls, w.lvl, t.kind, t.hours);
  }
  return out;
}
