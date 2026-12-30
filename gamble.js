// The gambler's page: gold, and at high stakes a gem, for a random item of a kind.
// The rules are in sim.js: GAMBLES, gambleOdds, gambleLevels, gamblePrice, gamble, gambleLevel, highOpen, stakeGem.
import * as S from './sim.js';
import { about } from './about.js';
import { picUrl } from './sprites.js';
import { kindOf } from './stones.js'; import { counted } from './words.js';
import { SLOTS, slotOf, RARITY, GAMBLE, HERO } from './content.js';

export const GAMBLES = !!S.gamble;
const KINDS = { weapon: ['Weapon', 'sword', 'Any type of weapon'], armour: ['Armor', 'coat', 'Any piece you wear, or an offhand item'], jewelry: ['Jewelry', 'ring', 'A ring or an amulet'], charm: ['Charm', 'charm', 'Takes a bag place when worn'] };
for (const [k, pic] of Object.entries({ offhand: 'shield', helm: 'helm', body: 'coat', hands: 'gloves', belt: 'belt', feet: 'boots', ring: 'ring', amulet: 'amulet' })) KINDS[k] = [SLOTS[k], pic, 'One exact slot'];
const LAST = 6, MANY = 10, tint = it => `r${it.word ? 'w' : it.rar}`, num = v => Math.round(v * 100) / 100;

