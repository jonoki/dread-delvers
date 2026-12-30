// The forge page of the town, the marks and lines on reforged, blessed and God-Chosen items, their light on the ground, and their page of the compendium.
// The rules are in ascend.js and every number in ascend-data.js. The texts here read the numbers from there.
import { loss } from './words.js'; import { STATS, SLOTS, ATTRS, EFFECTS, baseOf, spellBase, lampBase, offhandKind, slotOf } from './content.js'; import { BEYOND, EXTRA } from './numbers.js'; import { STONES } from './sockets.js'; import { prop } from './sprites.js';
import * as S from './sim.js'; import * as A from './ascend.js';
const { ASCEND, REFORGE, WORDS_GROW, GOD, FRAGMENT, ASCENSION, REFINE, TIERS, BLESSINGS } = A;
const num = n => Math.round(n).toLocaleString('en'), many = (n, w) => `${num(n)} ${w}${n === 1 ? '' : 's'}`, low = t => t[0].toLowerCase() + t.slice(1), tone = it => `r${it.word ? 'w' : it.rar}`, tidy = v => String(Math.round(v * 100) / 100);
const listed = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0] || '', tierOf = it => ASCEND.on && it?.asc?.tier ? A.tierOf(it.asc.tier) : null, godly = it => ASCEND.on && !!it?.asc?.god;
const gives = (k, v) => k.map(x => STATS[x](v)).join(', '), span = (k, lo, hi) => gives(k, lo === hi ? hi : `${lo} to ${hi}`);
const STAR = 'M12 1.6 14.9 8.4 22.3 9.1 16.7 14 18.4 21.3 12 17.5 5.6 21.3 7.3 14 1.7 9.1 9.1 8.4Z';

if (ASCEND.on && typeof document !== 'undefined') { const s = document.createElement('style'); s.textContent = `
.godmark{position:absolute;left:1px;bottom:1px;width:36%;max-width:24px;height:auto;aspect-ratio:1;z-index:2;pointer-events:none}
.rim{position:absolute;inset:2px;z-index:1;pointer-events:none;box-shadow:inset 0 0 0 2px var(--c),inset 0 0 9px var(--c)}
.rim b{position:absolute;right:0;top:0;padding:1px 4px;background:#150f18;color:var(--c);border:1px solid var(--c);font:700 12px/1.15 "Atkinson Hyperlegible Next",system-ui,sans-serif;white-space:nowrap}
.niche:has(.ilv) .rim b{top:32%}
.sub.asc{color:${GOD.col}}.ascroom{margin:8px 0 0}.fgchg{list-style:none;margin:8px 0;padding:0}.fgchg li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;padding:5px 0;border-bottom:1px solid #433541;line-height:1.3}
.fgcost{list-style:none;margin:8px 0;padding:0;display:grid;gap:4px}.fgcost li{display:flex;justify-content:space-between;gap:12px;line-height:1.3}.fgcost li>:last-child{white-space:nowrap}
.fgdon{display:grid;gap:6px;margin:8px 0;padding:0;list-style:none}.fgdon button{display:grid;grid-template-columns:46px minmax(0,1fr);gap:12px;align-items:center;width:100%;padding:6px;text-align:left;background:none;border:2px solid var(--line);color:inherit;font:inherit;line-height:1.25;cursor:pointer}.fgdon button[aria-pressed=true]{border-color:var(--go)}.fgdon .niche{width:46px}.fgdon strong,.fgdon .soft{display:block;overflow-wrap:anywhere}.fgdon .fgpick{color:var(--go);font-weight:700;font-size:15px}
.fgfrag{list-style:none;margin:6px 0;padding:0}.fgfrag li{display:flex;justify-content:space-between;gap:12px;padding:5px 0;border-bottom:1px solid #433541}.asctab{width:100%;border-collapse:collapse;margin:8px 0}.asctab :is(th,td){text-align:left;padding:5px 8px 5px 0;border-bottom:1px solid #433541;vertical-align:top;line-height:1.3}
`; document.head.append(s); }

