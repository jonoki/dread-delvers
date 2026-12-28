// The panel "Buy matches for me" on the merchant's page, and the list the player sees before buying by hand. buyer.js decides what is bought.
import * as B from './buyer.js';
import { BUYER, SLOTS } from './content.js';
const BY = { loot: ['Loot filter', 'Only what a loot rule marks "Keep it and tell me". The best of a kind is enough, so you don\'t get five belts.'], equip: ['Better gear', 'Only gear your hero would put on, and nothing you already own better.'], both: ['Both', 'Better gear first, then what your loot filter asks for.'] };
const GOAL = { damage: 'More damage', survive: 'Survives longer', even: 'Better all round', find: 'More magic find' }, WHY = x => x.why === 'loot' ? 'Your loot filter asked for it' : GOAL[x.how || x.u?.how] || 'Better gear';
// ui: { g, want(), chip, esc, pic, ask, close, toast, sound, done } from the page.
export function buyerPage(ui) {
  let key = '', last = null; // choosing takes a moment, so it is only done again when something changed
  const now = () => { const g = ui.g, b = B.buyer(g), k = JSON.stringify([g.tick < g.shop?.until, g.shop?.items.map(i => i.id), g.gold, g.hero.lvl, g.hero.attr, g.hero.skills, g.bag.map(i => i.id), g.stash.map(t => t.items.length), Object.values(g.hero.gear).map(i => i?.id), b.by, B.reserve(g), B.limit(g), b.first, b.order, ui.want()]); if (k !== key) { key = k; last = B.shopping(g, ui.want()); } return last; };
  const num = (k, label, v) => `<label class="lvnum"><span>${label}</span><input type="number" inputmode="numeric" min="0" max="${BUYER.top}" step="100" value="${v}" data-buyer="${k}"></label>`, gold = n => `${n} gold`, items = n => `${n} item${n === 1 ? '' : 's'}`;
  const tick = (k, label, on) => `<div class="row"><label for="buy${k}"><strong>${label}</strong></label><input class="sw" type="checkbox" id="buy${k}" data-buyer="${k}" ${on ? 'checked' : ''}></div>`;
  const panel = () => {
    const g = ui.g, b = B.buyer(g), here = !!g.town, p = now(), n = p.list.length, w = B.worth(g);
    return `<section class="buyer lvbox"><div class="row"><label for="abuy"><strong>Buy matches for me</strong><br><span class="soft">${b.on ? 'On every automatic visit, after flasks, repairs and your mercenary are paid' : 'Let your hero buy matching items on automatic visits to town'}</span></label><input class="sw" type="checkbox" id="abuy" data-buyer="on" ${b.on ? 'checked' : ''}></div>
      <div class="chips" role="group" aria-label="What to buy">${Object.entries(BY).map(([k, [t]]) => ui.chip('buyby', k, b.by === k, t)).join('')}</div><p class="soft small">${BY[b.by][1]}</p>
      ${tick('capped', 'Limit gold for one item', b.capped)}${b.capped ? `<div class="lvnums">${num('most', 'Most gold for one item', b.most)}</div>` : ''}
      ${tick('saving', 'Keep gold in reserve', b.saving)}${b.saving ? `<div class="chips" role="group" aria-label="How much to keep">${ui.chip('buyhow', 'fixed', b.how === 'fixed', 'Fixed amount')}${ui.chip('buyhow', 'level', b.how === 'level', 'Grows with my level')}</div>
      ${b.how === 'fixed' ? `<div class="lvnums">${num('keep', 'Gold to keep', b.keep)}</div>` : `<div class="chips" role="group" aria-label="Measured in">${ui.chip('buyunit', 'rare', b.unit === 'rare', 'Excellent rares')}${ui.chip('buyunit', 'gamble', b.unit === 'gamble', 'Gambles')}</div>
      <div class="mini"><span>Enough gold for this many ${b.unit === 'rare' ? 'excellent rares' : 'armor gambles'}</span><button class="btn" data-do="buytimes" data-v="-1" aria-label="Less in reserve" ${b.times <= BUYER.times[0] ? 'disabled' : ''}>−</button><b>${b.times}</b><button class="btn" data-do="buytimes" data-v="1" aria-label="More in reserve" ${b.times >= BUYER.times[1] ? 'disabled' : ''}>+</button></div><p class="soft small">Keeps ${gold(B.reserve(g))} now, and more as you level up.</p>`}` : ''}
      <p class="soft small">Prices at your level, ${g.hero.lvl}:</p><ul class="facts" style="grid-template-columns:1fr"><li><span>Excellent rare in the shop</span><strong>${gold(w.rare)}</strong></li><li><span>The same rare, sold</span><strong>${gold(w.sold)}</strong></li><li><span>One armor gamble</span><strong>${gold(w.gamble)}</strong></li></ul>
      <h4>When gold runs short</h4><div class="chips" role="group" aria-label="What to buy first">${ui.chip('buyfirst', 'gain', b.first === 'gain', 'Biggest upgrade first')}${ui.chip('buyfirst', 'slots', b.first === 'slots', 'Item types in my order')}</div>
      ${b.first === 'slots' ? `<p class="soft small">Tap the types in the order you want them. The rest come after, biggest upgrade first.</p><div class="chips" role="group" aria-label="Order of item types">${B.TYPES.map(k => ui.chip('buyorder', k, b.order.includes(k), `${b.order.includes(k) ? `${b.order.indexOf(k) + 1}. ` : ''}${SLOTS[k]}`)).join('')}</div>` : ''}<p class="soft small">If the first choice costs too much, the next one is tried.</p>
      <p class="soft small">${n ? `Would buy ${items(n)} now for ${gold(p.total)}.` : 'Nothing to buy right now.'}${p.short ? ` ${items(p.short)} more would fit, but ${p.short === 1 ? 'needs' : 'need'} more gold, a higher limit, a smaller reserve or room in the bag.` : ''}</p>
      <div class="btns"><button class="btn" data-do="buyall" ${here && n ? '' : 'disabled'}>${here || !n ? 'Buy matches now' : 'Buy matches in town'}</button></div>
      ${b.log.length ? `<h4>Bought for you</h4><ul class="facts turnlog">${b.log.map(l => `<li><span class="soft">${new Date(l.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span><span><strong class="r${ui.esc(String(l.rar))}">${ui.esc(l.name)}</strong> for ${gold(l.price)}. ${WHY(l)}</span></li>`).join('')}</ul>` : ''}</section>`;
  };
  const list = () => { const p = now(); ui.ask('Buy matches now?', `<div class="sells"><p>${items(p.list.length)} for <strong>${gold(p.total)}</strong>. You keep ${gold(ui.g.gold - p.total)}.</p><ul>${p.list.map(x => `<li class="good"><div class="pickit" style="grid-template-columns:44px minmax(0,1fr)"><span class="niche r${x.it.rar}">${ui.pic(x.it)}</span><span><strong class="r${x.it.rar}">${ui.esc(x.it.name)}</strong><span class="soft">${gold(x.price)}. ${WHY(x)}</span></span></div></li>`).join('')}</ul></div><div class="btns"><button class="btn go" data-do="buygo">Buy for ${gold(p.total)}</button><button class="btn" data-do="close">Not now</button></div>`); };
  return {
    panel,
    set(el) { const k = el.dataset.buyer, b = B.buyer(ui.g); if (el.type === 'checkbox') b[k] = el.checked; else if (el.value !== '') { b[k] = B.whole(el.value, b[k]); B.buyer(ui.g); } },
    said: e => `Bought ${e.n > 1 ? `${items(e.n)} for you` : `<span class="r${e.rar}">${ui.esc(e.name)}</span>`} for ${gold(e.gold)}`,
    DO: {
      buyby: v => { B.buyer(ui.g).by = v; }, buyhow: v => { B.buyer(ui.g).how = v; }, buyunit: v => { B.buyer(ui.g).unit = v; }, buytimes: v => { B.buyer(ui.g).times += +v; B.buyer(ui.g); }, buyfirst: v => { B.buyer(ui.g).first = v; },
      buyorder: v => { const l = B.buyer(ui.g).order, i = l.indexOf(v); i < 0 ? l.push(v) : l.splice(i, 1); },
      buyall: () => { if (ui.g.town && now().list.length) list(); }, buygo: () => { const got = B.purchase(ui.g, now().list); ui.close(); if (got.length) ui.done(); else ui.toast('Nothing was bought'); } },
  };
}
