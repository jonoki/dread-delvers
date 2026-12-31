// The altar page of the town, the mark on corrupted items, and the corruption page of the compendium. The rules are in corrupt.js.
import { loss } from './words.js';
import { about } from './about.js';
import * as S from './sim.js'; import { crest, ascLine, ascShort, ascWarns, withBless } from './ascend-ui.js'; import { STATS, SLOTS, slotOf } from './content.js'; import { prop } from './sprites.js';
import { CORRUPT, GIFTS, giftsFor, giftOf, altarOpen, corruptCost, corruptNo, corruptWait, corruptOdds, corruptible, corrupt } from './corrupt.js';
const HOW = {
  gain: ['It gains a modifier', 'One that only corruption gives'], roll: ['Its numbers roll again', 'Every modifier, each within its own range'],
  none: ['Nothing changes', 'Its numbers stay as they are'], turn: ['It turns into something else', 'A random rare item of the same kind and level'],
};
const span = ([lo, hi], k) => lo === hi ? STATS[k](hi) : STATS[k](`${lo} to ${hi}`);
const says = { gain: 'It gained a modifier', roll: 'Its numbers rolled again', none: 'Nothing changed', turn: 'It turned into something else' };
// The crack in the corner of a picture. It goes wherever the picture of an item goes.
export const scar = it => crest(it) + crack(it), crack = it => it.cor ? '<svg class="scar" viewBox="0 0 20 20" role="img" aria-label="Corrupted"><path d="M20 0H4l5 5-3 3 6 3-2 4 10 5z" fill="#150f18"/><path d="M20 2 9 2l4 3.6-3 2.2 5.4 3-1.7 3L20 17z" fill="#e0342f"/></svg>' : '';
// What corruption did to an item, under its modifiers. `old` is the item it is compared with.
export const corLine = (it, old) => ascLine(it, old) + corOnly(it, old);
function corOnly(it, old) {
  const x = giftOf(it), was = giftOf(old), lost = was && was.k !== x?.k ? `<li class="lost"><span class="down">${loss(was.k, was.v)}</span></li>` : ''; if (!it.cor && !lost) return '';
  const d = x && old ? x.v - (was?.k === x.k ? was.v : 0) : 0;
  return `<h4 class="sub cor">Corrupted</h4><ul class="traits own">${x ? `<li><span>${STATS[x.k](x.v)}</span><em>${d ? `<span class="${d > 0 ? 'up' : 'down'}">${d > 0 ? '+' : ''}${d}</span>` : ''}</em><span class="rolls"><span class="roll far"><small>${x.lo}</small><i><u style="width:${x.hi > x.lo ? 100 * (x.v - x.lo) / (x.hi - x.lo) : 100}%"></u></i><small>${x.hi}</small><b>${x.hi > x.lo ? `${Math.round(100 * (x.v - x.lo) / (x.hi - x.lo))}%` : ''}</b></span></span></li>` : ''}${lost}</ul>${it.cor ? `<p class="soft small">${x ? `${x.name}. ` : ''}Its sockets and numbers can't be changed any more.</p>` : ''}`;
}
// The short form, for two items side by side.
export const corShort = it => ascShort(it) + corBrief(it), corBrief = it => { const x = giftOf(it); return it.cor ? `<p class="cor small"><strong>Corrupted</strong>${x ? `. ${STATS[x.k](x.v)}${x.hi > x.lo ? ` <small class="rng">(${x.lo} to ${x.hi}, <b>${Math.round(100 * (x.v - x.lo) / (x.hi - x.lo))}%</b>)</small>` : ''}` : ''}</p>` : ''; };
// What an item gives by its modifiers and its corruption, for tables that compare lines.
export const withGift = it => withBless(it, withCor(it)), withCor = it => { const x = giftOf(it); return x ? { ...it.st, [x.k]: (it.st[x.k] || 0) + x.v } : it.st; };

const oddsList = (o, charm) => `<ul class="corodds">${Object.entries(HOW).filter(([k]) => o[k]).map(([k, [t, more]]) => `<li class="co-${k}"><b>${o[k]}%</b><span><strong>${t}</strong><br><span class="soft">${k === 'turn' && charm ? 'A random magic charm of the same level' : k === 'none' && !o.roll ? 'It has no numbers that could roll again' : more}</span></span></li>`).join('')}</ul>`;
// The page of the compendium: everything the altar can do, for everybody to see before they pay.
export const corruptionPage = () => `<p class="soft">Riftglass on the altar in the village changes one item for good. It takes magic, rare, unique and rune word items from item level ${CORRUPT.from}.</p>${oddsList(CORRUPT.odds)}<h3>What it can add</h3>${Object.values(GIFTS).map(x => `<article class="corgift"><strong>${x.name}</strong><ul>${Object.entries(x.on).map(([slot, r]) => `<li><span class="soft">${SLOTS[slot]}</span><span>${span(r, x.k)}</span></li>`).join('')}</ul></article>`).join('')}`;