// ---------- on every item ----------
// The marks on a picture: a star for God-Chosen, a coloured edge with a short rank for a tier. They go wherever the picture of an item goes.
const rankShort = t => `${t.kind[0]}${/^\d/.test(t.short) ? '' : ' '}${t.short}`;
export const crest = it => { const t = tierOf(it); return `${t ? `<span class="rim" style="--c:${t.col}" role="img" aria-label="${t.name}"><b>${rankShort(t)}</b></span>` : ''}${godly(it) ? `<svg class="godmark" viewBox="0 0 24 24" role="img" aria-label="${GOD.name}"><path d="${STAR}" fill="${GOD.col}" stroke="#150f18" stroke-width="3" paint-order="stroke" stroke-linejoin="round"/></svg>` : ''}`; };
// 'God-Chosen, Celestial 3 ' in front of the kind of an item, or nothing.
export const ranked = it => { const l = [godly(it) && GOD.name, tierOf(it)?.name].filter(Boolean).join(', '); return l && l + ' '; };
export const kindred = (it, kind) => ranked(it) ? ranked(it) + kind.toLowerCase() : kind;
// "10% more base armor" for an item whose tier improves its base, or nothing.
const baseText = it => { const p = A.baseMore(it), b = p && baseOf(it); return !p ? '' : offhandKind(it) === 'lamp' ? `${p}% more spell power` : b[2] ? `${p}% more base ${it.slot === 'weapon' ? 'damage and spell power' : 'armor'}` : ''; };
// Everything about it, under its modifiers. `old` is the item it is compared with.
export function ascLine(it, old) {
  if (!ASCEND.on) return ''; const l = A.blessingsOf(it), was = A.blessingsOf(old), lost = was.filter(b => !l.some(x => x.id === b.id)), t = tierOf(it), room = !it.cor && ASCEND.reforge && (it.rar || it.word) && it.il >= REFORGE.from ? A.roomOf(it) : null;
  const row = b => { const d = old ? b.v - (was.find(x => x.id === b.id)?.v || 0) : 0; return `<li><span>${gives(b.k, b.v)}<br><small class="soft">${b.name}</small></span><em>${d ? `<span class="${d > 0 ? 'up' : 'down'}">${d > 0 ? '+' : ''}${d}</span>` : ''}</em><span class="rolls"><span class="roll"><small>${b.lo}</small><i><u style="width:${b.hi > b.lo ? Math.max(0, Math.min(100, 100 * (b.v - b.lo) / (b.hi - b.lo))) : 100}%"></u></i><small>${b.hi}</small></span></span></li>`; };
  return `${godly(it) ? `<h4 class="sub asc">${GOD.name}</h4><p class="soft small">It fell with every number at its best.</p>` : ''}${l.length || lost.length ? `<h4 class="sub" ${t ? `style="color:${t.col}"` : ''}>${t ? `${t.name} blessing${l.length > 1 ? 's' : ''}` : 'Blessing'}</h4><ul class="traits own">${l.map(row).join('')}${lost.map(b => `<li class="lost"><span class="down">${b.k.map(k => loss(k, b.v)).join(', ')}</span></li>`).join('')}</ul>` : ''}
  ${baseText(it) ? `<p class="soft small ascroom">${t.kind}: ${baseText(it)}, already counted above.</p>` : ''}
  ${room ? `<p class="soft small ascroom">${room.left ? `${many(room.left, 'reforge')} left, up to item level ${room.most}.` : ASCEND.fragments ? 'No reforges left until it ascends.' : 'No reforges left.'}${it.asc?.up ? ` Ascended ${it.asc.up > 1 ? `${it.asc.up} times` : 'once'}.` : ''}</p>` : ''}`;
}
// The short form, for two items side by side.
export const ascShort = it => { const l = A.blessingsOf(it), t = tierOf(it); return `${godly(it) ? `<p class="small"><strong style="color:${GOD.col}">${GOD.name}</strong></p>` : ''}${t ? `<p class="small"><strong style="color:${t.col}">${t.name}</strong>. ${[baseText(it), ...l.map(b => gives(b.k, b.v))].filter(Boolean).join('. ')}</p>` : ''}`; };
// st with the blessings of the item added, for tables that compare lines.
export const withBless = (it, st) => { const l = A.blessingsOf(it); if (!l.length) return st; const o = { ...st }; for (const b of l) for (const k of b.k) o[k] = (o[k] || 0) + b.v; return o; };
// What a rune word gives in this item: [[key, number, least, most]]
export const wordRows = (it, w) => { const st = A.wordGives(it, BEYOND.grows) || {}, x = A.wordGrowth(it.il); return Object.keys(st).map(k => [k, st[k], ...(w?.st[k] || [st[k], st[k]]).map(v => BEYOND.grows.includes(k) ? A.grownTo(k, v, x) : v)]); };
// What the altar should say before it takes such an item.
export const ascWarns = it => !ASCEND.on || !it.asc ? [] : [godly(it) && `It is ${GOD.name}. If its numbers roll again, they won't all be at their best any more.`, tierOf(it) && `It is ${tierOf(it).name}. If it turns into something else, its blessing${baseText(it) ? ' and its better base are' : ' is'} lost.`, 'Afterwards it can\'t be reforged, ascended or refined.'].filter(Boolean);

