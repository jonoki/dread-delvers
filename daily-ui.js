// The screens of the daily dungeon: its page, the strip under the fight, the results and the codes to compare them.
// It shares the stage with the rule puzzles: the player's own hero waits outside, and `pair` below sends each question of ui.js to whichever of the two is being played.
import * as S from './sim.js';
import { about } from './about.js';
import { ZONES, MONSTERS, HERO_TEXT, SKILLS, SLOTS } from './content.js';
import { RIFT_TEXT } from './replay.js';
import { DAILY, dayOf, dateOf, nextIn, dailyOpen, dayPlan, dailyGame, dayGear, usualPlan, fitPlan, runOut, secsOf, better, freshLog, readLog, record, streak, resultCode, readResult, addFriend, takeReward } from './daily.js';
import { readBuild, SHARE } from './share.js';
import { steady } from './steady.js';
const KEY = 'dread-delvers.daily.1', copy = x => JSON.parse(JSON.stringify(x)), HOW = { rules: 'By rules', hand: 'By hand' };
const time = n => { const m = Math.floor(n / 60), s = (n - m * 60).toFixed(2); return m ? `${m}:${s.padStart(5, '0')}` : `${s} s`; }, many = (n, t) => `${n} ${t}${n === 1 ? '' : 's'}`;
const date = day => dateOf(day).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

