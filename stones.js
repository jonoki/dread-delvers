// Gems and runes: the pouch, sockets on items, putting a stone in with a preview, combining, and the loot settings for them.
// The rules are in sim.js: STONES, stoneGives, canSet, withStone, setStone, pryPrice, pryStone, makes, mergeMost, merge, mergeAll, requestItem, holeBill, drill, and g.stones, g.stoneMin, it.holes, it.set.
import { counted } from './words.js';
import { about as aboutPage } from './about.js';
import { specialBox } from './status.js'; import { kindred, wordRows } from './ascend-ui.js';
import { PIECES } from './class-gear-data.js'; import { classOf } from './class-gear.js'; import * as S from './sim.js';
import { picUrl } from './sprites.js';
import * as G from './gear.js';
import { BASES, WEAPON_TEXT, STATS, SLOTS, RARITY, SKILLS, MERC_TEXT, STAVES, SOCKETS, baseOf } from './content.js'; import { STAVES as STAFF_NAMES } from './names.js';

// A common item with sockets is its own kind, so it has its own name for the rarity.
export const kindOf = it => kindred(it, it.rar === 0 && it.holes ? 'Socketed' : RARITY[it.rar]);
export const HAS = !!S.STONES;
const LIST = S.STONES || [], byId = Object.fromEntries(LIST.map(s => [s.id, s])), KIND = { gem: 'Gems', rune: 'Runes' }, WHERE = { weapon: 'In a weapon', armour: 'In armor', shield: 'In a shield' };
const TOP = { gem: 0, rune: 0 }; for (const s of LIST) TOP[s.kind] = Math.max(TOP[s.kind], s.level);
const groupOf = it => it.slot === 'weapon' ? 'weapon' : it.slot === 'offhand' ? 'shield' : 'armour';
const NICHES = { weapon: 'weapon', armour: 'piece of armor', shield: 'shield' }, WORDS = S.WORDS || [], wordById = Object.fromEntries(WORDS.map(w => [w.id, w]));
const listed = (l, last) => l.length > 1 ? `${l.slice(0, -1).join(', ')} ${last} ${l.at(-1)}` : l[0] || '';
const lines = st => Object.entries(st).filter(([k, v]) => v && STATS[k]).map(([k, v]) => STATS[k](v));

// All a stone gives in one kind of item: its stats, and an effect that is not a plain number.
const effect = (id, k) => { const t = S.stoneText?.(id, k); return [...lines(S.stoneGives(id, k)), ...(t ? [t] : [])]; };
// What a word adds, for one item. Without one it is an item that the word fits, of the highest level the hero could ask for.
function likeness(w, g) { const on = w.on[0], slot = WEAPON_TEXT[on] || on === 'weapon' ? 'weapon' : on === 'shield' ? 'offhand' : on === 'armour' ? 'body' : on, b = slot === 'weapon' ? BASES.weapon.findIndex(x => x[5] === on) : 0; return { slot, b, rar: 0, il: Math.max(SOCKETS.at[w.runes.length - 1], S.requestLevel(g)) }; }
const rangedFor = (w, it) => [...lines(Object.fromEntries(Object.entries(S.wordSpans(w, it)).map(([k, [lo, hi]]) => [k, lo === hi ? hi : `${lo} to ${hi}`]))), ...(w.text ? [w.text] : [])];
// A rune word needs a socketed item (common, with sockets) with exactly as many sockets as it has runes, and nothing else in them.
const suits = (it, w) => w.cls ? it.slot === 'weapon' && classOf(it) === w.cls : w.on.includes(it.slot) || (it.slot === 'weapon' && w.on.includes(BASES.weapon[it.b][5])) || w.on.includes(groupOf(it)), begun = (it, w) => (it.set || []).every((id, i) => id === w.runes[i]);
const holds = (it, w) => !it.hid && !it.cor && it.rar === 0 && !it.word && it.holes === w.runes.length && suits(it, w) && begun(it, w);
const needsItem = w => w.cls ? `Socketed ${PIECES[w.cls].weapon} with ${w.runes.length} sockets` : `Socketed ${listed(w.on.map(k => NICHES[k] || (SLOTS[k] || WEAPON_TEXT[k][0]).toLowerCase()), 'or')} with ${w.runes.length} sockets`;

// The painted picture, or a drawn one: a cut gem that grows with its level, and a stone tablet with its own sign.
const FAMILIES = [...new Set(LIST.map(s => s.family))];
function face(s) {
  const pic = s.pic && picUrl('icon-' + s.pic); if (pic?.startsWith('ink/')) return `<img class="stone" src="${pic}" alt="">`; // the pixel set has no stones
  const last = s.kind === 'gem' && s.level === SOCKETS.keep + 1 && LIST.find(x => x.next === s.id), old = last?.pic && picUrl('icon-' + last.pic); if (old?.startsWith('ink/')) return `<img class="stone peerless" src="${old}" alt="">`; // no picture of its own yet: the Radiant one, shining
  if (s.kind === 'gem') { const r = 5 + Math.min(4, s.level); return `<svg class="stone" viewBox="0 0 24 24" aria-hidden="true"><g transform="translate(12 12) scale(${r / 9})" fill="${s.col}"><path d="M-5-9H5L10-3 0 10-10-3z"/><path fill="#0004" d="M-10-3H10L0 10zM-4-3 0 10 4-3z"/><path fill="#fff7" d="M-5-9H0L-4-3H-10z"/></g></svg>`; }
  const n = FAMILIES.indexOf(s.family) * 37 + s.level * 11 + 5, legs = ['M12 5V19', n & 1 ? 'M12 6L16 10' : 'M12 6L8 10', n & 2 ? 'M12 11L16 15' : 'M12 11H16', n & 4 ? 'M12 18L8 14' : 'M8 6V11', n & 8 ? 'M12 18H16' : ''].join('');
  return `<svg class="stone" viewBox="0 0 24 24" aria-hidden="true"><path fill="#7d7484" d="M6 2H18L21 6V19L17 22H7L3 19V6z"/><path fill="#0004" d="M3 19L7 22H17L21 19V15L17 18H7L3 15z"/><path fill="none" stroke="${s.col}" stroke-width="2" d="${legs}"/></svg>`;
}

