// The page of the rare surprises, with what happened, the merchant's offer and what a hero on rules does. Also their messages. The rules are in odd.js.
import { counted } from './words.js';
import { about } from './about.js';
import { slotOf, ZONES, SHRINE_TEXT } from './content.js'; import { prop } from './sprites.js';
import { ODD, KINDS, ANSWERS, answer, setAnswer, oddOf, oddHere, oddFoe, offerOf, offerPrice, canDeal, buyOdd, betterOdd, canPray, canWake, pray, wake, blessingOf } from './odd.js';
const TEXT = {
  hoarder: ['The Hoarder', 'burrow', `Runs from you with a sack of loot, and digs itself in after ${ODD.hoarder.secs} seconds.`, { chase: 'Chase it', let: 'Let it go' }, 'A hero below %% life does not run after it.'],
  merchant: ['The lost merchant', null, `Sells ${ODD.merchant.items} rare items, once. What you leave waits in the village for an hour of play.`, { wait: 'Keep the offer for me', buy: 'Buy what makes my hero better' }, 'Your hero always walks up to him. Buying needs enough gold and room in your bag.'],
  door: ['The sealed door', 'sealed', 'Behind it waits a hard pack. Its champion always drops a rare item.', { open: 'Open it', leave: 'Leave it shut' }, 'Your hero only opens it above %% life.'],
  grave: ['The old grave', 'grave', `Take a blessing for ${ODD.grave.mins} minutes, or wake its owner for a certain rare item.`, { bless: 'Take the blessing', fight: 'Wake the owner', leave: 'Leave it alone' }, 'Your hero only wakes the owner above %% life.'],
  rival: ['The rival', null, 'A rogue hero who uses the two skills you have trained most. Always drops a rare item.', { fight: 'Fight', avoid: 'Keep out of the way' }, 'If your hero keeps out of the way, the rival leaves.'],
};
const GIFT = { ember: n => `${n}% more damage`, salt: n => `${n}% less damage taken`, magpie: n => `${n}% magic find`, candle: n => `${n}% more experience` };
const AFTER = { won: { hoarder: 'Caught', door: 'Opened, and the pack beaten', grave: 'Woken and beaten', rival: 'Beaten' }, gone: { hoarder: 'Got away', rival: 'Left' }, bless: { grave: 'Gave a blessing' }, met: { merchant: 'Met' } };
const num = n => Math.round(n).toLocaleString('en');

