// The panel "Gamble for me" on the gambler's page. autogamble.js decides what happens.
import * as S from './sim.js';
import * as A from './autogamble.js';
import { reserve } from './buyer.js';
import { AUTOGAMBLE, BUYER, SLOTS } from './content.js';
const NAME = { weapon: 'Weapon', armour: 'Any armor', jewelry: 'Any jewelry', charm: 'Charm' }, name = k => NAME[k] || SLOTS[k];
// ui: { g, chip, esc } from the page.
export function autogamblePage(ui) {
  const gold = n => `${n.toLocaleString('en-US')} gold`, WAIT = { none: 'Choose at least one thing to gamble for.', gold: () => `Starts when you have ${gold(A.gambler(ui.g).above)}. You have ${ui.g.gold}.`, keep: () => `Waits, because it would go under your reserve of ${gold(reserve(ui.g))}.`, full: `Waits until more than ${AUTOGAMBLE.free} bag places are free.` };
  return {
    panel() {
      const g = ui.g, a = A.gambler(g), why = A.waits(g), low = A.lowest(g)[0], r = reserve(g), say = WAIT[why];
      return `<section class="buyer lvbox" id="autogamble"><div class="row"><label for="agon"><strong>Gamble for me</strong><br><span class="soft">On automatic visits to town, when you have gold to spare</span></label><input class="sw" type="checkbox" id="agon" data-ag="on" ${a.on ? 'checked' : ''}></div>
      ${a.on ? `<div class="lvnums"><label class="lvnum"><span>Start when I have this much gold</span><input type="number" inputmode="numeric" min="0" max="${BUYER.top}" step="500" value="${a.above}" data-ag="above" data-buyer="above"></label></div>
      <p class="soft small">${r ? `Stops at your reserve of ${gold(r)}` : 'You have no reserve, so it can spend all your gold'}. <button class="link" data-do="agkeep">Change the reserve</button></p>
      <div class="row"><label for="agtrip"><strong>Go to town for it</strong><br><span class="soft">After a cleared zone, once you have that much. Not in a room</span></label><input class="sw" type="checkbox" id="agtrip" data-ag="trip" ${a.trip ? 'checked' : ''}></div>
      ${S.highOpen(g) ? `<div class="row"><label for="aghigh"><strong>High stakes</strong><br><span class="soft">Uses a Radiant gem each time while you have any, then goes on without</span></label><input class="sw" type="checkbox" id="aghigh" data-ag="high" ${a.high ? 'checked' : ''}></div>` : ''}
      <div class="chips" role="group" aria-label="How to choose">${ui.chip('aghow', 'pick', a.how === 'pick', 'What I choose')}${ui.chip('aghow', 'low', a.how === 'low', 'My lowest item level')}</div>
      ${a.how === 'pick' ? `<div class="chips" role="group" aria-label="Item types">${S.GAMBLES.map(k => ui.chip('agwhat', k, a.what.includes(k), name(k))).join('')}</div><div class="chips" role="group" aria-label="Exact slots">${S.GAMBLE_SLOTS.map(k => ui.chip('agwhat', k, a.what.includes(k), name(k))).join('')}</div><p class="soft small">It takes turns between everything you choose. An exact slot costs half as much again as its group.</p>`
        : `<p class="soft small">${low ? `Now: ${name(low.slot).toLowerCase()}, ${low.il ? `item level ${low.il}` : 'empty'}, for ${gold(S.gamblePrice(g, low.kind))} each.` : 'Every slot is locked.'} Locked items and charms are left out.</p>`}
      ${say ? `<p class="small warn">${typeof say === 'function' ? say() : say}</p>` : ''}<p class="soft small">At most ${AUTOGAMBLE.most} items a visit. Turn on bag sorting to clear out what you don't need.</p>` : ''}
      ${a.log.length ? `<h4>Won for you</h4><ul class="facts turnlog">${a.log.map(l => `<li><span class="soft">${new Date(l.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span><span><strong class="r${ui.esc(String(l.rar))}">${ui.esc(l.name)}</strong> Item level ${Math.round(+l.il) || 0}, for ${gold(Math.round(+l.price) || 0)}</span></li>`).join('')}</ul>` : ''}</section>`;
    },
    set(el) { const a = A.gambler(ui.g); if (el.type === 'checkbox') { a[el.dataset.ag] = el.checked; ui.g.spree = false; } else if (el.value !== '') { a.above = el.value; A.gambler(ui.g); a.above = +a.above; } },
    said: e => `Gambled ${gold(e.gold)} on ${e.n} item${e.n > 1 ? 's' : ''}. Best: <span class="r${e.rar}">${ui.esc(e.name)}</span>`,
    DO: { aghow: v => { A.gambler(ui.g).how = v; }, agwhat: v => { const l = A.gambler(ui.g).what, i = l.indexOf(v); i < 0 ? l.push(v) : l.splice(i, 1); } },
  };
}
