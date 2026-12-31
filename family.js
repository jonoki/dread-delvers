// The hero family tree. A hero of a high enough level can retire and becomes an ancestor, who leaves one small gift to all heroes that play after it.
// It is one family for the whole game, so ui.js hands `g.family` on like the stash. Retiring is final, but nothing the hero owned is ever lost:
// what it wore goes to the stash, and everything else waits in the family chest. Things only come out of that chest, so it is no extra stash.
// sim.js imports this file, so it never imports sim.js.
import { counted } from './words.js';
import { TPS, ZONES, STASH, LOST, HERO, SKILLS, MONSTERS } from './content.js';
import { tallyOf, takeKnown } from './known.js';
const K = {}; export const plug = o => Object.assign(K, o);

// on: the switch. Off, nothing of it shows, no number changes and nothing is saved.
// from, renown and rift: the level and the Renown a hero needs to retire, and the level of the Rift it must have finished without other players. show: the level that opens the page.
// fall: the level from which a fallen hardcore hero joins. up: how many gifts count at once.
// gifts: stat and how much. kind: a new ancestor is offered the best fit of each of the three kinds. most: how many of one gift count.
export const FAMILY = {
  on: true, from: 100, renown: 50, rift: 150, show: 40, fall: 40, up: 5,
  steps: [25, 50, 100, 200], step: .25, // Renown a retiring hero can put into its gift, and how much stronger each step makes it. What it doesn't put in becomes Death's Favor (favor.js).
  gifts: {
    arm: { kind: 'attack', stat: 'more', n: 2 }, giant: { kind: 'attack', stat: 'big', n: 4 },
    blood: { kind: 'guard', stat: 'lifep', n: 2 }, steady: { kind: 'guard', stat: 'elite', n: 2.5 },
    foot: { kind: 'way', stat: 'move', n: 1.5 }, eye: { kind: 'way', stat: 'find', n: 5 }, purse: { kind: 'way', stat: 'gold', n: 5 }, mind: { kind: 'way', stat: 'learn', n: 3 }, well: { kind: 'way', stat: 'spregen', n: 6 }, belt: { kind: 'way', n: 1, most: 1, fixed: true },
  },
};
export const KINDS = ['attack', 'guard', 'way'];
export const GIFT_TEXT = {
  arm: ['Strong arm', n => `${n}% more damage`], giant: ['Giant\'s bane', n => `+${n}% damage to champions, leaders and bosses`],
  blood: ['Old blood', n => `+${n}% maximum life`], steady: ['Steady nerves', n => `Champions, leaders and bosses strike you for ${n}% less`],
  foot: ['Light feet', n => `+${n}% movement speed`], eye: ['Keen eye', n => `+${n}% magic find`], purse: ['Good name', n => `+${n}% gold`], mind: ['Told tales', n => `+${n}% experience`], well: ['Clear head', n => `Spirit comes back ${n}% faster`], belt: ['Wide belt', n => `Room for ${n} more flask`],
};
export const NAMES = ['Aldric', 'Bettany', 'Corwen', 'Dunstan', 'Edda', 'Fenna', 'Garrick', 'Hale', 'Isolde', 'Joss', 'Kestrel', 'Lorne', 'Merrin', 'Nell', 'Osric', 'Perrin', 'Quill', 'Rowan', 'Sable', 'Tamsin', 'Ulric', 'Vesper', 'Wystan', 'Yarrow'];

