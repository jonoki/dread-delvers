// The Route page: the list of route rules, what the hero is doing now, and the zones for reference and travel. road.js holds the rules themselves.
// ui.js makes one of these with what it shares, asks it for the page, and passes events, buttons and fields on. Dragging, copying, removing and undo are those of the other rule pages.
import * as S from './sim.js'; import * as Road from './road.js'; import { waitSay } from './climb.js'; import { ZONES } from './content.js'; import { SIGNS, SAID } from './gear.js';
import { about, askq } from './about.js';
import { setWatch, stopWorth } from './routewatch.js'; import { watchPanel, asideLine } from './routewatch-page.js';

const twin = x => JSON.parse(JSON.stringify(x)), first = t => t.charAt(0).toUpperCase() + t.slice(1), many = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`, listed = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0] || '';
// ---------- older saves ----------
// The oldest way to leave a zone, a least gold an hour, is now a limit of "Drop poor zones".
const goldOf = (limits, watch) => limits?.gold > 0 && !watch?.on ? { ...watch, on: true, gold: limits.gold } : watch;
// A saved route as { road: rules, watch, detour, goals }, whatever form it was stored in.
export function storedRoad(d) {
  const watch = goldOf(d?.limits, d?.watch), o = { road: Road.tidyRules(Array.isArray(d?.road) ? d.road : Road.older(d || {}), true) };
  if (watch) o.watch = twin(watch); if (d?.detour != null) o.detour = d.detour; if (d?.goals) o.goals = twin(d.goals); return o;
}
// The rules of a hero from before there were any, and its limits. mine is g.ui.
export const heroRoad = (g, mine) => Road.older({ policy: g.policy, route: g.route, list: g.policy === 'route' ? g.route : [], peril: g.peril, level: mine?.byLvl?.on ? mine.byLvl : null, turns: mine?.turns });
export function takeLimits(g, mine) { const w = goldOf(mine.limits, g.watch); if (w !== g.watch) setWatch(g, { on: true, gold: w.gold }); for (const k of ['limits', 'byLvl', 'turns', 'streak', 'turnLog', 'leg', 'left', 'visit']) delete mine[k]; }

// ---------- the words of a rule ----------
const than = c => `${SIGNS[c.op]} ${c.n}`, WHEN = {
  always: () => 'always', level: c => `my level ${than(c)}`, gap: c => `the next new zone is ${than(c)} ${c.n === 1 ? 'level' : 'levels'} above me`, peril: c => `my highest open peril ${than(c)}`, gold: c => `my gold ${than(c)}`, room: c => `free bag places ${than(c)}`, mdown: c => `my mercenary has ${c.not ? '<b class="not">not</b> ' : ''}fallen` };
const whenSay = c => c.c ? WHEN[c.c](c) : 'choose when', FACE = { push: 'move', near: 'grade', zones: 'world', load: 'swap' };
export const whenText = r => first([r, ...(r.more || [])].map((c, i) => `${i ? ` <em>${c.j}</em> ` : ''}${whenSay(c)}`).join(''));
export const endText = r => ({ lost: `${many(r.un, 'defeat')} in a row on one zone`, round: 'Each zone is cleared once', wins: `${many(r.un, 'zone')} cleared`, mins: `${many(r.un, 'minute')} of play`, level: `${many(r.un, 'level')} gained`, never: 'Never, it keeps going' })[r.u];
// The running rule's progress in a few words.
export const goneText = (r, p) => ({ lost: `${p.is} of ${many(p.of, 'defeat')}`, round: `${p.is} of ${many(p.of, 'zone')}`, wins: `${p.is} of ${many(p.of, 'zone')}`, mins: `${p.is} of ${many(p.of, 'minute')}`, level: `${p.is} of ${many(p.of, 'level')}` })[p.k];

export function roadPage(u) {
  const { icon, chip, tag, esc, toast } = u; let part = '', seen = { g: null, p: 0 }, loaded = '', guested = false; // the open line of the open rule, the peril the list shows, the visit in which a route was loaded
  const zone = (z, p) => `${ZONES[z].name}${S.perilOpen(u.g) > 1 ? `, Peril ${p}` : ''}`, routeName = id => { const r = u.routes().find(x => x.id === id); return r ? esc(r.name) : ''; }, others = () => u.routes().filter(x => x.id !== u.routeAt());
  const missing = r => { const l = Road.missing(r); return r.a === 'load' && r.to && !others().some(x => x.id === r.to) ? [...l, 'a route'] : l; };
  const title = r => r.a === 'zones' && r.list.length && r.list.length < 3 ? `Clear ${listed(r.list.map(z => ZONES[z].name))}` : r.a === 'load' && routeName(r.to) ? `Use the route ${routeName(r.to)}` : Road.DO[r.a]?.t || 'New rule';
  const BASE = { me: 'my level', avg: "the party's average level", low: "the party's lowest level" };
  const deed = r => r.a === 'push' ? 'Go to the next zone I have not cleared' : r.a === 'near' ? `${r.by === 'fix' ? `Zones of level ${r.from} to ${r.to}` : `Zones from ${many(r.under, 'level')} below to ${r.over} above ${BASE[r.by]}`}${r.boss ? '' : ', without bosses'}` : r.a === 'zones' ? r.list.length ? `${listed(r.list.length > 4 ? [...r.list.slice(0, 3).map(z => ZONES[z].name), `${r.list.length - 3} more`] : r.list.map(z => ZONES[z].name))}, ${r.p ? `Peril ${r.p}` : 'the peril my hero has come to'}` : 'Choose zones' : r.a === 'load' ? routeName(r.to) ? `Change to ${routeName(r.to)}` : 'Choose a route' : 'Choose what to do';
  const away = g => S.inRift(g) ? 'the Rift' : S.inTrial(g) ? 'a trial' : S.inChart(g) ? 'a zone map' : '';
  const numOf = id => u.g.road.rules.findIndex(r => r.id === id) + 1, ruleOf = id => u.g.road.rules.find(r => r.id === id), called = id => ruleOf(id) ? `rule ${numOf(id)}, ${lower(title(ruleOf(id)))}` : 'pushing to new zones', lower = t => t.charAt(0).toLowerCase() + t.slice(1);
  // What comes once this rule has ended, tried out on a copy.
  function after(r) { const n = { ...u.g, ev: null, road: twin(u.g.road) }; Object.assign(n.road, { rest: [...n.road.rest, r.id], at: '', lap: [], n: null }); delete n.road.load; Road.turn(n); const id = n.road.load ? n.road.rules.find(x => x.a === 'load' && x.to === n.road.load)?.id : n.road.at; return id === r.id ? 'this rule starts again' : `${ruleOf(id) && numOf(id) < numOf(r.id) ? 'back to ' : ''}${called(id)}`; }

  // ---------- the box on top ----------
  function now() {
    const g = u.g, R = g.road, r = Road.inUse(g), p = Road.progress(g, r), t = R.go, here = { z: g.zone, p: g.peril }, off = away(g), there = Road.same(here, t), verb = !r || r.a === 'push' ? 'pushing to' : 'clearing', left = p && Math.max(0, p.of - p.is), next = r && r.u !== 'never' ? after(r) : '', then = next === 'this rule starts again' ? next : next && `it is ${next}`;
    const say = !r ? 'No rule fits right now, so your hero pushes to new zones.' : !p ? 'This rule has no ending, so it keeps going.' : { lost: `After ${many(left, 'more defeat')} in a row ${r.a === 'push' ? 'here' : 'on one zone'}, ${then}.`, round: `${many(left, 'zone')} left in this round. Then ${then}.`, wins: `${many(left, 'more zone')} to clear. Then ${then}.`, mins: `${many(left, 'more minute')}. Then ${then}.`, level: `${many(left, 'more level')} to gain. Then ${then}.` }[p.k];
    return `<section class="roadnow"><strong>Now: ${off ? `in ${off}` : there ? `${verb} ${zone(t.z, t.p)}` : `at ${zone(g.zone, g.peril)}`}</strong><span>${off ? `Your rules go on after it, with ${zone(t.z, t.p)}.` : there ? say : `One visit. Next comes ${verb} ${zone(t.z, t.p)}.`}</span></section>`;
  }

  // ---------- one card ----------
  const pick = (d, v, on, name, about = '', off) => `<button data-do="${d}" data-v="${v}" aria-pressed="${on}" ${off ? 'disabled' : ''}><span>${name}${about ? `<br><span class="soft small">${about}</span>` : ''}</span></button>`;
  const num = (i, k, label, v, [lo, hi], unit = '') => `<div class="rnum"><span>${label}</span><button class="btn" data-do="roadnum" data-v="${i},${k},-1" aria-label="${label}: less" ${v <= lo ? 'disabled' : ''}>−</button><input type="number" inputmode="numeric" min="${lo}" max="${hi}" value="${v}" data-road="${i},${k}" aria-label="${label}"><button class="btn" data-do="roadnum" data-v="${i},${k},1" aria-label="${label}: more" ${v >= hi ? 'disabled' : ''}>+</button>${unit ? `<i>${unit}</i>` : ''}</div>`;
  function whenEdit(r, i) {
    const l = [r, ...(r.more || [])], true1 = Road.check(u.g, r), alone = l.length === 1;
    return `${l.map((c, k) => { const d = Road.WHEN[c.c]; return `${k ? `<div class="signs two joins" role="group" aria-label="How it joins the one before">${['and', 'or'].map(j => `<button data-do="roadjoin" data-v="${i},${k},${j}" aria-pressed="${c.j === j}">${j}</button>`).join('')}</div>` : ''}<div class="group rwhen">
      <div class="rhead"><select data-road="${i},c${k}" aria-label="Condition ${k + 1}">${c.c ? '' : '<option value="">Choose a condition</option>'}${Object.entries(Road.WHEN).filter(([w]) => w !== 'always' || alone || c.c === w).map(([w, x]) => `<option value="${w}" ${c.c === w ? 'selected' : ''}>${x.t}</option>`).join('')}</select>${c.c && c.c !== 'always' ? `<q class="${true1[k] ? 'yes' : ''}">${true1[k] ? 'True now' : 'Not now'}</q>` : ''}</div>
      ${d?.n ? `<div class="signs" role="group" aria-label="Compare">${Road.SIGNS.map(s => `<button data-do="roadsign" data-v="${i},${k},${esc(s)}" aria-pressed="${c.op === s}" aria-label="${first(SAID[s])}" title="${first(SAID[s])}">${SIGNS[s]}</button>`).join('')}</div>${num(i, `n${k}`, d.n[4] ? first(d.n[4]) : 'Number', c.n, d.n)}` : c.c && c.c !== 'always' ? `<div class="signs two" role="group" aria-label="Is or is not"><button data-do="roadnot" data-v="${i},${k}," aria-pressed="${!c.not}">Is</button><button data-do="roadnot" data-v="${i},${k},1" aria-pressed="${!!c.not}">Is not</button></div>` : ''}
      ${alone ? '' : `<button class="link" data-do="roadcut" data-v="${i},${k}">Remove this condition</button>`}</div>`; }).join('')}
      ${alone && (!r.c || r.c === 'always') ? '' : l.length < Road.MOST.joined ? `<div class="btns"><button class="add" data-do="roadadd" data-v="${i},and">and</button><button class="add" data-do="roadadd" data-v="${i},or">or when</button></div>` : `<p class="soft small">A rule holds up to ${Road.MOST.joined} conditions.</p>`}${l.length > 2 ? '<p class="soft small">Conditions joined by “and” belong together. “Or” starts another group.</p>' : ''}`;
  }
  const ABOUT = { push: 'The next zone you have not cleared, one peril after the other', near: 'Cleared zones whose monsters are close to a level', zones: 'The zones you pick, one after the other', load: 'Changes to one of your other rulesets' };
  function round(r) { // the zones this rule would go round now
    const g = u.g, l = Road.stops(g, r), [lo, hi] = r.a === 'near' ? Road.spanOf(g, r) : [0, 1e9], fits = l.some(s => S.zoneLevel(s.z, s.p) >= lo && S.zoneLevel(s.z, s.p) <= hi), here = { z: g.zone, p: g.peril };
    return `<p>${r.a === 'near' ? `<strong>Now level ${lo} to ${hi}.</strong> ` : ''}${!l.length ? 'None of these zones can be reached yet.' : fits ? `One round is ${many(l.length, 'zone')}:` : 'You have cleared nothing in this range, so your hero takes the nearest:'}</p>${r.a === 'near' && r.by !== 'fix' && g.road.low ? `<p class="soft small">${many(g.road.low, 'level')} lower for now, because a whole round was lost. The next win ends that.</p>` : ''}<ol class="lvstops">${l.map(s => `<li ${Road.same(here, s) ? 'aria-current="true"' : ''}><span>${zone(s.z, s.p)}${Road.same(here, s) ? ' <span class="soft">here now</span>' : ''}</span>${tag(S.zoneLevel(s.z, s.p))}</li>`).join('')}</ol>${r.a === 'near' ? `<p class="soft small">Only zones you have cleared before, up to ${Road.MOST.lap} in a round.</p>` : ''}`;
  }
  function deedEdit(r, i) {
    const g = u.g, open = S.perilOpen(g), l = others(); return `<div class="pick one">${Object.entries(Road.DO).map(([k, d]) => pick('roaddo', `${i},${k}`, r.a === k, d.t, ABOUT[k])).join('')}</div>${r.a === 'near' ? `<div class="lvbox"><label for="rby${i}"><strong>Choose zones around</strong></label><select id="rby${i}" data-road="${i},by">${Object.entries(Road.BY).map(([k, n]) => `<option value="${k}" ${r.by === k ? 'selected' : ''}>${n}${k === 'fix' ? '' : ` (${Road.baseOf(g, k)})`}</option>`).join('')}</select>
      ${!g.road.with?.length && (r.by === 'avg' || r.by === 'low') ? '<p class="soft small">You play alone, so this is your own level.</p>' : ''}${r.by === 'fix' ? num(i, 'from', 'From level', r.from, [1, 9999]) + num(i, 'to', 'To level', r.to, [1, 9999]) : num(i, 'under', 'Levels below', r.under, [0, 50]) + num(i, 'over', 'Levels above', r.over, [0, 50])}
      <div class="row"><label for="rboss${i}"><strong>Include the bosses</strong></label><input class="sw" type="checkbox" id="rboss${i}" data-road="${i},boss" ${r.boss ? 'checked' : ''}></div>${round(r)}</div>`
    : r.a === 'zones' ? `<h4>Zones</h4><div class="chips">${ZONES.map((z, k) => k <= g.unlocked || r.list.includes(k) ? chip('roadzone', `${i},${k}`, r.list.includes(k), z.name) : '').join('')}</div>${g.unlocked < ZONES.length - 1 ? '<p class="soft small">More zones show here once you reach them.</p>' : ''}<h4>Peril</h4><div class="chips">${chip('roadperil', `${i},0`, !r.p, `The one my hero has come to (${Road.frontPeril(g)})`)}${chip('roadperil', `${i},${r.p || g.peril}`, !!r.p, 'A peril I choose')}</div>${r.p ? num(i, 'p', 'Peril', r.p, [1, Math.max(open, r.p)]) + (r.p > open ? `<p class="soft small">Peril ${r.p} is not open yet, so it uses Peril ${open}.</p>` : '') : ''}${r.list.length ? `<div class="lvbox">${round(r)}</div>` : ''}`
    : r.a === 'load' ? `<h4>Which route</h4>${l.length ? `<div class="chips">${l.map(x => chip('roadto', `${i},${x.id}`, r.to === x.id, esc(x.name))).join('')}</div><p class="soft small">That ruleset takes over, with its own rules. It needs a rule of its own to come back here.</p>` : '<p class="soft small">Make a second ruleset first: tap + Copy at the top of this page.</p>'}` : ''}`;
  }
  const ENDS = { lost: 'A win starts the count again', round: 'One round of the list below “Do”', wins: 'Won visits led by this rule', mins: 'Counted while your hero plays', level: 'At the highest level, one round counts instead', never: 'Rules below it only run while its condition does not hold' };
  const endEdit = (r, i) => `<div class="pick one">${Road.DO[r.a].ends.map(k => pick('roadend', `${i},${k}`, r.u === k, Road.ENDS[k].t, ENDS[k])).join('')}</div>${Road.ENDS[r.u].n ? num(i, 'un', first(Road.ENDS[r.u].n[4]), r.un, Road.ENDS[r.u].n) : ''}`;
  const brief = r => `${!r.c || r.c === 'always' ? '' : `When ${low1(whenText(r))}. `}${r.a === 'push' || !r.a ? '' : `${deed(r)}. `}${!r.a || r.a === 'load' ? '' : r.u === 'never' ? 'Keeps going.' : `Until ${low1(endText(r))}.`}`, low1 = t => t[0].toLowerCase() + t.slice(1);
  function card(r, i, last) {
    const g = u.g, R = g.road, todo = missing(r), on = R.at === r.id, rests = !on && R.rest.includes(r.id), fits = !todo.length && Road.applies(g, r), p = on && Road.progress(g, r), open = u.open === i, state = todo.length ? 'Unfinished' : on ? 'Running' : rests ? 'Resting' : 'Waiting', stops = !todo.length && (r.a === 'near' || r.a === 'zones') ? Road.stops(g, r).length : 0;
    const line = (k, name, text, off) => { const was = open && part === k; return `<div class="rline"><span>${name}</span><button data-do="roadpart" data-v="${i},${k}" aria-expanded="${was}" class="${/^(C|c)hoose/.test(text) ? 'todo' : ''}" ${off ? 'disabled' : ''}>${text}</button></div>${was && !off ? `<div class="edit redit">${{ c: whenEdit, a: deedEdit, u: endEdit }[k](r, i)}</div>` : ''}`; };
    const count = todo.length ? `<span class="todo">Choose ${listed(todo)}</span>` : p ? goneText(r, p) : on ? 'Keeps going' : rests ? 'Until the list starts again' : !fits ? 'Its condition does not hold now' : r.a === 'load' ? 'Changes the ruleset when its turn comes' : stops ? `${many(stops, 'zone')} ${r.a === 'near' ? 'in range' : 'in a round'}` : r.a === 'push' ? `Next: ${(n => zone(n.z, n.p))(Road.next(g))}` : 'No zone can be reached yet';
    return `<article class="rule roadr ${on ? 'now' : ''} ${rests ? 'rests' : ''} ${todo.length ? 'part' : ''}" data-rule="${i}"><div class="sum"><button class="grab" data-grab="${i}" aria-label="Rule ${i + 1}. Drag, or press the up and down arrows, to move it"><b>${i + 1}</b>${icon('drag')}<i>Drag</i></button><span class="niche">${icon(FACE[r.a] || 'ask')}</span><button class="say" data-do="roadopen" data-v="${i}" aria-expanded="${open}"><strong>${title(r)}</strong><span class="state">${state}</span></button>${u.bin(i)}</div>
      ${open ? '' : `<div class="rbody brief"><p>${brief(r)}</p>${p ? `<div class="bar lore"><i style="--w:${Math.min(1, p.of ? p.is / p.of : 0).toFixed(3)}"></i></div>` : ''}<span>${count}</span></div>`}${open ? '' : '</article>'}`+(!open ? '' : `<div class="rbody">${line('c', 'When', whenText(r))}${line('a', 'Do', deed(r))}${r.a === 'load' ? '<div class="rline"><span>Until</span><p class="soft">It takes effect at once and has no ending</p></div>' : line('u', 'Until', r.a ? endText(r) : 'After you choose what to do', !r.a)}
      <div class="rfoot"><div>${p ? `<div class="bar lore"><i style="--w:${Math.min(1, p.of ? p.is / p.of : 0).toFixed(3)}"></i></div>` : ''}<span>${count}</span></div>${on || todo.length ? '' : `<button class="btn" data-do="roaduse" data-v="${i}" ${fits && (stops || r.a === 'push' || r.a === 'load') ? '' : 'disabled'} aria-label="Start rule ${i + 1} now">Start now</button>`}</div>
      ${open ? `<div class="tools edit"><button class="btn" data-do="move" data-v="${i},-1" ${i ? '' : 'disabled'}>Up</button><button class="btn" data-do="move" data-v="${i},1" ${i < last ? '' : 'disabled'}>Down</button><button class="btn" data-do="copy" data-v="${i}" ${last + 1 < Road.MOST.rules ? '' : 'disabled'}>Copy</button><button class="btn" data-do="drop" data-v="${i}">Remove</button><button class="btn" data-do="sendrule" data-v="${i}">To another ruleset</button></div>` : ''}</div></article>`);
  }
  const rules = () => { const l = u.g.road.rules; return `${now()}<div id="list" class="roadlist">${l.map((r, i) => card(r, i, l.length - 1)).join('')}</div>${l.length ? '' : '<p class="soft">No rules yet, so your hero pushes to new zones.</p>'}
    <div class="btns"><button class="btn go" data-do="roadnew" ${l.length < Road.MOST.rules ? '' : 'disabled'}>Add a rule</button><button class="btn" data-do="undo" ${u.undos ? '' : 'disabled'}>Undo</button><button class="btn" data-do="roadusual">Restore default</button></div><p class="soft small">${l.length} of ${Road.MOST.rules} rules</p>`; };

  // ---------- the zones ----------
  const shown = () => { const g = u.g, top = S.perilOpen(g); if (seen.g !== g || seen.p > top) seen = { g, p: 0 }; return seen.p || g.peril; };
  function perils(guest) {
    const g = u.g, open = S.perilOpen(g), p = guest ? g.peril : shown(), from = Math.max(1, Math.min(p, open) - 1), rows = guest ? [p] : [from, from + 1, from + 2].filter(n => n <= open + 1), far = guest ? [] : [...new Set([1, p - 10, p + 10, g.peril, open])].filter(n => n >= 1 && n <= open && !rows.includes(n)).sort((a, b) => a - b);
    return `<div class="perils" style="--n:1">${rows.map(n => `<button data-do="roadseen" data-v="${n}" aria-pressed="${n === p}" ${guest || n > open ? 'disabled' : ''}><b>Peril ${n}${n > open ? ' <small>closed</small>' : n === g.peril && !guest ? ' <small>here now</small>' : ''}</b><span>${u.levelsAt(n)}</span></button>`).join('')}</div>${far.length ? `<div class="chips">${far.map(n => chip('roadseen', n, false, `Peril ${n}${n === open ? ', your highest' : n === g.peril ? ', here now' : ''}`)).join('')}</div>` : ''}`;
  }
  function zones(guest) {
    const g = u.g, p = guest ? g.peril : shown(); return `<div class="stops">${ZONES.map((z, i) => { const o = guest ? i <= g.unlocked : S.canReach(g, i, p), gone = guest ? '' : waitSay(g, i), w = guest ? S.zoneWorth(g, i) : stopWorth(g, { z: i, p }), here = i === g.zone && p === g.peril, th = u.theme(z); return `<div class="stop ${o ? '' : 'off'} ${here ? 'here' : ''}" style="--t1:${th[0]};--t2:${th[1]}"><span class="niche">${icon(th[2])}</span><${guest ? `label for="z${i}"` : 'div'}><strong>${z.name}</strong> ${tag(S.zoneLevel(i, p))}${here ? ' <span class="soft">here now</span>' : ''}<br><span class="soft small">${!o ? i <= g.unlocked ? 'Clear the zone before it at this peril first' : 'Not reached yet' : gone ? gone : w ? `${u.clock(w.secs)} a visit, ${w.goldHour} gold an hour${w.lost ? `, lost ${w.lost} of ${w.visits}` : ''}` : guest || p === g.peril ? z.boss ? 'Boss. No visits that count yet' : 'No visits that count yet' : 'No visits at this peril yet'}</span>${u.onStop(i)}</${guest ? 'label' : 'div'}>${guest ? `<input class="sw" type="checkbox" id="z${i}" data-zone="${i}" ${u.picks().includes(i) ? 'checked' : ''} ${o ? '' : 'disabled'} aria-label="Suggest ${z.name}">` : ''}<p class="ways"><span>${icon('move')}${z.links.map(l => l.to < 0 ? 'Village' : `${ZONES[l.to].name}${S.gateOpen(g, l, p) ? '' : ' (closed)'}`).join(', ')}</span>${!here && o && !gone && !guest && !u.inRoom() ? `<button class="link" data-do="travel" data-v="${i},${p}" aria-label="Travel to ${z.name}">Travel here</button>` : ''}</p>${o && !guest ? u.goal(i) : ''}${guest ? '' : asideLine(g, i, p)}</div>`; }).join('')}</div>`;
  }
  function page() {
    const g = u.g, guest = u.guest(), facts = u.perilFacts(); if (guest || !g.road) return `${u.routes1()}<h3>Difficulty${askq('Difficulty', facts)}</h3>${perils(true)}<p class="soft small">The host chooses the peril.</p>${zones(true)}`;
    return `${u.routes1()}${about('world', 'Your hero reads the list from the top. When a rule ends, it rests and the next one takes over. After the last rule, the list starts again.')}${u.bar()}${rules()}`;
  }
  function zonesPage() {
    const g = u.g, guest = u.guest(), facts = u.perilFacts(); if (guest || !g.road) return page();
    return `${about('zones', `<p>Look around or travel. A trip is one visit, then your route rules go on.</p>${facts}`)}${perils(false)}${zones(false)}${u.careful()}${watchPanel(g)}<h3 id="onway">On the way</h3>${u.detour()}`;
  }

  // ---------- at work ----------
  // Tells the rules what only the screens know.
  const facts = () => ({ with: u.levels(), known: others().map(x => x.id) });
  function tell() { const g = u.g; if (!g.road) return; Object.assign(g.road, facts()); if (guested && !g.guest) Road.turn(g); guested = !!g.guest; }
  // Gives the hero these rules. A guest keeps following the host, its own rules wait.
  function start(rules) { const g = u.g, was = g.guest && { policy: g.policy, route: g.route, stops: g.stops }; g.road = { ...g.road, ...facts() }; Road.start(g, rules); if (was) Object.assign(g, was); }
  // Goes to the zone of the rules at once instead of after this visit.
  function go() { const g = u.g, t = g.road.go; if (t && !g.guest && !g.mates && !away(g) && !Road.same(t, { z: g.zone, p: g.peril })) S.visit(g, t.z, t.p); }
  // A rule may ask for another saved route. That happens as a zone starts, once at a time, and two routes that call each other still let the hero fight in between.
  function change() {
    const g = u.g, id = g.road?.load; if (!id || g.guest) return; delete g.road.load; const to = others().find(x => x.id === id); if (!to) { Road.turn(g); return; }
    const visit = `${g.hero.cls},${g.runs},${g.deaths}`, again = visit === loaded; loaded = visit; u.use(id); log(`Your route is now <strong>${esc(to.name)}</strong>`); if (again || away(g) || g.manual || Road.same(g.road.go, { z: g.zone, p: g.peril })) return; Road.go(g); g.run = null;
  }
  const lines = []; function log(text, loud = true) { lines.unshift({ at: Date.now(), text }); lines.length = Math.min(lines.length, 6); if (loud) toast(text, 'tap', 'toturns'); }
  function happened(e) {
    const g = u.g; if (e.k === 'zone') change(); if ((e.k !== 'road' && e.k !== 'roadrest') || !g.road) return; const next = g.road.load ? `changing to ${routeName(g.road.load) || 'another route'}` : e.to ? lower(title(ruleOf(e.to) || {})) : 'pushing to new zones'; if (e.to === (e.id ?? e.from)) return;
    const r = ruleOf(e.id), un = r?.un, at = g.lastRun?.z, why = r && { lost: `${many(un, 'defeat')}${ZONES[at] ? ` at ${ZONES[at].name}` : ''}`, round: 'Each zone is cleared once', wins: `${many(un, 'zone')} cleared`, mins: `${many(un, 'minute')} are over`, level: `${many(un, 'level')} gained` }[e.why]; log(`${why ? `${why}. ` : ''}Next: ${next}`, e.k === 'roadrest' || !u.seen()); /* on the page itself the box on top says it */
  }
  // Under the name of the zone: how far the running rule is.
  function gone() { const g = u.g, r = Road.on(g) && !g.manual && Road.inUse(g), p = r && Road.progress(g, r); return p && (p.is || p.k !== 'lost') ? `<span class="far run-${p.k === 'lost' ? 'loss' : 'win'}">${goneText(r, p)}</span>` : ''; }
  // Puts one rule for these zones on top, as "Farm there" on other pages does.
  function farm(list, p) { u.mark(); Road.farm(u.g, list, p); }
  function set(i, k, v) {
    u.change(() => {
      const l = u.g.road.rules, r = l[i], c = k => k ? r.more[k - 1] : r; if (/^c\d$/.test(k)) Road.setWhen(c(+k[1]), v); else if (/^n\d$/.test(k)) c(+k[1]).n = v; else r[k] = v;
      l[i] = Road.tidyRule(r, true) || r;
    }, true);
  }
  const span = (r, k) => /^n\d$/.test(k) ? Road.WHEN[(+k[1] ? r.more[k[1] - 1] : r).c].n : k === 'un' ? Road.ENDS[r.u].n : k === 'p' ? [1, S.perilOpen(u.g), 1] : k === 'from' || k === 'to' ? [1, 9999, 1] : [0, 50, 1], at = v => { const [i, ...o] = v.split(','); return [+i, ...o]; }, rule = i => u.g.road.rules[i];
  const edit = (i, fn) => u.change(() => fn(rule(i)));
  return { page, zones: zonesPage, title, said: r => ({ title: title(r), say: `When: ${whenText(r)}. Do: ${deed(r)}.${r.a === 'load' ? '' : ` Until: ${endText(r)}.`}` }), happened, tell, start, go, gone, farm, set, news: from => lines.filter(l => l.at >= from), missing, reset() { part = ''; seen = { g: null, p: 0 }; lines.length = 0; loaded = ''; },
    // What the page shows, so it is drawn again only when that changed.
    get key() { const g = u.g, R = g.road; if (!R) return ''; const r = Road.inUse(g), o = R.rules[u.open]; return JSON.stringify([R.rules, R.rest, R.at, R.go, R.lap, R.low, R.with, R.known, R.n?.lost, Road.progress(g, r), part, seen.p, away(g), R.rules.map(x => Road.applies(g, x)), o && Road.check(g, o)]); },
    // A field of the page was changed.
    typed(t) { const [i, k] = at(t.dataset.road), n = Math.round(+t.value); if (!rule(i)) return; if (t.type === 'checkbox') return set(i, k, t.checked); if (t.type !== 'number') { if (k === 'c0' && t.value === 'always' && !rule(i).a) part = 'a'; return set(i, k, t.value); } if (t.value !== '' && Number.isFinite(n)) set(i, k, Math.max(+t.min, Math.min(+t.max, n))); },
    DO: {
      roadopen: v => { u.open = u.open === +v ? -1 : +v; part = ''; }, roadpart: v => { const [i, k] = at(v); if (u.open === i && part === k) { part = ''; return; } u.open = i; part = k; }, roadseen: v => { seen = { g: u.g, p: +v }; },
      roadnew: () => { u.change(() => { u.g.road.rules.push({ id: `n${Date.now().toString(36)}`, c: '', a: '' }); }); u.open = u.g.road.rules.length - 1; part = 'c'; u.see(u.open); },
      roadusual: () => { u.change(() => { u.g.road.rules = Road.usual(); u.g.road.rest = []; u.g.road.at = ''; }); u.open = -1; toast('The default rules are back. Undo is below the list'); },
      roaduse: v => { Road.use(u.g, rule(+v).id); if (u.g.road.load) change(); go(); },
      roaddo: v => { const [i, a] = at(v); if (rule(i).a !== a) edit(i, r => Road.setDo(r, a)); }, roadend: v => { const [i, k] = at(v); edit(i, r => Road.setEnd(r, k)); }, roadto: v => { const [i, id] = at(v); edit(i, r => { r.to = id; }); },
      roadzone: v => { const [i, z] = at(v); edit(i, r => { r.list = r.list.includes(+z) ? r.list.filter(x => x !== +z) : [...r.list, +z].sort((a, b) => a - b); }); }, roadperil: v => { const [i, p] = at(v); edit(i, r => { r.p = +p; }); },
      roadnum: v => { const [i, k, d] = at(v), r = rule(i), [lo, hi, st] = span(r, k), was = /^n\d$/.test(k) ? (+k[1] ? r.more[k[1] - 1] : r).n : r[k]; set(i, k, Math.max(lo, Math.min(hi, was + st * d))); },
      roadsign: v => { const [i, k, s] = at(v); edit(i, r => { (+k ? r.more[k - 1] : r).op = s; }); }, roadnot: v => { const [i, k, on] = at(v); edit(i, r => { const c = +k ? r.more[k - 1] : r; if (on) c.not = true; else delete c.not; }); }, roadjoin: v => { const [i, k, j] = at(v); edit(i, r => { r.more[k - 1].j = j; }); },
      roadadd: v => { const [i, j] = at(v); edit(i, r => { (r.more ||= []).push({ j, c: '' }); }); }, roadcut: v => { const [i, k] = at(v); edit(i, r => { const l = [r, ...r.more].filter((_, n) => n !== +k), { c, n, op, not } = l[0]; Object.assign(r, { c, n, op, not }); r.more = l.slice(1); for (const k of ['n', 'op', 'not']) if (r[k] === undefined) delete r[k]; if (!r.more.length) delete r.more; }); },
    } };
}