// ---------- on the ground ----------
export const glowOf = it => godly(it) ? GOD.col : tierOf(it)?.col || null;
export const groundName = (it, name) => godly(it) ? `★ ${GOD.name} ${it.hid ? low(name) : name}` : tierOf(it) ? `${tierOf(it).name} ${it.hid ? low(name) : name}` : name;
// Turning rays behind a God-Chosen find, a ring on the floor under one with a tier.
export function halo(c, it, x, y, time, calm) {
  const col = glowOf(it); if (!col) return; c.save(); c.translate(x, y);
  if (godly(it)) { c.globalAlpha = .55; c.fillStyle = col; const turn = calm ? 0 : time * .4; for (let i = 0; i < 8; i++) { const a = turn + i * Math.PI / 4, r = i % 2 ? 30 : 44; c.beginPath(); c.moveTo(0, -8); c.lineTo(Math.cos(a - .09) * r, -8 + Math.sin(a - .09) * r * .8); c.lineTo(Math.cos(a + .09) * r, -8 + Math.sin(a + .09) * r * .8); c.closePath(); c.fill(); } }
  c.globalAlpha = .9; c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 0, 21, 10, 0, 0, 7); c.stroke(); c.restore();
}

// ---------- the compendium ----------
const chance = p => !p ? 'never' : p < .01 ? `1 in ${num(1 / p)}` : `${tidy(p * 100)}%`, SORTS = { plain: 'Common, with sockets', magic: 'Magic', rare: 'Rare', unique: 'Unique', word: 'Rune word' }, FROM = { boss: 'Boss', nemesis: 'Nemesis', named: 'Named unique', leader: 'Leader', champion: 'Champion', normal: 'Any other enemy' };
const table = (head, rows) => `<table class="asctab"><thead><tr>${head.map(t => `<th>${t}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(t => `<td>${t}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
export function ascendPage() {
  const open = TIERS.names.map((t, i) => { const first = 1 + TIERS.names.slice(0, i).reduce((n, x) => n + (x.ranks || 0), 0); return { ...t, first, last: t.ranks ? first + t.ranks - 1 : 0 }; }), need = c => [c.donor && `${c.donor === 1 ? 'one' : c.donor} more like it, with ${c.fine}% roll quality or better`, c.runes && `the runes of the word${c.runes > 1 ? `, ${c.runes} times` : ''}`].filter(Boolean).join(', ') || 'nothing else';
  return `<p class="soft">What the forge in town can do with an item, and the rarest things that fall. Every chance and every range is here.</p>
  ${ASCEND.reforge ? `<h3>Reforging</h3><p>An item from item level ${REFORGE.from} can gain ${REFORGE.room} levels${REFORGE.steps > 1 ? ` in ${REFORGE.steps} reforges` : ' in one reforge'}. It keeps how well it rolled, and its numbers become those of the higher level. Some modifiers have a highest tier and stop growing there. The forge says so before you pay.</p>${table(['Item', 'Uses up'], Object.entries(REFORGE.cost).map(([k, c]) => [SORTS[k], need(c)]))}<p class="soft small">What is used up has to be of the same rarity and kind, for a unique the same unique, and at least of the same item level. A reforge also costs gold and iron, which rise with the item level${REFORGE.again ? ` and by ${tidy(REFORGE.again * 100)}% with each earlier reforge` : ''}.</p>` : ''}
  ${WORDS_GROW.on ? `<p class="soft small">Rune words grow with the item they are in, by ${tidy(WORDS_GROW.each * 100)}% for each item level above ${WORDS_GROW.from}.</p>` : ''}
  ${ASCEND.god ? `<h3>${GOD.name} items</h3><p>Every number is at its best, and they are ${GOD.above} item levels above the enemy that dropped them.</p><p>${GOD.per ? `Every item that drops at level ${GOD.from} or higher is checked for this first, before it can be unique, rare or magic. The chance is 1/${num(GOD.per)} of its chance to be unique, so magic find helps here too.${EXTRA?.chosen ? ` Each modifier of a boss adds ${tidy(EXTRA.chosen)}% to it.` : ''}${GOD.rares > 0 && GOD.rares < 1 ? ` ${tidy(GOD.rares * 100)}% of them are rare items, the others unique.` : ''}</p><p class="soft small">Items from merchants, gambling and rewards are never ${GOD.name}.` : 'They don\'t drop at the moment.'}</p>` : ''}
  ${ASCEND.fragments ? `<h3>${FRAGMENT.name}s</h3><p>They pay for ascending and refining at the forge. A fragment works on items up to ${FRAGMENT.reach} levels above its own.</p><ul><li>Enemies from level ${FRAGMENT.from} give shards. ${FRAGMENT.shards} shards become one fragment with their average level.</li>${FRAGMENT.peril.every ? `<li>Every ${FRAGMENT.peril.every} perils, the last boss gives ${many(FRAGMENT.peril.n, 'fragment')} the first time you beat it.</li>` : ''}<li>Breaking down a ${GOD.name} item gives ${many(GOD.gives, 'fragment')} of its item level.</li></ul>${table(['Win over', 'Shards'], Object.entries(FRAGMENT.gives).filter(x => x[1]).map(([k, n]) => [FROM[k] || k, n]))}
  <h3>Ascending and refining</h3><p>Ascending raises the highest item level by ${ASCENSION.room} once an item has no reforges left. The first time costs ${many(ASCENSION.cost, 'fragment')}, and each later one ${ASCENSION.more} more.</p><p>Refining rolls the weakest number of an item again, between where it is and its best. It never gets worse. The first time costs ${many(REFINE.cost, 'fragment')}, and each later one ${REFINE.more} more.</p>` : ''}
  ${ASCEND.tiers ? `<h3>Tiers</h3><p>From item level ${A.tierLevel(1)} on, a drop can have a tier. A tier adds ${Math.max(...TIERS.names.map(t => t.slots)) > 1 ? 'blessings' : 'a blessing'} on top of everything else${TIERS.names.some(t => t.base) ? ', and makes the base damage, spell power or armor better' : ''}.</p>${table(['Tier', 'Item level', 'Base'], open.map(t => [`<strong style="color:${t.col}">${t.name}</strong>${t.ranks ? ` 1 to ${t.ranks}` : ' I and on, without end'}${t.slots > 1 ? `<br><span class="soft">${t.slots} blessings</span>` : ''}`, t.last ? `${num(A.tierLevel(t.first))} to ${num(A.tierLevel(t.last))}` : `from ${num(A.tierLevel(t.first))}`, t.base ? `+${t.base}%` : 'the same']))}${table(['Drop', 'Chance of a tier'], Object.entries(TIERS.chance).map(([k, p]) => [SORTS[k], chance(p)]))}
  <h3>Blessings</h3><p class="soft">The ranges at the first rank. Higher ranks are stronger, by up to ${tidy(TIERS.strength.most * 100)}%, and their lowest rolls are better.</p>${Object.values(BLESSINGS).map(b => `<article class="corgift"><strong>${b.name}</strong>${b.flat ? ' <span class="soft">Does not grow</span>' : ''}<ul>${Object.entries(b.on).map(([slot, r]) => `<li><span class="soft">${SLOTS[slot]}</span><span>${span(b.k, ...r)}</span></li>`).join('')}</ul></article>`).join('')}` : ''}`;
}

// ---------- the forge ----------
// Every number of an item by name: { key: [text, number] }.
function numbers(it) {
  const o = {}, b = baseOf(it), add = (k, v, t = STATS[k]?.(v)) => { if (t) o[k in o ? k + '+' : k] = [t, v]; };
  const v = S.mainOf?.(it)?.v.map(x => Math.round(x)) || [b[2], b[3]]; // as on the item's own card
  if (it.slot === 'weapon') add('base', v[0] + v[1], `${v[0]} to ${v[1]} damage`); else if (b[2]) add('base', v[0], `${v[0]} armor`); const sp = it.slot === 'weapon' ? spellBase(it) : offhandKind(it) === 'lamp' ? lampBase(it) : 0; if (sp) add('spell', sp, `${sp} base spell power`);
  for (const k in it.own) add(k, it.own[k]); for (const k in it.st) add(k, it.st[k]); const w = A.wordGives(it, BEYOND.grows); for (const k in w) add(k, w[k]); for (const id in it.fx) if (EFFECTS[id]) add('fx:' + id, it.fx[id], `${EFFECTS[id].name}: ${it.fx[id]}`); return o;
}
const changes = (was, now) => { const a = numbers(was), b = numbers(now); return Object.keys(b).filter(k => a[k]?.[0] !== b[k][0]).map(k => `<li><span class="${k === 'slow' ? '' : 'up'}">${b[k][0]}</span><span class="soft">${a[k] ? `was ${k === 'base' ? a[k][0].replace(/ (damage|armor)$/, '') : a[k][1]}` : 'new'}</span></li>`); };
const chgList = (was, now) => { const l = changes(was, now); return `<ul class="fgchg">${was.il !== now.il ? `<li><span class="up">Item level ${now.il}</span><span class="soft">was ${was.il}</span></li>` : ''}${l.join('')}${needRows(was, now)}</ul>${was.name !== now.name ? `<p class="soft small">Its name becomes ${now.name}.</p>` : ''}`; };
// The modifiers that a reforge leaves as they are, for the screen.
const stays = (was, now) => { const same = A.compare(was, now).same.filter(k => k.includes(':')), from = { own: now.own, st: now.st, word: A.wordGives(now, BEYOND.grows) }; return same.map(k => { const [at, x] = k.split(':'); return STATS[x]?.(from[at][x]); }).filter(Boolean); };
// What the hero needs for it: { rows, short: why it can't be worn like this }. Attributes can still be raised, so they only warn.
const askList = it => [...Object.entries(S.needsAttr(it) || {}).map(([k, v]) => [ATTRS[k][0], v]), ...(S.needsRenown(it) ? [['Renown', S.needsRenown(it)]] : [])];
const needRows = (was, now) => { const old = Object.fromEntries(askList(was)); return askList(now).filter(([k, v]) => old[k] !== v).map(([k, v]) => `<li><span>Needs ${v} ${k}</span><span class="soft">${old[k] ? `was ${old[k]}` : 'new'}</span></li>`).join(''); };
const WAYS = { reforge: ['Reforge', 'reforge', 'Raises the item level and keeps how well it rolled.'], ascend: ['Ascend', 'fragments', 'Raises the highest item level, so the item can be reforged again.'], refine: ['Refine', 'fragments', 'Rolls the weakest number again. It never gets worse.'], break: ['Break down', 'fragments', `Destroys a ${GOD.name} item for a ${FRAGMENT.name}.`] };

// u: g, icon, esc, chip, ask, close, toast, nicheOf, worn(it), saved(it), gate(), sound(name), fresh(), done(), top()
export function forgeScreens(u) {
  let at = 0, way = 'reforge', where = 'worn', used = [], more = false, last = null; const { esc, icon } = u;
  const face = () => { const p = prop('crucible'); return p ? `<img class="vpic" src="${p.img.src}" alt="">` : icon('craft'); }, ways = () => Object.keys(WAYS).filter(k => ASCEND[WAYS[k][1]]), find = id => A.ascendable(u.g).find(i => i.id === id), still = it => u.nicheOf(it, 'data-do="none" tabindex="-1"');
  const placeOf = it => u.worn(it) ? 'worn' : u.g.bag.includes(it) ? 'bag' : 'stash', PLACE = { worn: 'worn', bag: 'in your bag', stash: 'in your stash' };
  const head = (it, more2 = '') => `<div class="gbitem">${still(it)}<div><p class="name ${tone(it)}">${esc(it.name)}</p><p class="soft">${ranked(it) ? `${ranked(it).trim()}<br>` : ''}${slotOf(it)}, item level ${it.il}${more2}</p></div></div>`;
  const RULE = { reforge: [A.reforgeNo, A.reforgeWait], ascend: [A.ascendNo, A.ascendWait], refine: [A.refineNo, A.refineWait], break: [A.breakNo, () => ''] };
  const warn = t => `<p class="warn small">${t}</p>`, have = (name, n, need) => `<li><span>${name}</span><span class="${n < need ? 'down' : ''}">${num(need)} <span class="soft">of ${num(n)}</span></span></li>`;
  // What goes into the reforge: the player's picks, then the least valuable ones that no saved gear set uses.
  function choice(it) { const n = A.reforgeCost(u.g, it)?.donor || 0, all = A.donors(u.g, it).sort((a, b) => u.saved(a) - u.saved(b)), ids = used.filter(id => all.some(x => x.id === id)).slice(-n || all.length); for (const x of all) if (ids.length < n && !ids.includes(x.id)) ids.push(x.id); return { n, all, ids: ids.slice(0, n), list: ids.slice(0, n).map(id => all.find(x => x.id === id)) }; }
  const loses = x => [u.saved(x) && `A saved gear set uses ${esc(x.name)}.`, x.set?.length && `The stones of ${esc(x.name)} go back to your pouch.`].filter(Boolean);
  const higher = (it, x) => x.il > it.il ? [`${esc(x.name)} has a higher item level than the item you reforge.`] : [];
  const donorRow = (x, on, tap) => `<li><button ${tap ? `data-do="forgeuse" data-v="${x.id}" aria-pressed="${on}"` : 'data-do="none" tabindex="-1"'}><span class="niche ${tone(x)}">${u.pic(x)}</span><span><strong class="${tone(x)}">${esc(x.name)}</strong><span class="soft">Lv ${x.il}, roll ${x.gr}%, ${PLACE[placeOf(x)]}</span>${on && tap ? '<span class="fgpick">Will be used up</span>' : ''}${u.saved(x) ? '<span class="down">In a saved gear set</span>' : ''}</span></button></li>`;
  // A reforged item may ask for more than the hero has.
  const tooHigh = (it, now) => { const no = S.canWear(u.g, now); return no ? warn(S.canWear(u.g, it) ? `You can't wear it: ${low(no)}.` : u.worn(it) ? `You couldn't wear it any more: ${low(no)}. It would stay on and give nothing until you have that.` : `You couldn't wear it any more: ${low(no)}.`) : ''; };
  // Why the next reforge is held back, or ''. A reforge that brings nothing now can still be a step to one that does, so then it stays possible.
  const idleSay = o => o.next ? `This reforge improves no number. The next improvement comes at item level ${o.next}` : 'This reforge improves no number. Its modifiers are at their highest and don\'t grow with the item level any more';
  const button = (it, text, wait, go = 'go') => `<div class="btns"><button class="btn ${go}" data-do="forgeask" data-v="${it.id}" ${wait ? 'disabled' : ''}>${text}</button></div>${wait ? `<p class="soft small">${wait}.</p>` : ''}`;

  const ascWarn = it => { const o = A.idleAscent(it); return o ? warn(o.next ? `The reforge after that would improve no number. The next improvement comes at item level ${o.next}.` : 'Reforging it again would improve no number. Its modifiers are at their highest.') : ''; };
  const staysSay = l => l.length ? `<p class="soft small">${l.length > 1 ? 'These stay' : 'This stays'} the same: ${l.map(t => esc(t)).join(', ')}.</p>` : '';
  const PANEL = {
    reforge(it, no) {
      if (no) return `<p>${no}.</p>`; const g = u.g, c = A.reforgeCost(g, it), d = choice(it), wait = A.reforgeWait(g, it, d.ids), idle = A.idleReforge(it), now = A.reforged(it), same = stays(it, now), names = Object.entries(c.runes).map(([r, n]) => have(STONES.find(s => s.id === r)?.name || r, g.stones[r] || 0, n));
      if (idle && !idle.next) return `${warn(`<strong>${idleSay(idle)}.</strong>`)}<h4 class="sub">After the reforge</h4>${chgList(it, now)}${staysSay(same)}${button(it, 'Reforge it', 'Nothing to gain')}`;
      return `${idle ? warn(`<strong>${idleSay(idle)}.</strong>`) : ''}<h4 class="sub">After the reforge</h4>${chgList(it, now)}${staysSay(same)}${tooHigh(it, now)}
      <h4 class="sub">What it costs</h4><ul class="fgcost">${have('Gold', g.gold, c.gold)}${c.iron ? have('Iron', g.village?.mats.iron || 0, c.iron) : ''}${names.join('')}</ul>
      ${d.n ? `<p><strong>${d.n === 1 ? 'One item is used up' : `${d.n} items are used up`}</strong></p>${d.list.length ? `<ul class="fgdon">${(more ? d.all : d.list).map(x => donorRow(x, d.ids.includes(x.id), more)).join('')}</ul>${d.all.length > d.n ? `<button class="link" data-do="forgemore" aria-expanded="${more}">${more ? 'Show only what is used up' : `Pick another, ${d.all.length} fit`}</button>` : ''}${d.list.flatMap(loses).map(warn).join('')}` : '<p class="soft">You have nothing that fits. Locked, worn, corrupted, blessed and reforged items are never used up.</p>'}` : ''}${button(it, idle ? 'Reforge it anyway' : 'Reforge it', wait, idle ? '' : 'go')}`;
    },
    ascend(it, no) {
      if (no) return `<p>${no}.</p>${A.nextLevel(it) && it.il >= REFORGE.from ? '<p class="soft small">An item ascends when it has no reforges left.</p>' : ''}`; const n = A.ascendCost(it);
      return `<ul class="fgchg"><li><span class="up">Highest item level ${it.il + ASCENSION.room}</span><span class="soft">was ${it.il}</span></li><li><span class="up">${many(REFORGE.steps, 'reforge')}</span><span class="soft">was 0</span></li></ul><p class="soft small">Its numbers don't change until you reforge it.</p>${ascWarn(it)}<ul class="fgcost">${have(`${FRAGMENT.name}s of level ${num(A.fragmentLevel(it.il))} or higher`, A.fragmentsFor(u.g, it.il), n)}</ul>${button(it, `Ascend it for ${many(n, 'fragment')}`, A.ascendWait(u.g, it))}`;
    },
    refine(it, no) {
      if (no) return `<p>${no}.</p>`; const w = A.weakest(it), n = A.refineCost(it), fx = w.k.startsWith('fx:') && EFFECTS[w.k.slice(3)];
      return `<h4 class="sub">Its weakest number</h4><p><strong>${fx ? `${fx.name}: ${w.v}` : STATS[w.k](w.v)}</strong></p><p>${w.lo === w.hi ? `It becomes ${w.hi}, its best.` : `It rolls again, from ${w.lo} to ${w.hi}.`}</p><ul class="fgcost">${have(`${FRAGMENT.name}s of level ${num(A.fragmentLevel(it.il))} or higher`, A.fragmentsFor(u.g, it.il), n)}</ul>${button(it, `Refine it for ${many(n, 'fragment')}`, A.refineWait(u.g, it))}`;
    },
    break: (it, no) => `<p>The item is destroyed. You get ${many(GOD.gives, FRAGMENT.name)} of level ${num(it.il)}, good for items up to level ${num(it.il + FRAGMENT.reach)}.</p>${u.saved(it) ? warn('A saved gear set uses it.') : ''}${button(it, 'Break it down', no)}`,
  };
  // How the items of the list are marked: what can be done now, or in a word why not.
  const label = (it, no) => no ? it.cor ? 'Sealed' : way === 'refine' ? 'Perfect' : way === 'break' ? it.lock ? 'Locked' : 'Worn' : it.il < REFORGE.from ? `Lv ${it.il}` : way === 'ascend' ? 'Room left' : A.nextLevel(it) ? 'Too high' : 'Highest' : way === 'reforge' ? A.idleReforge(it) ? 'No gain' : `To ${A.nextLevel(it)}` : way === 'break' ? 'Break' : `Costs ${way === 'ascend' ? A.ascendCost(it) : A.refineCost(it)}`;
  const outcome = r => `<section class="opt corhere"><h4>${{ reforge: 'It is reforged', ascend: 'It ascended', refine: 'It is refined', broken: 'It is gone' }[r.how]}</h4>${r.how === 'broken' ? `<p>${esc(r.it.name)} left ${many(r.n, FRAGMENT.name)} of level ${num(r.it.il)}.</p>` : `${head(r.it)}${r.how === 'ascend' ? `<p>It can be reforged again, up to item level ${A.roomOf(r.it).most}.</p>` : changes(r.was, r.it).length || r.how === 'reforge' ? chgList(r.was, r.it) : '<p>Its weakest number moved up to the next tier and keeps its value for now.</p>'}`}<div class="btns"><button class="btn" data-do="forgeok">Done</button></div></section>`;
  function purse() {
    if (!ASCEND.fragments) return ''; const g = u.g, l = A.fragments(g), p = g.ascend || { n: 0, sum: 0 };
    return `<h3>${FRAGMENT.name}s</h3>${l.length ? `<ul class="fgfrag">${l.map(f => `<li><span><strong>${num(f.n)}</strong> of level ${num(f.l)}</span><span class="soft">for items up to ${num(f.l + FRAGMENT.reach)}</span></li>`).join('')}</ul>` : '<p class="soft">You have none yet.</p>'}<p>${num(p.n)} of ${num(FRAGMENT.shards)} shards${p.n ? `, average level ${num(p.sum / p.n)}` : ''}</p><span class="pgbar"><i style="width:${Math.min(100, 100 * p.n / FRAGMENT.shards)}%"></i></span><p class="soft small">Bosses from level ${FRAGMENT.from} give shards, and ${FRAGMENT.shards} of them become a fragment with their average level.${FRAGMENT.peril.every ? ` Every ${FRAGMENT.peril.every} perils, the last boss gives ${FRAGMENT.peril.n > 1 ? `${FRAGMENT.peril.n} whole ones` : 'a whole one'}.` : ''}</p>`;
  }
  function page() {
    const g = u.g; if (!ways().includes(way)) way = ways()[0]; if (!way) return `${u.gate()}<p class="soft">The forge is cold.</p>`; const it = find(at), [no] = RULE[way], all = A.ascendable(g).filter(i => way !== 'break' || i.asc?.god), n = k => all.filter(i => placeOf(i) === k).length;
    const l = all.filter(i => placeOf(i) === where).map(i => [i, no(g, i)]).sort((a, b) => !!a[1] - !!b[1] || b[0].rar - a[0].rar || b[0].il - a[0].il);
    return `${u.gate()}<div class="folk vfolk"><span class="niche vface">${face()}</span><div><h3>The forge</h3><p class="soft">Hot since before the village had a name</p><q>Bring me two that are alike. You take one home.</q></div></div>
      <div class="chips">${ways().map(k => u.chip('forgeway', k, way === k, WAYS[k][0])).join('')}</div><p>${WAYS[way][2]}</p>
      ${last ? outcome(last) : ''}${it && !last && all.includes(it) ? `<section class="opt corhere">${head(it, `, ${PLACE[placeOf(it)]}`)}${PANEL[way](it, no(g, it))}</section>` : ''}
      <div class="chips">${Object.entries({ worn: 'Worn', bag: 'Bag', stash: 'Stash' }).map(([k, t]) => u.chip('forgeat', k, where === k, `${t} ${n(k)}`)).join('')}</div>
      ${l.length ? `<div class="grid">${l.map(([i, why]) => `<div class="cell ${why ? 'cant' : ''}">${u.nicheOf(i, `data-do="forgepick" data-v="${i.id}"`, i.id === at)}<span class="who">${label(i, why)}</span></div>`).join('')}</div>` : `<p class="soft">${way === 'break' ? `No ${GOD.name} items here.` : 'Nothing here for the forge. It takes revealed magic, rare, unique and rune word items.'}</p>`}${purse()}`;
  }
  const sure = {
    reforge(it) { const c = A.reforgeCost(u.g, it), d = choice(it), runes = Object.entries(c.runes).map(([r, n]) => `${n > 1 ? `${n} ` : ''}${STONES.find(s => s.id === r)?.name || r}`); return ['Reforge it?', `${head(it)}<p>It goes from item level ${it.il} to ${A.nextLevel(it)}.</p>${A.idleReforge(it) ? warn(`${idleSay(A.idleReforge(it))}.`) : ''}${tooHigh(it, A.reforged(it))}${d.list.length ? `<p><strong>This is used up for good</strong></p><ul class="fgdon">${d.list.map(x => donorRow(x, true)).join('')}</ul>` : ''}${d.list.flatMap(x => [...loses(x), ...higher(it, x)]).map(warn).join('')}<p>It costs ${listed([`${num(c.gold)} gold`, c.iron && `${num(c.iron)} iron`, ...runes].filter(Boolean))}.</p>`, 'Reforge it']; },
    ascend: it => ['Ascend it?', `${head(it)}<p>Its highest item level becomes ${it.il + ASCENSION.room}. This uses up ${many(A.ascendCost(it), FRAGMENT.name)}, the lowest ones that work first.</p>${ascWarn(it)}`, 'Ascend it'],
    refine: it => ['Refine it?', `${head(it)}<p>Its weakest number rolls again and can't get worse. This uses up ${many(A.refineCost(it), FRAGMENT.name)}, the lowest ones that work first.</p>`, 'Refine it'],
    break: it => ['Break it down?', `${head(it)}<p>The item is gone for good. You get ${many(GOD.gives, FRAGMENT.name)} of level ${num(it.il)}.</p>${it.set?.length ? `<p class="soft small">${it.word ? 'The runes in it are lost.' : 'Its stones go back to your pouch.'}</p>` : ''}${u.saved(it) ? warn('A saved gear set uses it.') : ''}`, 'Break it down'],
  };
  const stop = it => { const [no, wait] = RULE[way]; return !it || no(u.g, it) || (way === 'reforge' ? A.idleReforge(it)?.next === null || wait(u.g, it, choice(it).ids) : wait(u.g, it)); };
  return {
    page, has: id => id !== 'forge' || A.ascendOpen(u.g),
    get key() { const g = u.g; return A.ascendOpen(g) ? JSON.stringify([at, way, where, used, more, last && [last.how, last.it.id, last.it.il], g.ascend, g.gold, g.village?.mats.iron, g.bag.length, g.stash.map(t => t.items.length), !!g.town, find(at)?.lock, g.stones]) : ''; },
    happened(e) {
      if (!ASCEND.on) return;
      if (e.k === 'drop' && e.god) u.toast(`<strong style="color:${GOD.col}">★ Something ${GOD.name} fell</strong>`, 'godcard');
      else if (e.k === 'drop' && e.tier) { const t = A.tierOf(e.tier); u.toast(`<span style="color:${t.col}">Something ${t.name} fell</span>`); }
      if (e.k === 'fragment' && e.how !== 'broken') u.toast(`<strong style="color:${GOD.col}">${e.n > 1 ? `${e.n} ${FRAGMENT.name}s` : `A ${FRAGMENT.name}`}</strong> of level ${num(e.l)}${e.how === 'shards' ? ', made of your shards' : ', for a new peril'}`, 'tap', 'page', 'forge');
    },
    DO: {
      forgeway: v => { way = v; last = null; used = []; more = false; if (find(at) && (v !== 'break' || find(at).asc?.god)) u.top(); }, forgeat: v => { where = v; }, forgeok: () => { last = null; }, forgemore: () => { more = !more; },
      forgepick: v => { at = at === +v && !last ? 0 : +v; last = null; used = []; more = false; if (at) u.top(); },
      forgeuse: v => { const it = find(at); if (!it) return; const d = choice(it); used = d.ids.includes(+v) ? d.ids : [...d.ids.slice(1), +v]; },
      forgeask: v => { const it = find(+v); if (stop(it)) return; const [t, body, yes] = sure[way](it); u.ask(t, `${body}<div class="btns keep"><button class="btn go" data-do="forgedo" data-v="${it.id}">${yes}</button><button class="btn" data-do="close">Leave it as it is</button></div>`); },
      forgedo: v => {
        u.close(); const it = find(+v), id = +v, r = stop(it) ? null : way === 'reforge' ? A.reforge(u.g, id, choice(it).ids) : { ascend: A.ascend, refine: A.refine, break: A.breakDown }[way](u.g, id);
        if (!r) return u.toast('That did not work. Nothing was used up'); last = r; used = []; more = false; if (r.how === 'broken') at = 0; else u.sound('ascend'); u.fresh(); u.done(); u.top();
      },
    },
  };
}
