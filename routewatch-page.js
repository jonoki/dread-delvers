// The "Drop poor zones" panel on the page with the route rules, the line under a zone that is set aside, and what their buttons do.
import { ZONES } from './content.js';
import { WATCH } from './numbers.js';
import { routeStops, stopWorth, asideOf, openStops, putBack, setWatch, nudge, suggested, watching } from './routewatch.js';

const clock = s => `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`, num = n => Math.round(n).toLocaleString('en-US'), times = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
// Why a zone was dropped, with its number and the limit.
export const whyOut = o => o.why === 'gold' ? `${num(o.n)} gold an hour, you asked for ${num(o.want)}` : o.why === 'secs' ? `${clock(o.n)} a visit, you allow ${clock(o.want)}` : `lost ${o.n} of ${times(o.of ?? 5, 'visit')}, you allow fewer than ${o.want}`;
const backIn = (g, o) => { const w = g.watch; if (!w.again) return 'Stays off until you put it back'; const n = Math.max(1, w.again - (w.n - o.at)); return `Tried again after ${times(n, 'more zone')}`; };
export function watchToast(e, peril) {
  const name = `${ZONES[e.zone].name}${e.peril === peril ? '' : `, Peril ${e.peril}`}`;
  return e.k === 'zoneout' ? `<strong>${name}</strong> is set aside: ${whyOut(e)}` : e.why === 'time' ? `<strong>${name}</strong> is back on your route for another try` : `<strong>${name}</strong> is back on your route. It did better than the zone before it`;
}
const back = (s, name) => `<button class="link" data-do="zoneback" data-v="${s.z},${s.p}" aria-label="Put ${name} back on the route">Put back</button>`;
// Under a zone on the Route page.
export function asideLine(g, z) { const o = watching(g) && g.route.includes(z) && asideOf(g, { z, p: g.peril }); return o ? `<p class="ways"><span class="down">Set aside: ${whyOut(o)}</span>${back({ z, p: g.peril }, ZONES[z].name)}</p>` : ''; }

function setting(g, k, label, say) { const v = g.watch[k]; return `<div class="mini"><span>${label}</span><button class="btn" data-do="watch" data-v="${k},-1" aria-label="${label}: less" ${v <= WATCH.span[k][0] ? 'disabled' : ''}>−</button><b>${say(v)}</b><button class="btn" data-do="watch" data-v="${k},1" aria-label="${label}: more" ${v >= WATCH.span[k][1] ? 'disabled' : ''}>+</button></div>`; }
function zoneRow(g, s, open) {
  const w = stopWorth(g, s), o = asideOf(g, s), name = `${ZONES[s.z].name}${s.p === g.peril ? '' : `, Peril ${s.p}`}`, last = o && open.some(x => x.z === s.z && x.p === s.p), left = w ? g.watch.visits - w.visits : g.watch.visits;
  return `<div class="row"><div><strong>${name}</strong>${o && !last ? ' <span class="down">Set aside</span>' : ''}<br><span class="soft">${w ? `${num(w.goldHour)} gold an hour, ${clock(w.secs)} a visit, ${w.lost ? `lost ${w.lost} of ${times(w.visits, 'visit')}` : `no defeats in ${times(w.visits, 'visit')}`}` : 'No visits that count yet'}</span>${o ? `<br><span>${whyOut(o)}.</span> <span class="soft">${last ? 'Still visited, as the best of your zones' : backIn(g, o)}.</span>` : left > 0 ? `<br><span class="soft small">Judged after ${times(left, 'more visit')}</span>` : ''}</div>${o ? back(s, name) : ''}</div>`;
}
// The whole panel. older: what to show while it is off, the plain limits from before.
export function watchPanel(g, older = '') {
  const w = g.watch, hint = suggested(g), list = routeStops(g), open = openStops(g, list), off = !w.gold && !w.secs && !w.deaths;
  return `<h3 id="poorzones">Drop poor zones</h3><div class="row"><label for="watchon"><strong>Set zones aside when they go badly</strong><br><span class="soft">Your route stays as you chose it. A dropped zone is skipped for a while and then tried again</span></label><input class="sw" type="checkbox" id="watchon" data-watchon ${w.on ? 'checked' : ''}></div>
  ${!w.on ? older : `${setting(g, 'gold', 'Least gold an hour', v => v ? num(v) : 'Off')}${setting(g, 'secs', 'Longest average visit', v => v ? clock(v) : 'Off')}${setting(g, 'deaths', 'Drop after defeats, of my last 5 visits', v => v || 'Off')}${setting(g, 'visits', 'Visits before a zone is judged', v => v)}${setting(g, 'again', 'Zones until it is tried again', v => v || 'Never')}
  ${hint ? `<div class="row"><div><strong>Limits that fit your zones</strong><br><span class="soft">From your last visits: at least ${num(hint.gold)} gold an hour, at most ${clock(hint.secs)} a visit</span></div><button class="btn" data-do="watchfit" ${hint.gold === w.gold && hint.secs === w.secs ? 'disabled' : ''}>Use them</button></div>` : ''}
  <p class="soft small">${off ? 'Every limit is off, so nothing is dropped yet. ' : ''}Gold counts the worth of the items found, less what you spent. Only visits led by your rules count, at the same peril.</p>
  ${g.policy === 'route' ? list.map(s => zoneRow(g, s, open)).join('') : '<p class="soft">Your hero is pushing to new zones. This works once you farm a route.</p>'}`}`;
}
// What the buttons do. get gives the game of the moment.
export const watchDoes = get => ({
  watch: v => { const [k, d] = v.split(','); setWatch(get(), { [k]: nudge(get(), k, +d) }); },
  watchfit: () => { const h = suggested(get()); if (h) setWatch(get(), h); },
  zoneback: v => { const [z, p] = v.split(',').map(Number); putBack(get(), z, p); },
});
// Switching on takes over the plain limits, where the panel has none yet.
export function watchOn(g, on, limits) { const w = g.watch; setWatch(g, { on, ...(on && !w.gold && !w.secs && !w.deaths ? { gold: limits?.gold || 0, deaths: limits?.lost || 0 } : {}) }); }
