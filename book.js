// The compendium: one reference book for monsters, champion modifiers, item modifiers, uniques, gems, runes, rune words and consumables.
// An entry opens once the hero has found the thing. "Reveal all entries" only changes what this page draws: g.seen, mastery and rules stay as they are.
// From the rules, when they are there: g.seen { affix, unique, stone, word, goods }, S.sources(kind, id) { lvl, top, only: [{ kind, id }], ways }, S.GOODS [{ id, name, text, col }].
import * as S from './sim.js';
import * as Content from './content.js';
const { STATS, SLOTS, AFFIXES, UNIQUES, BASES, ZONES, NAMED, MONSTERS, WEAPON_TEXT } = Content;
const STONES = S.STONES || [], WORDS = S.WORDS || [], GOODS = S.GOODS || [], stoneBy = Object.fromEntries(STONES.map(s => [s.id, s]));
const TYPES = { weapon: 'Weapons', spell: 'Staffs and wands', offhand: 'Shields', helm: 'Helms', body: 'Armour', hands: 'Gloves', belt: 'Belts', feet: 'Boots', amulet: 'Amulets', ring: 'Rings', charm: 'Charms' };
const WAYS = { drop: 'enemies', chest: 'chests', shop: 'the merchant', quest: 'boss rewards', merge: 'combining three of the level below' };
const and = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0] || '';
const lines = st => Object.entries(st).filter(([k]) => STATS[k]).map(([k, [lo, hi]]) => STATS[k](lo === hi ? hi : `${lo} to ${hi}`));

// ---------- where things drop ----------
// Every zone at every peril, by the level of its monsters.
const zoneLvl = (z, p) => S.zoneLevel?.(z, p) ?? ZONES[z].lvl, STOPS = ZONES.flatMap((_, z) => Array.from({ length: S.zoneLevel ? S.peakPeril || 8 : 1 }, (_, i) => ({ z, p: i + 1, lvl: zoneLvl(z, i + 1) }))).sort((a, b) => a.lvl - b.lvl || a.p - b.p);
const stopName = x => `${ZONES[x.z].name}, Peril ${x.p}`;
// The last tier that still rolls at each level: an item only rolls the newest few that its level allows.
const tierSpan = (tiers, i) => { let top = null; for (const [l] of tiers) if (l > tiers[i][0] && !Content.openTiers(tiers, l).includes(i)) { top = l - 1; break; } return [tiers[i][0], top]; };
function source(kind, id) {
  const o = S.sources?.(kind, id); if (o) return o;
  if (kind === 'affix') return { lvl: AFFIXES[id][4][0][0], top: null, ways: ['drop', 'chest', 'shop'] };
  if (kind === 'unique') { const u = UNIQUES.find(u => u[6] === id); return { lvl: Math.max(1, u[3] - 1), top: null, ways: ['drop', 'chest', 'shop'] }; }
  if (kind === 'stone') return { lvl: stoneBy[id].need || 1, top: null, ways: stoneBy[id].level > 1 ? ['drop', 'merge'] : ['drop'] };
  return null;
}
const beast = o => o.kind === 'leader' ? Content.LEADERS.find(l => l.id === o.id)?.name : o.kind === 'named' ? NAMED.find(n => n.id === o.id)?.name : MONSTERS[o.id]?.name;
function where(kind, id, slot) {
  const s = source(kind, id); if (!s) return ''; const only = (s.only || []).map(beast).filter(Boolean), fit = STOPS.filter(x => x.lvl >= (s.zone ?? s.lvl) && (!s.top || x.lvl <= s.top)), one = fit.filter((x, i) => fit.findIndex(y => y.z === x.z) === i), fans = slot && !only.length ? NAMED.filter(n => n.loves?.includes(slot)) : [];
  return `<h4>Where to find it</h4>${only.length ? `<p>Only from <strong>${and(only)}</strong>.</p>` : `<p>Any monster of level ${s.lvl}${s.top ? ` to ${s.top}` : ' or higher'}.</p>`}${one.length ? `<ul class="spots">${one.map(x => `<li><span>${ZONES[x.z].name}</span><span>${x.p === 1 && fit.filter(y => y.z === x.z).length > 1 ? 'any peril' : `Peril ${x.p}${s.top ? '' : ' or higher'}`} <span class="soft">level ${x.lvl}</span></span></li>`).join('')}</ul>` : ''}${fans.length ? `<p class="small">${and(fans.map(n => `${n.name} (${ZONES[n.zone].name})`))} drop${fans.length > 1 ? '' : 's'} ${TYPES[slot].toLowerCase()} more often.</p>` : ''}${s.ways?.length ? `<p class="soft small">Comes from ${and(s.ways.map(w => WAYS[w] || w))}.</p>` : ''}`;
}

