// Zones that go badly are left off the route for a while: too little gold, too slow, or too many defeats. The player's own route stays as chosen.
// A stop is a zone at a peril. The limits and the stops set aside live in g.watch, the visits they are judged by in g.records.
import { WATCH, PERIL } from './numbers.js';

const whole = (v, lo, hi, or) => Number.isFinite(+v) && v !== null ? Math.max(lo, Math.min(hi, Math.round(+v))) : or;
const keyOf = s => `${s.z},${s.p}`, stopOf = k => { const [z, p] = k.split(',').map(Number); return { z, p }; };
const LIMITS = Object.keys(WATCH.usual);
// n counts every visit, so a pause has a length. aside: { 'zone,peril': { why, n, want, at } }. since: from which visit on a stop that came back is judged.
export const freshWatch = () => ({ on: false, ...WATCH.usual, n: 0, aside: {}, since: {} });
// Fills in what an older or a changed save lacks.
export function tidyWatch(w) { const o = freshWatch(); if (!w || typeof w !== 'object') return o; o.on = w.on === true; for (const k of LIMITS) o[k] = whole(w[k], ...WATCH.span[k], o[k]); o.n = whole(w.n, 0, 1e9, 0); for (const k of ['aside', 'since']) if (w[k] && typeof w[k] === 'object') o[k] = w[k]; return o; }
export const watchSettings = g => ({ on: g.watch.on, ...Object.fromEntries(LIMITS.map(k => [k, g.watch[k]])) });
export const watching = g => !!g.watch?.on && !g.guest && g.policy === 'route';

// The stops of the route: its zones at the peril of now, or what a route by level goes round, which can hold several perils.
export const routeStops = g => g.stops || g.route.map(z => ({ z, p: g.peril }));
// What a stop was worth on the visits that count: led by the rules, at this peril, since it last came back.
export function stopWorth(g, s) {
  const from = g.watch.since[keyOf(s)] || 0, l = (g.records[s.z] || []).filter(r => r.peril === s.p && r.n > from && !r.hand); if (!l.length) return null;
  const sum = k => l.reduce((n, r) => n + (r[k] || 0), 0); return { visits: l.length, lost: l.filter(r => r.lost).length, secs: Math.round(sum('secs') / l.length), goldHour: Math.round((sum('gold') + sum('worth') - sum('cost')) / Math.max(1, sum('secs')) * 3600) };
}
// Which limit a stop breaks, with its number and the one asked for, or null.
export function failing(w, o) {
  if (!o || o.visits < w.visits) return null;
  if (w.deaths && o.lost >= w.deaths) return { why: 'deaths', n: o.lost, want: w.deaths, of: o.visits };
  if (w.gold && o.goldHour < w.gold) return { why: 'gold', n: o.goldHour, want: w.gold };
  if (w.secs && o.secs > w.secs) return { why: 'secs', n: o.secs, want: w.secs };
  return null;
}
// How near a stop comes to the limits: 1 meets them all, the worst one counts.
const nearness = (w, o) => !o ? 1 : Math.min(1, w.gold ? Math.max(0, o.goldHour) / w.gold : 1, w.secs ? w.secs / Math.max(1, o.secs) : 1, w.deaths ? w.deaths / Math.max(1, o.lost + 1) : 1);
export const asideOf = (g, s) => g.watch?.on && !g.guest ? g.watch.aside[keyOf(s)] || null : null;
const best = (g, l) => l.reduce((a, b) => nearness(g.watch, stopWorth(g, b)) > nearness(g.watch, stopWorth(g, a)) ? b : a);
// The stops the hero goes to. With every one of them set aside it is the best of them, so there is always somewhere to go.
export function openStops(g, list) { if (!watching(g) || !list.length) return list; const l = list.filter(s => !asideOf(g, s)); return l.length ? l : [best(g, list)]; }
export const isOpen = (g, z) => openStops(g, g.route.map(z => ({ z, p: g.peril }))).some(s => s.z === z);

// Takes a stop back into the route. afresh: earlier visits no longer count against it.
export function putBack(g, z, p = g.peril, afresh = true) { const w = g.watch, k = keyOf({ z, p }); if (!w.aside[k]) return false; delete w.aside[k]; if (afresh) w.since[k] = w.n; return true; }
// Called once for each visit written down, won or lost. Gives back what changed, for the events: [{ k: 'zoneout' or 'zoneback', zone, peril, ... }].
export function judgeZone(g, z) {
  const w = g.watch, out = [], here = { z, p: g.peril }, list = routeStops(g), back = (s, afresh, why) => { putBack(g, s.z, s.p, afresh); out.push({ k: 'zoneback', zone: s.z, peril: s.p, why }); };
  if (!watching(g)) return out;
  if (w.again) for (const k of Object.keys(w.aside)) if (w.n - w.aside[k].at >= w.again) back(stopOf(k), true, 'time');
  if (g.manual || !list.some(s => keyOf(s) === keyOf(here)) || asideOf(g, here)) return out;
  const f = failing(w, stopWorth(g, here)); if (!f) return out;
  const rest = list.filter(s => keyOf(s) !== keyOf(here)); if (!rest.length) return out;
  if (rest.every(s => asideOf(g, s))) { // the last one left. It changes places with one set aside only when that one is clearly better
    const other = best(g, rest); if (nearness(w, stopWorth(g, other)) <= nearness(w, stopWorth(g, here)) * WATCH.better) return out; back(other, false, 'best');
  }
  w.aside[keyOf(here)] = { ...f, at: w.n };
  out.push({ k: 'zoneout', zone: z, peril: here.p, ...f }); return out;
}
// Changes the settings. A stop that meets the new limits comes back at once, and switching off brings every one back.
export function setWatch(g, v) {
  const w = g.watch = tidyWatch({ ...g.watch, ...v }); if (!w.on) { w.aside = {}; return; }
  for (const k of Object.keys(w.aside)) { const f = failing(w, stopWorth(g, stopOf(k))); if (f) Object.assign(w.aside[k], f); else delete w.aside[k]; }
}
// Limits that fit how the player's own zones went lately: a bit under the middle one's gold, a bit over its time. null without enough visits.
export function suggested(g) {
  const l = Object.keys(g.records).flatMap(z => Array.from({ length: PERIL.most }, (_, i) => stopWorth(g, { z: +z, p: i + 1 }))).filter(o => o && o.visits > o.lost), mid = k => { const v = l.map(o => o[k]).sort((a, b) => a - b); return v[v.length >> 1]; };
  if (!l.length) return null; const gold = Math.max(0, mid('goldHour') * WATCH.fits.gold), secs = mid('secs') * WATCH.fits.secs, to = stepOf('gold', gold); return { gold: Math.round(gold / to) * to, secs: Math.max(WATCH.step.secs, Math.ceil(secs / WATCH.step.secs) * WATCH.step.secs) };
}
// One press of plus or minus. Gold goes in larger steps the higher it is.
export const stepOf = (k, v) => k === 'gold' ? WATCH.gold.find(([most]) => v < most)[1] : WATCH.step[k];
export function nudge(g, k, d) { const now = g.watch[k], hint = !now && d > 0 && suggested(g)?.[k]; if (hint) return hint; const s = stepOf(k, d < 0 ? now - 1 : now), v = d > 0 ? Math.floor(now / s) * s + s : Math.ceil(now / s) * s - s; return Math.max(WATCH.span[k][0], Math.min(WATCH.span[k][1], v)); }