// u: g, esc, pic, traits, baseLine(it), gems(it), who(it), row(it, why, extra, button), gate(), inTown(), wear(it) -> { no, say }, can store: near(), full(), store(it), sell(it), sound(it), bought(), top(), toast
export function gambling(u) {
  let list = [], shown = null, visit = null, whose = null, high = false, junk = true, sum = ''; // what came out on this visit, newest first: { it, kind, sold }
  const same = (l, it) => l.some(x => x?.id === it.id);
  function where({ it, sold }) {
    const g = u.g; return same(Object.values(g.hero.gear), it) ? 'worn' : same(g.bag, it) ? 'bag' : same(g.stash.flatMap(t => t.items), it) ? 'stash' : same(Object.values(g.mercs || {}).flatMap(m => Object.values(m.gear || {})), it) ? 'merc' : sold != null ? 'sold' : 'gone';
  }
  const say = x => ({ worn: 'You wear it', bag: 'In your bag', stash: 'In your stash', merc: 'Your mercenary wears it', sold: `Sold for ${gold(x.sold ?? 0)}`, gone: 'No longer with you' })[where(x)];
  // A new visit, or another hero, starts with an empty list. After leaving town the last one stays to look at.
  function fresh() { const g = u.g; if (whose !== g || (g.town && g.town !== visit)) { if (whose !== g || visit) list = [], shown = null, sum = ''; whose = g; visit = g.town || visit; } }
  const gold = n => `${n.toLocaleString('en-US')} gold`, stakes = k => high && S.highOpen(u.g) && k !== 'charm', cost = k => S.gamblePrice(u.g, k, stakes(k));
  const short = k => { const g = u.g, p = cost(k); return !u.inTown() ? 'Only in town' : g.bag.length >= S.bagSize(g) ? 'Your bag is full' : g.gold < p ? `You need ${gold(p - g.gold)} more` : stakes(k) && !S.stakeGem(g) ? 'You have no Radiant gem' : ''; };
  // Where the item level comes from, and what holds it back.
  function follows() {
    const g = u.g, found = S.topFound(g), wear = S.wearLevel(g); if (found <= wear) return `up to the highest you have found, ${found}`;
    return `${g.hero.lvl < HERO.maxLevel ? `up to your hero's level, ${wear}` : `up to ${wear}, as high as your Renown allows`}. You have found items up to level ${found}`;
  }
  // High stakes, many at once, and what happens to the magic ones.
  function table() {
    const g = u.g, id = S.stakeGem(g), all = S.STAKES.reduce((n, k) => n + (g.stones[k] || 0), 0), flip = (id1, t, about, on, d, off) => `<div class="row"><label for="${id1}"><strong>${t}</strong><br><span class="soft">${about}</span></label><input class="sw" type="checkbox" id="${id1}" data-do="${d}" ${on ? 'checked' : ''} ${off ? 'disabled' : ''}></div>`;
    return `${S.highOpen(g) ? flip('gbhigh', 'High stakes', `${GAMBLE.high.rare}% rare and ${num(GAMBLE.high.unique)}% unique, for half as much gold again and 1 Radiant gem each. You have ${counted(all, 'Radiant gem')}${id ? `, and the kind you have most of goes first` : ''}. Not for charms`, high, 'gbhigh') : ''}${flip('gbjunk', 'Sell the magic ones at once', `When you gamble ${MANY} at a time. Charms are kept`, junk, 'gbjunk')}`;
  }
  // Kinds with the same odds share a line.
  function odds() {
    const l = Object.entries(Object.groupBy(S.GAMBLES, k => { const o = S.gambleOdds(k, stakes(k)); return `${o.unique},${o.rare}`; })), [lo, hi] = S.gambleLevels(u.g);
    return `<dl class="gbodds">${l.map(([o, ks]) => { const [un, ra] = o.split(',').map(Number), names = ks.map((k, i) => i ? KINDS[k][0].toLowerCase() : KINDS[k][0]), t = [[un, 3], [ra, 2]].filter(x => x[0]).map(([n, r]) => `<b class="r${r}">${num(n)}% ${RARITY[r].toLowerCase()}</b>`); return `<dt>${names.length > 1 ? `${names.slice(0, -1).join(', ')} or ${names.at(-1)}` : names[0]}</dt><dd>${t.length ? `${t.join(', ')}, otherwise <b class="r1">magic</b>` : 'Always <b class="r1">magic</b>'}</dd>`; }).join('')}<dt>Item level</dt><dd>${lo === hi ? lo : `${lo} to ${hi}`} <span class="soft">${follows()}</span></dd></dl>`;
  }
  function cards() {
    return `<div class="gbpick">${S.GAMBLES.map(k => { const [n, pic, what] = KINDS[k], no = short(k); return `<article><span class="niche"><img class="pic" src="${picUrl('icon-' + pic)}" width="48" height="48" alt=""></span><div><h4>${n}</h4><span class="soft small">${what}</span></div><p><strong>${gold(cost(k))}</strong>${stakes(k) ? ' and 1 gem' : ''}${no ? `<br><span class="small down">${no}</span>` : ''}</p><div class="btns"><button class="btn go" data-do="gamble" data-v="${k}" aria-label="Gamble on ${n.toLowerCase()}" ${no ? 'disabled' : ''}>Gamble</button><button class="btn" data-do="gbmany" data-v="${k}" aria-label="Gamble on ${n.toLowerCase()} ${MANY} times" ${no ? 'disabled' : ''}>${MANY} times</button></div></article>`; }).join('')}</div>`;
  }
  // One exact slot, for more gold.
  const slots = () => `<h3>Pick the exact slot</h3><p class="soft small">The same odds for half as much gold again.</p><div class="gbslots">${S.GAMBLE_SLOTS.map(k => { const no = short(k); return `<button class="btn" data-do="gamble" data-v="${k}" aria-label="Gamble on ${KINDS[k][0].toLowerCase()} for ${gold(cost(k))}${no ? `. ${no}` : ''}" ${no ? 'disabled' : ''}><img class="pic" src="${picUrl('icon-' + KINDS[k][1])}" width="32" height="32" alt=""><span>${KINDS[k][0]}<br><small>${gold(cost(k))}</small></span></button>`; }).join('')}</div>`;
  // Again stays in the same place, however long the item's text is.
  function result(x) {
    const { it, kind } = x, at = where(x), no = short(kind), w = u.wear(it), again = `Again, ${gold(cost(kind))}`;
    return `<section class="opt gbgot"><div class="head"><h3>${x === list[0] ? 'You got' : 'You got earlier'}</h3><button class="btn" data-do="gamble" data-v="${kind}" ${no ? 'disabled' : ''}>${again}</button><button class="btn" data-do="gbmany" data-v="${kind}" ${no ? 'disabled' : ''}>${MANY} times</button></div>${sum ? `<p class="soft small">${sum}</p>` : ''}${no ? `<p class="small down gbno">${no}</p>` : ''}
    <div class="gbitem"><span class="niche ${tint(it)}">${u.pic(it)}</span><div><p class="name ${tint(it)}">${u.esc(it.name)}</p><p class="soft">${kindOf(it)} ${slotOf(it).toLowerCase()}, item level ${it.il}</p></div></div>
    ${at === 'bag' ? `${u.who(it)}<div class="btns"><button class="btn go" data-do="wear" data-v="${it.id}" ${w.no ? 'disabled' : ''}>${w.no || w.say}</button><button class="btn" data-do="gbstash" data-v="${it.id}" ${u.near() ? '' : 'disabled'}>Stash</button><button class="btn" data-do="gbsell" data-v="${it.id}" ${it.lock ? 'disabled' : ''}>${it.lock ? 'Locked' : `Sell for ${S.price(it)}`}</button></div>` : `<p class="up">${say(x)}</p>`}
    ${u.baseLine(it) ? `<p class="soft small gbbase">${u.baseLine(it)}</p>` : ''}${u.traits(it)}${u.gems(it)}</section>`;
  }
  function page() {
    if (!GAMBLES) return ''; fresh(); const g = u.g, x = list.includes(shown) ? shown : list[0], rest = list.filter(y => y !== x);
    return `${x ? result(x) : ''}<div class="head"><h3>${x ? 'Gamble again' : 'Pick a kind'}</h3><span class="soft">${u.inTown() ? '' : `${g.gold.toLocaleString('en-US')} gold, bag `}${u.inTown() ? 'Bag ' : ''}${g.bag.length} of ${S.bagSize(g)}</span></div>${table()}${odds()}${cards()}${slots()}${u.auto?.() || ''}
    ${rest.length ? `<h3>Also from this visit</h3><ul class="log">${rest.map(y => u.row(y.it, `${kindOf(y.it)} ${slotOf(y.it).toLowerCase()}, item level ${y.it.il}`, say(y), `<button class="btn" data-do="gbshow" data-v="${y.it.id}">Show</button>`)).join('')}</ul>` : ''}${about('gamble', 'You choose the kind, chance chooses the item. What you win by hand stays in your bag until you wear, store or sell it, and bag sorting leaves it alone. What was gambled for you is sorted like any other find.')}`;
  }

  const mineIn = v => { const x = list.find(y => y.it.id === +v), it = u.g.bag.find(i => i.id === +v); return x && it ? [x, it] : []; };
  const DO = {
    gbhigh: () => { high = !high; }, gbjunk: () => { junk = !junk; },
    // Ten in a row, or as many as gold, gems and the bag allow. The best one is shown.
    gbmany: k => {
      fresh(); if (!KINDS[k] || short(k)) return; const g = u.g, won = [], got = [0, 0, 0, 0]; let paid = 0, back = 0;
      for (let i = 0; i < MANY && !short(k); i++) { const g0 = g.gold, it = S.gamble(g, k, stakes(k)); if (!it) break; paid += g0 - g.gold; got[it.rar]++; it.stay = 1; if (junk && it.rar < 2 && it.slot !== 'charm' && !S.guarded(g, it)) { const g1 = g.gold; if (S.sell(g, it.id) !== false && !g.bag.includes(it)) { back += g.gold - g1; continue; } } won.push({ it, kind: k }); }
      const n = got[1] + got[2] + got[3]; if (!n) return u.toast('That did not work. Nothing was paid'); won.sort((a, b) => b.it.rar - a.it.rar || b.it.gr - a.it.gr); list = [...won, ...list].slice(0, MANY); shown = won[0] || null;
      sum = `${n} for ${gold(paid)}: ${[[3, 'unique'], [2, 'rare'], [1, 'magic']].filter(([r]) => got[r]).map(([r, t]) => `<b class="r${r}">${got[r]} ${t}</b>`).join(', ')}${back ? `. Sold the magic ones for ${gold(back)}` : ''}`; if (won.length) u.sound(won[0].it); else u.toast(`Only magic items this time, sold for ${gold(back)}`); u.bought(); u.top();
    },
    gamble: k => { fresh(); if (!KINDS[k] || short(k)) return; const it = S.gamble(u.g, k, stakes(k)); sum = ''; if (!it) return u.toast('That did not work. Nothing was paid'); it.stay = 1; shown = { it, kind: k }; list = [shown, ...list].slice(0, LAST); u.sound(it); u.bought(); u.top(); },
    gbshow: v => { shown = list.find(x => x.it.id === +v) || shown; u.top(); },
    gbsell: v => { const [x, it] = mineIn(v); if (!x) return; const was = u.g.gold; if (u.sell(it)) x.sold = u.g.gold - was; },
    gbstash: v => { const [x, it] = mineIn(v); if (x && !u.store(it)) u.toast('Your stash is full'); },
  };
  return { page, DO, get key() { return `${high}${junk}`; } };
}