const LEVELS = Array.from({ length: 200 }, (_, i) => i + 1);
// ---------- the entries ----------
// Each one: id, kind, name, line under the name, types for the filter, search text, picture, and the open page.
const tagsOf = it => it.slot === 'weapon' && ['staff', 'wand'].includes(BASES.weapon[it.b][5]) ? 'spell' : it.slot.replace(/2$/, '');
const affixTitle = a => STATS[a[0]] ? lines({ [a[0]]: [a[4][0][1], a[4].at(-1)[2]] })[0] : '';
const affixes = AFFIXES.map((a, i) => ({ kind: 'affix', id: i, name: affixTitle(a), types: a[1], under: `${and(a[1].map(t => TYPES[t]))}. ${a[2] === 'p' ? 'Goes before' : 'Goes after'} the name`, words: a[3].join(' '), icon: 'trait', hint: `${and(a[1].map(t => TYPES[t]))}, from monster level ${a[4][0][0]}`,
  body: () => `<h4>Lowest and highest rolls</h4><ol class="tiers"><li class="soft small"><span>Name</span><span>Roll</span><span>Monster level</span></li>${a[4].map(([, lo, hi], t) => { const [from, to] = tierSpan(a[4], t); return `<li><span>${a[3][t]}</span><b>${lo === hi ? hi : `${lo} to ${hi}`}</b><span>${to ? `${from} to ${to}` : `${from}+`}</span></li>`; }).join('')}</ol>${where('affix', i)}` })).filter(x => x.name);
const uniqueType = u => u[1] === 'weapon' ? WEAPON_TEXT[BASES.weapon[u[2]][5]][0] : SLOTS[u[1]];
const uniques = UNIQUES.map(u => { const tag = tagsOf({ slot: u[1], b: u[2] }); return { kind: 'unique', id: u[6], name: u[0], types: [tag], cls: 'r3', under: uniqueType(u), words: lines(u[4]).join(' '), it: { slot: u[1], b: u[2], rar: 3 }, hint: `${uniqueType(u)}, from monster level ${Math.max(1, u[3] - 1)}`,
  body: g => { const all = Array.from({ length: Content.uniqueMake(u, 999) + 1 }, (_, k) => k), base = k => BASES[u[1]][Content.uniqueBase(u, k)]; return `<p class="soft"><i>${u[5]}</i></p><h4>Lowest and highest rolls</h4>${all.map(k => { const text = lines(Content.uniqueStats(u, k)), from = LEVELS.find(l => Content.uniqueMake(u, l) >= k && l >= u[3] - 1), same = k && base(k)[0] === base(0)[0] && text.join() === lines(Content.uniqueStats(u, k - 1)).join(); return same ? '' : `<div class="make"><p><strong>${base(k)[0]}</strong> <span class="soft">from monster level ${from}</span></p><ul class="chg gains">${text.map(t => `<li><span>${t}</span></li>`).join('')}</ul></div>`; }).join('')}${where('unique', u[6], u[1])}${g.uniques[u[6]] ? `<p class="soft small">Your best one scored ${g.uniques[u[6]]}.</p>` : ''}`; } }; });

