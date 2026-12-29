// The Ask an AI page: a text about the hero to copy, a place to paste the answer, and what the suggested rules would change. ui.js makes one of these with what it shares, as for share-ui.js.
// The answer comes from outside. Its free text goes through x.esc, and its rules are put together from the lists of the game (see advice.js).
import { ADVICE, ASK, adviceText, readAdvice, asleep } from './advice.js';
import { fitRules } from './share.js'; import { on, missing } from './road.js';

const PART = { fight: ['rules', 'Fight rules'], route: ['route', 'Route rules'], loot: ['loot', 'Loot filter'], equip: ['equip', 'Equip rules'] };
const HOW = { new: 'New', changed: 'Changed', moved: 'Moved', gone: 'Removed' }, SET = { flaskAt: ['Drink a life flask below', '%'], vialAt: ['Drink a spirit flask below', '%'], restAt: ['Rest between fights until', '%'] };
export function adviceScreens(x) {
  let seen = null, last = '', question = ''; // the advice being looked at { a, parts }, the pasted text, the player's question
  const plural = (n, t) => `${n} ${t}${n === 1 ? '' : 's'}`, scrap = document.createElement('template');
  const flat = html => { scrap.innerHTML = html; scrap.content.querySelectorAll('.as,.mtag,svg').forEach(e => e.remove()); return scrap.content.textContent.replace(/\s+/g, ' ').trim(); };
  const title = (k, r) => k === 'route' ? x.route(r).title : x.title(r), saying = (k, r) => k === 'route' ? x.route(r).say : x.saying(r); // route rules have words of their own
  const words = (kind, r) => kind === 'route' ? r.a === 'load' ? 'Change to another of my saved routes' : flat(`${x.route(r).title}. ${x.route(r).say}`) : x.asBook(PART[kind][0], () => `${flat(x.title(r))}. When: ${flat(x.saying(r).replace(/<br>/g, ' '))}`);
  const text = () => adviceText(x.g, { loot: x.mine.loot, equip: x.mine.equip, hits: x.hits(), question, words, routes: x.routes(), version: x.version });
  const now = () => { const g = x.g; return { rules: g.rules, flaskAt: g.flaskAt, vialAt: g.vialAt ?? 25, restAt: g.restAt, loot: x.mine.loot, equip: x.mine.equip, hits: x.hits(), route: on(g) ? g.road.rules.filter(r => !missing(r).length) : null, routes: x.routes(), zones: g.unlocked }; };
  const stamp = () => { const { zones, ...o } = now(); return JSON.stringify(o); }; // a newly reached zone changes no rule
  const say = (id, t) => { const e = document.getElementById(id); if (e) e.textContent = t; };

  function copyBox() {
    x.ask('Copy for an AI', `<label for="aiq"><strong>Your question</strong></label><textarea id="aiq" class="field" rows="3" maxlength="${ADVICE.question}" placeholder="${ASK}">${x.esc(question)}</textarea>
      <p class="soft">The text holds your hero, worn gear, rules and last defeats. It has no room codes, player names or chat, unless you type them in your question.</p><div class="btns keep"><button class="btn go" data-do="aicopy">Copy the text</button><button class="btn" data-do="aipaste">Paste the answer</button></div><p id="aisaid" class="up" role="status"></p>
      <details><summary>Look at the text</summary><label class="hide" for="aitext">Text for the AI</label><textarea id="aitext" class="field" rows="12" readonly spellcheck="false"></textarea></details>`, { stop: false });
    const all = document.getElementById('aitext'); all.closest('details').addEventListener('toggle', () => { all.value = text(); });
  }
  async function copy() {
    const t = text(), all = document.getElementById('aitext'); all.value = t;
    try { await navigator.clipboard.writeText(t); say('aisaid', 'Copied. Paste it into Claude, ChatGPT or another AI, then bring the answer back here.'); }
    catch { all.closest('details').open = true; all.focus(); all.select(); say('aisaid', 'Your browser did not allow it. The text is selected below, so copy it from there.'); }
  }
  function pasteBox(why = '') {
    x.ask('Paste the answer', `<p>Copy the whole answer of the AI and paste it here. You see every change before anything happens.</p><label for="aiin"><strong>Answer</strong></label><textarea id="aiin" class="field" rows="7" spellcheck="false" autocomplete="off" autocapitalize="off" aria-describedby="aiwhy" ${why ? 'aria-invalid="true"' : ''}>${x.esc(last)}</textarea><p id="aiwhy" class="down" role="alert">${x.esc(why)}</p><div class="btns keep"><button class="btn go" data-do="airead">Look at it</button><button class="btn" data-do="close">Cancel</button></div>`, { stop: false }); document.getElementById('aiin').focus();
  }
  function read() {
    last = document.getElementById('aiin').value.slice(0, ADVICE.longest + 1); const a = readAdvice(last, x.g.hero.cls, now()); if (a.why) return pasteBox(a.why); last = '';
    if (a.fight) a.fight.list = fitRules(x.g, a.fight.list); seen = { a, cls: x.g.hero.cls, was: stamp(), parts: Object.fromEntries(Object.keys(PART).map(k => [k, !!a[k] && !x.full(PART[k][0]) && !(k === 'equip' && buys())])) }; preview();
  }
  const buys = () => !!x.g.buyer?.on; // the merchant may buy what an equip rule wants
  const waitLine = r => { const t = asleep(x.g, r); return t ? `<span class="waits1">${t}</span>` : ''; };
  function part(k) {
    const p = seen.a[k]; if (!p) return ''; const [page, name] = PART[k], full = x.full(page), rows = p.rows.filter(r => r.how !== 'same'), n = p.rows.length - rows.length, at = new Map(p.rows.filter(r => r.how !== 'gone').map((r, i) => [r, p.list[i]]));
    const body = x.asBook(page, () => `<ul class="aidiff">${rows.map(r => `<li class="ai-${r.how}"><b class="aitag">${HOW[r.how]}</b><div><strong>${title(k, r.r)}</strong><span class="soft">${saying(k, r.r)}</span>${r.was ? `<span class="aiwas">Before: ${title(k, r.was)}. ${saying(k, r.was)}</span>` : ''}${r.why ? `<span class="aiwhy">“${x.esc(r.why)}”</span>` : ''}${k === 'fight' && r.how !== 'gone' ? waitLine(at.get(r)) : ''}</div></li>`).join('')}${(p.sets || []).map(s => `<li class="ai-changed"><b class="aitag">${HOW.changed}</b><div><strong>${SET[s][0]} ${p[s]}${SET[s][1]}</strong><span class="aiwas">Before: ${now()[s]}${SET[s][1]}</span></div></li>`).join('')}</ul>
      <details><summary>The whole list in its new order</summary><ol class="shrules">${p.list.map(r => `<li><strong>${title(k, r)}</strong><span class="soft">${saying(k, r)}</span></li>`).join('')}</ol></details>`);
    const note = k === 'loot' ? 'These only add finds to keep. Your own loot rules stay.' : k === 'equip' ? 'What your hero takes off goes to your bag. Your own Bag sorting settings decide what happens to it there.' + (buys() ? ' <b class="down">Automatic buying is on, so the merchant may also buy items that these rules want. This part is off until you switch it on.</b>' : '') : n ? `${plural(n, 'rule')} ${n === 1 ? 'stays' : 'stay'} as ${n === 1 ? 'it is' : 'they are'}.` : '';
    return `<section class="shpart"><div class="row"><label for="ai-${k}"><strong>${name}</strong><br><span class="soft small">${note}</span>${full ? `<br><span class="down small">That page already has ${x.most} rulesets. Delete one there to use this.</span>` : ''}</label><input class="sw" type="checkbox" id="ai-${k}" data-aipart="${k}" ${seen.parts[k] ? 'checked' : ''} ${full ? 'disabled' : ''}></div>${p.idle ? '<p class="warn">No rule in this list attacks at any time, as yours does. Your hero uses its plain attack when nothing else fits.</p>' : ''}${p.warn ? `<p class="warn">${p.warn}</p>` : ''}${body}</section>`;
  }
  function preview() {
    const { a, parts } = seen, any = Object.keys(PART).some(k => a[k]);
    x.ask('What the AI suggests', `${a.note ? `<blockquote class="ainote">${x.esc(a.note)}</blockquote>` : ''}${a.lost.length ? `<div class="warn"><p>${plural(a.lost.length, 'suggestion')} ${a.lost.length === 1 ? 'was' : 'were'} left out:</p><ul>${a.lost.slice(0, 8).map(l => `<li>${PART[l.kind][1]}${l.n ? `, rule ${l.n}` : ''}: ${x.esc(l.why)}</li>`).join('')}${a.lost.length > 8 ? `<li>and ${a.lost.length - 8} more</li>` : ''}</ul></div>` : ''}
      ${any ? Object.keys(PART).map(part).join('') : '<p>There is nothing here that would change your rules.</p>'}
      ${any ? '<p class="soft">Each part becomes a ruleset of its own, named AI advice. Your present rulesets stay, and you can go back with one tap.</p>' : ''}<div class="btns keep">${any ? `<button class="btn go" data-do="aiuse" ${Object.keys(PART).some(k => parts[k]) ? '' : 'disabled'}>Use these rules</button>` : ''}<button class="btn" data-do="aipaste">Paste another</button><button class="btn" data-do="close">Close</button></div>`, { stop: false });
  }
  function use() {
    if (!seen) return; const { a, parts, cls, was } = seen; if (cls !== x.g.hero.cls || was !== stamp()) { seen = null; x.close(); return x.toast('Your rules changed in the meantime. Paste the answer once more'); }
    const m = x.mine, done = {}; for (const k of Object.keys(PART)) if (a[k] && parts[k] && !x.full(PART[k][0])) done[PART[k][0]] = x.put(PART[k][0], k === 'fight' ? { list: a.fight.list, flaskAt: a.fight.flaskAt, vialAt: a.fight.vialAt, restAt: a.fight.restAt } : k === 'route' ? { road: a[k].list } : { list: a[k].list });
    seen = null; x.close(); if (!Object.keys(done).length) return; m.advice = { ...m.advice }; for (const [k, o] of Object.entries(done)) { const p = m.advice[k]; m.advice[k] = p?.id === o.was ? { id: o.id, was: p.was } : o; } x.toast('Your hero follows the suggested rules now'); x.done();
  }
  document.addEventListener('input', e => { if (e.target.id === 'aiq') question = e.target.value.slice(0, ADVICE.question); });
  document.addEventListener('change', e => { const k = e.target.dataset?.aipart; if (!k || !seen) return; seen.parts[k] = e.target.checked; const b = document.querySelector('#box [data-do=aiuse]'); if (b) b.disabled = !Object.values(seen.parts).some(Boolean); });
  return {
    page() {
      const n = x.g.falls?.length || 0, used = Object.entries(x.mine.advice || {}).filter(([k, o]) => x.using(k, o));
      return `<p>Let an AI such as Claude or ChatGPT look at your hero. It can tell you why you die and suggest better rules.</p>${used.length ? `<div class="shtry aion"><p><strong>You are using rules from an AI.</strong> Your own are still there.</p><div class="btns"><button class="btn" data-do="aiback">Go back to my own rules</button></div></div>` : ''}
      <ol class="aisteps"><li><div><strong>Copy your hero</strong><span class="soft">Your build, worn gear and rules${n ? `, and your last ${n === 1 ? 'defeat' : `${n} defeats`}` : ''}, as one text.</span><button class="btn go" data-do="aiask">Copy for an AI</button></div></li><li><div><strong>Ask the AI</strong><span class="soft">Paste the text into any AI chat and read its answer.</span></div></li><li><div><strong>Bring the answer back</strong><span class="soft">You see each change and decide. Advice can only change rules. It can't sell, buy, trade or delete items.</span><button class="btn" data-do="aipaste">Paste the answer</button></div></li></ol>`;
    },
    does: { aiask: copyBox, aicopy: copy, aipaste: () => { last = ''; pasteBox(); }, airead: read, aiuse: use, aiopen: () => x.open(),
      aiback: () => { const m = x.mine; let n = 0; for (const [k, o] of Object.entries(m.advice || {})) if (x.back(k, o)) n++; delete m.advice; x.toast(n ? 'Your own rules are back' : 'These rules are no longer in use'); x.done(); } },
  };
}
