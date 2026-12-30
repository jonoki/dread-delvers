// Gems and runes: the pouch, sockets on items, putting a stone in with a preview, combining, and the loot settings for them.
// The rules are in sim.js: STONES, stoneGives, canSet, withStone, setStone, pryPrice, pryStone, MERGE, merge, mergeAll, and g.stones, g.stoneMin, it.holes, it.set.
import { counted } from './words.js';
import { about as aboutPage } from './about.js';
import { specialBox } from './status.js'; import { kindred, wordRows } from './ascend-ui.js';
import { PIECES } from './class-gear-data.js'; import { classOf } from './class-gear.js'; import * as S from './sim.js';
import { picUrl } from './sprites.js';
import * as G from './gear.js';
import { BASES, WEAPON_TEXT, STATS, SLOTS, RARITY, SKILLS, MERC_TEXT } from './content.js';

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
const ranged = w => [...lines(Object.fromEntries(Object.entries(w.st).map(([k, [lo, hi]]) => [k, lo === hi ? hi : `${lo} to ${hi}`]))), ...(w.text ? [w.text] : [])];
// A rune word needs a socketed item (common, with sockets) with exactly as many sockets as it has runes, and nothing else in them.
const suits = (it, w) => w.cls ? it.slot === 'weapon' && classOf(it) === w.cls : w.on.includes(it.slot) || (it.slot === 'weapon' && w.on.includes(BASES.weapon[it.b][5])) || w.on.includes(groupOf(it)), begun = (it, w) => (it.set || []).every((id, i) => id === w.runes[i]);
const holds = (it, w) => !it.hid && !it.cor && it.rar === 0 && !it.word && it.holes === w.runes.length && suits(it, w) && begun(it, w);
const needsItem = w => w.cls ? `Socketed ${PIECES[w.cls].weapon} with ${w.runes.length} sockets` : `Socketed ${listed(w.on.map(k => NICHES[k] || (SLOTS[k] || WEAPON_TEXT[k][0]).toLowerCase()), 'or')} with ${w.runes.length} sockets`;

// The painted picture, or a drawn one: a cut gem that grows with its level, and a stone tablet with its own sign.
const FAMILIES = [...new Set(LIST.map(s => s.family))];
function face(s) {
  const pic = s.pic && picUrl('icon-' + s.pic); if (pic?.startsWith('ink/')) return `<img class="stone" src="${pic}" alt="">`; // the pixel set has no stones
  if (s.kind === 'gem') { const r = 5 + Math.min(4, s.level); return `<svg class="stone" viewBox="0 0 24 24" aria-hidden="true"><g transform="translate(12 12) scale(${r / 9})" fill="${s.col}"><path d="M-5-9H5L10-3 0 10-10-3z"/><path fill="#0004" d="M-10-3H10L0 10zM-4-3 0 10 4-3z"/><path fill="#fff7" d="M-5-9H0L-4-3H-10z"/></g></svg>`; }
  const n = FAMILIES.indexOf(s.family) * 37 + s.level * 11 + 5, legs = ['M12 5V19', n & 1 ? 'M12 6L16 10' : 'M12 6L8 10', n & 2 ? 'M12 11L16 15' : 'M12 11H16', n & 4 ? 'M12 18L8 14' : 'M8 6V11', n & 8 ? 'M12 18H16' : ''].join('');
  return `<svg class="stone" viewBox="0 0 24 24" aria-hidden="true"><path fill="#7d7484" d="M6 2H18L21 6V19L17 22H7L3 19V6z"/><path fill="#0004" d="M3 19L7 22H17L21 19V15L17 18H7L3 15z"/><path fill="none" stroke="${s.col}" stroke-width="2" d="${legs}"/></svg>`;
}