export const PARTS = { foes: 'Enemies', mods: 'Champion modifiers', affix: 'Item modifiers', unique: 'Uniques', ...(STONES.some(s => s.kind === 'gem') ? { gem: 'Gems' } : {}), ...(STONES.some(s => s.kind === 'rune') ? { rune: 'Runes' } : {}), ...(WORDS.length ? { word: 'Rune words' } : {}), ...(GOODS.length ? { goods: 'Flasks and more' } : {}) };
// u: g, mine, chip, icon, pic, esc, gems, beasts(part, reveal), owned() -> items
export function compendium(u) {
  let part = 'foes', open = '', word = '', type = '', only = '';
  const reveal = () => !!u.mine.reveal, stones = STONES.map(s => ({ kind: 'stone', id: s.id, part: s.kind, name: s.name, types: ['weapon', 'spell', 'offhand', 'body'], under: `Level ${s.level}${s.need > 1 ? `, needs hero level ${s.need}` : ''}`, words: u.gems.about(s.id, true), col: s.col, get face() { return u.gems.face(s.id); }, hint: `${s.kind === 'gem' ? 'Gem' : 'Rune'}, level ${s.level}, from monster level ${source('stone', s.id).lvl}`, body: () => `${u.gems.about(s.id)}${s.next ? `<p class="soft small">${S.MERGE} of them combine into ${u.esc(stoneBy[s.next].name)}.</p>` : ''}${where('stone', s.id)}` }));
  const words = WORDS.map(w => ({ kind: 'word', id: w.id, part: 'word', name: w.name, types: w.on.flatMap(t => t === 'armour' ? ['helm', 'body', 'hands', 'belt', 'feet'] : t === 'shield' ? ['offhand'] : t === 'weapon' ? ['weapon', 'spell'] : [t]), under: `${w.runes.map(r => stoneBy[r].name.replace(/ rune$/, '')).join(', ')}`, words: '', get face() { return u.gems.face(w.runes[0]); }, col: stoneBy[w.runes[0]].col, hint: `Rune word of ${w.runes.length} runes`, body: () => u.gems.wordAbout(w.id) }));
  const goods = GOODS.map(o => ({ kind: 'goods', id: o.id, part: 'goods', name: o.name, types: [], under: '', words: o.text, icon: o.icon || 'flasks', col: o.col, hint: 'Consumable', body: () => `<p>${o.text}</p>${where('goods', o.id)}` }));
  const all = { affix: affixes, unique: uniques, gem: stones.filter(s => s.part === 'gem'), rune: stones.filter(s => s.part === 'rune'), word: words, goods };
  // What the hero has found. Without the game's own record, what it owns now and the uniques it has worn count.
  function found() {
    const g = u.g, s = g.seen || {}, own = { affix: new Set(), unique: new Set(Object.keys(g.uniques || {})), stone: new Set(Object.keys(g.stones || {}).filter(k => g.stones[k])), word: new Set(), goods: new Set() };
    for (const it of u.owned()) { if (it.hid) continue; if (it.word) own.word.add(it.word); if (it.u) own.unique.add(it.u); else if (it.rar) AFFIXES.forEach((a, i) => { if (a[0] in it.st && a[1].includes(tagsOf(it))) own.affix.add(String(i)); }); }
    for (const k in own) for (const id in s[k] || {}) own[k].add(id); return x => own[x.kind].has(String(x.id));
  }
  const card = (x, has) => {
    const show = has || reveal(), key = `${x.kind}:${x.id}`, on = open === key && show, pic = !show ? '<span class="mark">?</span>' : x.it ? u.pic(x.it) : x.face || u.icon(x.icon);
    return `<article class="beast entry ${show ? '' : 'new'}"><button class="who1" data-do="bkopen" data-v="${key}" aria-expanded="${on}" ${show ? '' : 'disabled'}><span class="niche ${show && x.cls || ''} ${x.face ? 'gemmy' : ''}" ${show && x.col ? `style="--c:${x.col}"` : ''}>${pic}</span><div><strong class="${show && x.cls || ''}">${show ? u.esc(x.name) : 'Not found yet'}</strong><span class="soft small">${show ? x.under : x.hint}${show && !has ? `${x.under ? '<br>' : ''}<span class="up">Revealed, not found yet</span>` : ''}</span></div></button>${on ? x.body(u.g) : ''}</article>`;
  };
  function list() {
    const has = found(), full = all[part], q = word.trim().toLowerCase(), l = full.filter(x => { const h = has(x), show = h || reveal(); return (!type || x.types.includes(type)) && (!only || (only === 'yes') === h) && (!q || (show ? `${x.name} ${x.under} ${x.words}` : x.hint).toLowerCase().includes(q)); }).sort((a, b) => has(b) - has(a)), types = Object.keys(TYPES).filter(t => full.some(x => x.types.includes(t)));
    return `<div class="seek book"><label class="hide" for="bkfind">Search ${PARTS[part].toLowerCase()}</label><input id="bkfind" type="search" placeholder="Search ${PARTS[part].toLowerCase()}" value="${u.esc(word)}" autocomplete="off">${types.length > 1 && !['gem', 'rune'].includes(part) ? `<label class="hide" for="bktype">Item type</label><select id="bktype" data-bk="type"><option value="">All item types</option>${types.map(t => `<option value="${t}" ${type === t ? 'selected' : ''}>${TYPES[t]}</option>`).join('')}</select>` : ''}<label class="hide" for="bkonly">Found or not</label><select id="bkonly" data-bk="only">${Object.entries({ '': 'Found or not', yes: 'Found', no: 'Not found yet' }).map(([k, t]) => `<option value="${k}" ${only === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
    <p class="soft small">${full.filter(has).length} of ${full.length} found${l.length < full.length ? `, ${l.length} shown` : ''}. ${part === 'affix' || part === 'unique' ? 'Champions count as 1 level higher than their zone, leaders and named enemies as 2.' : ''}</p>${l.map(x => card(x, has(x))).join('') || '<p class="soft">Nothing here matches.</p>'}`;
  }
  const page = () => `<div class="chips parts">${Object.entries(PARTS).map(([k, n]) => u.chip('bkpart', k, part === k, n)).join('')}</div><div class="row"><label for="bkall"><strong>Reveal all entries</strong><br><span class="soft">For testing. It only shows them. Your finds, mastery and rules stay the same</span></label><input class="sw" type="checkbox" id="bkall" data-bk="all" ${reveal() ? 'checked' : ''}></div>${all[part] ? list() : u.beasts(part, reveal())}`;
  return {
    page, get key() { return [part, open, type, only, reveal(), JSON.stringify(u.g.seen)].join('|'); }, to(p) { part = p; },
    typed: v => { word = v; }, set: (k, n) => { if (k === 'type') type = n.value; else if (k === 'only') only = n.value; else u.mine.reveal = n.checked; },
    DO: { bkpart: v => { part = v; open = ''; word = ''; type = ''; only = ''; }, bkopen: v => { open = open === v ? '' : v; } },
  };
}
