// Which modifiers an item could have rolled, with the range of every tier (Oki, 29 Dec 2026). Everything comes from the game's own tables, so new tiers and modifiers show up by themselves.
// Tier 1 is the best one an item of its level can roll, as in the score of an item.
import { AFFIXES, RETIRED, STATS, Own, openTiers, spanAt, uniqueMake, uniqueStats, UNIQUES, SLOTS } from './content.js';
import { itemTag } from './sim.js';
import { wordRanges } from './itemscore.js';

// A modifier without its number: "+X% storm resistance".
export const lineOf = k => k === 'twin' ? `+X% total damage and ${Own.OWN.pair} times as much total armor` : k === 'holes' ? 'X sockets' : STATS[k]('X');
// { fixed, rows: [{ k, text, mine, cost, tiers: [{ n, lo, hi, mine }] }] }. fixed: a unique or a rune word, which always has the same modifiers and no tiers. mine: what this item has.
// cost: the least and most of the slower attacks that come with the modifier. A common item shows what a rare one of its kind can roll. An unrevealed one doesn't tell what it has.
export function tierList(it) {
  const st = it.hid ? {} : it.st || {}, order = Object.keys(STATS), sorted = l => l.sort((a, b) => !!b.mine - !!a.mine || order.indexOf(a.k) - order.indexOf(b.k));
  if (it.word || it.rar === 3) {
    const u = !it.word && UNIQUES.find(x => x[6] === it.u || x[0] === it.name), all = it.word ? wordRanges(it) : u ? uniqueStats(u, uniqueMake(u, it.il), it.il) : {};
    return { fixed: true, rows: Object.entries(all).map(([k, r]) => { const [lo, hi] = [].concat(r, r); return { k, text: lineOf(k), tiers: [{ n: 0, lo, hi }] }; }) };
  }
  const tag = itemTag(it.slot, it.b), rar = it.rar || (it.slot === 'charm' ? 1 : 2);
  return { fixed: false, rows: sorted(AFFIXES.filter((a, i) => !RETIRED[i] && a[1].includes(tag) && a[4][0][0] <= it.il && (a[0] !== 'holes' || rar === 2)).map(a => {
    const [k] = a, open = openTiers(a[4], it.il), top = open.at(-1), mine = k in st && !!a[5] === (it.ti?.slow === k), at = mine ? Math.min(top, it.ti?.[k] ?? Math.max(0, a[4].findLastIndex((t, j) => j <= top && st[k] >= t[1]))) : -1;
    const shown = mine && !open.includes(at) ? [at, ...open] : open; // an item can keep a tier that nothing of its level rolls any more
    return { k, text: lineOf(k), mine, ...(a[5] ? { cost: [Math.min(...open.map(i => a[5][i][0])), Math.max(...open.map(i => a[5][i][1]))] } : {}), tiers: shown.reverse().map(i => { const [lo, hi] = spanAt(k, a[4][i], it.il); return { n: top - i + 1, lo, hi, mine: i === at }; }) };
  })) };
}
const span = t => t.lo === t.hi ? `${t.lo}` : `${t.lo}–${t.hi}`;
// The same list as a table, for the tooltip and the window. name: what the item is called.
export function tierTable(it, name) {
  const { fixed, rows } = tierList(it), cols = Math.max(1, ...rows.map(r => r.tiers.length)), kind = SLOTS[it.slot].toLowerCase();
  const half = Math.ceil(rows.length / 2);
  const say = fixed ? `This ${it.word ? 'rune word' : 'unique'} always has these modifiers. Only their numbers roll, and they have no tiers.`
    : `T1 is the best tier at item level ${it.il}. ${!it.rar ? 'Common items have no modifiers. A magic one of this kind gets 1 or 2 of these, a rare one 3 to 5' : it.rar === 1 ? 'A magic item gets 1 or 2 of these' : 'A rare item gets 3 to 5 of these'}.`;
  const head = fixed ? '' : `<li class="th"><span>Modifier</span>${Array.from({ length: cols }, (_, i) => `<b>T${i + 1}</b>`).join('')}</li>`;
  return `<div class="tiertip" style="--n:${cols}"><p class="tthead"><strong>What ${name} can roll</strong><span class="soft">${SLOTS[it.slot]}, item level ${it.il}</span></p><p class="soft small">${say}</p><div class="ttcols">${[rows.slice(0, half), rows.slice(half)].filter(l => l.length).map(l => `<ul>${head}${l.map(r => `<li class="${r.mine ? 'has' : ''}"><span>${r.text}${r.cost ? `<small>${r.cost.join(' to ')}% slower attacks</small>` : ''}</span>${Array.from({ length: cols }, (_, i) => { const t = r.tiers[i]; return `<span class="${t?.mine ? 'mine' : ''}">${t ? span(t) : ''}</span>`; }).join('')}</li>`).join('')}</ul>`).join('')}</div>${rows.some(r => r.mine) ? `<p class="soft small">Marked: what this ${kind === 'weapon' ? 'weapon' : 'item'} has.</p>` : ''}</div>`;
}