// u: g, icon, esc, chip, toast, nicheOf, traits, clock, room(), ask, close, boxed(css), busy(), bought(it)
export function oddScreens(u) {
  let at = 0; const { esc, icon } = u, face = k => { const p = TEXT[k][1] && prop(TEXT[k][1]); return `<span class="niche vface">${p ? `<img class="vpic" src="${p.img.src}" alt="">` : icon(k === 'merchant' ? 'merchant' : 'hero')}</span>`; };
  const button = (d, v, t, go, off) => `<button class="btn ${go ? 'go' : ''}" data-do="${d}" data-v="${v}" ${off ? 'disabled' : ''}>${t}</button>`;
  function now() {
    const g = u.g, o = oddHere(g); if (!o || o.over || g.run.over) return ''; const live = oddFoe(g), say = o.k === 'grave' ? o.used ? `${esc(o.name)} is awake.` : canPray(g) ? 'You stand before it. Choose one.' : 'Walk up to it to choose.' : o.k === 'merchant' ? o.used ? 'His goods are below.' : 'Walk up to him to see his goods.' : o.k === 'door' ? o.used ? 'The pack is out.' : 'Walk up to it to open it.' : o.k === 'hoarder' ? live?.wake ? 'It is running.' : 'It has not seen you yet.' : `${esc(o.name)} is looking for a fight.`;
    return `<section class="opt oddnow"><div class="folk">${face(o.k)}<div><h3>${TEXT[o.k][0]}</h3><p class="soft">In this zone now</p><p>${say}</p></div></div>${o.k === 'grave' && !o.used ? `<div class="btns">${button('oddpray', '', 'Take the blessing', true, !canPray(g))}${button('oddwake', '', 'Wake the owner', false, !canWake(g))}</div>${g.guest ? '<p class="soft small">Only the host can wake the owner.</p>' : ''}` : ''}</section>`;
  }
  function offer(boxed) {
    const g = u.g, f = offerOf(g); if (!f) return boxed ? '<p>You bought everything he had.</p>' : ''; const it = f.items.find(i => i.id === at), full = g.bag.length >= u.room(), deal = canDeal(g);
    return `${boxed ? '' : `<h3>The lost merchant's offer</h3>`}<p class="soft">${deal ? '' : 'Buy it here once you are in the village. '}${counted(Math.max(1, Math.round((f.till - g.tick) / 1200)), 'minute')} of play left.${f.quick ? ' You reached him quickly, so it costs a little less.' : ''}</p>
      <div class="goods">${f.items.map(i => `<div class="${betterOdd(g, i) ? 'gain' : ''}">${u.nicheOf(i, `data-do="oddpick" data-v="${i.id}"`, i.id === at)}<span class="${g.gold >= offerPrice(g, i) ? '' : 'down'}">${num(offerPrice(g, i))}</span></div>`).join('')}</div>
      ${it ? `<section class="opt"><p class="name r${it.rar}">${esc(it.name)}</p><p class="soft">${slotOf(it)}, item level ${it.il}${betterOdd(g, it) ? '. <span class="up">Better for your hero</span>' : ''}</p>${u.traits(it)}<div class="btns">${button('oddbuy', it.id, `Buy for ${num(offerPrice(g, it))} gold`, true, !deal || full || g.gold < offerPrice(g, it))}</div>${full ? '<p class="soft small">Your bag is full.</p>' : g.gold < offerPrice(g, it) ? `<p class="soft small">You need ${num(offerPrice(g, it) - g.gold)} more gold.</p>` : ''}</section>` : ''}`;
  }
  // By hand the choice comes up in a box, which stops the game while the player thinks.
  const deal = () => u.ask('The lost merchant', `<div class="oddbox">${offer(true)}<p class="soft small">You can also buy later, in the village: Route, Surprises.</p><div class="btns"><button class="btn" data-do="close">Done</button></div></div>`);
  const choice = () => u.ask('The old grave', `<div class="folk">${face('grave')}<div><p>A blessing for ${ODD.grave.mins} minutes, or a fight with whoever lies here. The owner always drops a rare item.</p></div></div>${u.g.guest ? '<p class="soft small">Only the host can wake the owner.</p>' : ''}<div class="btns">${button('oddpray', '', 'Take the blessing', true)}${button('oddwake', '', 'Wake the owner', false, !canWake(u.g))}<button class="btn" data-do="close">Leave it alone</button></div>`);
  const again = () => { if (u.boxed('.oddbox')) deal(); };
  function page() {
    const g = u.g, s = oddOf(g), b = blessingOf(g);
    return `${about('odd', `About twice an hour a zone holds something that is not on the map. It shows on the small map once you come close. Bosses, the Rift, zone maps and trials have none.`, 'Rare things that turn up in a zone.')}
      ${now()}${b ? `<p class="up"><strong>Blessing of the grave</strong>: ${GIFT[b.id](b.n)}, ${u.clock(Math.ceil(b.left))} left</p>` : ''}${offer()}
      <h3>What your hero does</h3><p class="soft small">While the rules fight.${g.guest ? ' In a group the host decides about the hoarder, the door, the rival and waking the grave.' : ''}</p>
      ${KINDS.map(k => { const [name, , about, ways, more] = TEXT[k]; return `<article class="oddrow">${face(k)}<div><strong>${name}</strong><p class="soft">${about}</p><div class="chips">${ANSWERS[k].map(v => u.chip('oddrule', `${k},${v}`, answer(g, k) === v, ways[v])).join('')}</div><p class="soft small">${more.replace('%%', `${ODD.life}%`)}</p></div></article>`; }).join('')}
      <p class="soft small">Playing by hand, you decide yourself. Win within ${ODD.quick} seconds of noticing it and it pays more gold, and the merchant asks less.</p>
      ${s.last.length ? `<h3>Lately</h3><ul class="facts">${s.last.map(l => `<li><span><strong>${esc(l.name || TEXT[l.k][0])}</strong><span class="soft">${ZONES[l.z].name}. ${AFTER[l.how][l.k]}${l.id ? `: ${GIFT[l.id](ODD.grave.bless[l.id])}` : ''}${l.gold ? `, ${num(l.gold)} gold` : ''}${l.quick ? ', quick' : ''}</span></span></li>`).join('')}</ul>` : ''}`;
  }
  const NEWS = {
    seen: { hoarder: () => '<strong>The Hoarder</strong> is here. Catch it before it digs itself in', merchant: () => '<strong>A lost merchant</strong> is in this zone', door: () => '<strong>A sealed door</strong>. Something waits behind it', grave: () => '<strong>An old grave</strong>. It offers a blessing or a fight', rival: e => `<strong>${esc(e.name)}</strong>, a rogue hero, knows your skills` },
    gone: { hoarder: () => 'The Hoarder dug itself in and got away', rival: e => `${esc(e.name)} went another way` }, opened: { door: () => 'The seal breaks. They are coming out' }, woken: { grave: e => `<strong>${esc(e.name)}</strong> climbs out of the grave` }, drink: { rival: e => `${esc(e.name)} drinks a flask` },
    bless: { grave: e => `<strong>Blessing of the grave</strong><br>${GIFT[e.id](ODD.grave.bless[e.id])} for ${ODD.grave.mins} minutes` }, bought: { merchant: e => `Bought <span class="r${e.it.rar}">${esc(e.it.name)}</span> from the lost merchant` },
    won: Object.fromEntries(KINDS.map(k => [k, e => `<strong>${k === 'hoarder' ? 'You caught the Hoarder' : k === 'door' ? 'The pack behind the door is beaten' : `${esc(e.name || '')} is beaten`}</strong><br>${num(e.gold)} gold${e.quick ? ', more because you were quick' : ''}`])),
  };
  return {
    page, has: id => id !== 'odd' || ODD.on, get key() { const g = u.g, o = ODD.on && g.run?.odd; return ODD.on ? JSON.stringify([at, g.odd && [g.odd.rules, g.odd.last.length, g.odd.last[0]?.tick, g.odd.offer?.items.length], o && [o.seen, o.used, o.over, canPray(g), !!oddFoe(g)?.wake], canDeal(g), g.gold, blessingOf(g) && Math.ceil(blessingOf(g).left / 5)]) : ''; },
    // For the list of what happened while the player was away.
    since: tick => { const l = ODD.on && u.g.odd ? u.g.odd.last.filter(x => x.tick >= tick) : []; return l.length ? `<h3>Surprises</h3><ul class="facts">${l.map(x => `<li><span><strong>${esc(x.name || TEXT[x.k][0])}</strong><span class="soft">${AFTER[x.how][x.k]}</span></span></li>`).join('')}</ul>` : ''; },
    get mark() { return oddHere(u.g) && !u.g.run.odd.over; },
    happened(e) {
      if (e.k !== 'odd') return; const t = NEWS[e.how]?.[e.what]; if (t) u.toast(t(e), 'tap', 'page', 'odd');
      if (e.how !== 'ask') return; if (u.g.manual && !u.busy()) { if (e.what === 'merchant') deal(); else choice(); } else if (e.what === 'merchant') u.toast(`<strong>The lost merchant</strong> has ${ODD.merchant.items} rare items for you`, 'tap', 'page', 'odd');
    },
    DO: {
      oddrule: v => { const [k, a] = v.split(','); setAnswer(u.g, k, a); }, oddpick: v => { at = at === +v ? 0 : +v; again(); }, oddpray: () => { u.close(); if (!pray(u.g)) u.toast('Walk up to the grave first'); }, oddwake: () => { u.close(); if (!wake(u.g)) u.toast('Walk up to the grave first'); },
      oddbuy: v => { const it = buyOdd(u.g, +v); if (!it) return u.toast('That did not work. Nothing was paid'); at = 0; u.toast(`Bought ${esc(it.name)}`); u.bought(it); again(); },
    },
  };
}