const round = n => Math.round(n * 100) / 100, sum = o => Object.values(o || {}).reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0), list = x => Array.isArray(x) ? x : [];
// Adds what one record of finds has to another, two levels deep: { kind: { id: 1 } }.
const mergeMaps = (a, b) => { const out = { ...a }; for (const k in b || {}) out[k] = { ...b[k], ...out[k] }; return out; };
const chest = () => ({ runes14: 1, items: [], gold: 0, stones: {}, glass: 0, shards: 0, holes: 0, charts: [] });
export const newFamily = () => ({ folk: [], up: { usual: [], hard: [] }, chest: chest() });
export const familyOf = g => g.family ||= newFamily();
// Items of several heroes meet in the chest, so two can bring the same number. The later one gets a new number, because the page asks for an item by it.
const apart = items => { const ids = new Set(); let top = items.reduce((n, i) => Math.max(n, i.id || 0), 0); for (const i of items) { if (!i.id || ids.has(i.id)) i.id = ++top; ids.add(i.id); } return items; };
const side = g => g.hard ? 'hard' : 'usual';
// Gifts of usual heroes don't count for hardcore heroes. Those of fallen hardcore heroes count for everyone.
export const counts = (g, a) => !g.hard || !!a.hard;
// The gifts at work for this hero, in the order they were chosen.
export function active(g) {
  if (!FAMILY.on || !g.family) return []; const f = g.family;
  return list(f.up?.[side(g)]).map(id => list(f.folk).find(a => a.id === id)).filter((a, i, l) => a && Object.hasOwn(FAMILY.gifts, a.gift) && counts(g, a) && l.indexOf(a) === i).slice(0, FAMILY.up);
}
// How many gifts of the usual strength an ancestor's gift is worth, by the step of Renown that went into it.
export const strength = (k, step) => 1 + (FAMILY.gifts[k]?.fixed ? 0 : FAMILY.step * Math.max(0, Math.min(FAMILY.steps.length, step | 0))), giftOf = (k, step) => round(FAMILY.gifts[k].n * strength(k, step));
export const favorOf = g => g.family?.favor || 0;
const tally = g => { const n = {}; for (const a of active(g)) n[a.gift] = Math.min(FAMILY.gifts[a.gift].most ?? Infinity, (n[a.gift] || 0) + strength(a.gift, a.step)); return n; };
// What becomes of a retiring hero's Renown: { step, paid, favor }. A step it can't pay, or that does nothing for this gift, counts as none.
export function renownPlan(g, gift, step = 0) { const has = g.renown?.rank || 0, s = !FAMILY.gifts[gift]?.fixed && FAMILY.steps[step - 1] <= has ? step : 0, paid = s ? FAMILY.steps[s - 1] : 0; return { step: s, paid, favor: has - paid }; }
// Everything the family adds: by stat for sim.js, and by gift for the page.
export function kinStats(g) { const out = {}, n = tally(g); for (const k in n) { const o = FAMILY.gifts[k]; if (o.stat) out[o.stat] = round((out[o.stat] || 0) + o.n * n[k]); } return out; }
export const kinSum = g => Object.entries(tally(g)).map(([k, n]) => [k, round(FAMILY.gifts[k].n * n)]);
export const kinFlasks = g => FAMILY.on && g.family ? (tally(g).belt || 0) * FAMILY.gifts.belt.n : 0;
export function setGift(g, id, on) {
  if (!FAMILY.on) return false; const f = familyOf(g), a = f.folk.find(x => x.id === id), l = active(g).map(x => x.id); if (!a || !counts(g, a)) return false;
  if (on && !l.includes(id)) { if (l.length >= FAMILY.up) return false; l.push(id); } else if (!on) { const i = l.indexOf(id); if (i >= 0) l.splice(i, 1); }
  f.up[side(g)] = l; fit(g); return true;
}
// A belt that got smaller can't hold more flasks than it has places.
function fit(g) { g.d = null; const most = HERO.flasks.most + kinFlasks(g), h = g.hero; g.vials = Math.min(g.vials, most); h.flasks = Math.min(h.flasks, most - g.vials); h.vials = Math.min(h.vials, g.vials); }