// u lends what the other screens have, the same as for the puzzles.
export function dailyScreens(u) {
  let log = freshLog(), since = 0, was = '', noted = null, ran = null, given = null, last = '', reading = 0, seen = '';
  try { if (DAILY.on) log = readLog(JSON.parse(localStorage.getItem(KEY))); } catch { /* start fresh */ }
  const keep = () => { if (DAILY.on) try { localStorage.setItem(KEY, JSON.stringify(log)); } catch { /* private window: it still plays */ } };
  const here = () => u.g.puzzle?.day != null, today = () => here() ? u.g.puzzle.day : dayOf(), mine = () => log.days[today()] || {};
  const planOf = g => ({ skills: { ...g.hero.skills }, rules: copy(g.rules), flaskAt: g.flaskAt, vialAt: g.vialAt, restAt: g.restAt, ...u.attacks() });
  const same = p => JSON.stringify([Object.entries(p.skills).filter(([, n]) => n).sort(), p.rules.map(r => ({ ...r, as: undefined })), p.flaskAt, p.vialAt, p.restAt]);
  // The talents and rules of the player's own hero, when it has the class of the day.
  const ownPlan = day => { const r = u.real(), p = dayPlan(day); if (r.hero.cls !== p.cls) return null; const b = r.ui?.builds?.find(b => b.id === r.ui.build); return fitPlan(day, { skills: r.hero.skills, rules: r.rules, flaskAt: r.flaskAt, vialAt: r.vialAt, restAt: r.restAt, hits: b?.hits, keep: b?.keep }); };
  const spent = () => Object.values(u.g.hero.skills).some(n => n);
  const live = () => here() && !u.g.puzzle.hold && !u.g.puzzle.over, byHand = () => live() && u.g.puzzle.hand;

  function enter() {
    if (u.room()) return u.toast('Leave the room first. The daily dungeon is played alone'); if (u.g.puzzle) return; const day = dayOf(), p = dayPlan(day), kept = log.plans[p.cls], plan = kept ? fitPlan(day, kept) : ownPlan(day) || usualPlan(day);
    since = Date.now(); steady(true); const g = dailyGame(day, plan); g.puzzle.hold = true; document.getElementById('toasts').replaceChildren(); u.enter(g, plan); was = same(planOf(u.g)); noted = null; u.show('daily');
  }
  // The dungeon from its beginning, with the talents and rules as they are now.
  function again(o, hold) { const plan = planOf(u.g), g = dailyGame(u.g.puzzle.day, plan, o); g.puzzle.hold = hold; u.swap(g); was = same(plan); ran = plan; noted = null; }
  function changed() { if (byHand()) return; const plan = planOf(u.g), s = same(plan); if (s === was) return; log.plans[u.g.hero.cls] = plan; keep(); again({}, true); }
  function set(plan) { const h = u.g.hero, all = Object.values(plan.skills).reduce((a, n) => a + n, 0); h.skills = { ...plan.skills }; h.skillPts = Math.max(0, h.lvl - all); u.g.d = null; u.use(copy(plan)); changed(); }
  function leave() { if (!here()) return; const s = (Date.now() - since) / 1000; since = 0; steady(false); u.leave(s, 'daily'); }

  // ---------- starting ----------
  function go(how) { changed(); again({ hand: how === 'hand' }, false); u.show(null); if (how === 'hand') { S.setManual(u.g, true); u.hands(); } }
  // Every frame, after its steps.
  function frame() {
    const g = u.g; if (byHand()) { if (!g.manual) S.setManual(g, true); } else changed();
    const now = u.g.puzzle; if (now.over && !noted) { noted = record(log, now.day, now.hand ? 'hand' : 'rules', now.over, u.version, now.hand ? null : ran); keep(); }
    if (now.done && !now.told && !u.busy()) { now.told = true; result(); }
  }

  // ---------- words ----------
  const far = r => r.won ? time(r.secs) : `Floor ${r.floor} of ${DAILY.floors.length}, ${Math.round(r.part * 100)}% done`;
  const floors = p => `<ol class="dyfloors">${p.floors.map(f => `<li><span class="niche">${u.icon(f.boss ? 'tough' : 'world')}</span><div><strong>${ZONES[f.zone].name}</strong><span class="soft">Level ${f.lvl}. ${f.boss ? `Boss: ${MONSTERS[f.mons[0]].name}` : f.mons.map(k => MONSTERS[k].name).join(', ')}</span>${f.omen ? `<span class="down">${RIFT_TEXT.omens[f.omen] || ''}</span>` : ''}</div></li>`).join('')}</ol>`;
  function scores() {
    const d = mine(), row = how => { const r = d[how], n = d.runs?.[how]; return `<div class="dyscore"><span class="soft">${HOW[how]}</span><b class="${r?.won ? 'up' : ''}">${r ? far(r) : 'Not played yet'}</b>${n > 1 ? `<span class="soft small">Best of ${n} runs</span>` : ''}${r ? `<button class="link" data-do="dycode" data-v="${how}">Copy result</button>` : ''}</div>`; };
    return `<div class="dyscores">${row('rules')}${row('hand')}</div>`;
  }
  function friends() {
    const l = [...(mine().friends || [])]; if (!l.length) return ''; const d = mine(), all = how => [...l.filter(f => f.how === how), ...(d[how] ? [{ name: 'You', how, r: d[how], me: true }] : [])].sort((a, b) => better(a.r, b.r) ? -1 : 1);
    return ['rules', 'hand'].map(how => { const x = all(how); return x.some(f => !f.me) ? `<h4>${HOW[how]}</h4><ol class="dylist">${x.map(f => `<li class="${f.me ? 'me' : ''}"><span>${u.esc(f.name)}${f.me ? '' : f.sure ? ' <small class="up">checked</small>' : ' <small class="soft">not checked</small>'}</span><b>${far(f.r)}</b></li>`).join('')}</ol>` : ''; }).join('');
  }
  function past() {
    const l = Object.keys(log.days).map(Number).filter(d => d !== today() && (log.days[d].rules || log.days[d].hand)).sort((a, b) => b - a).slice(0, 14); if (!l.length) return '';
    return `<details><summary>Earlier days</summary><ul class="chg">${l.map(d => { const x = log.days[d]; return `<li><span>${date(d)}</span><span class="soft">${['rules', 'hand'].filter(h => x[h]).map(h => `${HOW[h].toLowerCase()} ${far(x[h])}`).join('<br>')}</span></li>`; }).join('')}</ul></details>`;
  }
  const until = () => { const m = Math.ceil(nextIn() / 6e4); return m > 90 ? `${Math.round(m / 60)} hours` : many(m, 'minute'); };

  // What the hero of the day wears. It can be looked at and never changed: no button here wears, sells or moves anything.
  function gear(day) {
    const l = Object.entries(dayGear(day)).filter(([, it]) => it).sort((a, b) => Object.keys(SLOTS).indexOf(a[0]) - Object.keys(SLOTS).indexOf(b[0])), it = l.find(([k]) => k === seen)?.[1];
    return `<h3 id="dygear">Gear, locked</h3><p class="soft">Everyone wears this gear today. It can't be changed. Tap a piece to see what it does.</p><div class="dygear">${l.map(([k, x]) => `<div class="cell">${u.niche(x, `data-do="dysee" data-v="${k}" aria-expanded="${k === seen}"`, k === seen)}<span class="who">${SLOTS[k]}</span></div>`).join('')}</div>${it ? `<section class="opt dypiece"><button class="ico x" data-do="dysee" data-v="${seen}" aria-label="Close"></button>${u.piece(it)}</section>` : ''}`;
  }

  function page() {
    if (!here() && !dailyOpen(u.real())) return '<p>Opens when your hero has beaten a boss for the first time.</p>'; const day = today(), p = dayPlan(day), n = streak(log, day), d = mine();
    const head = `<div class="shhead"><span class="niche">${u.icon(u.face(p.cls))}</span><p><strong>${date(day)}</strong><br><span class="soft">${HERO_TEXT[p.cls].name}, level ${p.lvl}, with locked gear</span></p></div>`;
    if (here()) { const h = u.g.hero, own = ownPlan(day); return `${head}<p class="soft">Set your talents and rules, then go in. Gear and attributes are locked and the same for everyone.</p>
      <div class="btns"><button class="btn go" data-do="dystart" data-v="rules">Go in by rules</button><button class="btn go" data-do="dystart" data-v="hand">Go in by hand</button><button class="btn" data-do="dyleave">Back to my hero</button></div>
      <h3>Prepare</h3><div class="btns"><button class="btn" data-do="page" data-v="talents">Talents${h.skillPts ? ` (${h.skillPts} to spend)` : ''}</button><button class="btn" data-do="page" data-v="rules">Fight rules (${u.g.rules.length})</button><button class="btn" data-do="dyfresh" ${spent() ? '' : 'disabled'}>Reset talents for free</button></div>
      <p class="soft">You can take back every talent point and spend it anew, as often as you like.</p><p class="soft small" style="margin-top:12px">Or start from</p><div class="chips">${own ? '<button data-do="dyplan" data-v="own">My own hero</button>' : ''}<button data-do="dyplan" data-v="usual">The usual ${HERO_TEXT[p.cls].name}</button>${SHARE.on ? '<button data-do="dypaste">A build code</button>' : ''}${d.rules?.plan ? '<button data-do="dyplan" data-v="best">My best run</button>' : ''}</div>
      ${gear(day)}<h3>Today's floors</h3>${floors(p)}<h3>Your results</h3>${scores()}${friends()}<div class="btns"><button class="btn" data-do="dyfriend">Add a friend's result</button></div>`; }
    return `${head}${about('daily', `One dungeon a day, the same for everyone. You play a ready-made hero with locked gear. Its talents and rules are yours to set, and resetting talents is free. Go in as often as you like, by rules or by hand. Your best run of each counts.`, 'One dungeon a day, the same for everyone.')}
    ${log.owed ? `<div class="shtry"><p><strong>You finished the dungeon.</strong> ${DAILY.glass} riftglass and a rare item are waiting for your hero.</p><div class="btns"><button class="btn go" data-do="dyprize">Take the reward</button></div></div>` : ''}
    <div class="btns"><button class="btn go" data-do="dyenter">${d.rules || d.hand ? 'Go back in' : 'Get ready'}</button></div><p class="soft small">The next dungeon opens in ${until()}. ${n > 1 ? `<b class="up">${n} days in a row finished.</b>` : log.paid >= day ? "You have earned today's reward." : `Your first finish of the day earns ${DAILY.glass} riftglass and a rare item.`}</p>
    <h3>Your results</h3>${scores()}${friends()}<div class="btns"><button class="btn" data-do="dyfriend">Add a friend's result</button></div>${gear(day)}<h3>Today's floors</h3>${floors(p)}${past()}`;
  }
  // In place of the player's saved rulesets above the rules, and above the talents.
  const bar = () => `<section class="opt pzbar"><div class="head"><strong>Daily dungeon</strong><span class="soft">${HERO_TEXT[u.g.hero.cls].name}, level ${u.g.hero.lvl}</span></div><p>These rules are only for the daily dungeon. Your own hero keeps its rules.</p><div class="btns"><button class="btn go" data-do="page" data-v="daily">Done</button></div></section>`;
  const talents = () => `<section class="opt pzbar"><div class="head"><strong>Daily dungeon</strong><span class="soft">${many(u.g.hero.lvl, 'point')} in all</span></div><p>These talents are only for the daily dungeon. You can reset them for free, as often as you like.</p><div class="btns"><button class="btn go" data-do="page" data-v="daily">Done</button><button class="btn" data-do="dyclear" ${spent() ? '' : 'disabled'}>Reset talents for free</button></div></section>`;
  function strip() {
    const z = u.g.puzzle, b = (how, t) => `<button class="btn ${how === 'rules' ? 'go' : ''}" data-do="dystart" data-v="${how}">${t}</button>`;
    return `<div>${z.hold ? `${b('rules', 'Go in by rules')}${b('hand', 'By hand')}` : z.done ? '<button class="btn go" data-do="dyresult">See the result</button>' : z.hand ? '<button class="btn" data-do="dyquit">Give up</button>' : '<button class="btn" data-do="dyskip">Skip to the result</button><button class="btn" data-do="dyquit">Stop</button>'}<button class="btn" data-do="home">Leave</button></div>`;
  }
  const line = () => { const g = u.g, z = g.puzzle; return z.hold ? `Floor 1 of ${z.floors}` : z.over ? far(z.over) : `Floor ${z.floor + 1} of ${z.floors}, ${time(Math.floor(secsOf(g) * 10) / 10).replace(/0( s)?$/, '$1')}<span class="far">${g.run ? `${g.run.left} left` : ''}</span>`; };

  // ---------- results ----------
  function result() {
    const z = u.g.puzzle, o = z.over, n = noted || {}, how = z.hand ? 'hand' : 'rules';
    u.ask(o.won ? 'Dungeon cleared' : o.why === 'time' ? 'The dungeon closed' : o.why === 'stuck' ? 'Your hero got stuck' : 'Your hero fell', `<p class="ptime">${far(o)}</p><p class="soft">${HOW[how]}. ${n.up ? '<b class="up">Your best today.</b>' : n.was ? `Your best today is ${far(n.was)}.` : ''}${how === 'rules' ? ' The same talents and rules always end the same way, so change something to do better.' : ''}</p>${o.won ? `<p>${o.life}% life left.</p>` : o.src ? `<p>The last hit came from: ${u.esc(o.src)}.</p>` : o.why === 'stuck' ? `<p>It made no headway for ${DAILY.idle} seconds.</p>` : ''}${log.owed ? '<p class="up">Your reward waits on the daily dungeon page when you are back with your own hero.</p>' : ''}
    <div class="btns"><button class="btn go" data-do="dyback">Back to the dungeon page</button>${how === 'hand' ? '<button class="btn" data-do="dystart" data-v="hand">Go again</button>' : ''}<button class="btn" data-do="dycode" data-v="${how}">Copy my best for a friend</button><button class="btn" data-do="home">Back to my hero</button></div>`);
  }
  async function code(how) {
    const day = today(), r = log.days[day]?.[how]; if (!r) return; const n = ++reading, text = `Dread Delvers daily dungeon, ${date(day)}, ${HOW[how].toLowerCase()}: ${far(r)}\n${await resultCode(day, how, r, u.name())}`; if (n !== reading) return;
    try { await navigator.clipboard.writeText(text); u.close(); u.toast('Result copied. Paste it to a friend'); } catch { u.ask('Your result', `<p>Select all of this and copy it.</p><textarea class="field" rows="6" readonly id="shcode">${u.esc(text)}</textarea><div class="btns"><button class="btn" data-do="close">Close</button></div>`); document.getElementById('shcode').select(); }
  }
  function pasteBox(kind, why = '') {
    const f = kind === 'friend'; u.ask(f ? "A friend's result" : 'Start from a build code', `<p>${f ? 'Paste the text your friend copied. A result by rules is played again here, so you know it is true. One by hand can only be believed.' : `It has to be a build for ${HERO_TEXT[u.g.hero.cls].name}. Talents are taken as far as ${many(u.g.hero.lvl, 'point')} go.`}</p><label for="shin"><strong>Code</strong></label><textarea id="shin" class="field" rows="5" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="DREAD-${f ? 'D' : 'B'}1…" aria-describedby="shwhy" ${why ? 'aria-invalid="true"' : ''}>${u.esc(last)}</textarea><p id="shwhy" class="down" role="alert">${why}</p><div class="btns"><button class="btn go" data-do="dyread" data-v="${kind}">${f ? 'Add it' : 'Use it'}</button><button class="btn" data-do="close">Cancel</button></div>`, { stop: false }); document.getElementById('shin').focus();
  }
  async function read(kind) {
    const text = document.getElementById('shin').value, n = ++reading, no = why => pasteBox(kind, why); last = text.slice(0, SHARE.longest + 1);
    if (kind === 'build') { const r = await readBuild(text); if (n !== reading || !here()) return; if (r.why) return no(r.why); if (r.build.cls !== u.g.hero.cls) return no(`This build is for ${HERO_TEXT[r.build.cls].name}. Today's hero is ${HERO_TEXT[u.g.hero.cls].name}.`); last = ''; u.close(); const b = r.build; set(fitPlan(u.g.puzzle.day, { skills: b.skills, rules: b.fight.list, flaskAt: b.fight.flaskAt, vialAt: b.fight.vialAt, restAt: b.fight.restAt, hits: b.hits, keep: b.keep })); return u.show('daily'); }
    const f = await readResult(text, u.version); if (n !== reading) return; if (f.why) return no(f.why); if (f.day > dayOf() + 1) return no('This result is from a day that has not come yet.');
    const own = log.days[f.day]?.[f.how]; last = ''; addFriend(log, f); keep(); given = f; const best = own && (better(own, f.r) ? '<b class="up">You did better.</b>' : better(f.r, own) ? `<b class="down">${u.esc(f.name)} did better.</b>` : '<b>You are level.</b>');
    u.ask(u.esc(f.name), `<p>${date(f.day)}, ${HOW[f.how].toLowerCase()}</p><p class="ptime">${far(f.r)}</p>${own ? `<p>Your best: ${far(own)}. ${best}</p>` : ''}<p class="${f.wrong ? 'warn' : 'soft'}">${f.wrong ? 'The code said something else. This is what their rules really do here.' : f.sure ? 'Checked: their rules give the same result here.' : f.old ? 'Not checked, because the result comes from another version of the game.' : 'Not checked. A result by hand can only be believed.'}</p><div class="btns"><button class="btn go" data-do="close">Done</button>${f.plan && here() && f.day === today() ? '<button class="btn" data-do="dyplan" data-v="friend">Try their talents and rules</button>' : ''}</div>`); u.repaint();
  }
  return {
    get on() { return DAILY.on; }, get since() { return since; }, get log() { return log; }, get live() { return byHand(); },
    get key() { const z = u.g.puzzle; return DAILY.on && JSON.stringify([z?.day, z?.hold, !!z?.over, log.owed, log.days[today()], here() && u.g.hero.skills, seen, Math.ceil(nextIn() / 6e5)]); },
    page, bar, talents, strip, line, leave: () => here() && byHand() ? quit(true) : leave(), title: () => ZONES[u.g.run ? u.g.run.z : u.g.zone].name, frame,
    pack: () => DAILY.on ? { daily: log } : {}, load(o) { if (!DAILY.on) return; log = readLog(o); keep(); }, forget() { if (since) steady(false); since = 0; }, start: () => usualPlan(u.g.puzzle.day),
    DO: {
      dyenter: enter, dyleave: () => { u.close(); leave(); }, dystart: how => { u.close(); go(how); }, dyresult: result, dyback: () => { u.close(); again({}, true); u.show('daily'); }, dyquit: () => quit(), dyquit2: v => { u.close(); if (v) return leave(); again({}, true); u.show('daily'); },
      dyskip: () => { runOut(u.g); u.g.ev = []; }, dycode: code, dyfriend: () => { last = ''; pasteBox('friend'); }, dypaste: () => { last = ''; pasteBox('build'); }, dyread: read,
      dyplan: v => { const day = u.g.puzzle.day, p = v === 'own' ? ownPlan(day) : v === 'best' ? mine().rules?.plan : v === 'friend' ? given?.plan : usualPlan(day); if (!p) return; u.close(); set(p); u.toast('Talents and rules loaded'); u.show('daily'); },
      dysee: k => { seen = seen === k ? '' : k; if (seen) requestAnimationFrame(() => document.querySelector('.dypiece')?.scrollIntoView({ block: 'nearest' })); }, dyfresh: () => { clear(); u.show('talents'); }, dyclear: clear,
      dyprize: () => { const it = takeReward(u.g, log); if (!it) return u.toast('Make room in your bag first'); keep(); u.toast(`<span class="r2">${it.name}</span> and ${DAILY.glass} riftglass are yours`); u.store(); u.repaint(); },
    },
  };
  function clear() { const h = u.g.hero; h.skills = {}; h.skillPts = h.lvl; u.g.d = null; changed(); u.toast(`${many(h.lvl, 'talent point')} to spend again`); }
  function quit(out) { if (!byHand()) { again({}, true); return u.show('daily'); } u.ask('Give up this run?', `<p>A run you give up does not count. You can start again as often as you like.</p><div class="btns"><button class="btn" data-do="dyquit2" data-v="${out ? 1 : ''}">${out ? 'Give up and leave' : 'Give up'}</button><button class="btn go" data-do="close">Keep going</button></div>`); }
}

// The puzzles and the daily dungeon behind one name. What belongs to a game in play goes to the one that is on; the rest to both.
export function pair(puzzles, daily, isDaily) {
  const now = () => isDaily() ? daily : puzzles, out = { daily, get on() { return puzzles.on; }, get since() { return now().since; }, get key() { return `${puzzles.key}${daily.key}`; }, page: () => puzzles.page(), DO: { ...puzzles.DO, ...daily.DO },
    pack: () => ({ ...puzzles.pack(), ...daily.pack() }), load(o) { puzzles.load(o); if (!o) daily.load(null); }, forget() { puzzles.forget(); daily.forget(); } };
  for (const k of ['title', 'line', 'strip', 'bar', 'frame', 'leave', 'start']) out[k] = (...a) => now()[k](...a); return out;
}
