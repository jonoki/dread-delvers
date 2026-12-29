// The Share part of the Builds page: the code of a build, a place to paste one, what it would change, and a hero to try it on. ui.js makes one of these with what it shares, as for pact-ui.js.
// Every name from a pasted code goes through x.esc, and everything else in a shared build comes from the lists of the game (see share.js).
import { traitName as nameOfTrait } from './words.js';
import * as S from './sim.js'; import * as G from './gear.js';
import { SKILLS, HEROES, ATTRS, ZONES, SLOTS, BASES, UNIQUES, RARITY, STATS, HERO_TEXT } from './content.js';
import { SHARE, PARTS, plainName, buildOf, buildCode, readBuild, fitRules, waits, pointsFor, plansFor } from './share.js';
import { madeHero, sendOut, bringHelp } from './ready.js';

export function shareScreens(x) {
  let seen = null, trial = null, last = '', code = '', reading = 0; // the build being looked at { b, lost, parts }, the one being tried { b, lost, parts, since }, the pasted text, the code shown, and which reading counts
  const mine = b => b.cls === x.g.hero.cls, lvls = n => `level ${n}`, plural = (n, t) => `${n} ${t}${n === 1 ? '' : 's'}`, sum = o => Object.values(o).reduce((a, n) => a + n, 0);
  const traitName = k => G.COND.loot.trait.pick[k] || nameOfTrait(k);
  // What this hero would have with the parts that are switched on.
  const after = s => { const p = pointsFor(x.g, s.b); return { ...p, hero: { ...x.g, hero: { ...x.g.hero, skills: s.parts.points ? p.skills : x.g.hero.skills } } }; };
  const holdsPart = (b, k) => ({ points: sum(b.skills) + sum(b.attr) > 0, plan: b.lvl > 1, rules: b.fight.list.length > 0, loot: b.loot.length > 0, equip: b.equip.length > 0, goals: Object.keys(b.goals).length > 0 })[k];
  const PAGE = { rules: 'rules', loot: 'loot', equip: 'equip', goals: 'route' }, full = k => PAGE[k] && x.full(PAGE[k]);
  // What is switched on at first: all that the code holds and that has room. The plan only when this hero has points to come before it is where the build is.
  function look(b, lost, was) {
    const parts = Object.fromEntries(Object.keys(PARTS).map(k => [k, holdsPart(b, k) && !full(k)])); if (mine(b)) { const p = pointsFor(x.g, b); parts.plan &&= p.missing > 0 || x.g.hero.lvl < b.lvl; } else parts.plan = false;
    seen = { b, lost, parts: was || parts }; preview();
  }
  const chg = (n, was, now) => `<li><span>${n}</span><span class="soft">${was}</span><b class="${was === now ? 'soft' : 'up'}">${now}</b></li>`;
  function part(s, k, note, body, count) {
    const { b, parts } = s, can = mine(b) && !full(k);
    return `<section class="shpart"><div class="row"><label for="sh-${k}"><strong>${PARTS[k]}</strong>${count ? ` <span class="soft">${count}</span>` : ''}${note ? `<br><span class="soft small">${note}</span>` : ''}${mine(b) && full(k) ? '<br><span class="down small">That page already has five rulesets. Delete one there to take this too.</span>' : ''}</label>${mine(b) ? `<input class="sw" type="checkbox" id="sh-${k}" data-shpart="${k}" ${parts[k] && can ? 'checked' : ''} ${can ? '' : 'disabled'}>` : ''}</div>${body ? `<details><summary>Look inside</summary>${body}</details>` : ''}</section>`;
  }
  const lines = (book, l, g, b) => x.asBook(book, b.cls, () => `<ol class="shrules">${l.map(r => `<li><strong>${x.title(r)}</strong><span class="soft">${x.saying(r)}</span>${g ? waitLine(g, r) : ''}</li>`).join('')}</ol>`);
  const waitLine = (g, r) => { const w = waits(g, r); return !w ? '' : `<span class="waits1">${w.skill ? `Waits until you learn ${SKILLS[w.skill].name}` : `Waits for level ${w.lvl}, when a place for it opens`}</span>`; };
  function wishes(b) {
    return b.gear.length ? `<section class="shpart"><strong>Gear it was made with</strong><br><span class="soft small">Only a wish list. You get no items from a shared build.</span><details><summary>Look inside</summary><ul class="chg shgear">${b.gear.map(it => { const kind = it.slot.replace(/\d/, ''), u = it.u && UNIQUES.find(v => v[6] === it.u), w = it.w && S.WORDS.find(v => v.id === it.w), name = u ? u[0] : w ? w.name : BASES[kind][it.b][0];
      return `<li><span>${SLOTS[it.slot]}</span><span><b class="r${w ? 'w' : it.rar}">${name}</b>${u || w ? '' : ` <span class="soft">${RARITY[it.rar].toLowerCase()}</span>`}${it.st.length ? `<br><span class="soft small">${it.st.map(traitName).join(', ')}</span>` : ''}</span></li>`; }).join('')}</ul></details></section>` : '';
  }
  function preview() {
    const s = seen, { b, lost, parts } = s, g = x.g, own = mine(b), a = own && after(s), start = HEROES[b.cls].attr, rules = own ? fitRules(a.hero, b.fight.list) : b.fight.list, waiting = own ? rules.filter(r => waits(a.hero, r)).length : 0;
    const talents = [...new Set([...(own ? Object.keys(g.hero.skills) : []), ...Object.keys(b.skills)])].filter(k => own ? g.hero.skills[k] || b.skills[k] : b.skills[k]);
    const points = own ? `<ul class="chg">${talents.map(k => chg(SKILLS[k].name, g.hero.skills[k] || 0, `${a.skills[k] || 0}${(a.skills[k] || 0) < (b.skills[k] || 0) ? ` <small class="soft">of ${b.skills[k]}</small>` : ''}`)).join('')}${Object.keys(start).map(k => chg(ATTRS[k][0], g.hero.attr[k], a.attr[k])).join('')}</ul>` : `<ul class="chg">${talents.map(k => `<li><span>${SKILLS[k].name}</span><b>${b.skills[k]}</b></li>`).join('')}${Object.keys(start).map(k => `<li><span>${ATTRS[k][0]}</span><b>${start[k] + (b.attr[k] || 0)}</b></li>`).join('')}</ul>`;
    const goals = Object.entries(b.goals).map(([z, o]) => `<li><span>${ZONES[z].name}</span><span class="soft">${x.goalSay(o)}</span></li>`).join(''), missing = own && a.missing > 0;
    const noBuild = own && x.builds().length >= x.most, none = own && !Object.keys(PARTS).some(k => parts[k]);
    const spot = document.querySelector('#box[open] .shhead') ? x.scroll() : 0, opened = spot || document.querySelector('#box[open] .shhead') ? [...document.querySelectorAll('#box .shpart details')].map(d => d.open) : []; x.ask(x.esc(b.name), `<div class="shhead"><span class="niche">${x.icon(x.face(b.cls))}</span><p><strong>${HERO_TEXT[b.cls].name}, ${lvls(b.lvl)}</strong><br><span class="soft">${b.hits.filter(Boolean).map(k => k === 'attack' ? 'Basic attack' : SKILLS[k].name).join(', ') || 'No attacks chosen'}</span></p></div>
    ${own ? '' : `<p class="warn">This build is for ${HERO_TEXT[b.cls].name}. You can try it now. To use it, play ${HERO_TEXT[b.cls].name} first and paste the code again.</p>`}${lost ? `<p class="warn">${plural(lost, 'rule')} in this code ${lost === 1 ? 'is' : 'are'} unknown to your version of the game and ${lost === 1 ? 'was' : 'were'} left out.</p>` : ''}${trial ? '<p class="soft">You are trying it now. Go back to your own hero to use it.</p>' : ''}
    ${holdsPart(b, 'points') ? part(s, 'points', own ? `${missing ? `You have the points for part of it: ${plural(a.missing, 'talent point')} ${a.missing === 1 ? 'is' : 'are'} still to come. ` : ''}Your points move for free, and come back when you switch back.` : '', points, plural(sum(b.skills), 'talent point')) : ''}
    ${own && holdsPart(b, 'plan') ? part(s, 'plan', 'New points are spent toward this build by themselves. This replaces the plans on your Talents and Stats pages.', '') : ''}
    ${holdsPart(b, 'rules') ? part(s, 'rules', waiting ? `${plural(waiting, 'rule')} will wait until you are ready for ${waiting === 1 ? 'it' : 'them'}.` : '', lines('rules', rules, a && a.hero, b), plural(b.fight.list.length, 'rule')) : ''}
    ${holdsPart(b, 'loot') ? part(s, 'loot', '', lines('loot', b.loot, null, b), plural(b.loot.length, 'rule')) : ''}${holdsPart(b, 'equip') ? part(s, 'equip', '', lines('equip', b.equip, null, b), plural(b.equip.length, 'rule')) : ''}
    ${goals ? part(s, 'goals', 'Your own route and peril stay.', `<ul class="chg">${goals}</ul>`, plural(Object.keys(b.goals).length, 'zone')) : ''}${wishes(b)}
    ${own && !trial ? `<p class="soft">${noBuild ? `You already have ${x.most} builds. Delete one on this page first.` : 'It is added as a new build. Your present build and rulesets stay as they are.'}</p>` : ''}
    <div class="btns keep">${own && !trial ? `<button class="btn go" data-do="shuse" ${noBuild || none ? 'disabled' : ''}>Use this build</button>` : ''}${trial ? '<button class="btn go" data-do="home">Back to my hero</button>' : `<button class="btn${own ? '' : ' go'}" data-do="shtry" ${x.room() || g.puzzle ? 'disabled' : ''}>Try it first</button>`}<button class="btn" data-do="close">Close</button></div>${x.room() && !trial ? '<p class="soft small">You can try a build when you are not in a group.</p>' : ''}`);
    document.querySelectorAll('#box .shpart details').forEach((d, i) => { d.open = !!opened[i]; }); x.scroll(spot);
  }
  async function shareBox(name) {
    const b = buildOf(x.g, x.mine, x.now(), name || x.now().name), n = ++reading; code = ''; const text = await buildCode(b); if (n !== reading) return; code = text;
    const has = Object.keys(PARTS).filter(k => k !== 'plan' && holdsPart(b, k)).map(k => PARTS[k].toLowerCase());
    x.ask('Share this build', `<p>Anyone can paste this code into the game to see this build, try it or use it.</p><label for="shname"><strong>Name in the code</strong></label><input id="shname" class="field" maxlength="${SHARE.name}" value="${x.esc(b.name)}" autocomplete="off"><label for="shcode"><strong>Code</strong></label><textarea id="shcode" class="field" rows="5" readonly spellcheck="false">${code}</textarea>
      <p class="soft">It holds ${has.join(', ')}${b.gear.length ? ', and your gear as a wish list' : ''}. Your items, gold and save are not in it.</p><div class="btns keep"><button class="btn go" data-do="shcopy">Copy the code</button><button class="btn" data-do="close">Close</button></div><p id="shsaid" class="up" role="status"></p>`, { stop: false });
  }
  function pasteBox(why = '') {
    x.ask('Paste a build', `<p>You see what it would change before anything happens.</p><label for="shin"><strong>Code</strong></label><textarea id="shin" class="field" rows="5" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="DREAD-B1…" aria-describedby="shwhy" ${why ? 'aria-invalid="true"' : ''}>${x.esc(last)}</textarea><p id="shwhy" class="down" role="alert">${why}</p><div class="btns keep"><button class="btn go" data-do="shread">Look at it</button><button class="btn" data-do="close">Cancel</button></div>`, { stop: false }); document.getElementById('shin').focus();
  }
  async function read() { const text = document.getElementById('shin').value, n = ++reading; last = text.slice(0, SHARE.longest + 1); const r = await readBuild(text); if (n !== reading || !document.getElementById('shin')) return; if (r.why) return pasteBox(r.why); last = ''; look(r.build, r.lost); }
  // Adds it as a build of its own, with rulesets of its own, so everything that was there stays.
  function use() {
    const { b, parts } = seen, m = x.mine, a = after(seen), know = k => k === 'attack' || a.hero.hero.skills[k], hits = b.hits.map(k => k && know(k) ? k : null), name = x.builds().some(o => o.name === b.name) ? plainName(`${b.name.slice(0, SHARE.name - 3)} ${x.builds().length + 1}`) : b.name, made = { name, hits, keep: [...b.keep], sets: {} };
    if (parts.rules && !full('rules')) { const list = fitRules(a.hero, b.fight.list); for (const r of list) if (r.as != null && !hits[r.as]) delete r.as; made.sets.rules = { ...b.fight, list }; } else { made.hits = null; made.keep = null; }
    for (const k of ['loot', 'equip']) if (parts[k] && !full(k)) made.sets[k] = { list: b[k] }; if (parts.goals && !full('goals')) made.sets.route = { goals: b.goals, detour: b.detour };
    if (parts.points) made.points = { skills: a.skills, attr: a.attr };
    x.close(); x.add(made); if (parts.plan) { m.planWas = JSON.parse(JSON.stringify({ grow: m.grow, attrs: m.attrs, by: made.name })); const p = plansFor(b); m.grow = { ...m.grow, how: 'plan', plan: p.grow }; m.attrs = { ...m.attrs, how: 'plan', plan: p.attrs }; }
    seen = null; x.done();
  }
  // A hero of the build's class and level, with gear made for it, in a zone of its level. The real hero waits, as in practice.
  function tryIt() {
    const { b, lost, parts } = seen, n = madeHero({ cls: b.cls, lvl: b.lvl, skills: b.skills, attr: b.attr, hits: b.hits, seed: 1 + Math.floor(Math.random() * 1e6) }); bringHelp(n); sendOut(n, 2); n.gold = 500;
    const rules = structuredClone(b.fight.list); n.rules = rules.length ? rules : n.rules; Object.assign(n, { flaskAt: b.fight.flaskAt, vialAt: b.fight.vialAt, restAt: b.fight.restAt, detour: b.detour, goals: structuredClone(b.goals) });
    trial = { b, lost, parts, since: Date.now() }; seen = null; x.close(); x.enter(n, b); x.toast(`Trying ${x.esc(b.name)}. Go back to your own hero from the Builds page`);
  }
  document.addEventListener('change', e => { const k = e.target.dataset?.shpart; if (!k || !seen) return; seen.parts[k] = e.target.checked; preview(); document.getElementById(`sh-${k}`)?.focus(); });
  let typing = 0; document.addEventListener('input', e => { if (e.target.id !== 'shname') return; clearTimeout(typing); const box = document.getElementById('shcode'); typing = setTimeout(async () => { const n = ++reading, text = await buildCode(buildOf(x.g, x.mine, x.now(), plainName(e.target.value, x.now().name))); if (n === reading && box.isConnected) { code = text; box.value = text; } }, 150); });
  return {
    get trying() { return !!trial; }, get since() { return trial?.since; }, forget() { trial = null; seen = null; },
    // While a build is tried this takes the place of the usual words on the Builds page.
    page() {
      if (!SHARE.on || x.g.puzzle) return ''; const m = x.mine;
      if (trial) return `<div class="shtry"><p><strong>You are trying ${x.esc(trial.b.name)}.</strong> This hero and its gear are made up. Your own hero waits.</p><div class="btns"><button class="btn go" data-do="home">Back to my hero</button><button class="btn" data-do="shlook">What is in it</button></div></div>`;
      return `<h3 id="share">Share</h3><p class="soft">Send a build to a friend as a short code, or look at one you were given.</p><div class="btns"><button class="btn" data-do="shshare">Share this build</button><button class="btn" data-do="shpaste">Paste a build</button></div>${m.planWas ? `<p class="soft small">Your points follow the plan that came with ${x.esc(m.planWas.by)}. <button class="link" data-do="shplan">Put my own plan back</button></p>` : ''}`;
    },
    // The line under a rule that can't act yet, and the places of waiting rules as the level and the list change.
    waits: r => r.early ? '<span class="waits1">Added for now. It goes away once an attack of your own rules works</span>' : SHARE.on ? waitLine(x.g, r) : '',
    refit() { const g = x.g, held = g.rules.filter(r => r.later); if (!held.length) return; let free = S.rulePlaces(g) - (g.rules.length - held.length); for (const r of held) if (r.later <= g.hero.lvl || free > 0) { delete r.later; free--; } },
    does: { shshare: () => shareBox(), shpaste: () => { last = ''; pasteBox(); }, shread: read, shuse: use, shtry: tryIt, shlook: () => { const t = trial; seen = { ...t }; preview(); },
      shcopy: async () => { const box = document.getElementById('shcode'), said = document.getElementById('shsaid'); try { await navigator.clipboard.writeText(box.value); said.textContent = 'Copied'; } catch { box.focus(); box.select(); said.textContent = 'Your browser did not allow it. The code is selected, so copy it from there'; } },
      shplan: () => { const m = x.mine, w = m.planWas; if (!w) return; m.grow = w.grow; m.attrs = w.attrs; delete m.planWas; x.toast('Your own plan is back'); x.done(); } },
    // Back to the real hero: the build that was tried is shown again, to use it or not.
    leave() { const t = trial; trial = null; x.leave((Date.now() - t.since) / 1000); look(t.b, t.lost, mine(t.b) ? t.parts : null); },
  };
}
