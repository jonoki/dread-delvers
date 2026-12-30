// The tutorial for new heroes: four short lessons on the real pages, and a fifth about farming once there are zones to choose from.
// It points at the switches of the game and waits until they are used. Nothing is copied here: what counts as done is read from the hero's own settings, so a lesson that is already done says so.
// Kept in the save as g.tutor = { at, farm }. A hero from before the tutorial has none and is never asked.
import * as Road from './road.js';
export const TUTOR = { on: true, zones: 3 }; // the farming lesson is offered once this many zones are open
export const newTutor = () => TUTOR.on ? { at: 'offer', farm: 0 } : undefined;

// u lends what the other screens have. A lesson: the page it is on, and what to say and to point at right now.
export function tutorScreens(u) {
  const $ = id => document.getElementById(id), many = (n, t) => `${n} ${t}${n === 1 ? '' : 's'}`, list = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`;
  const grown = () => u.mine.grow.how !== 'me', fed = () => u.mine.attrs.how !== 'me', worn = () => !!u.mine.auto.best?.on;
  const GOES = { max: 'into one skill first', even: 'in a balanced mix', plan: 'by your plan' }, FEEDS = { damage: 'for damage', survive: 'for survival', even: 'balanced between damage and life', steps: 'by your step rules', plan: 'by your plan' };
  const LESSONS = {
    skills: { name: 'Skills', page: 'talents', now() {
      const n = u.g.hero.skillPts;
      if (!grown()) return { at: '.autoup:has(#spgrow)', do: 'Turn on Auto-spend skill points.', say: `${n ? `You have ${many(n, 'skill point')}, and each` : 'Each'} new level brings one more. Your hero can spend them for you.` };
      if (u.mine.grow.how !== 'plan' && n && u.ahead() > 0) return { at: '[data-do=growgo]', do: `Tap Spend ${u.ahead()} now.`, say: 'Points from new levels go in by themselves. The ones you already have wait for this button.' };
      const known = u.known(); return { at: '.opt:has(#spgrow) .chips', done: true, say: `${known.length ? `Your hero knows ${list(known)} and uses ${known.length > 1 ? 'them' : 'it'} in fights. ` : ''}New points go in ${GOES[u.mine.grow.how]}. Balanced is a safe start. Maximize a skill puts everything into one attack.` };
    } },
    stats: { name: 'Attributes', page: 'hero', now: () => fed()
      ? { at: '.opt:has(#spattrs) .chips', done: true, say: `The 5 points of each new level now go in by themselves: ${FEEDS[u.mine.attrs.how]}. If your hero keeps dying, switch to Survival.` }
      : { at: '.autoup:has(#spattrs)', do: 'Turn on Auto-spend attribute points.', say: 'Each new level also brings 5 attribute points, for more damage, life or spirit.' } },
    gear: { name: 'Gear', page: 'gear', now: () => worn()
      ? { at: '.three.four', done: true, say: 'Better finds now go on by themselves. These buttons choose what "better" means. To keep an item on, lock it.' }
      : { at: '.aimbar', do: 'Turn on Auto-equip.', say: 'Monsters drop weapons, armor and jewelry. Your hero can put on whatever helps most.' } },
    bag: { name: 'Bag', page: 'bag', now: () => ({ at: '.sellbar', done: true, say: 'Your loot filter sells what you never want. Sorting keeps the best for your goal, stores what helps another goal and sells the rest. Empty bag does it now and shows you the list first.' }) },
    fight: { name: 'Fight rules', page: 'rules', skip: () => u.away(), now: () => ({ at: '#list', done: true, say: 'Your hero reads these from the top and does the first one that fits. What saves its life belongs at the top, the usual attack at the bottom. Drag a rule by the hand to move it.' }) },
    route: { name: 'Route', page: 'world', skip: () => u.guest(), now: () => ROUTE.first() },
  };
  // Everything that depends on how the Route page looks is in here. The page is road-page.js, its rules are road.js.
  const rules = () => u.g.road?.rules || [], cardOf = i => `.rule[data-rule="${i}"]`, ready = r => r.a === 'zones' && r.c && !Road.missing(r).length;
  const ROUTE = {
    first() {
      const l = rules(), i = l.findIndex(r => r.a === 'push'), p = l[i], back = l.slice(i + 1).find(r => r.a === 'near' || r.a === 'zones');
      if (!p) return { at: '[data-do=roadusual]', do: 'Tap Restore default.', say: 'No rule here sends your hero to new zones. The default list does.' };
      return { at: `${cardOf(i)} .sum`, done: true, say: `Your hero follows this list from the top. It pushes to new zones first.${p.u === 'lost' && back ? ` After ${many(p.un, 'defeat')} in a row on one zone, it clears easier zones to grow stronger, then pushes again.` : ''} You can leave it like this. Once ${TUTOR.zones} zones are open, I'll show you how to choose zones yourself.` };
    },
    farm() {
      const l = rules(), at = l.findIndex(r => r.id === u.g.road.at && ready(r)); if (at >= 0) { const r = l[at], n = list(r.list.map(u.zone)); return { at: cardOf(at), done: true, say: r.u === 'never' ? `Your hero stays with ${n}.` : `Your hero clears ${n}, then goes on with the list. To stay there longer, change "Until" in this rule.` }; }
      const i = l.findLastIndex(r => !r.c || !r.a || r.a === 'zones'); // the one being made, or one that is ready
      if (i < 0) return { at: '[data-do=roadnew]', do: 'Tap Add a rule.', say: 'To collect gear and levels in zones you can already beat, give your hero a route rule with the zones you choose.' };
      const r = l[i], line = k => `${cardOf(i)} [data-do=roadpart][data-v="${i},${k}"]`;
      if (document.querySelector(cardOf(i)) && !document.querySelector(`${cardOf(i)} [data-do=roadpart]`)) return { at: `${cardOf(i)} [data-do=roadopen]`, do: 'Tap this rule to open it.', say: 'A closed rule only shows a short summary. Open it to change it.' };
      if (!r.c) return { at: [`${cardOf(i)} [data-road="${i},c0"]`, line('c')], do: `Choose ${Road.WHEN.always.t}.`, say: '"When" decides if the rule may run. This one can always run.' };
      if (r.a !== 'zones') return { at: [`${cardOf(i)} [data-do=roaddo][data-v="${i},zones"]`, line('a')], do: `Tap ${Road.DO.zones.t}.`, say: '"Do" is what your hero does while the rule runs.' };
      const picks = [`${cardOf(i)} .chips:has([data-do=roadzone])`, line('a')]; if (r.list.length < 2) return { at: picks, do: 'Tap two zones or more.', say: 'Your hero clears them one after the other. For a single zone, tap it and then Start now on this card.' };
      return { at: `${cardOf(i)} [data-do=roaduse]`, do: 'Tap Start now.', say: `You chose ${list(r.list.map(u.zone))}. Tap more zones above to add them, or start right away.` };
    },
  };
  const FARM = { name: 'Your own route', page: 'world', now: () => ROUTE.farm() };
  const order = () => Object.keys(LESSONS).filter(k => !LESSONS[k].skip?.()), lesson = k => k === 'farm' ? FARM : LESSONS[k];
  const t = () => u.g?.tutor, off = () => !TUTOR.on || !t() || t().at === 'off' || u.away() || u.g.manual;
  const waits = () => t().at === 'wait' && !t().farm && !u.guest() && u.g.unlocked >= TUTOR.zones - 1;

  // ---------- the card and the ring ----------
  const ring = document.createElement('div'), card = document.createElement('section'); ring.id = 'tring'; card.id = 'tcard'; ring.hidden = card.hidden = true; card.setAttribute('aria-label', 'Tutorial'); card.className = 'plaque'; $('app').append(ring, card);
  const btn = (v, text, cls = '') => `<button class="btn ${cls}" data-do="tutor" data-v="${v}">${text}</button>`, link = (v, text) => `<button class="link" data-do="tutor" data-v="${v}">${text}</button>`;
  const row = (k, name, on, say) => `<li><span class="niche">${u.icon({ skills: 'talents', stats: 'hero', gear: 'body', route: 'world' }[k])}</span><span><strong>${name}</strong><span class="soft">${on ? say : 'You do this by hand'}</span></span>${link(k, on ? 'Change' : 'Set up')}</li>`;
  let shown = '', seen = '';
  function words() {
    const at = t().at;
    if (at === 'offer') return { key: 'offer', html: `<h3>Your hero can run itself</h3><p>Set up skills, attributes, gear and a route. It takes about three minutes, and you can change all of it later.</p><div class="btns">${btn('go', 'Show me how', 'go')}${btn('all', 'Set it up for me')}</div><p class="tend">${link('off', 'Skip the tutorial')}</p>` };
    if (at === 'end') return { key: 'end', html: `<h3>Your hero is ready</h3><ul class="tsum">${row('skills', 'Skill points', grown(), `Go in ${GOES[u.mine.grow.how]}`)}${row('stats', 'Attribute points', fed(), FEEDS[u.mine.attrs.how].replace(/^./, c => c.toUpperCase()))}${row('gear', 'Gear', worn(), `Goes on by itself, for ${u.goal()}`)}${u.guest() ? '' : row('route', 'Route', true, u.g.road && Road.mode(u.g) === 'farm' ? 'Clears zones you can beat' : 'Pushes to new zones first')}</ul><div class="btns">${btn('fight', 'Start fighting', 'go')}</div><p class="tend soft small">The ? beside a title explains that page. This tutorial and the guide are in Settings.</p>` };
    if (at === 'wait') return waits() ? { key: 'wait', html: `<h3>Choose your own zones</h3><p>${many(u.g.unlocked + 1, 'zone')} are open. You can send your hero to the ones you want, for levels and gear.</p><div class="btns">${btn('farm', 'Show me how', 'go')}${btn('nofarm', 'Not now')}</div>` } : null;
    const l = lesson(at); if (!l) return null; const all = order(), i = all.indexOf(at), w = l.now(), step = at === 'farm' ? '' : `<span class="soft small">${i + 1} of ${all.length}</span>`;
    if (u.page() !== l.page) return { key: 'back:' + at, html: `<div class="thead"><h3>${l.name}</h3>${step}</div><div class="btns">${btn(at, 'Back to the lesson', 'go')}${btn('off', 'End the tutorial')}</div>` };
    return { key: `${at}:${w.done ? 'done' : w.do + w.say}`, at: w.at, done: w.done, html: `<div class="thead"><h3>${l.name}</h3>${step}</div><p>${w.say}</p>${w.done ? '' : `<p class="tdo">${w.do}</p>`}<div class="btns">${btn('next', at === 'farm' ? w.done ? 'Done' : 'Not now' : w.done ? i === all.length - 1 ? 'Finish' : 'Next' : 'Skip this step', w.done ? 'go' : '')}${i > 0 ? btn('prev', 'Back') : ''}</div>${at === 'farm' ? '' : `<p class="tend">${link('off', 'End the tutorial')}</p>`}` };
  }
  // The card stands beside the menu when there is room, and otherwise where it covers least of what it points at.
  function place(r) {
    const wide = innerWidth > 759, sheet = $('sheet'), s = sheet.hidden ? null : sheet.getBoundingClientRect(), w = card.offsetWidth, h = card.offsetHeight, low = innerHeight - (wide ? 14 : $('nav').offsetHeight + 8); let x, y;
    if (!s) { x = wide ? (innerWidth - $('nav').offsetWidth - w) / 2 : (innerWidth - w) / 2; y = wide ? Math.max(120, innerHeight * .3) : low - h; }
    else if (wide && s.left >= w + 28) { x = s.left - w - 16; y = r ? r.top + r.height / 2 - h / 2 : innerHeight * .3; }
    else { x = wide ? s.left + (s.width - w) / 2 : (innerWidth - w) / 2; y = low - h; if (r && r.bottom + 8 > y) y = r.top - h - 14 > 8 ? r.top - h - 14 : y; }
    card.style.translate = `${Math.round(Math.max(8, x))}px ${Math.round(Math.max(8, Math.min(low - h, y)))}px`;
  }
  // Runs with every picture, because the pages behind it are written anew all the time.
  function frame() {
    const w = off() || u.boxed() ? null : words(); if (!w) { if (!card.hidden) card.hidden = ring.hidden = true; shown = seen = ''; return; }
    if (w.html !== shown) { const had = card.contains(document.activeElement); shown = w.html; card.innerHTML = w.html; card.hidden = false; card.dataset.done = w.done ? 1 : ''; if (had) card.querySelector('.btn')?.focus({ preventScroll: true }); $('said').textContent = card.innerText.replace(/\s+/g, ' '); }
    const n = [w.at].flat().filter(Boolean).map(q => $('body')?.querySelector(q)).find(Boolean), body = $('body');
    if (n && seen !== w.key) { seen = w.key; const b = body.getBoundingClientRect(), a = n.getBoundingClientRect(), room = innerWidth > 759 ? 40 : 10; if (a.top < b.top + room || a.bottom > Math.min(b.bottom, innerWidth > 759 ? innerHeight : innerHeight - card.offsetHeight - 80)) body.scrollTop += a.top - b.top - room; } else if (!n) seen = w.at ? '' : w.key;
    const r = n?.getBoundingClientRect(), b = r && body.getBoundingClientRect(), top = r && Math.max(r.top - 6, b.top), end = r && Math.min(r.bottom + 6, b.bottom);
    ring.hidden = !(r && end - top > 12); if (!ring.hidden) { ring.style.translate = `${r.left - 6}px ${top}px`; ring.style.width = `${r.width + 12}px`; ring.style.height = `${end - top}px`; } place(ring.hidden ? null : { top, bottom: end, height: end - top });
  }
  const to = at => { t().at = at; if (lesson(at)) u.open(lesson(at).page); else u.shut(); };
  const farmed = () => { t().farm = 1; to('wait'); };
  function press(v) {
    if (!t()) return; const all = order(), i = all.indexOf(t().at);
    if (v === 'go') to(all[0]); else if (v === 'next') t().at === 'farm' ? farmed() : to(all[i + 1] || 'end'); else if (v === 'prev') to(all[Math.max(0, i - 1)]);
    else if (v === 'all') { u.setUp(); to('end'); } else if (v === 'fight') to('wait'); else if (v === 'nofarm') farmed(); else if (v === 'off') to('off'); else if (lesson(v)) to(v);
  }
  return {
    frame, does: { tutor: press, tutoring: () => { u.g.tutor = { at: order()[0], farm: 0 }; u.close(); to(order()[0]); } },
    // The fight waits during the lessons, but never for other players.
    holds: () => !off() && !u.room() && !!u.g.run && t().at !== 'wait',
  };
}
