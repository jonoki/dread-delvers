// Sharing one ruleset: a code to copy, a box to paste one, a teammate in the room to send it to, and a look at the rules before anything is kept. ui.js makes one of these with what it shares.
// Names from a code or a teammate go through x.esc. Everything else in a ruleset comes from the lists of the game (see rulesets.js).
import * as G from './gear.js';
import { ZONES, HERO_TEXT } from './content.js';
import { SHARE } from './share.js';
import { KINDS, cleanSet, setCode, readSet, fitSet, sells } from './rulesets.js';

const STAYS = { sets: ['fixed set stays out, because it is made of your own items', 'fixed sets stay out, because they are made of your own items'], route: ['rule stays out, because it is unfinished or changes to another of your routes', 'rules stay out, because they are unfinished or change to another of your routes'] }, PART = ['unfinished rule stays out', 'unfinished rules stay out'];
export function rulesetScreens(x) {
  let seen = null, code = '', last = '', reading = 0, count = 0; const got = []; // the ruleset being looked at { set, lost, from, id }, the code shown, the text pasted, which reading counts, and what teammates sent
  const many = (n, t) => `${n} ${t}${n === 1 ? '' : 's'}`, mates = () => x.mates().filter(p => !p.gone);

  const fit1 = set => fitSet(x.g, set, x.hits(), x.skill());
  // The first ruleset of every page is called Main, which tells another player nothing.
  const called = (k, name) => name === 'Main' ? `${HERO_TEXT[x.g.hero.cls].name} ${{ rules: 'fight', loot: 'loot', equip: 'equip', sets: 'gear', route: 'route' }[k]}` : name;

  // ---------- giving one away ----------
  async function share(k) {
    const { name, d } = x.now(k), r = cleanSet({ k, cls: x.g.hero.cls, name: called(k, name), d }), n = ++reading; if (r.why) return x.toast(r.lost ? 'These rules are unfinished or made of your own items, so nobody else could use them' : 'This ruleset has no rules yet');
    const text = await setCode(r.set); if (n !== reading) return; code = text; const team = mates();
    x.ask('Share this ruleset', `<p><strong>${x.esc(r.set.name)}</strong> <span class="soft">${KINDS[k]}, ${many(r.set.d.list?.length || r.set.d.road.length, 'rule')}</span></p>${r.lost ? `<p class="warn">${r.lost} ${(STAYS[k] || PART)[r.lost === 1 ? 0 : 1]}.</p>` : ''}
      ${team.length ? `<h3>Send to a teammate</h3><div class="btns">${team.map(p => `<button class="btn go" data-do="rssend" data-v="${p.who}">${x.esc(p.name)}</button>`).join('')}</div><h3>Or as a code</h3>` : '<p>Anyone can paste this code into the game to see the rules and keep them.</p>'}
      <label for="shcode"><strong>Code</strong></label><textarea id="shcode" class="field" rows="4" readonly spellcheck="false">${code}</textarea><div class="btns keep"><button class="btn ${team.length ? '' : 'go'}" data-do="shcopy">Copy the code</button><button class="btn" data-do="close">Close</button></div><p id="shsaid" class="up" role="status"></p>`, { stop: false });
  }
  function send(who) { const p = mates().find(p => p.who === +who), said = document.getElementById('shsaid'), ok = p && x.send(p.who, code); if (said) said.textContent = ok ? `Sent to ${p.name}` : p ? 'Wait a moment before you send again' : 'That teammate is not here now'; }

  // ---------- getting one ----------
  function paste(why = '') {
    x.ask('Paste a ruleset', `<p>You see the rules before anything is kept.</p><label for="rsin"><strong>Code</strong></label><textarea id="rsin" class="field" rows="4" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="DREAD-R1…" aria-describedby="rswhy" ${why ? 'aria-invalid="true"' : ''}>${x.esc(last)}</textarea><p id="rswhy" class="down" role="alert">${why}</p><div class="btns keep"><button class="btn go" data-do="rsread">Look at it</button><button class="btn" data-do="close">Cancel</button></div>`, { stop: false }); document.getElementById('rsin').focus();
  }
  async function read() { const text = document.getElementById('rsin').value, n = ++reading; last = text.slice(0, SHARE.longest + 1); const r = await readSet(text); if (n !== reading || !document.getElementById('rsin')) return; if (r.why) return paste(r.why); last = ''; seen = { ...r }; look(); }
  // From a teammate. Gives what to say about it, or null when nobody can read it. Only the last few wait.
  async function receive(name, text) { const r = await readSet(text); if (r.why) return null; const o = { ...r, from: name, id: ++count }; got.push(o); if (got.length > 6) got.shift(); x.done(); return { id: o.id, name: x.esc(r.set.name), kind: KINDS[r.set.k] }; }
  const drop = id => { const i = got.findIndex(o => o.id === +id); if (i >= 0) got.splice(i, 1); };
  // What waits for an answer, on the page it belongs to (k) or all of it in the room.
  const waiting = k => got.filter(o => !k || o.set.k === k).map(o => `<div class="note rsgot"><p><strong>${x.esc(o.from)}</strong> sent you a ruleset: <strong>${x.esc(o.set.name)}</strong> <span class="soft">${KINDS[o.set.k]}</span></p><div class="btns"><button class="btn go" data-do="rslook" data-v="${o.id}">Look at it</button><button class="btn" data-do="rsno" data-v="${o.id}">No thanks</button></div></div>`).join('');

  const gearWords = r => `Wear the gear with the most ${G.naming(r.best)}${r.min.length ? `, with at least ${r.min.map(m => `${G.MEASURES[m.k].show(m.n)} ${G.naming(m)}`).join(' and ')}` : ''}`;
  function rows(set, d) {
    if (set.k === 'route') return d.road.map(r => { const s = x.said(r); return [s.title, s.say]; });
    return x.asBook(set.k, x.g.hero.cls, () => d.list.map(r => set.k === 'sets' ? [x.title(r), `When: ${x.saying(r)}<br>${gearWords(r)}`] : [x.title(r), x.saying(r) + (set.k === 'rules' ? x.waits(r) : '')]));
  }
  // The settings that belong to the ruleset beside its rules.
  function also(k, d) {
    if (k === 'rules') return `<p class="soft">Life flask below ${d.flaskAt}% life, spirit flask below ${d.vialAt}% spirit, rest until ${d.restAt}% life.</p>`; if (k !== 'route') return ''; const goals = Object.entries(d.goals), w = d.watch, l = [w.gold && `less than ${w.gold} gold an hour`, w.secs && `more than ${w.secs} seconds`, w.deaths && many(w.deaths, 'defeat')].filter(Boolean);
    return `<p class="soft">${d.detour ? `Walks up to ${many(d.detour, 'pace')} for a chest or shrine.` : 'Makes no detours.'} ${w.on && l.length ? `Drops zones with ${l.join(', ')}.` : 'Drops no zones.'}</p>${goals.length ? `<details><summary>Goals for ${many(goals.length, 'zone')}</summary><ul class="chg">${goals.map(([z, o]) => `<li><span>${ZONES[z].name}</span><span class="soft">${x.goalSay(o)}</span></li>`).join('')}</ul></details>` : ''}`;
  }
  function look() {
    const { set, lost, from } = seen, { k } = set, fit = fit1(set), l = fit.d.list || fit.d.road, sold = sells({ k, d: fit.d }), full = x.full(k), away = x.away(), can = l.length && !full && !away, hit = k === 'rules' && l.some(r => r.as != null);
    x.ask(x.esc(set.name), `<div class="shhead"><span class="niche">${x.icon(x.face(set.cls))}</span><p><strong>${KINDS[k]} ruleset</strong><br><span class="soft">Made for ${HERO_TEXT[set.cls].name}${from ? `, sent by ${x.esc(from)}` : ''}</span></p></div>
      ${lost ? `<p class="warn">${many(lost, 'rule')} in it ${lost === 1 ? 'is' : 'are'} unknown to your version of the game and ${lost === 1 ? 'was' : 'were'} left out.</p>` : ''}${fit.lost ? `<p class="warn">${many(fit.lost, 'rule')} ${fit.lost === 1 ? 'needs a talent' : 'need talents'} of ${HERO_TEXT[set.cls].name} and ${fit.lost === 1 ? 'is' : 'are'} left out.</p>` : ''}
      ${sold ? `<p class="warn">${many(sold, 'rule')} here ${sold === 1 ? 'sells' : 'sell'} items by ${sold === 1 ? 'itself' : 'themselves'}. Read ${sold === 1 ? 'it' : 'them'} before you use this filter.</p>` : ''}
      ${l.length ? `<ol class="shrules">${rows(set, fit.d).map(([a, b]) => `<li><strong>${a}</strong><span class="soft">${b}</span></li>`).join('')}</ol>${also(k, fit.d)}` : '<p>No rule is left that your hero could use.</p>'}${hit ? '<p class="soft">Rules for the primary, secondary and alternate attack use your own three attacks.</p>' : ''}${fit.swapped ? `<p class="soft">Skill damage is measured by ${x.skillName()} here, because your hero is of another class.</p>` : ''}
      <p class="${full || away ? 'down' : 'soft'}">${away ? 'Go back to your own hero to keep it.' : full ? `You already have ${x.most} rulesets on the ${KINDS[k]} page. Delete one there first.` : 'It is added as a new ruleset. Yours stay as they are.'}</p>
      <div class="btns keep"><button class="btn go" data-do="rskeep" data-v="1" ${can ? '' : 'disabled'}>Keep and use it</button><button class="btn" data-do="rskeep" ${can ? '' : 'disabled'}>Keep it for later</button><button class="btn" data-do="close">Close</button></div>`);
  }
  function keep(use) { if (!seen) return; const { set, id } = seen, fit = fit1(set); if (!(fit.d.list || fit.d.road).length || x.full(set.k) || x.away()) return look(); seen = null; if (id) drop(id); x.close(); const name = x.add(set.k, set.name, fit.d, !!use); x.toast(`<strong>${x.esc(name)}</strong> ${use ? 'is on' : `waits on the ${KINDS[set.k]} page`}`); x.open(set.k); }
  return {
    receive, waiting: k => SHARE.sets ? waiting(k) : '', get key() { return got.map(o => o.id).join(); },
    links: k => SHARE.sets ? ` <button class="link" data-do="rsshare" data-v="${k}">Share</button> <button class="link" data-do="rspaste" data-v="${k}">Paste one</button>` : '',
    does: { rsshare: share, rspaste: () => { last = ''; paste(); }, rsread: read, rssend: send, rskeep: keep, rslook: id => { const o = got.find(o => o.id === +id); if (!o) return; seen = o; look(); }, rsno: id => { drop(id); x.done(); } },
  };
}
