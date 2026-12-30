// Which modifiers an item could have rolled, with the range of every tier (Oki, 29 Dec 2026). Everything comes from the game's own tables, so new tiers and modifiers show up by themselves.
// Tier 1 is the best one an item of its level can roll, as in the score of an item.
import { AFFIXES, RETIRED, STATS, Own, openTiers, tiersOn, spanAt, uniqueMake, uniqueStats, UNIQUES, slotOf } from './content.js';
import { itemTag } from './sim.js';
import { wordRanges } from './itemscore.js';

// A modifier without its number: "+X% storm resistance".
export const lineOf = k => k === 'twin' ? `+X% total damage and ${Own.OWN.pair} times as much total armor` : k === 'holes' ? 'X sockets' : STATS[k]('X');
// The item levels a tier rolls at, as [first, last]. The last is null when nothing pushes the tier out.
export const levelsOf = (tiers, i) => { const at = tiers.findIndex(([l], j) => j > i && l > tiers[i][0] && !openTiers(tiers, l).includes(i)); return [tiers[i][0], at < 0 ? null : tiers[at][0] - 1]; };
// { fixed, rows: [{ k, text, side, mine, cost, next, tiers: [{ n, name, from, to, lo, hi, mine }] }] }. next: the tier that better items start to roll, in the same shape, or null. side: 'p' before the name, 's' after it. from, to: the item levels of the tier.
// fixed: a unique or a rune word, which always has the same modifiers and no tiers. mine: what this item has.
// cost: the least and most of the slower attacks that come with the modifier. A common item shows what a rare one of its kind can roll. An unrevealed one doesn't tell what it has.
export function tierList(it) {
  const st = it.hid ? {} : it.st || {}, order = Object.keys(STATS), sorted = l => l.sort((a, b) => !!b.mine - !!a.mine || order.indexOf(a.k) - order.indexOf(b.k));
  if (it.word || it.rar === 3) {
    const u = !it.word && UNIQUES.find(x => x[6] === it.u || x[0] === it.name), all = it.word ? wordRanges(it) : u ? uniqueStats(u, uniqueMake(u, it.il), it.il) : {};
    return { fixed: true, rows: Object.entries(all).map(([k, r]) => { const [lo, hi] = [].concat(r, r); return { k, text: lineOf(k), tiers: [{ n: 0, lo, hi }] }; }) };
  }
  const tag = itemTag(it.slot, it.b), rar = it.rar || (it.slot === 'charm' ? 1 : 2);
  return { fixed: false, rows: sorted(AFFIXES.filter((a, i) => !RETIRED[i] && a[1].includes(tag) && (a[4][0][0] <= it.il || a[0] in st) && (a[0] !== 'holes' || rar === 2)).map(a => {
    const [k] = a, open = (k in st && !!a[5] === (it.ti?.slow === k) ? tiersOn : openTiers)(a[4], it.il), top = open.at(-1), mine = k in st && !!a[5] === (it.ti?.slow === k), at = mine ? Math.min(top, it.ti?.[k] ?? Math.max(0, a[4].findLastIndex((t, j) => j <= top && st[k] >= t[1]))) : -1;
    const shown = mine && !open.includes(at) ? [at, ...open] : open; // an item can keep a tier that nothing of its level rolls any more
    const tier = i => { const [lo, hi] = spanAt(k, a[4][i], Math.max(it.il, a[4][i][0])), [from, to] = levelsOf(a[4], i); return { n: top - i + 1, name: a[3][i], from, to, lo, hi, mine: i === at }; };
    return { k, text: lineOf(k), mine, ...(a[5] ? { cost: [Math.min(...open.map(i => a[5][i][0])), Math.max(...open.map(i => a[5][i][1]))] } : {}), side: a[2], next: a[4][top + 1] ? tier(top + 1) : null, tiers: shown.reverse().map(tier) };
  })) };
}
const levels = t => t.to ? t.from === t.to ? `${t.from}` : `${t.from}–${t.to}` : `${t.from}+`;
const span = t => t.lo === t.hi ? `${t.lo}` : `${t.lo}–${t.hi}`;
// The same list as a table, for the tooltip and the window. name: what the item is called.
export function tierTable(it, name) {
  const { fixed, rows } = tierList(it), cols = Math.max(1, ...rows.map(r => r.tiers.length)), kind = slotOf(it).toLowerCase();
  const half = Math.ceil(rows.length / 2);
  const say = fixed ? `This ${it.word ? 'rune word' : 'unique'} always has these modifiers. Only their numbers roll, and they have no tiers.`
    : `T1 is the best tier at item level ${it.il}. Better tiers drop on items of a higher level. ${!it.rar ? 'Common items have no modifiers. A magic one of this kind gets 1 or 2 of these, a rare one 3 to 6' : it.rar === 1 ? 'A magic item gets 1 or 2 of these' : 'A rare item gets 3 to 6 of these'}.`;
  const head = fixed ? '' : `<li class="th"><span>Modifier</span>${Array.from({ length: cols }, (_, i) => `<b>T${i + 1}</b>`).join('')}</li>`;
  return `<div class="tiertip" style="--n:${cols}"><p class="tthead"><strong>What ${name} can roll</strong><span class="soft">${slotOf(it)}, item level ${it.il}</span></p><p class="soft small">${say}<span class="ifcut"> Click the item's picture to see the whole list.</span></p><div class="ttcols">${[rows.slice(0, half), rows.slice(half)].filter(l => l.length).map(l => `<ul>${head}${l.map(r => `<li class="${r.mine ? 'has' : ''}"><span>${r.text}${r.cost ? `<small>${r.cost.join(' to ')}% slower attacks</small>` : ''}${r.next ? `<small class="next">Next: level ${r.next.from}<span>, ${span(r.next)}</span></small>` : ''}</span>${Array.from({ length: cols }, (_, i) => { const t = r.tiers[i]; return `<span class="${t?.mine ? 'mine' : ''}">${t ? span(t) : ''}</span>`; }).join('')}</li>`).join('')}</ul>`).join('')}</div>${rows.some(r => r.mine) ? `<p class="soft small">Marked: what this ${kind === 'weapon' ? 'weapon' : 'item'} has.</p>` : ''}</div>`;
}
// One modifier of an item: the name of its tier, the rank, and the item levels where each tier rolls. value: the line as it stands on the item.
export function affixTip(it, k, value) {
  const r = tierList(it).rows.find(x => x.k === k && x.mine), t = r?.tiers.find(x => x.mine); if (!t) return ''; const all = r.next ? [r.next, ...r.tiers] : r.tiers, best = t.n === 1;
  return `<div class="affixtip"><p class="tthead"><strong>${t.name}</strong><span class="soft">${r.side === 'p' ? 'Prefix' : 'Suffix'}, ${best ? 'tier 1, the best' : `tier ${t.n}`} at item level ${it.il}</span></p><p>${value}</p>${r.cost ? `<p class="soft small">Comes with ${r.cost.join(' to ')}% slower attacks.</p>` : ''}
  <ul><li class="th"><span>Tier</span><span>Name</span><b>Item level</b><b>Roll</b></li>${all.map(x => `<li class="${x.mine ? 'mine' : x.n < 1 ? 'later' : ''}"><b>${x.n < 1 ? 'Next' : `T${x.n}`}</b><span>${x.name}</span><span>${levels(x)}</span><span>${span(x)}</span></li>`).join('')}</ul>
  <p class="soft small">${r.next ? `The next tier drops on items of level ${r.next.from} and up. This item keeps its tier.` : 'There is no better tier of this modifier.'}</p></div>`;
}
