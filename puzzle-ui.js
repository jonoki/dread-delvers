// The screens of the rule puzzles: the list, the strip under the fight, the bar over the rules, and the result.
// While a puzzle is on, the player's own hero waits outside the game in play, like during practice. Nothing it owns is touched.
import { PUZZLE, PUZZLES, puzzleOf, puzzleGame, startPlan, runOut, secsOf, targetsLeft, starsFor, freshLog, openIds, note, refresh, stale, readLog } from './puzzles.js';
import { about } from './about.js';
import { HERO_TEXT, SKILLS } from './content.js';
const KEY = 'dread-delvers.puzzles.1', copy = x => JSON.parse(JSON.stringify(x)), secs = n => `${+n.toFixed(2)} s`, many = (n, t) => `${n} ${t}${n === 1 ? '' : 's'}`;

// u lends what the other screens have: the game in play, icons, windows, and the way in and out.
export function puzzleScreens(u) {
  let log = freshLog(), since = 0, was = '', hinted = '', noted = null, checking = false;
  try { if (PUZZLE.on) log = readLog(JSON.parse(localStorage.getItem(KEY))); } catch { /* start fresh */ }
  const keep = () => { if (PUZZLE.on) try { localStorage.setItem(KEY, JSON.stringify(log)); } catch { /* private window: it still plays */ } };
  const now = () => u.g.puzzle ? puzzleOf(u.g.puzzle.id) : null;
  // What the player has set up. The three attacks belong to it, because rules can follow them.
  const planOf = g => ({ rules: copy(g.rules), flaskAt: g.flaskAt, vialAt: g.vialAt, restAt: g.restAt, ...u.attacks() });
  // Two plans are the same when the hero would do the same, whatever the rules are called on screen.
  const same = p => JSON.stringify([p.rules.map(r => ({ ...r, as: undefined })), p.flaskAt, p.vialAt, p.restAt]);

  function enter(id, plan) {
    const p = puzzleOf(id); if (!p) return; if (u.room()) return u.toast('Leave the room first. Puzzles are played alone');
    if (!openIds(log).includes(id)) return; plan = copy(plan || log.plans[id] || startPlan(p)); if (!since) since = Date.now();
    const g = puzzleGame(id, plan); g.puzzle.hold = true; document.getElementById('toasts').replaceChildren(); u.enter(g, plan); was = same(planOf(u.g)); hinted = ''; noted = null; u.show('rules');
  }
  // The same fight from its beginning, with the rules as they are now.
  function again(hold) { const old = u.g, plan = planOf(old), g = puzzleGame(old.puzzle.id, plan); g.puzzle.hold = hold; u.swap(g); was = same(plan); noted = null; }
  function changed() { const plan = planOf(u.g), s = same(plan); if (s === was) return; log.plans[u.g.puzzle.id] = plan; keep(); again(true); }
  function go() { changed(); if (u.g.puzzle.over) again(false); delete u.g.puzzle.hold; u.close(); if (innerWidth < 760) u.show(null); }
  function leave() { if (!u.g.puzzle) return; const s = (Date.now() - since) / 1000; since = 0; u.leave(s); }

  const stars = (n, big) => `<span class="pstars ${big ? 'big' : ''}" role="img" aria-label="${n} of 3 stars">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}">★</i>`).join('')}</span>`;
  const goals = p => `<ul class="pgoals"><li>${stars(1)}<span>Win within ${secs(p.limit)}</span></li><li>${stars(2)}<span>Win within ${secs(p.times[0])}</span></li><li>${stars(3)}<span>Win within ${secs(p.times[1])}</span></li></ul>`;
  const aim = p => p.goal === 'mark' ? 'Only the leader has to fall' : 'Every enemy has to fall';
  const hint = p => hinted === p.id ? `<p class="wise">${u.icon('learn')}<span>${p.hint}</span></p>` : '';
  const best = b => !b ? '' : `<p class="${b.secs == null ? 'soft' : 'up'}">${b.secs == null ? 'The game has changed since your win, and your best rules lose now. Your stars stay' : `Your best: ${secs(b.secs)} with ${many(b.count, 'rule')}`}</p>`;
  // After an update of the game the best rules fight again, one puzzle at a time, so the page stays quick.
  function check() { if (checking) return; const id = stale(log, u.version)[0]; if (!id) return; checking = true; setTimeout(() => { refresh(log, u.version, id); keep(); checking = false; u.repaint(); }, 30); }

  function page() {
    check(); const open = openIds(log), at = now(), sum = PUZZLES.reduce((n, p) => n + (log.best[p.id]?.stars || 0), 0);
    return `${about('puzzles', `Fixed heroes in fixed fights. You can't take over, so only your combat rules decide who wins. The same rules always give the same time. Your own hero is safe and earns as usual meanwhile.`, 'Win fixed fights with your rules alone.')}
    <div class="head"><h3>${sum} of ${PUZZLES.length * 3} stars</h3>${at ? '<button class="btn" data-do="pzleave">Back to my hero</button>' : ''}</div>
    ${PUZZLES.map((p, i) => { const b = log.best[p.id], ok = open.includes(p.id), on = at?.id === p.id;
      return !ok ? `<article class="pz shut"><span class="niche">${u.icon(u.face(p.hero.cls))}</span><div><strong>${i + 1}. ${p.name}</strong><p class="soft small">Opens when you win an earlier one</p></div></article>`
        : `<article class="pz ${on ? 'on' : ''}"><span class="niche">${u.icon(u.face(p.hero.cls))}</span><div><strong>${i + 1}. ${p.name}</strong><p class="soft small">${HERO_TEXT[p.hero.cls].name}, level ${p.hero.lvl}, up to ${many(p.places, 'rule')}</p></div>${stars(b?.stars || 0)}
        <div class="more"><p>${p.say}</p>${best(b)}<details class="fine"><summary>Times to beat</summary>${goals(p)}</details><div class="btns">${on ? '<button class="btn go" data-do="page" data-v="rules">Change the rules</button>' : `<button class="btn ${b ? '' : 'go'}" data-do="pzplay" data-v="${p.id}">${b ? 'Play again' : log.plans[p.id] ? 'Continue' : 'Play'}</button>`}</div></div></article>`; }).join('')}`;
  }
  // The hero is a stranger, so its talents stand where the rules are written.
  const knows = () => `<p class="soft small">This hero knows</p><div class="pzknows">${Object.entries(u.g.hero.skills).filter(([k, n]) => n && SKILLS[k]).map(([k, n]) => `<span data-tip="${k}">${u.icon(k)}${SKILLS[k].name} ${n}</span>`).join('')}</div>`;
  // Above the rules, in place of the player's saved rulesets.
  function bar() {
    const p = now(), b = log.best[p.id], z = u.g.puzzle, plan = planOf(u.g);
    return `<section class="opt pzbar"><div class="head"><strong>${p.name}</strong>${stars(b?.stars || 0)}</div><p>${p.say} ${aim(p)}.</p>${best(b)}<details class="fine"><summary>Times to beat</summary>${goals(p)}</details>${knows()}${hint(p)}
    <div class="btns"><button class="btn go" data-do="pzgo">${z.hold || z.over ? 'Start the fight' : 'Start over'}</button>${hinted === p.id ? '' : '<button class="btn" data-do="pzhint">Hint</button>'}${b && same(b.plan) !== same(plan) ? '<button class="btn" data-do="pzbest">Use my best rules</button>' : ''}</div></section>`;
  }
  // In place of the switch between rules and hands.
  function strip() {
    const z = u.g.puzzle;
    return `<div>${z.hold ? '<button class="btn go" data-do="pzgo">Start the fight</button>' : z.done ? '<button class="btn go" data-do="pzresult">See the result</button>' : '<button class="btn" data-do="pzskip">Skip to the result</button>'}<button class="btn" data-do="page" data-v="rules">Rules</button><button class="btn" data-do="pzleave">Leave</button></div>`;
  }
  const line = () => { const g = u.g, p = now(), n = targetsLeft(g); return g.puzzle.over ? secs(g.puzzle.over.secs) : `${secsOf(g).toFixed(1)} of ${p.limit} s<span class="far">${p.goal === 'mark' ? n ? 'Leader stands' : '' : `${n} left`}</span>`; };

  function result() {
    const p = now(), o = u.g.puzzle.over, n = noted || {}, next = openIds(log).map(puzzleOf).find(x => x.id !== p.id && !log.best[x.id]), got = starsFor(p, o.secs), up = got < 3 && p.times[got - 1];
    u.ask(o.won ? n.first ? 'Puzzle solved' : 'You won' : o.why === 'time' ? 'Out of time' : 'Your hero fell', o.won
      ? `${stars(got, true)}<p class="ptime">${secs(o.secs)}</p><p>${n.first ? `Won with ${many(u.g.rules.length, 'rule')} and ${o.life}% life left.` : n.faster && n.was != null ? `<b class="up">A new best.</b> It was ${secs(n.was)}.` : n.was != null ? `Your best stays ${secs(n.was)}.` : `${o.life}% life left.`}</p>${up ? `<p class="soft">Win within ${secs(up)} for the next star.</p>` : '<p class="soft">That is every star this puzzle has.</p>'}`
      : `<p>${o.why === 'time' ? `The ${p.limit} seconds ran out` : `After ${secs(o.secs)}${o.src ? `. The last hit came from: ${u.esc(o.src)}` : ''}`}. ${p.goal === 'mark' ? 'The leader still stood.' : `${many(o.left, 'enemy').replace('enemys', 'enemies')} left.`}</p>${hint(p)}`,
    ); u.under(`<div class="btns"><button class="btn ${o.won && next ? '' : 'go'}" data-do="pzrules">Change the rules</button>${o.won && next ? `<button class="btn go" data-do="pzplay" data-v="${next.id}">Next: ${next.name}</button>` : ''}${o.won || hinted === p.id ? '' : '<button class="btn" data-do="pzhint" data-v="1">Hint</button>'}<button class="btn" data-do="pzgo">Watch again</button><button class="btn" data-do="pzlist">All puzzles</button><button class="btn" data-do="home">Back to my hero</button></div>`);
  }
  return {
    get on() { return PUZZLE.on; }, get since() { return since; }, get log() { return log; },
    get key() { const z = u.g.puzzle; return PUZZLE.on && JSON.stringify([z?.id, z?.hold, !!z?.over, hinted, log.best, log.plans[z?.id]]); },
    page, bar, strip, line, leave, title: () => now().name,
    // Every frame of a puzzle, after its steps.
    frame() { changed(); const z = u.g.puzzle; if (z.over && !noted) { noted = note(log, z.id, planOf(u.g), z.over, u.version); keep(); } if (z.done && !z.told && !u.busy()) { z.told = true; result(); } },
    // For the backup file, and for starting over.
    pack: () => PUZZLE.on ? { puzzles: log } : {}, load(o) { if (!PUZZLE.on) return; log = readLog(o); keep(); }, forget() { since = 0; },
    start: () => { const p = now(); return startPlan(p); },
    DO: {
      pzplay: id => { u.close(); enter(id); }, pzgo: go, pzleave: () => { u.close(); leave(); }, pzhint: v => { hinted = u.g.puzzle.id; if (v) result(); }, pzresult: () => result(),
      pzskip: () => { changed(); runOut(u.g); u.g.ev = []; }, pzrules: () => { u.close(); u.show('rules'); }, pzlist: () => { u.close(); u.show('puzzles'); },
      pzbest: () => u.use(copy(log.best[u.g.puzzle.id].plan)), pzstart: () => u.use(startPlan(now())),
    },
  };
}
