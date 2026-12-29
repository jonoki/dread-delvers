// Moving a rule: by its handle or its line to another place in the list, or into another ruleset of the same page.
// `u` is what ui.js lends: the game, the rulesets, and how to draw and say things.
import * as S from './sim.js'; import * as Road from './road.js';

const $ = id => document.getElementById(id);
export function dragRules(u) {
  const { PAGES, MOST, shelf, bookNow, books, byId, listIn, holds, newId, putList, twin, title, mv, esc, store, paint, toast, ask, hideTip } = u;
  // By its handle, or anywhere on its line with the mouse. The other rules make room where it would land. Above the list wait the other rulesets of the page.
  let drag = null, near2 = null, moved3 = false;
  function lift(e, el, y0) {
    const i = +el.dataset.rule, sum = el.querySelector('.sum'), s = PAGES[bookNow()] && !u.g.puzzle ? shelf(bookNow()) : null; hideTip(); el.setPointerCapture(e.pointerId); document.documentElement.classList.add('dragging');
    drag = { id: e.pointerId, i, to: i, now: e.clientY, x: e.clientX, grab: Math.min(y0 - el.getBoundingClientRect().top, sum.offsetHeight - 8), el, high: el.offsetHeight + 9, set: null }; el.classList.add('drag');
    const slot = document.createElement('div'); slot.className = 'slot'; $('list').append(slot); drag.slot = slot;
    if (s) { const t = document.createElement('div'); t.className = 'tray'; t.innerHTML = `<span>Or drop it on a ruleset</span><div>${s.all.filter(x => x.id !== s.at).map(x => `<b data-set="${x.id}">${esc(x.name)}</b>`).join('')}${s.all.length < MOST ? '<b data-set="new">+ New ruleset</b>' : ''}</div>`; $('body').before(t); $('body').scrollTop += t.offsetHeight; drag.tray = t; }
    requestAnimationFrame(pull);
  }
  document.addEventListener('pointerdown', e => {
    moved3 = false; if (e.button || drag) return; const n = e.target.closest('.grab'), line = !n && e.pointerType === 'mouse' && e.target.closest('.rule .sum');
    if (n) lift(e, n.closest('.rule'), e.clientY); else if (line) near2 = { id: e.pointerId, x: e.clientX, y: e.clientY, el: line.closest('.rule') };
  });
  document.addEventListener('pointermove', e => { if (near2?.id === e.pointerId && Math.hypot(e.clientX - near2.x, e.clientY - near2.y) > 6) { const { el, y } = near2; near2 = null; if (el.isConnected) { moved3 = true; lift(e, el, y); } } if (drag?.id === e.pointerId) { drag.now = e.clientY; drag.x = e.clientX; } });
  document.addEventListener('click', e => { if (moved3) { moved3 = false; e.preventDefault(); e.stopPropagation(); } }, true);
  function pull() {
    if (!drag) return; const b = $('body'), r = b.getBoundingClientRect(), list = [...document.querySelectorAll('.rule')], edge = 56, over = drag.tray && [...drag.tray.querySelectorAll('[data-set]')].find(n => { const q = n.getBoundingClientRect(); return drag.x >= q.left && drag.x <= q.right && drag.now >= q.top - 4 && drag.now <= q.bottom + 4; });
    drag.set = over?.dataset.set || null; drag.tray?.querySelectorAll('[data-set]').forEach(n => n.classList.toggle('on', n === over)); drag.el.classList.toggle('away', !!over);
    if (!over && drag.now > r.top - 4 && drag.now < r.top + edge) b.scrollTop -= (r.top + edge - drag.now) / 6; if (drag.now > r.bottom - edge) b.scrollTop += Math.min(18, (drag.now - r.bottom + edge) / 6);
    const y = drag.now - $('list').getBoundingClientRect().top; drag.el.style.translate = `0 ${y - drag.grab - drag.el.offsetTop}px`;
    const high = drag.high - 9, gap = i => i > drag.i ? list[i].offsetTop + list[i].offsetHeight - high : list[i].offsetTop; drag.to = over ? drag.i : list.reduce((m, n, i) => Math.abs(gap(i) - y + drag.grab) < Math.abs(gap(m) - y + drag.grab) ? i : m, 0);
    list.forEach((n, i) => { if (i !== drag.i) n.style.translate = i > drag.i && i <= drag.to ? `0 ${-drag.high}px` : i < drag.i && i >= drag.to ? `0 ${drag.high}px` : ''; });
    Object.assign(drag.slot.style, { top: gap(drag.to) + 'px', height: high + 'px' }); drag.slot.textContent = over ? '' : drag.to === drag.i ? '' : `Place ${drag.to + 1}`;
    requestAnimationFrame(pull);
  }
  const letGo = keep => { if (!drag) return; const { i, to, tray, set } = drag; drag = null; if (tray) { const h = tray.offsetHeight; tray.remove(); $('body').scrollTop -= h; } document.documentElement.classList.remove('dragging'); if (keep && set) { paint(true); sendBox(i, set); } else if (keep && to !== i) mv(i, to); else paint(true); };
  document.addEventListener('pointerup', e => { near2 = null; if (drag?.id === e.pointerId) letGo(true); }); document.addEventListener('pointercancel', e => { near2 = null; if (drag?.id === e.pointerId) letGo(false); });
  // A rule for another ruleset of the same page: moved there or copied, at the same height in the list if there is room.
  let sending = null; const roomIn = k => k === 'rules' ? S.rulePlaces(u.g) : 12;
  function sendBox(i, id) {
    const k = bookNow(), s = shelf(k), r = books()[i]; if (!r) return; sending = { k, i, id }; const t = id && (id === 'new' ? null : byId(s.all, id)), full = t && listIn(k, t.d).length >= roomIn(k);
    if (!id) return ask('Send to another ruleset', `<p>${title(r)}</p><div class="pick one">${s.all.filter(x => x.id !== s.at).map(x => `<button data-do="sendto" data-v="${x.id}"><span>${esc(x.name)}<br><span class="soft small">${listIn(k, x.d).length} of ${roomIn(k)} rules</span></span></button>`).join('')}${s.all.length < MOST ? '<button data-do="sendto" data-v="new"><span>New ruleset<br><span class="soft small">Starts with only this rule</span></span></button>' : ''}</div>`, { stop: false });
    ask(t ? `Send to ${esc(t.name)}` : 'Send to a new ruleset', `<p>${title(r)}</p><p class="soft">${full ? 'That ruleset is full. Remove a rule there first.' : 'You stay on this ruleset.'}</p><div class="btns"><button class="btn go" data-do="send" data-v="move" ${full ? 'disabled' : ''}>Move it</button><button class="btn go" data-do="send" data-v="copy" ${full ? 'disabled' : ''}>Copy it</button><button class="btn" data-do="close">Cancel</button></div>`, { stop: false });
  }
  function send(how) {
    const { k, i, id } = sending, s = shelf(k); u.close(); if (bookNow() !== k || !books()[i]) return; const here = JSON.stringify(books()), was = JSON.stringify(s.all.map(x => [x.id, x.d])); let t = byId(s.all, id);
    if (id === 'new') { t = { id: newId(), name: `${PAGES[k]} ${s.all.length + 1}`, d: { ...holds(k), [k === 'route' ? 'road' : 'list']: [] } }; s.all.push(t); }
    const l = listIn(k, t.d); l.splice(Math.min(i, l.length), 0, twin(books()[i])); if (how === 'move') { books().splice(i, 1); u.fold(); } if (k === 'route') Road.changed(u.g);
    const back = () => { const old = new Map(JSON.parse(was)); s.all = s.all.filter(x => old.has(x.id)); for (const x of s.all) if (x.id !== s.at) x.d = old.get(x.id); putList(k, JSON.parse(here)); u.fold(); };
    u.undo([k, back]); store(); paint(true); toast(`${how === 'move' ? 'Moved' : 'Copied'} to <strong>${esc(t.name)}</strong>. <u>Undo</u>`, 'tap', 'unsend'); $('toasts').lastChild?.classList.add('own');
  }
  return {
    get busy() { return !!drag; }, letGo,
    DO: { sendto: v => sendBox(sending.i, v), send: v => send(v), sendrule: v => { sending = { i: +v }; sendBox(+v, null); } },
  };
}