// u: g, icon, esc, ask, close, toast, nicheOf, traits, gems(it), worn(it), saved(it), gate(), sound(name, rarity), fresh(), done()
export function altarScreens(u) {
  let at = 0, last = null; const { esc, icon } = u, num = n => Math.round(n).toLocaleString('en');
  const img = () => { const p = prop('altar'); return p ? `<img class="vpic" src="${p.img.src}" alt="">` : icon('gems'); }, tone = it => `r${it.word ? 'w' : it.rar}`;
  const find = id => corruptible(u.g).find(i => i.id === id), glass = () => S.riftOf(u.g).glass;
  const warns = it => [...ascWarns(it), it.holes > (it.set?.length || 0) && 'It has an empty socket, and nothing can go into it afterwards.', it.set?.length && !it.word && 'Its stones can\'t be taken out afterwards. If it turns into something else, they go back to your pouch.', it.word && 'If it turns into something else, its runes are lost.', u.saved(it) && 'A saved gear set uses it.', u.worn(it) && 'You are wearing it.'].filter(Boolean);
  function chosen(it) {
    const no = corruptNo(it), wait = no || corruptWait(u.g, it), gifts = giftsFor(it.slot);
    return `<section class="opt corhere"><div class="gbitem">${u.nicheOf(it, 'data-do="none" tabindex="-1"')}<div><p class="name ${tone(it)}">${esc(it.name)}</p><p class="soft">${slotOf(it)}, item level ${it.il}, ${u.worn(it) ? 'worn' : 'in your bag'}</p></div></div>
      ${oddsList(corruptOdds(it), it.slot === 'charm')}<p><strong>It could gain one of these</strong></p><ul class="corgain">${gifts.map(id => `<li>${span(GIFTS[id].on[it.slot], GIFTS[id].k)}</li>`).join('')}</ul>${warns(it).map(t => `<p class="warn small">${t}</p>`).join('')}
      <div class="btns"><button class="btn go" data-do="corask" data-v="${it.id}" ${wait ? 'disabled' : ''}>Corrupt it for ${corruptCost(it)} riftglass</button></div>${wait ? `<p class="soft small">${wait}.</p>` : ''}</section>`;
  }
  const outcome = ({ how, it, was }) => `<section class="opt corout corhere"><h4>${says[how]}</h4>${how === 'turn' ? `<p class="soft"><span class="${tone(was)}">${esc(was.name)}</span> is gone. This lies in its place.</p>` : ''}<div class="gbitem">${u.nicheOf(it, 'data-do="none" tabindex="-1"')}<div><p class="name ${tone(it)}">${esc(it.name)}</p><p class="soft">${slotOf(it)}, item level ${it.il}, ${u.worn(it) ? 'worn' : 'in your bag'}</p></div></div>${u.traits(it, how === 'roll' ? was : null)}${u.gems(it)}<div class="btns"><button class="btn" data-do="corok">Done</button></div></section>`;
  function page() {
    const g = u.g, l = corruptible(g).sort((a, b) => !!corruptNo(a) - !!corruptNo(b) || u.worn(b) - u.worn(a) || b.rar - a.rar || b.il - a.il), it = find(at);
    return `${u.gate()}<div class="folk vfolk"><span class="niche vface">${img()}</span><div><h3>The Broken Altar</h3><p class="soft">Older than the village</p><q>Somebody carved: it gives, it takes, it never gives back.</q></div></div>
      ${last ? outcome(last) : ''}${it ? chosen(it) : last ? '' : `<p>Lay one item on it, pay riftglass, and the item changes for good. You see every chance before you pay.</p>`}
      <p class="vcost"><span>${icon('gems')}${num(glass())} riftglass</span></p>${about('altar', 'Every floor cleared in the Rift gives riftglass. You see every chance before you pay. Afterwards the item is sealed: no second time, no new stones, no tempering. The automatic rules never lay anything on the altar, and never sell or give away what it has marked.')}
      <h3>Worn and in your bag</h3>${l.length ? `<div class="grid">${l.map(i => { const no = corruptNo(i); return `<div class="cell ${no ? 'cant' : ''}">${u.nicheOf(i, `data-do="corpick" data-v="${i.id}"`, i.id === at)}<span class="who">${no ? i.lock ? 'Locked' : `Lv ${i.il}` : u.worn(i) ? 'Worn' : corruptCost(i)}</span></div>`; }).join('')}</div>` : `<p class="soft">Nothing here can go on the altar yet. It takes revealed magic, rare, unique and rune word items from item level ${CORRUPT.from}.</p>`}`;
  }
  return {
    page, has: id => id !== 'altar' || altarOpen(u.g), enter: who => who === 'altar' && altarOpen(u.g),
    get key() { return CORRUPT.on ? JSON.stringify([at, last?.it.id, glass(), u.g.bag.length, find(at)?.lock]) : ''; }, leave() { last = null; },
    DO: {
      corpick: v => { at = at === +v ? 0 : +v; last = null; if (at) u.top(); }, corok: () => { last = null; },
      corask: v => { const it = find(+v); if (!it || corruptNo(it) || corruptWait(u.g, it)) return; u.ask('Corrupt it for good?', `<div class="gbitem">${u.nicheOf(it, 'data-do="none" tabindex="-1"')}<p class="name ${tone(it)}">${esc(it.name)}</p></div>${oddsList(corruptOdds(it), it.slot === 'charm')}${warns(it).map(t => `<p class="warn small">${t}</p>`).join('')}<p>This costs ${corruptCost(it)} of your ${num(glass())} riftglass and can't be undone.</p><div class="btns keep"><button class="btn go" data-do="cordo" data-v="${it.id}">Corrupt it</button><button class="btn" data-do="close">Leave it as it is</button></div>`); },
      cordo: v => { u.close(); const r = corrupt(u.g, +v); if (!r) return u.toast('That did not work. Nothing was paid'); last = r; at = 0; u.sound('reveal', r.how === 'gain' || r.how === 'turn' ? 3 : 1); u.fresh(); u.done(); u.top(); },
    },
  };
}