// u: g, mine, bySkill, ask, close, bar, chip, pic, esc, toast, done(text), show(item id), pouch()
export function stones(u) {
  let shown = false, pick = '', plan = null, sure = null; // the pouch instead of the bag's items, the stone picked there, the open window { it, id, from }, and what "combine all" is about to do
  const ranged = (w, it) => rangedFor(w, it || likeness(w, u.g)); const have = id => u.g.stones?.[id] || 0, all = () => LIST.reduce((n, s) => n + have(s.id), 0), empty = it => (it.holes || 0) - (it.set?.length || 0);
  const niche = (s, attrs, on, n) => `<button class="niche gemmy ${on ? 'on' : ''}" style="--c:${s.col}" ${attrs} aria-pressed="${!!on}" aria-label="${u.esc(s.name)}${n ? `, ${n}` : ''}">${face(s)}${n ? `<b class="many">${n}</b>` : ''}</button>`;
  // Every item of this player that could hold a stone, with where it is.
  function owned() {
    const g = u.g, l = Object.entries(g.hero.gear).filter(([, it]) => it).map(([slot, it]) => ({ it, slot, at: 'Worn' }));
    for (const [id, m] of Object.entries(g.mercs || {})) for (const it of Object.values(m.gear || {})) if (it) l.push({ it, merc: id, at: `Worn by ${MERC_TEXT[id][0].split(' ')[0]}` });
    return l.concat(g.bag.map(it => ({ it, at: 'In your bag' })));
  }
  const find = id => owned().find(x => x.it.id === id);
  // What one more stone changes for the hero. An item in the bag counts as if it were worn, with and without the stone.
  function change(own, make) {
    if (typeof make === 'string') { const id = make; make = it => S.withStone(it, id); }
    const g = u.g, it = own.it; if (own.merc || it.hid || G.blocked(g, it)) return null;
    const slot = own.slot || S.bestSlot(g, it), dress = x => { const gear = { ...g.hero.gear, [slot]: x }; if (S.twoHanded(x)) delete gear.offhand; return gear; }, a = dress(it), b = dress(make(it));
    const pct = (x, y) => x > .01 ? Math.round(1000 * (y / x - 1)) / 10 : 0; return { d: pct(G.measure(g, a, 'dps', u.bySkill), G.measure(g, b, 'dps', u.bySkill)), t: pct(S.power(g, a).tough, S.power(g, b).tough) };
  }
  const gains = (own, id) => { const c = change(own, id); return !c ? '' : [[c.d, 'damage'], [c.t, 'toughness']].filter(x => x[0]).map(([v, n]) => `<span class="${v > 0 ? 'up' : 'down'}">${v > 0 ? '+' : ''}${v}% ${n}</span>`).join(' ') || '<span class="soft">No change in damage or toughness</span>'; };

  // ---------- on an item ----------
  // The sockets of an item, filled ones with what they give. Only the player's own items can be changed.
  function row(it) {
    if (!HAS || !it?.holes) return ''; const mine = !it.hid && find(it.id)?.it === it, set = it.set || [];
    const w = wordById[it.word], pry = mine && S.pryStone && S.pryPrice?.(u.g, it) != null;
    return `<div class="holes">${w ? `<h4 class="sub rw">Rune word: ${u.esc(w.name)}</h4><ul class="chg gives">${wordRows(it, w).filter(([k]) => STATS[k]).map(([k, v, lo, hi]) => `<li><span class="up">${STATS[k](v)}</span><small class="soft">${lo !== hi ? `${lo} to ${hi}, ${Math.round(100 * Math.max(0, Math.min(1, (v - lo) / (hi - lo))))}%` : ''}</small></li>`).join('')}${w.text ? `<li><span class="up">${w.text}</span></li>` : ''}</ul>` : ''}<h4 class="sub">Sockets, ${set.length} of ${it.holes} filled</h4>${set.map((id, i) => { const s = byId[id]; return s ? `<div class="hole"><span class="niche gemmy" style="--c:${s.col}">${face(s)}</span><span><strong>${u.esc(s.name)}</strong><br>${effect(id, groupOf(it)).join(', ')}</span>${pry ? `<button class="link" data-do="stpry" data-v="${it.id},${i}">Take out</button>` : ''}</div>` : ''; }).join('')}${empty(it) > 0 ? `<div class="hole">${'<span class="niche gemmy bare"></span>'.repeat(empty(it))}${mine ? `<button class="btn" data-do="stitem" data-v="${it.id}">Put in a gem or rune</button>${WORDS.some(w => holds(it, w)) ? `<button class="btn" data-do="words" data-v="item,${it.id}">Rune words for it</button>` : ''}` : `<span class="soft">Empty</span>`}</div>` : ''}</div>`;
  }
  // Small marks on a picture: one for each socket, coloured when filled.
  const marks = it => !HAS || !it.holes ? '' : `<span class="dots">${Array.from({ length: it.holes }, (_, i) => { const s = byId[it.set?.[i]]; return `<i ${s ? `style="background:${s.col}"` : ''}></i>`; }).join('')}</span>`;

  // ---------- the pouch ----------
  const views = () => !HAS ? '' : `<div class="chips">${u.chip('pouch', '', !shown, 'Items')}${u.chip('pouch', '1', shown, `Gems and runes${all() ? ` ${all()}` : ''}`)}</div>`;
  function page() {
    const part = k => { const l = LIST.filter(s => s.kind === k && have(s.id)), can = l.some(s => S.mergesAll(s) && S.mergeMost(u.g, s.id)); return `<div class="head"><h3>${KIND[k]}</h3>${can ? `<button class="btn" data-do="stall" data-v="${k}">Combine all</button>` : ''}</div>${l.length ? `<div class="grid">${l.map(s => niche(s, `data-do="stone" data-v="${s.id}"`, pick === s.id, have(s.id))).join('')}</div>` : `<p class="soft">No ${KIND[k].toLowerCase()} yet. They are rare, and stronger monsters drop higher levels.</p>`}`; };
    return `<div class="pouch">${part('gem')}${part('rune')}${WORDS.length ? `<div class="row"><div><strong>Rune words</strong><br><span class="soft">${WORDS.length} known. ${ready().length ? `<span class="up">You can make ${ready().length} now</span>` : 'Certain runes in the right order make a socketed item special'}</span></div><button class="btn" data-do="words" data-v="">Show all</button></div>` : ''}${aboutPage('gems', `These take no room in your bag. Put them into items with sockets, or combine 3 of the same gem or 2 of the same rune into the next one. From Vigil on, runes also ask for gems. Peerless gems never drop, they are only made from 3 Radiant ones.`)}</div>`;
  }
  // The gems a rune asks for besides its own kind.
  const extras = (s, times = 1) => listed(Object.entries(s.up || {}).map(([id, n]) => `${n * times} ${u.esc(byId[id].name)}`), 'and');
  const gives = (id, to) => `<ul class="chg gives">${Object.entries(WHERE).map(([k, n]) => { const now = effect(id, k); return `<li><span>${n}</span><b>${now.join('<br>') || 'Nothing'}${to ? `<br><em class="up">${effect(to, k).join('<br>') || 'Nothing'}</em>` : ''}</b></li>`; }).join('')}</ul>`;
  function foot() {
    const s = byId[pick]; if (!s || !have(pick)) return ''; const n = have(pick), up = byId[s.next], most = S.mergeMost(u.g, s.id), many = S.makes(s.id)?.[s.id];
    return `<button class="ico x" data-do="stone" data-v="" aria-label="Close"></button><p class="name" style="color:${s.col}">${u.esc(s.name)}</p><p class="soft">${s.kind === 'gem' ? 'Gem' : 'Rune'}, level ${s.level} of ${TOP[s.kind]}. You have ${n}.${s.need > 1 ? ` <span class="${u.g.hero.lvl < s.need ? 'down' : ''}">Needs hero level ${s.need}.</span>` : ''}</p>${gives(s.id)}
    <div class="btns"><button class="btn go" data-do="stfit" data-v="${s.id}">Put into an item</button>${up ? `<button class="btn" data-do="stmerge" data-v="${s.id}" ${most ? '' : 'disabled'}>${most ? 'Combine' : `Combine: ${n < many ? `${n} of ${many}` : 'gems missing'}`}</button>` : ''}</div>${up && s.up ? `<p class="soft small">Two of them and ${extras(s)} become ${u.esc(up.name)}.</p>` : ''}${s.kind === 'rune' && WORDS.length ? `<h3>Rune words with it</h3>${WORDS.filter(w => w.runes.includes(s.id)).map(w => wordCard(w, s.id)).join('') || '<p class="soft">No rune word uses it yet.</p>'}` : ''}`;
  }

  // ---------- rune words ----------
  const lacking = w => { const left = { ...u.g.stones }; return w.runes.map(id => left[id] > 0 ? (left[id]--, false) : true); }; // for each rune of the word, whether it is missing
  const room = w => owned().filter(x => !x.merc && holds(x.it, w)), still = (w, it) => { const left = { ...u.g.stones }; return w.runes.slice(it.set?.length || 0).every(id => left[id]-- > 0); }; // runes already in the item count too
  const ready = () => WORDS.filter(w => room(w).some(x => still(w, x.it) && u.g.hero.lvl >= (w.need || 1)));
  function wordCard(w, hot) {
    const miss = lacking(w), fit = room(w), low = u.g.hero.lvl < (w.need || 1), ok = !low && fit.some(x => still(w, x.it));
    return `<article class="word"><div class="head"><h3 class="rw">${u.esc(w.name)}</h3>${S.makeWord ? `<button class="btn ${ok ? 'go' : ''}" data-do="wordfit" data-v="${w.id}" ${ok ? '' : 'disabled'}>${ok ? 'Make it' : low ? `Level ${w.need}` : fit.length ? 'Runes missing' : 'No item for it'}</button>` : ''}</div><p class="soft small">${needsItem(w)}</p>
      <ol class="order">${w.runes.map((id, i) => { const s = byId[id]; return `<li class="${miss[i] ? 'miss' : ''} ${id === hot ? 'hot' : ''}"><span class="niche gemmy" style="--c:${s.col}">${face(s)}</span><small>${u.esc(s.name)}<br><span class="${miss[i] ? 'down' : 'up'}">${miss[i] ? 'Missing' : 'You have it'}</span></small></li>`; }).join('')}</ol>
      <ul class="chg gains">${ranged(w).map(t => `<li><span>${t}</span></li>`).join('')}</ul>${specialBox(w)}<p class="soft small">These are the numbers at item level ${likeness(w, u.g).il}. An item of a higher level gives more. ${fit.length ? `Fits ${listed(fit.slice(0, 3).map(x => `${u.esc(x.it.name)} (${x.at.toLowerCase()})`), 'and')}${fit.length > 3 ? ` and ${fit.length - 3} more` : ''}.` : 'You have no item that can hold it.'}</p></article>`;
  }
  function wordsBox(v) {
    const [kind, id] = v.split(','), x = kind === 'item' && find(+id), can = new Set(ready().map(w => w.id)), l = (x ? WORDS.filter(w => holds(x.it, w)) : WORDS).toSorted((a, b) => can.has(b.id) - can.has(a.id));
    u.ask(x ? `Rune words for ${u.esc(x.it.name)}` : 'Rune words', `<p class="soft">Put the runes in from first to last, or let "Make it" do it. The runes also keep their own effects. The numbers are the lowest and highest you can get, in the best tier for the level of the item.</p>${l.map(w => wordCard(w)).join('')}`, { stop: false });
  }
  const span2 = (a, b, k, n) => { const [x, y] = [a[k], b[k]].sort((p, q) => p - q), f = v => `${v > 0 ? '+' : ''}${v}`; return x || y ? `<span class="${x >= 0 ? 'up' : y <= 0 ? 'down' : ''}">${x === y ? f(x) : `${f(x)} to ${f(y)}`}% ${n}</span>` : ''; };
  function wordFit(id) {
    const w = wordById[id], l = room(w).filter(x => still(w, x.it)); if (!l.length) return u.close();
    u.ask(`Make ${u.esc(w.name)}`, `<ul class="chg gains">${ranged(w, l.length === 1 ? l[0].it : null).map(t => `<li><span>${t}</span></li>`).join('')}</ul><p class="soft small">At item level ${l.length === 1 ? l[0].it.il : likeness(w, u.g).il}. The level of the item you pick decides.</p><h3>In which item?</h3><div class="pick one">${l.map(x => { const at = n => S.withWord && change(x, it => S.withWord(it, id, n)), a = at(0), b = at(1); return `<button data-do="wordmake" data-v="${x.it.id},${id}"><span class="niche r0">${u.pic(x.it)}</span><span><strong>${u.esc(x.it.name)}</strong><br><span class="soft small">${x.at}, item level ${x.it.il}</span>${a && b ? `<br><span class="small">${[span2(a, b, 'd', 'damage'), span2(a, b, 't', 'toughness')].filter(Boolean).join(' ')}</span>` : ''}</span></button>`; }).join('')}</div><p class="soft">Tapping an item makes the word at once. It uses ${listed(w.runes.map(r => u.esc(byId[r].name)), 'and')}, and cannot be undone.</p><div class="btns keep"><button class="btn" data-do="words" data-v="">Back</button></div>`, { stop: false });
  }
  // What a rune means for a word when it goes in by hand: finishes one, starts one, or spoils it.
  function omen(it, id) {
    if (byId[id].kind !== 'rune' && !WORDS.some(w => it.set?.length && holds(it, w))) return ''; const next = { ...it, set: [...(it.set || []), id] }, on = WORDS.filter(w => holds(it, w)), left = on.filter(w => begun(next, w)), done = left.find(w => w.runes.length === next.set.length);
    return done ? `<p class="omen"><strong>This completes the rune word ${u.esc(done.name)}.</strong><br>${ranged(done, it).join('<br>')}</p>` : left.length ? `<p class="soft">On the way to ${left.map(w => `${u.esc(w.name)} (next: ${u.esc(byId[w.runes[next.set.length]].name)})`).join(' or ')}.</p>` : on.length ? `<p class="warn">After this, the item can no longer become ${listed(on.map(w => u.esc(w.name)), 'or')}.</p>` : '';
  }

  // ---------- the vendor ----------
  const num = n => n.toLocaleString('en-US'), glass = () => u.g.rift?.glass || 0, holesOf = n => `${n} socket${n === 1 ? '' : 's'}`;
  // What a number of sockets costs, each thing with what the player has of it.
  const bill = b => { const l = Object.entries(b.stones), poor = (n, had) => `<span class="${had >= n ? 'up' : 'down'}">${num(n)} of your ${num(had)}</span>`; return !l.length && !b.glass ? '<p class="up"><strong>Nothing. This is a free one.</strong></p>' : `<div class="heap">${l.map(([id, n]) => { const s = byId[id]; return `<div class="${have(id) >= n ? '' : 'miss'}"><span class="niche gemmy" style="--c:${s.col}">${face(s)}<b class="many">${n}</b></span><small>${u.esc(s.name)}<br>${poor(n, have(id))}</small></div>`; }).join('')}</div>${b.glass ? `<p class="${glass() >= b.glass ? '' : 'down'}"><strong>${b.glass} riftglass.</strong> You have ${num(glass())}.</p>` : ''}${b.free ? `<p class="up small">${b.free === 'pair' ? 'Your reward pays for the first two sockets.' : 'A free one pays for the first socket.'}</p>` : ''}`; };
  const gifts = () => { const { freePair: p = 0, freeHoles: n = 0 } = u.g; return p || n ? `<p class="up"><strong>${listed([p && `The first two sockets of ${p === 1 ? 'one item' : `${p} items`}`, n && `${p ? 'the' : 'The'} first socket of ${n === 1 ? 'one item' : `${n} items`}`].filter(Boolean), 'and')} ${p || n > 1 ? 'are' : 'is'} free for you.</strong></p>` : ''; };
  // The item the player is asking for. il 0: the highest level there is.
  const want = { what: '', b: -1, own: false, il: 0, holes: 1, el: '' };
  function order() {
    const g = u.g, kinds = S.requestKinds(g), what = kinds.includes(want.what) ? want.what : kinds[0], top = S.requestLevel(g), il = Math.min(want.il || top, top), bases = S.requestBases(g, what, il), base = bases.find(x => x.b === want.b && x.own === want.own) || bases[0], most = base ? S.holesMost(base.it) : 0, el = ['staff', 'wand'].includes(what) ? (STAVES[want.el] ? want.el : Object.keys(STAVES)[0]) : undefined;
    return { what, il, top, bases, base, most, limit: base ? S.maxHoles(base.it) : 0, holes: Math.max(1, Math.min(want.holes, most || 1)), el, kinds };
  }
  const kindName = k => WEAPON_TEXT[k]?.[0] || SLOTS[k], pickBox = (id, label, k, opts) => `<div class="row pickbox"><label for="${id}"><strong>${label}</strong></label><select id="${id}" data-gem="${k}">${opts.map(([v, t, on]) => `<option value="${v}" ${on ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`;
  const baseSay = x => { const b = baseOf(x.it), ask = Object.entries(S.needsAttr?.(x.it) || {}).map(([k, v]) => `${v} ${k === 'vigour' ? 'Vigor' : k[0].toUpperCase() + k.slice(1)}`); return `${u.esc(x.it.name)}${x.own ? ' (class)' : ''}: ${x.it.slot === 'weapon' ? `${b[2]} to ${b[3]} damage, ${b[4]} attacks a second` : `about ${b[2]} armor`}${ask.length ? `, needs ${ask.join(', ')}` : ''}`; };
  function asking(here) {
    const g = u.g, o = order(), { base } = o; const price = S.requestPrice(g, o.what, o.il), b = o.most ? S.holeBill(g, 0, o.holes) : null, full = g.bag.length >= S.bagSize(g), words = base ? WORDS.filter(w => holds({ ...base.it, holes: o.holes }, w)) : [];
    const no = !here ? 'Only in town' : !base ? 'Nothing at this level' : !o.most ? `Sockets start at item level ${SOCKETS.at[0]}` : full ? 'Your bag is full' : g.gold < price ? 'Not enough gold' : !b.ok ? 'Something is missing' : '';
    return `<section class="opt"><h3>Ask for an item with sockets</h3><p class="soft small">A normal item of the kind you choose, for rune words. Normal items no longer drop. The level goes up to the highest you have found and can wear.</p>
      ${pickBox('askwhat', 'Kind', 'what', o.kinds.map(k => [k, kindName(k), k === o.what]))}
      <div class="row"><strong>Item level</strong><div class="chips">${[[-10, '−10'], [-1, '−1']].map(([d, t]) => `<button class="btn" data-do="asklvl" data-v="${d}" aria-label="${-d} lower" ${o.il <= 1 ? 'disabled' : ''}>${t}</button>`).join('')}<b>${o.il}</b>${[[1, '+1'], [10, '+10']].map(([d, t]) => `<button class="btn" data-do="asklvl" data-v="${d}" aria-label="${d} higher" ${o.il >= o.top ? 'disabled' : ''}>${t}</button>`).join('')}</div></div>
      ${o.bases.length ? pickBox('askbase', 'Base', 'base', o.bases.map(x => [`${x.b},${x.own ? 1 : 0}`, baseSay(x), x === base])) : ''}
      ${base?.own ? '<p class="soft small">The class version adds 1 to 3 levels to a skill of your class, at random. Some rune words only go into it.</p>' : ''}
      ${o.el ? pickBox('askel', 'Kind of magic', 'el', Object.keys(STAVES).map(e => [e, STAFF_NAMES[e], e === o.el])) : ''}
      ${o.most ? `<h4>How many sockets?</h4><div class="chips">${Array.from({ length: o.limit }, (_, i) => i < o.most ? u.chip('askn', i + 1, o.holes === i + 1, i + 1) : `<button class="chip" disabled>${i + 1}<small> level ${SOCKETS.at[i]}</small></button>`).join('')}</div>
      <p class="soft">${words.length ? `With ${o.holes}, it can hold ${listed(words.map(w => `<strong class="rw">${u.esc(w.name)}</strong>`), 'or')}.` : `No rune word needs ${o.holes} here.`}</p>
      <h4>The ${o.holes === 1 ? 'socket costs' : 'sockets cost'}</h4>${bill(b)}` : ''}
      <div class="btns"><button class="btn go" data-do="askbuy" ${no ? 'disabled' : ''}>Get it for ${num(price)} gold</button></div>${no ? `<p class="small down">${no}</p>` : ''}</section>`;
  }
  function set(node) { const k = node.dataset.gem, v = node.value; if (k === 'base') { const [b, own] = v.split(','); want.b = +b; want.own = own === '1'; } else { want[k] = v; if (k === 'what') { want.b = -1; want.own = false; } } }
  function vendor(here) {
    if (!HAS || !S.drill) return ''; const l = owned().filter(x => !x.merc && !x.it.hid).map(x => ({ ...x, why: S.canDrill(u.g, x.it) })).sort((a, b) => !!a.why - !!b.why);
    return `${aboutPage('sockets', 'The first socket costs one of each Radiant gem. Every further one costs more: more gems, a rune, and from the third on riftglass. The level of the item changes only its gold price. Normal items can get their next socket later. Magic, rare and unique ones get one at most.')}${gifts()}${asking(here)}
      <h3>Add a socket to your own item</h3>${l.length && l.every(x => x.why) ? '<p class="soft">Nothing you own can take a socket now.</p>' : ''}${(tile => `<div class="pick one">${l.filter(x => !x.why).slice(0, 40).map(tile).join('')}</div>${l.some(x => x.why) ? `<details class="fact2" data-fact="nosock"><summary><span>Items that can't</span><b>${l.filter(x => x.why).length}</b></summary><div class="pick one">${l.filter(x => x.why).map(tile).join('')}</div></details>` : ''}`)(x => `<button data-do="drill" data-v="${x.it.id}" ${x.why || !here ? 'disabled' : ''}><span class="niche r${x.it.word ? 'w' : x.it.rar}">${u.pic(x.it)}</span><span><strong class="r${x.it.word ? 'w' : x.it.rar}">${u.esc(x.it.name)}</strong><br><span class="soft small">${x.at}, ${x.it.holes ? holesOf(x.it.holes) : 'no sockets'}${x.why ? '' : `, can have ${S.holesMost(x.it)}`}</span>${x.why ? `<br><span class="small down">${x.why}</span>` : ''}</span></button>`)}${l.length ? '' : '<p class="soft">You have no items yet.</p>'}`;
  }
  // How many sockets one of the player's items should get.
  let number = 1;
  function drillBox(id) {
    const x = find(id); if (!x || S.canDrill(u.g, x.it)) return u.close(); const had = x.it.holes || 0, top = S.holesMost(x.it), to = number = Math.max(had + 1, Math.min(top, number)), b = S.holeBill(u.g, had, to), words = x.it.rar ? [] : WORDS.filter(w => holds({ ...x.it, holes: to }, w)).map(w => u.esc(w.name));
    u.ask(had ? 'Add another socket?' : 'Add a socket?', `<div class="suit"><span class="niche r${x.it.word ? 'w' : x.it.rar}">${u.pic(x.it)}</span><p><strong class="r${x.it.word ? 'w' : x.it.rar}">${u.esc(x.it.name)}</strong><br><span class="soft">${x.at}, ${had ? holesOf(had) : 'no sockets yet'}</span></p></div>
      ${top > had + 1 ? `<h3>How many in all?</h3><div class="chips">${Array.from({ length: top - had }, (_, i) => u.chip('drilln', `${id},${had + 1 + i}`, to === had + 1 + i, had + 1 + i)).join('')}</div>` : `<p>It will have ${holesOf(to)}.</p>`}${x.it.rar ? '' : `<p class="soft">${words.length ? `With ${to}, it can hold ${listed(words, 'or')}.` : `No rune word needs ${to} here.`}</p>`}
      <h3>It costs</h3>${bill(b)}<p class="soft">A socket can't be taken away again. A rune word needs exactly as many as it has runes.</p>
      <div class="btns keep"><button class="btn go" data-do="drillok" data-v="${id},${to}" ${b.ok ? '' : 'disabled'}>${b.ok ? 'Add it' : 'Something is missing'}</button><button class="btn" data-do="close">Cancel</button></div>`, { stop: false });
  }

  // ---------- windows ----------
  const back = (d, v) => `<button class="btn" data-do="${d}" data-v="${v}">Back</button>`;
  // From a stone: which item should it go into?
  function fitBox(id) {
    const s = byId[id], l = owned().filter(x => !x.it.hid && empty(x.it) > 0);
    u.ask(`Where should ${u.esc(s.name)} go?`, l.length ? `<div class="pick one">${l.map(x => { const why = S.canSet(u.g, x.it, id); return `<button data-do="sttry" data-v="${x.it.id},${id},fit" ${why ? 'disabled' : ''}><span class="niche r${x.it.word ? 'w' : x.it.rar}">${u.pic(x.it)}</span><span><strong class="r${x.it.word ? 'w' : x.it.rar}">${u.esc(x.it.name)}</strong><br><span class="soft small">${x.at}, ${empty(x.it)} free socket${empty(x.it) > 1 ? 's' : ''}</span><br><span class="small">${why ? `<span class="down">${why}</span>` : gains(x, id) || effect(id, groupOf(x.it)).join(', ')}</span></span></button>`; }).join('')}</div>` : '<p>None of your items has a free socket. Odo Pell in town adds sockets, and makes items with sockets for you.</p>', { stop: false });
  }
  // From an item: which stone should go in?
  function itemBox(itemId) {
    const x = find(itemId); if (!x) return; const l = LIST.filter(s => have(s.id)).reverse();
    u.ask(`A gem or rune for ${u.esc(x.it.name)}`, l.length ? `<div class="pick one">${l.map(s => { const why = S.canSet(u.g, x.it, s.id); return `<button data-do="sttry" data-v="${itemId},${s.id},item" ${why ? 'disabled' : ''}><span class="niche gemmy" style="--c:${s.col}">${face(s)}<b class="many">${have(s.id)}</b></span><span><strong>${u.esc(s.name)}</strong><br>${effect(s.id, groupOf(x.it)).join(', ')}<br><span class="small">${why ? `<span class="down">${why}</span>` : gains(x, s.id)}</span></span></button>`; }).join('')}</div>` : '<p>You have no gems or runes yet. They are rare, and stronger monsters drop higher levels.</p>', { stop: false });
  }
  // The last look before it goes in.
  function tryBox() {
    const x = find(plan.item), s = byId[plan.id]; if (!x || !have(plan.id) || empty(x.it) < 1) return u.close(); const c = change(x, s.id), set = x.it.set || [], g = u.g, price = S.pryPrice?.(g, { ...x.it, set: [...set, s.id] });
    u.ask('Put it in?', `<div class="join"><span class="niche gemmy" style="--c:${s.col}">${face(s)}</span><i></i><span class="niche r${x.it.word ? 'w' : x.it.rar}">${u.pic(x.it)}</span></div><p><strong>${u.esc(s.name)}</strong> goes into <strong class="r${x.it.word ? 'w' : x.it.rar}">${u.esc(x.it.name)}</strong>. ${x.at}, ${SLOTS[x.slot || x.it.slot].toLowerCase()}.</p><p class="up">${effect(s.id, groupOf(x.it)).join('<br>')}</p>
      ${omen(x.it, s.id)}${c ? `<div class="diff">${u.bar('Damage', c.d)}${u.bar('Toughness', c.t)}</div><p class="soft small">${x.slot ? 'Compared with now.' : 'If you wore this item, compared with the same item without it.'} Damage is for ${G.isAll(u.bySkill) ? 'all your skills' : u.bySkill === 'basic' ? 'your plain attack' : SKILLS[u.bySkill].name}.</p>` : ''}
      <p class="${S.pryStone && price != null ? 'soft' : 'warn'}">${S.pryStone && price != null ? `You can take it out again${price ? ` for ${price} gold` : ''}.` : 'It stays in this item for good.'} ${empty(x.it) > 1 ? `${empty(x.it) - 1} more socket${empty(x.it) > 2 ? 's stay' : ' stays'} free.` : 'This fills the last socket.'}</p>
      <div class="btns keep"><button class="btn go" data-do="stset">Put it in</button>${plan.from === 'fit' ? back('stfit', s.id) : back('stitem', x.it.id)}</div>`, { stop: false });
  }
  function mergeBox(id) {
    const s = byId[id], up = byId[s.next], most = S.mergeMost(u.g, id), many = S.makes(id)?.[id]; if (!most) return u.close();
    u.ask(`Combine ${u.esc(s.name)}`, `<div class="join">${`<span class="niche gemmy" style="--c:${s.col}">${face(s)}</span>`.repeat(many)}${Object.entries(s.up || {}).map(([k, n]) => `<span class="niche gemmy" style="--c:${byId[k].col}">${face(byId[k])}</span>`.repeat(n)).join('')}<i></i><span class="niche gemmy" style="--c:${up.col}">${face(up)}</span></div><p>${many} ${u.esc(s.name)}${s.up ? ` and ${extras(s)}` : ''} become 1 <strong>${u.esc(up.name)}</strong>. You have ${have(id)}${s.up ? ` and ${listed(Object.keys(s.up).map(k => `${have(k)} ${u.esc(byId[k].name)}`), 'and')}` : ''}.${s.kind === 'gem' && s.level === SOCKETS.keep ? ' <span class="warn">Sockets and high stakes cost Radiant gems, so keep some.</span>' : ''}${up.need > u.g.hero.lvl ? ` <span class="warn">It needs hero level ${up.need}, and you are level ${u.g.hero.lvl}.</span>` : ''}</p><p class="soft small">The second line is what the new one gives.</p>${gives(id, up.id)}<p class="soft">This cannot be undone.</p>
      <div class="btns keep"><button class="btn go" data-do="stmake" data-v="${id},1">Combine ${many}</button>${most > 1 ? `<button class="btn" data-do="stmake" data-v="${id},${most}">Combine ${most * many} into ${most}${s.up ? `, with ${extras(s, most)}` : ''}</button>` : ''}<button class="btn" data-do="close">Cancel</button></div>`, { stop: false });
  }
  // Goes up level by level, so new ones combine again. Radiant gems and runes that ask for gems are left alone. Nothing changes until the player agrees.
  function allBox(kind) {
    const n = Object.fromEntries(LIST.map(s => [s.id, have(s.id)])), was = { ...n }; for (const s of LIST) if (s.kind === kind && S.mergesAll(s)) { const m = S.makes(s.id)[s.id], k = Math.floor(n[s.id] / m); n[s.id] -= k * m; n[s.next] += k; }
    const less = LIST.filter(s => n[s.id] < was[s.id]), more = LIST.filter(s => n[s.id] > was[s.id]), show = (l, f) => `<div class="heap">${l.map(s => `<div><span class="niche gemmy" style="--c:${s.col}">${face(s)}<b class="many">${f(s)}</b></span><small>${u.esc(s.name)}</small></div>`).join('')}</div>`; if (!less.length) return; sure = kind;
    const high = more.filter(s => s.need > u.g.hero.lvl);
    u.ask(`Combine all ${KIND[kind].toLowerCase()}`, `<h3>You give</h3>${show(less, s => was[s.id] - n[s.id])}<h3>You get</h3>${show(more, s => n[s.id] - was[s.id])}${high.length ? `<p class="warn">${high.map(s => `${u.esc(s.name)} needs hero level ${s.need}`).join(', ')}. You are level ${u.g.hero.lvl}.</p>` : ''}<p class="soft">${kind === 'gem' ? 'Radiant gems stay as they are, because sockets cost them.' : 'Runes from Vigil on stay as they are, because they also take gems.'} Whatever is left over stays in your pouch. This cannot be undone.</p><div class="btns keep"><button class="btn go" data-do="stallok">Combine all</button><button class="btn" data-do="close">Cancel</button></div>`, { stop: false });
  }

  // ---------- finding them ----------
  const told = () => u.mine.stoneSay !== false;
  const gift = e => u.toast(`<strong>Reward: ${counted(e.n, 'free socket')} for one item</strong><br>Odo Pell in town makes them`, 'tap', 'tosockets');
  function notice(e) { const s = byId[e.id]; if (!s || !told()) return false; u.toast(`<span class="found" style="--c:${s.col}">${face(s)}<span>${s.kind === 'gem' ? 'Gem' : 'Rune'} found<br><strong>${u.esc(s.name)}</strong></span></span>`, 'tap', 'pouch', s.id); return true; }
  const lowest = k => u.g.stoneMin?.[k] ?? 1;
  const loot = () => !HAS ? '' : `<h3>Gems and runes</h3><p class="soft small">The rules above are for items only. Gems and runes are never sold by themselves.</p>${Object.keys(KIND).map(k => `<div class="mini"><span>${KIND[k]} to pick up</span><button class="btn" data-do="stmin" data-v="${k},-1" aria-label="Lower" ${lowest(k) <= 1 ? 'disabled' : ''}>−</button><b>${lowest(k) <= 1 ? 'All' : lowest(k) > TOP[k] ? 'None' : lowest(k) === TOP[k] ? `Level ${TOP[k]}` : `Level ${lowest(k)}+`}</b><button class="btn" data-do="stmin" data-v="${k},1" aria-label="Higher" ${lowest(k) > TOP[k] ? 'disabled' : ''}>+</button></div>`).join('')}<div class="row"><div><strong>Tell me when one drops</strong><br><span class="soft">A message on the fight screen</span></div><div class="chips">${u.chip('stsay', '1', told(), 'Yes')}${u.chip('stsay', '', !told(), 'No')}</div></div>`;

  const DO = {
    words: v => wordsBox(v), wordfit: v => wordFit(v), wordmake: v => { const [item, id] = v.split(','), x = find(+item); if (x && S.makeWord(u.g, +item, id)) { u.close(); u.done(`<strong>${wordById[id].name}</strong> is made`); u.show(+item); } else u.toast('That did not work. A rune or the item has changed'); },
    drill: v => { number = 1; drillBox(+v); }, drilln: v => { const [id, n] = v.split(',').map(Number); number = n; drillBox(id); }, drillok: v => { const [id, n] = v.split(',').map(Number), ok = S.drill(u.g, id, n), now = find(id)?.it; u.close(); if (ok) { u.done(`${u.esc(now.name)} has ${now.holes} socket${now.holes > 1 ? 's' : ''} now`); } else u.toast('That did not work. You have to be in town'); },
    askn: v => { want.holes = +v; }, asklvl: v => { want.il = Math.max(1, Math.min(S.requestLevel(u.g), order().il + +v)); if (want.il === S.requestLevel(u.g)) want.il = 0; },
    askbuy: () => { const o = order(), it = S.requestItem(u.g, { what: o.what, b: o.base?.b, own: o.base?.own, il: o.il, holes: o.holes, el: o.el }); if (it) { u.done(`${u.esc(it.name)} is in your bag`); } else u.toast('That did not work. You have to be in town'); },
    pouch: v => { shown = !!v; pick = byId[v] ? v : ''; u.pouch(); }, stone: v => { pick = v === pick ? '' : v; },
    stfit: id => fitBox(id), stitem: v => itemBox(+v), sttry: v => { const [item, id, from] = v.split(','); plan = { item: +item, id, from }; tryBox(); },
    stset: () => { const s = byId[plan.id], x = find(plan.item); if (!x || !S.setStone(u.g, plan.item, plan.id)) return u.toast('That did not work. The item or the stone has changed'); u.close(); u.done(`${s.name} is now in ${x.it.name}`); },
    stpry: v => { const [item, i] = v.split(',').map(Number), x = find(item), s = byId[x?.it.set?.[i]]; if (!s) return; const price = S.pryPrice(u.g, x.it), poor = u.g.gold < price; u.ask(`Take out ${u.esc(s.name)}?`, `<p>It goes back to your pouch, and the socket is free again.</p><p class="${poor ? 'down' : 'soft'}">Costs ${price.toLocaleString('en-US')} gold. You have ${u.g.gold.toLocaleString('en-US')}.</p><div class="btns keep"><button class="btn go" data-do="stpryok" data-v="${v}" ${poor ? 'disabled' : ''}>Take it out</button><button class="btn" data-do="close">Cancel</button></div>`, { stop: false }); },
    stpryok: v => { const [item, i] = v.split(',').map(Number), ok = S.pryStone(u.g, item, i); u.close(); if (ok) u.done('It is back in your pouch'); else u.toast('That did not work. You need more gold'); },
    stmerge: id => mergeBox(id), stmake: v => { const [id, n] = v.split(','), up = byId[byId[id].next]; if (S.merge(u.g, id, +n)) { pick = up.id; u.close(); u.done(`You made ${+n > 1 ? `${n} ` : ''}${up.name}`); } },
    stall: k => allBox(k), stallok: () => { const made = S.mergeAll(u.g, sure), top = made?.at(-1); u.close(); if (top) { pick = top[0]; u.done(`Combined. Your best new one is ${byId[top[0]].name}`); } },
    stmin: v => { const [k, d] = v.split(','); (u.g.stoneMin ||= { gem: 1, rune: 1 })[k] = Math.max(1, Math.min(TOP[k] + 1, lowest(k) + +d)); }, stsay: v => { u.mine.stoneSay = !!v; },
  };
  // For the compendium: the effects of a stone (as plain words for the search), its picture, and the page of a rune word.
  const about = (id, plain) => plain ? Object.keys(WHERE).flatMap(k => effect(id, k)).join(' ') : `${gives(id)}${byId[id].kind === 'rune' && WORDS.length ? `<h4>Rune words with it</h4>${WORDS.filter(w => w.runes.includes(id)).map(w => wordCard(w, id)).join('') || '<p class="soft">No rune word uses it.</p>'}` : ''}`;
  return { DO, set, about, face: id => face(byId[id]), wordAbout: id => wordCard(wordById[id]), vendor, gift, get trades() { return HAS && !!S.drill; }, row, marks, views, page, foot, notice, loot, count: all, get shown() { return HAS && shown; }, get key() { return [shown, pick, JSON.stringify(u.g.stones), JSON.stringify(u.g.stoneMin), u.g.freeHoles, u.g.freePair, JSON.stringify(want), S.requestLevel(u.g), u.g.rift?.glass, u.mine.stoneSay].join(); } };
}
