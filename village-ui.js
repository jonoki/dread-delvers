// The Village page of the town: what stands there, what the next level costs, and the page of each building.
// ui.js makes one of these with what it shares, asks it for its page, and passes events and buttons on. The rules are in village.js.
import { counted } from './words.js';
import * as S from './sim.js'; import { STATS, SLOTS, ZONES, WEAPON_TEXT, HERO_TEXT as HEROES_TEXT } from './content.js'; import { prop } from './sprites.js';
import { HOME, BUILDINGS, LEVELS, MATS, MAT_TEXT, HOME_TEXT, LAMPS, TEMPER, MARKET, RANKS, TRIPS, TRIP_TEXT, tripsOn } from './home.js';
const LAMP = { ember: ['Ember lamp', n => `${n}% more damage`, 'brand'], salt: ['Salt lamp', n => `${n}% less damage taken`, 'defence'], magpie: ['Magpie lamp', n => `${n}% magic find`, 'find'], post: ['Road lamp', n => `Move, attack and cast ${n}% faster`, 'move'], candle: ['Study lamp', n => `${n}% more experience`, 'learn'] };
const num = n => Math.round(n).toLocaleString('en'), kindName = k => WEAPON_TEXT[k]?.[0] || SLOTS[k], and = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0] || '';

export function villageScreens(u) {
  const { icon, chip, toast, esc, nicheOf, traits, clock } = u; let at = '', work = 0, held = null, of = '', plan = { cls: '', kind: 'wood', hours: 4, again: false }, looked = 0;
  const img = (k, cls = '') => { const p = prop(k); return p ? `<img class="vpic ${cls}" src="${p.img.src}" alt="">` : ''; }, face = k => `<span class="niche vface">${img(k)}</span>`;
  const pips = l => `<span class="vpips" role="img" aria-label="Level ${l} of ${LEVELS.length}">${LEVELS.map((_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</span>`;
  const button = (d, v, t, go, off) => `<button class="btn ${go ? 'go' : ''}" data-do="${d}" data-v="${v}" ${off ? 'disabled' : ''}>${t}</button>`;
  const flip = (id, title, about, on, d) => `<div class="row"><label for="${id}"><strong>${title}</strong><br><span class="soft">${about}</span></label><input class="sw" type="checkbox" id="${id}" data-village="${d}" ${on ? 'checked' : ''}></div>`;
  const price = (mat, n, have) => `<span class="${have < n ? 'down' : ''}">${img(MAT_TEXT[mat][1])}${num(Math.min(have, n))}/${num(n)} ${MAT_TEXT[mat][0].toLowerCase()}</span>`;
  const short = l => [l.gold ? `${num(l.gold)} gold` : '', ...Object.entries(l.mats).map(([k, n]) => `${n} ${MAT_TEXT[k][0].toLowerCase()}`)].filter(Boolean);
  function cost(id) { const g = u.g, c = S.costOf(g, id), v = S.villageOf(g); return `<p class="vcost"><span class="${g.gold < c.gold ? 'down' : ''}">${icon('gold')}${num(c.gold)} gold</span>${Object.entries(c.mats).map(([k, n]) => price(k, n, v.mats[k] || 0)).join('')}</p>`; }
  // The next level of a building, with what it brings and costs.
  function next(id, card) {
    const g = u.g, l = S.levelOf(g, id), t = HOME_TEXT[id], lack = S.lacks(g, id); if (l >= LEVELS.length) return card ? '<p class="up">Fully rebuilt</p>' : '';
    return `${card ? '' : `<h3>Level ${l + 1}</h3>`}<p>${t.brings[l]}.</p>${cost(id)}<div class="btns">${button('vbuild', id, l ? `Raise to level ${l + 1}` : 'Rebuild', true, lack || !u.inTown())}${card && l ? button('vgo', id, 'Go in') : ''}</div>${lack ? `<p class="soft small">Still missing: ${and(short(lack))}.</p>` : u.inTown() ? '' : '<p class="soft small">Your hero has to be in town.</p>'}`;
  }
  function overview() {
    const g = u.g, v = S.villageOf(g), l = S.buildings();
    return `<p class="soft">${l.some(id => S.levelOf(g, id) < LEVELS.length) ? `${l.some(id => S.levelOf(g, id)) ? 'Part of' : 'Most of'} the village still lies in ruins behind the portal. Clear zones for materials, then rebuild it.` : 'The village stands again.'} All your heroes share it.</p>
    <div class="vmats">${Object.keys(MATS).map(k => `<div>${img(MAT_TEXT[k][1])}<b>${num(v.mats[k] || 0)}</b><strong>${MAT_TEXT[k][0]}</strong><span class="soft small">${and(MATS[k].from.map(t => ZONES.findIndex(z => z.theme === t)).filter(z => z >= 0).map(z => z <= g.unlocked ? ZONES[z].name : 'a place not reached yet').filter((x, i, a) => a.indexOf(x) === i))}</span></div>`).join('')}</div>
    <p class="soft small">A cleared zone brings ${S.haulOf(0, g.peril)} at Peril ${g.peril}${g.peril > 4 ? '' : ', and one more with each peril'}.</p>
    ${l.map(id => { const t = HOME_TEXT[id], n = S.levelOf(g, id); return `<article class="vcard ${n ? '' : 'ruin'}">${face(n ? t.pic : BUILDINGS[id].show[0][0][0])}<div><h3>${t.name}</h3>${pips(n)}</div>${next(id, true)}${n >= LEVELS.length ? `<div class="btns">${button('vgo', id, 'Go in')}</div>` : ''}</article>`; }).join('')}`;
  }
  // ---------- the buildings ----------
  function market() {
    const g = u.g, p = S.restockPrice(g), can = S.canOrder(g), kinds = S.wants(g), off = !u.inTown() || g.gold < p;
    return `<section class="opt"><h4>New goods now</h4><p class="soft">Replaces everything on Odo Pell's shelves. More of it is rare than usual, but never unique. The price doubles each time, until his own new goods arrive in about ${counted(Math.max(1, Math.ceil(((g.shop?.until || g.tick) - g.tick) / 1200)), 'minute')} of play.</p>
      ${can ? `<label for="vorder"><strong>Half of it should be</strong></label><select id="vorder" data-village="order"><option value="">Anything</option>${kinds.map(k => `<option value="${k}" ${of === k ? 'selected' : ''}>${kindName(k)}</option>`).join('')}</select>` : ''}
      <div class="btns">${button('vstock', '', `Bring them in for ${num(p)} gold`, true, off)}${button('page', 'merchant', 'See the shop')}</div>${g.gold < p ? `<p class="soft small">You need ${num(p - g.gold)} more gold.</p>` : ''}</section>
      ${S.shelves(g) ? `<p class="soft">The merchant offers ${counted(S.shelves(g), 'more item')}.</p>` : ''}`;
  }
  function smithy() {
    const g = u.g, a = S.anvil(g), list = S.temperable(g), v = S.villageOf(g); if (a) work = a.it.id; const it = list.find(i => i.id === work), full = S.levelOf(g, 'smithy');
    const pick = `<p class="soft">Tempering rolls the numbers of an item again, each within its own range. You see the result first and can keep the old numbers. Each time makes the next one for that item dearer.</p><p class="vcost"><span>${icon('gold')}${num(g.gold)} gold</span><span>${img(MAT_TEXT.iron[1])}${num(v.mats.iron || 0)} iron</span></p><h3>Worn and in your bag</h3>${list.length ? `<div class="grid">${list.map(i => `<div class="cell">${nicheOf(i, `data-do="vwork" data-v="${i.id}"`, i.id === work)}<span class="who">${i.gr}%</span></div>`).join('')}</div>` : `<p class="soft">Nothing here can be tempered. It takes a revealed magic or rare item${full >= TEMPER.unique ? ', or a unique' : ''}.</p>`}`;
    if (!it) return pick;
    const can = S.moving(it), keep = full >= TEMPER.holdAt && can.length > 1 && can.some(l => l.k === held) ? held : null, c = S.temperCost(it, keep), off = !u.inTown() || g.gold < c.gold || (v.mats.iron || 0) < c.iron, fresh = a && { ...it, st: a.st, gr: a.gr };
    const line = l => { const n = fresh?.st[l.k], d = fresh ? n - l.v : 0, good = d * (u.worse.includes(l.k) ? -1 : 1), part = x => 100 * (x - l.lo) / (l.hi - l.lo); return `<li><span>${STATS[l.k](l.v)}</span>${fresh ? `<b class="${good > 0 ? 'up' : good < 0 ? 'down' : 'soft'}">${n}</b>` : full >= TEMPER.holdAt && can.length > 1 ? `<button class="link" data-do="vhold" data-v="${l.k}" aria-pressed="${keep === l.k}">${keep === l.k ? 'Held' : 'Hold'}</button>` : '<b></b>'}<span class="roll"><small>${l.lo}</small><i><u style="width:${part(fresh ? n : l.v)}%"></u></i><small>${l.hi}</small></span></li>`; };
    return `<section class="opt"><div class="gbitem">${nicheOf(it, 'data-do="none" tabindex="-1"')}<div><p class="name r${it.word ? 'w' : it.rar}">${esc(it.name)}</p><p class="soft">Item level ${it.il}, ${u.worn(it) ? 'worn' : 'in your bag'}</p></div></div>
      <p class="rollq"><strong>Roll quality ${it.gr}%${fresh ? ` now, <span class="${a.gr > it.gr ? 'up' : a.gr < it.gr ? 'down' : ''}">${a.gr}%</span> with the new numbers` : ''}</strong></p><ul class="vrolls">${can.map(line).join('')}</ul>
      ${fresh ? `<div class="btns">${button('vtake', 1, 'Take the new numbers', true)}${button('vtake', '', 'Keep the old ones')}</div>` : ''}
      <div class="btns">${button('vtemper', it.id, `${fresh ? 'Keep the old and try again' : 'Temper'}, ${num(c.gold)} gold and ${c.iron} iron`, !fresh, off)}</div>${off ? `<p class="soft small">${!u.inTown() ? 'Your hero has to be in town.' : `Still missing: ${and(short({ gold: Math.max(0, c.gold - g.gold), mats: c.iron > (v.mats.iron || 0) ? { iron: c.iron - (v.mats.iron || 0) } : {} }))}.`}</p>` : ''}</section>${pick}`;
  }
  function chapel() {
    const g = u.g, l = S.lamps(g), p = S.lampPrice(g);
    return `<p class="soft">A lamp blesses all your heroes for ${l.mins} minutes of fighting. It burns only while the hero you play is out of town, and keeps burning when you change heroes. ${l.places > 1 ? 'Two can burn at once.' : 'One burns at a time, and a new one takes its place.'} Shrines you find add to it.</p>
    <div class="vlamps">${Object.entries(LAMPS.kinds).map(([k, x]) => { const [n, t, i] = LAMP[k], on = l.on.find(o => o.id === k), open = S.lampOpen(g, k); return `<article class="${on ? 'on' : ''}"><span class="niche">${icon(i)}</span><div><h4>${n}</h4><span class="soft">${t(x.n)}</span>${on ? `<br><span class="up">Burning, ${counted(Math.max(1, Math.ceil(on.t / 1200)), 'minute')} left</span>` : ''}</div>${open ? button('vlamp', k, on ? `Refill for ${num(p)} gold` : `Light for ${num(p)} gold`, !on, !u.inTown() || g.gold < p) : `<span class="soft">From chapel level ${x.at}</span>`}</article>`; }).join('')}</div>
    ${flip('vauto', 'Light them again by itself', 'When your hero comes to town by its rules and a lamp is nearly out', l.auto, 'auto')}
    ${l.auto ? `<p><strong>Only while this much gold is left</strong></p><div class="chips">${LAMPS.keep.map(n => chip('vkeep', n, l.keep === n, num(n))).join('')}</div>` : ''}`;
  }
  function hall() {
    const g = u.g, all = S.trophies(g), l = all.filter(t => t.wins > 0), left = all.length - l.length, n = S.hooks(g), up = l.filter(t => t.up).length;
    return `<p class="soft">Each enemy with a name leaves a trophy. What hangs here helps all your heroes. You can change it for free whenever you are in town.</p><p><strong>${up} of ${n} hung</strong></p>
    ${l.map(t => `<div class="vtrophy ${t.up ? 'on' : ''}"><div><strong>${esc(t.name)}</strong><br><span>${STATS[t.k](t.v)}</span><br><span class="soft small">Beaten ${t.wins} time${t.wins === 1 ? '' : 's'}${t.next ? `. At ${t.next} it gives ${RANKS[t.rank + 1].times} times what it gave at first` : '. As strong as it gets'}</span></div>${button('vhang', t.id, t.up ? 'Take down' : 'Hang', !t.up, !u.inTown() || (!t.up && up >= n))}</div>`).join('')}
    ${left ? `<p class="soft">${left} more ${left === 1 ? 'enemy' : 'enemies'} with a name you have not beaten yet.</p>` : ''}`;
  }
  // ---------- expeditions ----------
  const nameOf = k => HEROES_TEXT[k]?.name || 'Your hero', timeLeft = ms => { const m = Math.max(1, Math.ceil(ms / 6e4)); return m < 60 ? `${m} minute${m === 1 ? '' : 's'}` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; };
  const load = (mat, n) => `${num(n)} ${MAT_TEXT[mat][0].toLowerCase()}`, hoursOf = k => TRIPS.kinds[k].hours || Object.keys(TRIPS.hours).map(Number);
  function wayhouse() {
    const g = u.g, now = Date.now(), out = S.trips(g), wait = u.waiting(), free = wait.filter(w => !out.some(t => t.cls === w.cls)), places = S.tripPlaces(g), rep = S.canRepeat(g);
    const road = out.map(t => { const { part, left } = S.tripAt(t, now), k = TRIPS.kinds[t.kind], has = Math.floor(t.n * part); return `<article class="vtrip"><span class="niche">${icon(u.face(t.cls))}</span><div><h4>${nameOf(t.cls)}</h4><p>${TRIP_TEXT[t.kind][0]}. Back in ${timeLeft(left)} with ${load(k.mat, t.n)}.</p><div class="vroad"><i style="width:${100 * part}%"></i></div>
      ${rep ? flip(`vagain-${t.cls}`, 'Go again by itself', 'For a day at most, until you look in', !!t.again, `again-${t.cls}`) : ''}<div class="btns">${button('vrecall', t.cls, `Call back now${has ? ` with ${load(k.mat, has)}` : ', with nothing'}`)}</div></div></article>`; }).join('');
    let form = ''; if (out.length >= places) form = `<p class="soft">${places > 1 ? 'Both places are taken.' : 'One hero can be out at a time.'}</p>`;
    else if (!wait.length) form = `<section class="opt"><h4>Nobody is waiting</h4><p>Only heroes you are not playing can go. Start a second one, then change back whenever you like.</p><div class="btns">${button('heroes', '', 'Choose a hero', true)}</div></section>`;
    else if (free.length) {
      if (!free.some(w => w.cls === plan.cls)) plan.cls = free[0].cls; if (!S.tripOpen(g, plan.kind)) plan.kind = 'wood'; if (!hoursOf(plan.kind).includes(plan.hours)) plan.hours = hoursOf(plan.kind)[0]; const who = free.find(w => w.cls === plan.cls), k = TRIPS.kinds[plan.kind];
      form = `<section class="opt"><h4>Send somebody</h4><p><strong>Who</strong></p><div class="chips">${free.map(w => chip('vwho', w.cls, w.cls === plan.cls, `${nameOf(w.cls)}, level ${w.lvl}`)).join('')}</div>
        <p><strong>What for</strong></p><div class="chips">${Object.keys(TRIPS.kinds).filter(x => S.tripOpen(g, x)).map(x => chip('vkind', x, x === plan.kind, MAT_TEXT[TRIPS.kinds[x].mat][0])).join('')}</div><p class="soft small">${TRIP_TEXT[plan.kind][0]}.${k.good === plan.cls ? ` ${nameOf(plan.cls)} is good at this and brings a quarter more.` : ''}</p>
        <p><strong>How long</strong></p><div class="chips">${hoursOf(plan.kind).map(h => chip('vhours', h, h === plan.hours, `${h} hour${h > 1 ? 's' : ''}`)).join('')}</div>
        ${rep ? flip('vagain', 'Go again by itself', 'For a day at most, until you look in', plan.again, 'plan') : ''}<div class="btns">${button('vsend', '', `Send for ${load(k.mat, S.tripHaul(g, plan.cls, who.lvl, plan.kind, plan.hours))}`, true)}</div></section>`;
    }
    return `<p class="soft">Heroes who wait can fetch materials while you play, and also while the game is closed. The higher their level, the more they bring. Shorter trips bring more for each hour. If you play a hero who is out, they come back at once with what they have.</p>${road}${form}`;
  }
  const home = e => `<strong>${nameOf(e.cls)}</strong> brought ${load(e.mat, e.n)}`;
  // Brings in whoever is back. The hero in play may be the practice hero, so it goes by the real one.
  function land() { if (!tripsOn() || !S.trips(u.real).length) return []; looked = Date.now(); const l = S.landTrips(u.real, u.waiting(), looked); if (l.length) u.done(); return l; }
  const INSIDE = { market, smithy, chapel, hall, wayhouse };
  function page() {
    const g = u.g; if (!S.villageOpen(g)) return `<p class="soft">Most of the village lies in ruins.</p><div class="row"><div><strong>Nobody dares to rebuild yet</strong><br><span class="soft">Clear ${ZONES[0].name} first.</span></div></div>`;
    S.villageOf(g); if (at && !S.buildings().includes(at)) at = ''; const tabs = `<div class="chips vtabs">${chip('vgo', '', !at, 'All')}${S.buildings().map(k => chip('vgo', k, at === k, HOME_TEXT[k].name)).join('')}</div>`;
    if (!at) return `${u.gate()}${tabs}${overview()}`; const t = HOME_TEXT[at], l = S.levelOf(g, at);
    if (!l) return `${u.gate()}${tabs}<div class="folk vfolk">${face(BUILDINGS[at].show[0][0][0])}<div><h3>${t.name}</h3><p class="soft">In ruins</p></div></div>${next(at)}<h3>Later</h3><ul class="vsoon">${t.brings.slice(1).map((b, i) => `<li><b>Level ${i + 2}</b> ${b}</li>`).join('')}</ul>`;
    return `${u.gate()}${tabs}<div class="folk vfolk">${face(t.pic)}<div><h3>${t.folk}</h3>${pips(l)}<p class="soft">${t.job}</p><q>${t.say}</q></div></div>${INSIDE[at]()}${next(at)}`;
  }
  return {
    page, get key() { const g = u.g; return HOME.village ? JSON.stringify([at, work, held, of, { ...g.village, lamps: 0 }, tripsOn() && at === 'wayhouse' && [plan, Math.floor(Date.now() / 6e4), u.waiting()], g.anvil, g.village?.lamps && [g.village.lamps.on.map(l => [l.id, Math.ceil(l.t / 1200)]), g.village.lamps.want, g.village.lamps.auto, g.village.lamps.keep], g.shop?.paid]) : ''; },
    // How many buildings could be raised right now, for the mark on the Town button.
    get ready() { const g = u.g; return S.villageOpen(g) && g.village ? S.buildings().filter(k => S.canBuild(g, k)).length : 0; },
    enter: id => { if (!S.buildings().includes(id)) return false; at = id; return true; },
    happened(e) {
      if (e.k === 'haul' && e.first) toast(`You found ${MAT_TEXT[e.mat][0].toLowerCase()}. The village could be rebuilt with it`, 'tap', 'page', 'village');
      if (e.k === 'trophy') toast(`<strong>${esc(e.name)}</strong>: the trophy is worth more now`, 'tap', 'page', 'village');
    },
    tick() { if (Date.now() - looked > 1000) for (const e of land()) toast(`${home(e)}${e.again ? ' and went out again' : ''}`, 'tap', 'page', 'village'); },
    // For the summary after time away.
    news() { const l = land(); return l.length ? `<h3>Expeditions</h3><ul class="facts">${l.map(e => `<li><span>${home(e)}${e.times > 1 ? ` from ${e.times} trips` : ''}${e.rested ? ', then rested' : ''}</span></li>`).join('')}</ul>` : ''; },
    // The hero that is played now, if it was out.
    back() { const e = S.recallTrip(u.g, u.g.hero.cls, Date.now()); if (e) toast(`${nameOf(e.cls)} is back early${e.n ? ` with ${load(e.mat, e.n)}` : ''}`); },
    outside: (cls, hard) => { const t = !hard === !u.real.hard && S.tripOf(u.real, cls); return t ? `out for ${TRIP_TEXT[t.kind][1]}, back in ${timeLeft(S.tripAt(t, Date.now()).left)}` : ''; },
    // Switches and lists with data-village.
    change(k, el) { if (k === 'plan') plan.again = el.checked; if (k.startsWith('again-')) S.setRepeat(u.g, k.slice(6), el.checked); if (k === 'auto') S.setLamps(u.g, { auto: el.checked }); if (k === 'order') of = el.value; },
    DO: {
      vgo: v => { at = v; const b = document.getElementById('body'); if (b) b.scrollTop = 0; },
      vbuild: v => { if (S.build(u.g, v)) { u.sound('equip'); at = v; toast(`<strong>${HOME_TEXT[v].name}, level ${S.levelOf(u.g, v)}</strong>. ${HOME_TEXT[v].brings[S.levelOf(u.g, v) - 1]}`); u.done(); } },
      vstock: () => { if (S.restock(u.g, of || null)) { u.sound('buy'); toast('New goods are on the shelves', 'tap', 'page', 'merchant'); u.done(); } },
      vwork: v => { if (S.anvil(u.g)) return toast('Decide about the item on the anvil first'); work = +v; held = null; }, vhold: v => { held = held === v ? null : v; },
      vtemper: v => { if (S.temper(u.g, +v, held)) { u.sound('equip'); u.done(); } }, vtake: v => { if (S.takeTemper(u.g, !!v)) { u.fresh(); u.done(); } },
      vlamp: v => { if (S.lightLamp(u.g, v)) { u.sound('equip'); u.done(); } }, vwho: v => { plan.cls = v; }, vkind: v => { plan.kind = v; }, vhours: v => { plan.hours = +v; }, vsend: () => { const t = S.sendTrip(u.g, u.waiting(), plan, Date.now()); if (t) { u.sound('equip'); toast(`<strong>${nameOf(t.cls)}</strong> set out. Back in ${timeLeft(t.hours * 36e5)}`); u.done(); } }, vrecall: v => { const e = S.recallTrip(u.g, v, Date.now()); if (e) { toast(e.n ? home(e) : `${nameOf(v)} is back`); u.done(); } }, vkeep: v => S.setLamps(u.g, { keep: +v }), vhang: v => { if (S.hang(u.g, v)) u.done(); },
    },
  };
}