// u: g, mine, bySkill, ask, close, bar, chip, pic, esc, toast, done(text), show(item id), pouch()
export function stones(u) {
  let shown = false, pick = '', plan = null, sure = null; // the pouch instead of the bag's items, the stone picked there, the open window { it, id, from }, and what "combine all" is about to do
  const have = id => u.g.stones?.[id] || 0, all = () => LIST.reduce((n, s) => n + have(s.id), 0), empty = it => (it.holes || 0) - (it.set?.length || 0);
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
    const part = k => { const l = LIST.filter(s => s.kind === k && have(s.id)), can = l.some(s => s.next && have(s.id) >= S.MERGE); return `<div class="head"><h3>${KIND[k]}</h3>${can ? `<button class="btn" data-do="stall" data-v="${k}">Combine all</button>` : ''}</div>${l.length ? `<div class="grid">${l.map(s => niche(s, `data-do="stone" data-v="${s.id}"`, pick === s.id, have(s.id))).join('')}</div>` : `<p class="soft">No ${KIND[k].toLowerCase()} yet. They are rare, and stronger monsters drop higher levels.</p>`}`; };
    return `<div class="pouch">${part('gem')}${part('rune')}${WORDS.length ? `<div class="row"><div><strong>Rune words</strong><br><span class="soft">${WORDS.length} known. ${ready().length ? `<span class="up">You can make ${ready().length} now</span>` : 'Certain runes in the right order make a socketed item special'}</span></div><button class="btn" data-do="words" data-v="">Show all</button></div>` : ''}${aboutPage('gems', `These take no room in your bag. Put them into items with sockets, or combine ${S.MERGE} of the same into the next level.`)}</div>`;
  }
  const gives = (id, to) => `<ul class="chg gives">${Object.entries(WHERE).map(([k, n]) => { const now = effect(id, k); return `<li><span>${n}</span><b>${now.join('<br>') || 'Nothing'}${to ? `<br><em class="up">${effect(to, k).join('<br>') || 'Nothing'}</em>` : ''}</b></li>`; }).join('')}</ul>`;
  function foot() {
    const s = byId[pick]; if (!s || !have(pick)) return ''; const n = have(pick), up = byId[s.next], most = Math.floor(n / S.MERGE);
    return `<button class="ico x" data-do="stone" data-v="" aria-label="Close"></button><p class="name" style="color:${s.col}">${u.esc(s.name)}</p><p class="soft">${s.kind === 'gem' ? 'Gem' : 'Rune'}, level ${s.level} of ${TOP[s.kind]}. You have ${n}.${s.need > 1 ? ` <span class="${u.g.hero.lvl < s.need ? 'down' : ''}">Needs hero level ${s.need}.</span>` : ''}</p>${gives(s.id)}
    <div class="btns"><button class="btn go" data-do="stfit" data-v="${s.id}">Put into an item</button>${up ? `<button class="btn" data-do="stmerge" data-v="${s.id}" ${most ? '' : 'disabled'}>${most ? 'Combine' : `Combine: ${n} of ${S.MERGE}`}</button>` : ''}</div>${s.kind === 'rune' && WORDS.length ? `<h3>Rune words with it</h3>${WORDS.filter(w => w.runes.includes(s.id)).map(w => wordCard(w, s.id)).join('') || '<p class="soft">No rune word uses it yet.</p>'}` : ''}`;
  }

  // ---------- rune words ----------
  const lacking = w => { const left = { ...u.g.stones }; return w.runes.map(id => left[id] > 0 ? (left[id]--, false) : true); }; // for each rune of the word, whether it is missing
  const room = w => owned().filter(x => !x.merc && holds(x.it, w)), still = (w, it) => { const left = { ...u.g.stones }; return w.runes.slice(it.set?.length || 0).every(id => left[id]-- > 0); }; // runes already in the item count too
  const ready = () => WORDS.filter(w => room(w).some(x => still(w, x.it) && u.g.hero.lvl >= (w.need || 1)));
  function wordCard(w, hot) {
    const miss = lacking(w), fit = room(w), low = u.g.hero.lvl < (w.need || 1), ok = !low && fit.some(x => still(w, x.it));
    return `<article class="word"><div class="head"><h3 class="rw">${u.esc(w.name)}</h3>${S.makeWord ? `<button class="btn ${ok ? 'go' : ''}" data-do="wordfit" data-v="${w.id}" ${ok ? '' : 'disabled'}>${ok ? 'Make it' : low ? `Level ${w.need}` : fit.length ? 'Runes missing' : 'No item for it'}</button>` : ''}</div><p class="soft small">${needsItem(w)}</p>
      <ol class="order">${w.runes.map((id, i) => { const s = byId[id]; return `<li class="${miss[i] ? 'miss' : ''} ${id === hot ? 'hot' : ''}"><span class="niche gemmy" style="--c:${s.col}">${face(s)}</span><small>${u.esc(s.name)}<br><span class="${miss[i] ? 'down' : 'up'}">${miss[i] ? 'Missing' : 'You have it'}</span></small></li>`; }).join('')}</ol>
      <ul class="chg gains">${ranged(w).map(t => `<li><span>${t}</span></li>`).join('')}</ul>${specialBox(w)}<p class="soft small">${fit.length ? `Fits ${listed(fit.slice(0, 3).map(x => `${u.esc(x.it.name)} (${x.at.toLowerCase()})`), 'and')}${fit.length > 3 ? ` and ${fit.length - 3} more` : ''}.` : 'You have no item that can hold it.'}</p></article>`;
  }
  function wordsBox(v) {
    const [kind, id] = v.split(','), x = kind === 'item' && find(+id), can = new Set(ready().map(w => w.id)), l = (x ? WORDS.filter(w => holds(x.it, w)) : WORDS).toSorted((a, b) => can.has(b.id) - can.has(a.id));
    u.ask(x ? `Rune words for ${u.esc(x.it.name)}` : 'Rune words', `<p class="soft">Put the runes in from first to last, or let "Make it" do it. The runes also keep their own effects. The numbers are the lowest and highest you can get.</p>${l.map(w => wordCard(w)).join('')}`, { stop: false });
  }
  const span2 = (a, b, k, n) => { const [x, y] = [a[k], b[k]].sort((p, q) => p - q), f = v => `${v > 0 ? '+' : ''}${v}`; return x || y ? `<span class="${x >= 0 ? 'up' : y <= 0 ? 'down' : ''}">${x === y ? f(x) : `${f(x)} to ${f(y)}`}% ${n}</span>` : ''; };
  function wordFit(id) {
    const w = wordById[id], l = room(w).filter(x => still(w, x.it)); if (!l.length) return u.close();
    u.ask(`Make ${u.esc(w.name)}`, `<ul class="chg gains">${ranged(w).map(t => `<li><span>${t}</span></li>`).join('')}</ul><h3>In which item?</h3><div class="pick one">${l.map(x => { const at = n => S.withWord && change(x, it => S.withWord(it, id, n)), a = at(0), b = at(1); return `<button data-do="wordmake" data-v="${x.it.id},${id}"><span class="niche r0">${u.pic(x.it)}</span><span><strong>${u.esc(x.it.name)}</strong><br><span class="soft small">${x.at}, item level ${x.it.il}</span>${a && b ? `<br><span class="small">${[span2(a, b, 'd', 'damage'), span2(a, b, 't', 'toughness')].filter(Boolean).join(' ')}</span>` : ''}</span></button>`; }).join('')}</div><p class="soft">Tapping an item makes the word at once. It uses ${listed(w.runes.map(r => u.esc(byId[r].name)), 'and')}, and cannot be undone.</p><div class="btns keep"><button class="btn" data-do="words" data-v="">Back</button></div>`, { stop: false });
  }
  // What a rune means for a word when it goes in by hand: finishes one, starts one, or spoils it.
  function omen(it, id) {
    if (byId[id].kind !== 'rune' && !WORDS.some(w => it.set?.length && holds(it, w))) return ''; const next = { ...it, set: [...(it.set || []), id] }, on = WORDS.filter(w => holds(it, w)), left = on.filter(w => begun(next, w)), done = left.find(w => w.runes.length === next.set.length);
    return done ? `<p class="omen"><strong>This completes the rune word ${u.esc(done.name)}.</strong><br>${ranged(done).join('<br>')}</p>` : left.length ? `<p class="soft">On the way to ${left.map(w => `${u.esc(w.name)} (next: ${u.esc(byId[w.runes[next.set.length]].name)})`).join(' or ')}.</p>` : on.length ? `<p class="warn">After this, the item can no longer become ${listed(on.map(w => u.esc(w.name)), 'or')}.</p>` : '';
  }

  // ---------- the vendor ----------
  const cost = () => S.drillCost?.() || [], free = () => u.g.freeHoles || 0;
  function vendor(here) {
    if (!HAS || !S.drill) return ''; const need = cost(), got = need.filter(id => have(id)).length, paid = got === need.length, trial = S.trialGoods?.(u.g) || [], l = owned().filter(x => !x.merc && !x.it.hid).map(x => ({ ...x, why: S.canDrill(u.g, x.it) })).sort((a, b) => !!a.why - !!b.why);
    return `${aboutPage('sockets', 'For items without sockets. A common item gets a random number, up to what its type allows. A magic, rare or unique item gets 1. Jewelry and charms cannot have any.')}<h3>Add sockets</h3>${free() ? `<p class="up"><strong>${free()} free use${free() > 1 ? 's' : ''} left.</strong> With these you choose the number yourself.</p>` : ''}
      <p>${free() ? 'After that it costs' : 'It costs'} one of each top gem. You have ${got} of ${need.length}.</p><div class="heap">${need.map(id => { const s = byId[id]; return `<div class="${have(id) ? '' : 'miss'}"><span class="niche gemmy" style="--c:${s.col}">${face(s)}</span><small>${u.esc(s.name)}<br><span class="${have(id) ? 'up' : 'down'}">${have(id) ? `You have ${have(id)}` : 'Missing'}</span></small></div>`; }).join('')}</div>
      <h3>Which item?</h3>${l.length && l.every(x => x.why) ? '<p class="soft">Nothing you own can take a socket now.</p>' : ''}${(tile => `<div class="pick one">${l.filter(x => !x.why).slice(0, 40).map(tile).join('')}</div>${l.some(x => x.why) ? `<details class="fact2" data-fact="nosock"><summary><span>Items that can't</span><b>${l.filter(x => x.why).length}</b></summary><div class="pick one">${l.filter(x => x.why).map(tile).join('')}</div></details>` : ''}`)(x => `<button data-do="drill" data-v="${x.it.id}" ${x.why || !here || !(free() || paid) ? 'disabled' : ''}><span class="niche r${x.it.word ? 'w' : x.it.rar}">${u.pic(x.it)}</span><span><strong class="r${x.it.word ? 'w' : x.it.rar}">${u.esc(x.it.name)}</strong><br><span class="soft small">${x.at}, ${x.it.holes ? `${x.it.holes} socket${x.it.holes > 1 ? 's' : ''}` : x.why ? 'no sockets' : most(x.it) > 1 ? `can get 1 to ${most(x.it)} sockets` : 'can get 1 socket'}</span>${x.why ? `<br><span class="small down">${x.why}</span>` : ''}</span></button>`)}${l.length ? '' : '<p class="soft">You have no items yet.</p>'}
      ${trial.length ? `<h3>Socketed items for testing</h3><p class="soft small">Each can hold at least one rune word. This shelf is only here while the game is being tested.</p><div class="pick one">${trial.map(it => { const p = S.askingPrice(it), full = u.g.bag.length >= S.bagSize(u.g), fit = WORDS.filter(w => holds(it, w)); return `<div class="ware"><span class="niche r0">${u.pic(it)}</span><span><strong>${u.esc(it.name)}</strong><br><span class="soft small">${it.holes} sockets${fit.length ? `. For ${listed(fit.map(w => u.esc(w.name)), 'or')}` : ''}</span></span><button class="btn" data-do="trialbuy" data-v="${it.id}" ${here && u.g.gold >= p && !full ? '' : 'disabled'}>${full ? 'Bag full' : p ? `${p} gold` : 'Take it'}</button></div>`; }).join('')}</div>` : ''}`;
  }
  // A magic, rare or unique item gets one socket. A common one gets a random number up to what its type allows, or the number the player picks with a free one.
  const most = it => it.rar ? 1 : S.maxHoles?.(it) || 1; let number = 1;
  function drillBox(id) {
    const x = find(id), need = cost(), paid = need.every(have); if (!x) return; const top = most(x.it), pick = top > 1 && free() > 0; number = Math.max(1, Math.min(top, number)); const words = n => x.it.rar ? [] : WORDS.filter(w => holds({ ...x.it, holes: n, set: [] }, w)).map(w => u.esc(w.name));
    u.ask('Add sockets?', `<div class="suit"><span class="niche r${x.it.word ? 'w' : x.it.rar}">${u.pic(x.it)}</span><p><strong class="r${x.it.word ? 'w' : x.it.rar}">${u.esc(x.it.name)}</strong><br><span class="soft">${x.at}, no sockets yet</span></p></div>
      ${top === 1 ? `<p>It gets 1 socket.</p>` : pick ? `<h3>How many sockets?</h3><div class="chips">${Array.from({ length: top }, (_, i) => u.chip('drilln', `${id},${i + 1}`, number === i + 1, i + 1)).join('')}</div><p class="soft">${words(number).length ? `With ${number}, it can hold ${listed(words(number), 'or')}.` : `No rune word needs ${number} here.`} You choose the number because this uses a free one.</p>` : `<p><strong>It gets 1 to ${top} sockets, at random.</strong></p><p class="soft">${Array.from({ length: top }, (_, i) => words(i + 1).length ? `${i + 1}: ${listed(words(i + 1), 'or')}` : '').filter(Boolean).map(t => `Rune words with ${t}.`).join('<br>')}</p>`}
      ${pick && paid ? `<p class="soft small">If you pay with gems instead, it gets 1 to ${top}, at random.</p>` : ''}<p class="soft">An item with sockets can never get more. This cannot be undone.</p>
      <div class="btns keep">${free() ? `<button class="btn go" data-do="drillok" data-v="${id},${number}">Use a free one (${free()} left)</button>` : ''}${paid ? `<button class="btn ${free() ? '' : 'go'}" data-do="drillok" data-v="${id},">Pay ${need.length} gems</button>` : ''}<button class="btn" data-do="close">Cancel</button></div>`, { stop: false });
  }

  // ---------- windows ----------
  const back = (d, v) => `<button class="btn" data-do="${d}" data-v="${v}">Back</button>`;
  // From a stone: which item should it go into?
  function fitBox(id) {
    const s = byId[id], l = owned().filter(x => !x.it.hid && empty(x.it) > 0);
    u.ask(`Where should ${u.esc(s.name)} go?`, l.length ? `<div class="pick one">${l.map(x => { const why = S.canSet(u.g, x.it, id); return `<button data-do="sttry" data-v="${x.it.id},${id},fit" ${why ? 'disabled' : ''}><span class="niche r${x.it.word ? 'w' : x.it.rar}">${u.pic(x.it)}</span><span><strong class="r${x.it.word ? 'w' : x.it.rar}">${u.esc(x.it.name)}</strong><br><span class="soft small">${x.at}, ${empty(x.it)} free socket${empty(x.it) > 1 ? 's' : ''}</span><br><span class="small">${why ? `<span class="down">${why}</span>` : gains(x, id) || effect(id, groupOf(x.it)).join(', ')}</span></span></button>`; }).join('')}</div>` : '<p>None of your items has a free socket. Socketed weapons and armor drop now and then, and Odo Pell in town can add sockets.</p>', { stop: false });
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
    const s = byId[id], up = byId[s.next], most = Math.floor(have(id) / S.MERGE); if (!most) return u.close();
    u.ask(`Combine ${u.esc(s.name)}`, `<div class="join">${`<span class="niche gemmy" style="--c:${s.col}">${face(s)}</span>`.repeat(S.MERGE)}<i></i><span class="niche gemmy" style="--c:${up.col}">${face(up)}</span></div><p>${S.MERGE} ${u.esc(s.name)} become 1 <strong>${u.esc(up.name)}</strong>. You have ${have(id)}.${up.need > u.g.hero.lvl ? ` <span class="warn">It needs hero level ${up.need}, and you are level ${u.g.hero.lvl}.</span>` : ''}</p><p class="soft small">The second line is what the new one gives.</p>${gives(id, up.id)}<p class="soft">This cannot be undone.</p>
      <div class="btns keep"><button class="btn go" data-do="stmake" data-v="${id},1">Combine ${S.MERGE}</button>${most > 1 ? `<button class="btn" data-do="stmake" data-v="${id},${most}">Combine ${most * S.MERGE} into ${most}</button>` : ''}<button class="btn" data-do="close">Cancel</button></div>`, { stop: false });
  }
  // Goes up level by level, so three new ones combine again. Nothing changes until the player agrees.
  function allBox(kind) {
    const n = Object.fromEntries(LIST.map(s => [s.id, have(s.id)])), was = { ...n }; for (const s of LIST) if (s.kind === kind && s.next) { const k = Math.floor(n[s.id] / S.MERGE); n[s.id] -= k * S.MERGE; n[s.next] += k; }
    const less = LIST.filter(s => n[s.id] < was[s.id]), more = LIST.filter(s => n[s.id] > was[s.id]), show = (l, f) => `<div class="heap">${l.map(s => `<div><span class="niche gemmy" style="--c:${s.col}">${face(s)}<b class="many">${f(s)}</b></span><small>${u.esc(s.name)}</small></div>`).join('')}</div>`; if (!less.length) return; sure = kind;
    const high = more.filter(s => s.need > u.g.hero.lvl);
    u.ask(`Combine all ${KIND[kind].toLowerCase()}`, `<h3>You give</h3>${show(less, s => was[s.id] - n[s.id])}<h3>You get</h3>${show(more, s => n[s.id] - was[s.id])}${high.length ? `<p class="warn">${high.map(s => `${u.esc(s.name)} needs hero level ${s.need}`).join(', ')}. You are level ${u.g.hero.lvl}.</p>` : ''}<p class="soft">Whatever is left over stays in your pouch. This cannot be undone.</p><div class="btns keep"><button class="btn go" data-do="stallok">Combine all</button><button class="btn" data-do="close">Cancel</button></div>`, { stop: false });
  }

  // ---------- finding them ----------
  const told = () => u.mine.stoneSay !== false;
  const gift = e => u.toast(`<strong>Reward: ${counted(e.n, 'item')} with sockets</strong><br>Odo Pell in town makes them for free`, 'tap', 'tosockets');
  function notice(e) { const s = byId[e.id]; if (!s || !told()) return false; u.toast(`<span class="found" style="--c:${s.col}">${face(s)}<span>${s.kind === 'gem' ? 'Gem' : 'Rune'} found<br><strong>${u.esc(s.name)}</strong></span></span>`, 'tap', 'pouch', s.id); return true; }
  const lowest = k => u.g.stoneMin?.[k] ?? 1;
  const loot = () => !HAS ? '' : `<h3>Gems and runes</h3><p class="soft small">The rules above are for items only. Gems and runes are never sold by themselves.</p>${Object.keys(KIND).map(k => `<div class="mini"><span>${KIND[k]} to pick up</span><button class="btn" data-do="stmin" data-v="${k},-1" aria-label="Lower" ${lowest(k) <= 1 ? 'disabled' : ''}>−</button><b>${lowest(k) <= 1 ? 'All' : lowest(k) > TOP[k] ? 'None' : lowest(k) === TOP[k] ? `Level ${TOP[k]}` : `Level ${lowest(k)}+`}</b><button class="btn" data-do="stmin" data-v="${k},1" aria-label="Higher" ${lowest(k) > TOP[k] ? 'disabled' : ''}>+</button></div>`).join('')}<div class="row"><div><strong>Tell me when one drops</strong><br><span class="soft">A message on the fight screen</span></div><div class="chips">${u.chip('stsay', '1', told(), 'Yes')}${u.chip('stsay', '', !told(), 'No')}</div></div>`;

  const DO = {
    words: v => wordsBox(v), wordfit: v => wordFit(v), wordmake: v => { const [item, id] = v.split(','), x = find(+item); if (x && S.makeWord(u.g, +item, id)) { u.close(); u.done(`<strong>${wordById[id].name}</strong> is made`); u.show(+item); } else u.toast('That did not work. A rune or the item has changed'); },
    drill: v => { number = 9; drillBox(+v); }, drilln: v => { const [id, n] = v.split(',').map(Number); number = n; drillBox(id); }, drillok: v => { const [id, n] = v.split(',').map(Number), ok = S.drill(u.g, id, n > 0, n || undefined), now = find(id)?.it; u.close(); if (ok) { u.done(`${u.esc(now.name)} has ${now.holes} socket${now.holes > 1 ? 's' : ''} now`); } else u.toast('That did not work. You have to be in town'); },
    trialbuy: v => { if (S.buyTrial(u.g, +v)) u.done('It is in your bag'); },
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
  return { DO, about, face: id => face(byId[id]), wordAbout: id => wordCard(wordById[id]), vendor, gift, get trades() { return HAS && !!S.drill; }, row, marks, views, page, foot, notice, loot, count: all, get shown() { return HAS && shown; }, get key() { return [shown, pick, JSON.stringify(u.g.stones), JSON.stringify(u.g.stoneMin), u.g.freeHoles, u.mine.stoneSay].join(); } };
}
