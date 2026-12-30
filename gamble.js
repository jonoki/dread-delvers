// Two pages of the town: gambling gold for an item of a class, and what a repair costs and why.
// The rules are in sim.js: GAMBLES, gambleOdds, gambleLevels, gamblePrice, gamble, repairParts, repairPrice.
import * as S from './sim.js';
import { picUrl } from './sprites.js';
import { kindOf } from './stones.js';
import { SLOTS, slotOf, RARITY, TOWN } from './content.js';

export const GAMBLES = !!S.gamble;
const KINDS = { weapon: ['Weapon', 'sword', 'Any type of weapon'], armour: ['Armor', 'coat', 'Any piece you wear, or an offhand item'], jewelry: ['Jewelry', 'ring', 'A ring or an amulet'], charm: ['Charm', 'charm', 'Takes a bag place when worn'] };
for (const [k, pic] of Object.entries({ offhand: 'shield', helm: 'helm', body: 'coat', hands: 'gloves', belt: 'belt', feet: 'boots', ring: 'ring', amulet: 'amulet' })) KINDS[k] = [SLOTS[k], pic, 'One exact slot'];
const LAST = 6, tint = it => `r${it.word ? 'w' : it.rar}`, num = v => Math.round(v * 10) / 10;

// u: g, esc, pic, traits, baseLine(it), gems(it), who(it), row(it, why, extra, button), gate(), inTown(), wear(it) -> { no, say }, can store: near(), full(), store(it), sell(it), sound(it), bought(), top(), toast
export function gambling(u) {
  let list = [], shown = null, visit = null, whose = null, open = false; // what came out on this visit, newest first: { it, kind, sold }
  const same = (l, it) => l.some(x => x?.id === it.id);
  function where({ it, sold }) {
    const g = u.g; return same(Object.values(g.hero.gear), it) ? 'worn' : same(g.bag, it) ? 'bag' : same(g.stash.flatMap(t => t.items), it) ? 'stash' : same(Object.values(g.mercs || {}).flatMap(m => Object.values(m.gear || {})), it) ? 'merc' : sold != null ? 'sold' : 'gone';
  }
  const say = x => ({ worn: 'You wear it', bag: 'In your bag', stash: 'In your stash', merc: 'Your mercenary wears it', sold: `Sold for ${x.sold} gold`, gone: 'No longer with you' })[where(x)];
  // A new visit, or another hero, starts with an empty list. After leaving town the last one stays to look at.
  function fresh() { const g = u.g; if (whose !== g || (g.town && g.town !== visit)) { if (whose !== g || visit) list = [], shown = null; whose = g; visit = g.town || visit; } }
  const short = k => { const g = u.g, p = S.gamblePrice(g, k); return !u.inTown() ? 'Only in town' : g.bag.length >= S.bagSize(g) ? 'Your bag is full' : g.gold < p ? `You need ${p - g.gold} more gold` : ''; };
  // Kinds with the same odds share a line.
  function odds() {
    const l = Object.entries(Object.groupBy(S.GAMBLES, k => { const o = S.gambleOdds(k); return `${o.unique},${o.rare}`; })), [lo, hi] = S.gambleLevels(u.g);
    return `<dl class="gbodds">${l.map(([o, ks]) => { const [un, ra] = o.split(',').map(Number), names = ks.map((k, i) => i ? KINDS[k][0].toLowerCase() : KINDS[k][0]), t = [[un, 3], [ra, 2]].filter(x => x[0]).map(([n, r]) => `<b class="r${r}">${num(n)}% ${RARITY[r].toLowerCase()}</b>`); return `<dt>${names.length > 1 ? `${names.slice(0, -1).join(', ')} or ${names.at(-1)}` : names[0]}</dt><dd>${t.length ? `${t.join(', ')}, otherwise <b class="r1">magic</b>` : 'Always <b class="r1">magic</b>'}</dd>`; }).join('')}<dt>Item level</dt><dd>${lo === hi ? lo : `${lo} to ${hi}`} <span class="soft">at your hero's level ${u.g.hero.lvl}</span></dd></dl>`;
  }
  function cards() {
    return `<div class="gbpick">${S.GAMBLES.map(k => { const [n, pic, what] = KINDS[k], no = short(k); return `<article><span class="niche"><img class="pic" src="${picUrl('icon-' + pic)}" width="48" height="48" alt=""></span><div><h4>${n}</h4><span class="soft small">${what}</span></div><p><strong>${S.gamblePrice(u.g, k)} gold</strong>${no ? `<br><span class="small down">${no}</span>` : ''}</p><button class="btn go" data-do="gamble" data-v="${k}" aria-label="Gamble on ${n.toLowerCase()}" ${no ? 'disabled' : ''}>Gamble</button></article>`; }).join('')}</div>`;
  }
  // One exact slot, for more gold.
  const slots = () => `<h3>Pick the exact slot</h3><p class="soft small">The same odds for half as much gold again.</p><div class="gbslots">${S.GAMBLE_SLOTS.map(k => { const no = short(k); return `<button class="btn" data-do="gamble" data-v="${k}" aria-label="Gamble on ${KINDS[k][0].toLowerCase()} for ${S.gamblePrice(u.g, k)} gold${no ? `. ${no}` : ''}" ${no ? 'disabled' : ''}><img class="pic" src="${picUrl('icon-' + KINDS[k][1])}" width="32" height="32" alt=""><span>${KINDS[k][0]}<br><small>${S.gamblePrice(u.g, k)} gold</small></span></button>`; }).join('')}</div>`;
  // Again stays in the same place, however long the item's text is.
  function result(x) {
    const { it, kind } = x, at = where(x), no = short(kind), w = u.wear(it), again = `Again, ${S.gamblePrice(u.g, kind)} gold`;
    return `<section class="opt gbgot"><div class="head"><h3>${x === list[0] ? 'You got' : 'You got earlier'}</h3><button class="btn" data-do="gamble" data-v="${kind}" ${no ? 'disabled' : ''}>${again}</button></div>${no ? `<p class="small down gbno">${no}</p>` : ''}
    <div class="gbitem"><span class="niche ${tint(it)}">${u.pic(it)}</span><div><p class="name ${tint(it)}">${u.esc(it.name)}</p><p class="soft">${kindOf(it)} ${slotOf(it).toLowerCase()}, item level ${it.il}</p></div></div>
    ${at === 'bag' ? `${u.who(it)}<div class="btns"><button class="btn go" data-do="wear" data-v="${it.id}" ${w.no ? 'disabled' : ''}>${w.no || w.say}</button><button class="btn" data-do="gbstash" data-v="${it.id}" ${u.near() ? '' : 'disabled'}>Stash</button><button class="btn" data-do="gbsell" data-v="${it.id}" ${it.lock ? 'disabled' : ''}>${it.lock ? 'Locked' : `Sell for ${S.price(it)}`}</button></div>` : `<p class="up">${say(x)}</p>`}
    ${u.baseLine(it) ? `<p class="soft small gbbase">${u.baseLine(it)}</p>` : ''}${u.traits(it)}${u.gems(it)}</section>`;
  }
  function page() {
    if (!GAMBLES) return ''; fresh(); const g = u.g, x = list.includes(shown) ? shown : list[0], rest = list.filter(y => y !== x);
    return `${x ? result(x) : ''}<div class="head"><h3>${x ? 'Gamble again' : 'Pick a kind'}</h3><span class="soft">${u.inTown() ? '' : `${g.gold.toLocaleString('en-US')} gold, bag `}${u.inTown() ? 'Bag ' : ''}${g.bag.length} of ${S.bagSize(g)}</span></div>${odds()}${cards()}${slots()}${u.auto?.() || ''}
    ${rest.length ? `<h3>Also from this visit</h3><ul class="log">${rest.map(y => u.row(y.it, `${kindOf(y.it)} ${slotOf(y.it).toLowerCase()}, item level ${y.it.il}`, say(y), `<button class="btn" data-do="gbshow" data-v="${y.it.id}">Show</button>`)).join('')}</ul>` : ''}<p class="soft small" style="margin-top:12px">You choose the kind, chance chooses the item. What you win by hand stays in your bag until you wear, store or sell it, and bag sorting leaves it alone. What was gambled for you is sorted like any other find.</p>`;
  }

  // ---------- repair ----------
  // The rules lower the damage bonus by points and the defence by a share.
  function repair() {
    if (!S.repairParts) return ''; const g = u.g, worn = g.hero.wear, price = S.repairPrice(g), parts = S.repairParts(g).filter(p => p.price > 0).sort((a, b) => b.price - a.price), pay = Math.min(price, g.gold), poor = pay < price, tired = worn > TOWN.tired, loss = `${TOWN.weaker} points of your damage bonus and ${TOWN.weaker}% of your armor`, one = parts.every(p => Math.round(p.wear) === Math.round(worn));
    return `<section class="gbfix"><div class="row"><div><strong>Repair</strong><br><span class="soft">${price ? `${price} gold for everything you wear` : 'Your gear is as good as new'}</span></div><button class="btn ${tired ? 'go' : ''}" data-do="mend" ${u.inTown() && pay ? '' : 'disabled'}>${!price ? 'Repair' : poor && pay ? `Repair part for ${pay}` : `Repair for ${price}`}</button></div>
    <div class="gbworn ${tired ? 'tired' : ''}" role="img" aria-label="${Math.round(worn)}% worn, and gear gets weaker past ${TOWN.tired}%"><i style="width:${worn}%"></i><b style="left:${TOWN.tired}%"></b></div>
    <p class="small ${tired ? 'warn' : 'soft'}">${price ? `Your gear is ${Math.round(worn)}% worn. ` : ''}${tired ? `Past ${TOWN.tired}% wear you lose ${loss}, until you repair it.` : `${price ? 'This does nothing yet. ' : ''}Past ${TOWN.tired}% wear you lose ${loss}.`}</p>
    ${poor ? `<p class="small down">${pay ? `You have ${pay} gold. That repairs ${Math.floor(100 * pay / price)}% of the wear.` : 'You have no gold.'}</p>` : ''}
    ${parts.length ? `<p class="soft small">Higher item levels and rarer items cost more to repair.</p><button class="link" data-do="gbparts" aria-expanded="${open}">${open ? 'Hide the parts' : `Show the price of each part (${parts.length})`}</button>${open ? `<ul class="log gbparts">${parts.map(({ slot, it, wear, price: p }) => u.row(it, `${SLOTS[slot]}, ${kindOf(it).toLowerCase()}, item level ${it.il}`, one ? '' : `${Math.round(wear)}% worn`, `<b>${p} gold</b>`)).join('')}</ul>` : ''}` : ''}</section>`;
  }

  const mineIn = v => { const x = list.find(y => y.it.id === +v), it = u.g.bag.find(i => i.id === +v); return x && it ? [x, it] : []; };
  const DO = {
    gamble: k => { fresh(); if (!KINDS[k] || short(k)) return; const it = S.gamble(u.g, k); if (!it) return u.toast('That did not work. Nothing was paid'); it.stay = 1; shown = { it, kind: k }; list = [shown, ...list].slice(0, LAST); u.sound(it); u.bought(); u.top(); },
    gbshow: v => { shown = list.find(x => x.it.id === +v) || shown; u.top(); }, gbparts: () => { open = !open; },
    gbsell: v => { const [x, it] = mineIn(v); if (!x) return; const was = u.g.gold; if (u.sell(it)) x.sold = u.g.gold - was; },
    gbstash: v => { const [x, it] = mineIn(v); if (x && !u.store(it)) u.toast('Your stash is full'); },
  };
  return { page, repair, DO, get key() { return Math.round(u.g.hero.wear); } };
}