// ---------- the story of a hero ----------
const top = (o, by) => Object.entries(o || {}).map(([k, x]) => [k, by(x)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
export function story(g) {
  const t = g.tally || {}, worn = Object.values(g.hero.gear).filter(Boolean), best = worn.filter(i => !i.hid && i.rar).sort((a, b) => (b.rar === 3) - (a.rar === 3) || !!b.word - !!a.word || b.rar - a.rar || b.il - a.il || b.gr - a.gr)[0], { hand, falls } = tallyOf(g);
  return { hours: round(g.tick / TPS / 3600), kills: g.kills, champs: g.champs, boss: g.bossKills, deaths: g.deaths, peril: Math.max(g.perils || 1, g.peril), zone: g.unlocked, rift: g.rift?.beat || 0, renown: g.renown?.rank || 0, nemesis: g.nemesis?.beaten || 0, uniques: Object.keys(g.uniques || {}).length,
    hand: g.kills ? Math.min(100, Math.round(100 * hand / g.kills)) : 0, skill: top(Object.fromEntries(Object.entries(t.skills || {}).filter(([k]) => SKILLS[k])), x => x.dmg), foe: top(Object.fromEntries(Object.entries(falls).filter(([k]) => MONSTERS[k])), n => n), ...(best ? { item: best.name, rar: best.word ? 'w' : best.rar } : {}) };
}
// How well each gift fits, 1 for a hero that played about like the simulated ones of level 40, and what that is based on: { k: [fit, fact] }.
export function fits(g) {
  const t = g.tally || {}, cut = t.cut || {}, h = Math.max(.5, g.tick / TPS / 3600), s = K.stats(g), kept = sum(cut) + sum(t.took) || 1, part = (...l) => 100 * l.reduce((n, k) => n + (cut[k] || 0), 0) / kept, used = k => (t.used?.[k] || 0) / h, perils = Math.max(g.perils || 1, g.peril);
  const n = v => Math.round(v).toLocaleString('en');
  return {
    arm: [g.kills / h / 2300, `${n(g.kills / h)} kills an hour`], giant: [g.champs / h / 170 + g.bossKills / h / 2, `${counted(g.champs, 'champion', 'champions', n(g.champs))} and ${n(g.bossKills)} boss${g.bossKills === 1 ? '' : 'es'} beaten`],
    blood: [1.5 / (1 + g.deaths / h), g.deaths ? `Fell ${n(g.deaths)} time${g.deaths === 1 ? '' : 's'} in ${counted(Math.round(h), 'hour', 'hours', n(h))}` : 'Never fell'], steady: [part('res', 'less', 'soak') / 26, `${n(part('res', 'less', 'soak'))}% of all damage shrugged off`],
    foot: [part('roll', 'dodge') / 63, `${n(part('roll', 'dodge'))}% of all damage dodged`], eye: [s.find / 36 + Object.keys(g.uniques || {}).length / 44, `${n(Object.keys(g.uniques || {}).length)} different uniques found`], purse: [s.gold / 9, `Gear with ${n(s.gold)}% more gold`],
    mind: [perils / (2 + g.hero.lvl / 40), `Opened Peril ${perils}`], well: [used('spirit') / 6, `${counted(t.used?.spirit || 0, 'spirit flask', 'spirit flasks', n(t.used?.spirit || 0))} drunk`], belt: [used('life') / 6, `${counted(t.used?.life || 0, 'life flask', 'life flasks', n(t.used?.life || 0))} drunk`],
  };
}
// The three gifts a hero can leave: the best fit of each kind, as [{ k, n, why }].
export function offers(g) {
  const f = fits(g), have = list(g.family?.folk).map(a => a.gift);
  return KINDS.map(kind => Object.keys(FAMILY.gifts).filter(k => FAMILY.gifts[k].kind === kind && have.filter(x => x === k).length < (FAMILY.gifts[k].most ?? Infinity)).sort((a, b) => f[b][0] - f[a][0])[0]).map(k => ({ k, n: FAMILY.gifts[k].n, why: f[k][1] }));
}
export function suggestName(g) { const taken = list(g.family?.folk).map(a => a.name), free = NAMES.filter(n => !taken.includes(n)), l = free.length ? free : NAMES; return l[Math.abs(g.seed | 0) % l.length]; }
export const cleanName = t => String(t ?? '').replace(/[<>"&]/g, '').replace(/\s+/g, ' ').trim().slice(0, 18);

// ---------- retiring ----------
// Why the hero can't retire now, or ''.
export const riftBeaten = g => g.rift?.beat || 0;
// The three things a hero needs: what, how far it is, and how far it has to be.
export const retireSteps = g => [[`Reach level ${FAMILY.from}`, g.hero.lvl, FAMILY.from], [`Reach Renown ${FAMILY.renown}`, g.renown?.rank || 0, FAMILY.renown], [`Finish a Rift of level ${FAMILY.rift} or higher`, riftBeaten(g), FAMILY.rift]];
export const mayRetire = g => retireSteps(g).every(([, now, need]) => now >= need);
export function retireNo(g) {
  if (!FAMILY.on || g.puzzle) return 'Not here'; if (g.hard) return 'Hardcore heroes join the family when they fall'; if (g.hero.lvl < FAMILY.from) return `Your hero has to reach level ${FAMILY.from}`; if ((g.renown?.rank || 0) < FAMILY.renown) return `Your hero has to reach Renown ${FAMILY.renown}`; if (riftBeaten(g) < FAMILY.rift) return `Your hero has to finish a Rift of level ${FAMILY.rift} or higher`; if (g.mates || g.guest) return 'Leave the room first';
  if (Object.keys(g.held || {}).length) return 'A trade is not finished yet. Open that room once more first'; if (K.inRift(g)) return 'Leave the rift first'; if (g.trial) return 'End the trial first'; if (g.chart || g.run?.chart) return 'Leave the zone map first'; return g.town ? '' : 'Your hero has to be in town';
}
function add(g, a) { const f = familyOf(g); f.folk = [...f.folk.filter(x => x.id !== a.id), a]; for (const s of a.hard ? ['usual', 'hard'] : ['usual']) { const l = f.up[s].filter(id => f.folk.some(x => x.id === id)); f.up[s] = l; if (l.length < FAMILY.up && !l.includes(a.id)) l.push(a.id); } }
const ancestor = (g, name, now, more) => ({ id: String(g.seed), name: cleanName(name) || suggestName(g), cls: g.hero.cls, lvl: g.hero.lvl, at: now, ...more, did: story(g) });
// Everything the hero owns, by where it goes: { worn, bag, gold, stones, glass, shards, holes, charts, lost }. Changes nothing.
export function estate(g) {
  const worn = [...Object.values(g.hero.gear), ...Object.values(g.mercs || {}).flatMap(m => Object.values(m?.gear || {}))].filter(Boolean);
  return { worn, bag: [...g.bag], gold: g.gold + (g.nemesis?.now?.purse || 0), stones: { ...g.stones }, glass: g.rift?.glass || 0, shards: g.shards || 0, holes: (g.freeHoles || 0) + 2 * (g.freePair || 0), charts: [...list(g.charts)], lost: [...list(g.lost)] };
}
// The hero becomes an ancestor. g is over afterwards and must not be played or saved again: whoever carries on gets its stash and family, and inherit() the rest.
export function farewell(g, { name, gift, step }, now) {
  const can = offers(g); if (retireNo(g) || !can.some(o => o.k === gift)) return null; if (g.run) K.leaveLoot(g);
  const r = renownPlan(g, gift, step), a = ancestor(g, name, now, { gift, ...(r.step ? { step: r.step } : {}) }), e = estate(g), c = familyOf(g).chest, tabs = g.stash.filter(t => !t.uniq); let stowed = 0;
  for (const it of e.worn) { const t = tabs.find(t => t.items.length < STASH.size); if (t) { t.items.push(it); stowed++; } else c.items.push(it); }
  c.items.push(...e.bag); apart(c.items); c.gold += e.gold; c.glass += e.glass; c.shards += e.shards; c.holes += e.holes; c.charts.push(...e.charts); for (const id in e.stones) if (e.stones[id] > 0) c.stones[id] = (c.stones[id] || 0) + e.stones[id];
  g.hero.gear = {}; g.bag = []; g.mercs = {}; g.merc = null; g.gold = 0; g.stones = {}; g.charts = []; g.shards = g.freeHoles = g.freePair = 0; if (g.rift) g.rift.glass = 0; if (g.nemesis) g.nemesis.now = null;
  g.family.favor = favorOf(g) + r.favor; add(g, a); return { a, stowed, kept: c.items.length, favor: r.favor };
}
// For the hero that carries on: what Maud still holds, and what the codex and the compendium know.
export function inherit(g, old) {
  g.lost = [...list(g.lost), ...list(old.lost).map(l => ({ ...l, it: { ...l.it, id: g.nextId++ }, till: g.runs + Math.max(1, Math.min(LOST.zones, l.till - old.runs)) }))];
  if (old.codex) { const c = g.codex ||= {}; for (const id in old.codex) c[id] = Math.max(c[id] || 0, old.codex[id]); }
  takeKnown(g, old); g.seen = mergeMaps(g.seen, old.seen); g.family = old.family; g.d = null; return g;
}
// A hardcore hero fell. High enough, it joins as well, with the gift that fits it best until the player picks another.
export function fallen(g, now) { if (!FAMILY.on || !g.hard || g.hero.lvl < FAMILY.fall) return null; const can = offers(g), f = fits(g), best = [...can].sort((a, b) => f[b.k][0] - f[a.k][0])[0], a = ancestor(g, '', now, { hard: 1, gift: best.k, open: can }); familyOf(g).favor = favorOf(g) + (g.renown?.rank || 0); add(g, a); return a; }
export function pickGift(g, id, k) { const a = list(g.family?.folk).find(x => x.id === id); if (!FAMILY.on || !a?.open?.some(o => o.k === k)) return false; a.gift = k; delete a.open; fit(g); return true; }

// ---------- the chest ----------
export const chestOf = g => g.family?.chest || chest();
export const chestFull = g => { const c = chestOf(g); return !!(c.items.length || c.gold || sum(c.stones) || c.glass || c.shards || c.holes || c.charts.length); };
// It belongs to the usual heroes, like their stash.
const opens = g => FAMILY.on && !g.hard && !g.puzzle && !g.guest && !g.mates && !!g.family;
// One item, to the bag or the stash. It takes a number this hero has not used, and stays until the player moves it.
export function takeHeirloom(g, id, to = 'bag') {
  const c = chestOf(g), i = c.items.findIndex(x => x.id === id), t = to === 'stash' && K.stashNear(g) ? g.stash.find(t => !t.uniq && t.items.length < STASH.size) : null; if (!opens(g) || i < 0 || (to === 'stash' ? !t : g.bag.length >= K.bagSize(g))) return null;
  const [it] = c.items.splice(i, 1); K.bestow(it).id = g.nextId++; if (t) t.items.push(it); else { it.stay = 1; g.bag.push(it); } if (!it.hid) K.seeItem(g, it); return it;
}
// Gold, gems, riftglass and what else has no place in a bag. Maps wait until the hero can go where they lead.
export const mapsFor = g => chestOf(g).charts.filter(m => K.reached(g, m.z) && m.peril <= K.perilOpen(g));
export function takeRest(g) {
  if (!opens(g)) return false; const c = chestOf(g); g.gold += c.gold; for (const id in c.stones) { g.stones[id] = (g.stones[id] || 0) + c.stones[id]; } g.shards += c.shards; g.freeHoles = (g.freeHoles || 0) + c.holes; if (c.glass) K.riftOf(g).glass += c.glass;
  const maps = mapsFor(g).slice(0, Math.max(0, K.chartRoom(g))); if (maps.length) g.charts = [...list(g.charts), ...maps.map(m => ({ ...m, id: g.nextId++ }))];
  Object.assign(c, { gold: 0, stones: {}, glass: 0, shards: 0, holes: 0, charts: c.charts.filter(m => !maps.includes(m)) }); K.seeAll(g); return true;
}

// ---------- saves ----------
// What is kept of the settings of retired heroes, by class. handover.js writes and reads it.
function tidyWays(f) { const obj = o => !!o && typeof o === 'object' && !Array.isArray(o); if (f.ways) f.ways = Object.fromEntries(Object.entries(obj(f.ways) ? f.ways : {}).filter(([k, w]) => K.classes[k.replace('hard:', '')] && obj(w) && obj(w.ui) && obj(w.set) && Array.isArray(w.set.rules)).map(([k, w]) => [k, { ...w, name: cleanName(w.name) || 'Nameless' }])); }
// Makes sure a family from a file has the shape everything here expects.
export function tidyFamily(g) {
  if (!g.family) return g; const f = g.family; tidyWays(f); const n = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0, c = f.chest || {}, ids = v => list(v).filter(x => typeof x === 'string'), counted = o => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => n(v)).map(([k, v]) => [k, n(v)]));
  g.family = { ...f, favor: n(f.favor), made: n(f.made), folk: list(f.folk).filter(a => a && typeof a.id === 'string' && K.classes[a.cls]).map(a => ({ ...a, name: cleanName(a.name) || 'Nameless', did: a.did || {} })), up: { usual: ids(f.up?.usual), hard: ids(f.up?.hard) },
    chest: { ...c, items: apart(list(c.items).filter(i => i?.slot && i.st).map(K.bestow)), gold: n(c.gold), runes14: 1, stones: f.chest && !c.runes14 ? K.fewerRunes(counted(c.stones)) : counted(c.stones), glass: n(c.glass), shards: n(c.shards), holes: n(c.holes), charts: list(c.charts).filter(m => m && ZONES[m.z]) } }; return g;
}
// An older kind of save brings one hero and its stash. The ancestors of the game it joins stay, and so does the chest unless the save has its own.
export function joinFolk(g, now) {
  if (!FAMILY.on || !now?.family) return g; if (!g.family) { g.family = now.family; } else { const have = new Set(g.family.folk.map(a => a.id)); g.family.folk = [...g.family.folk, ...now.family.folk.filter(a => !have.has(a.id))]; if (now.family.ways) g.family.ways = { ...now.family.ways, ...g.family.ways }; } g.family.folk = g.family.folk.filter(a => a.id !== String(g.seed)); g.d = null; return g;
}
