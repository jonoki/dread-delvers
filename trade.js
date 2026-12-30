// Trading and sharing between players in a room. No screen code and no network code.
import * as S from './sim.js';
import { spanAt, Kinds, rootOf, baseFits } from './content.js'; import * as Own from './ownroll.js'; import { gradeOf } from './village.js';
import { CLASSGEAR } from './class-gear-data.js'; import { sound as soundKit } from './class-gear.js'; import { STAVES, staffEl, staffRange, baseName, CASTER, openTiers, tiersOn, uniqueMake, uniqueBase, uniqueStats, BASES, AFFIXES, affixOf, worthOf, UNIQUES, RARE_A, RARE_B, HEROES, HERO, SKILLS, MAX_SKILL, SLOTS, ZONES, LOST, STASH, OPTIMIZE_NAMES, COOP } from './content.js';
import { OPTIMIZE } from './numbers.js';
import { checkSockets } from './sockets.js'; import { keptRow, keptSpan } from './rebalfit.js';
import { checkFx } from './effects.js';
import { inName } from './affixnames.js'; import { checkCor } from './corrupt.js'; import { checkAsc } from './ascend.js'; import { TENTHS } from './rebal.js';

const fits = (k, v, lo, hi) => TENTHS.includes(k) ? Number.isInteger(Math.round(v * 1e6) / 1e5) && v >= lo && v <= hi : whole(v, lo, hi); // some modifiers come in tenths
const whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi, own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const TOP = 1e6, GOLD = 1e9, DEAL = { test: v => typeof v === 'string' && /^[a-z\d][\w-]{7,39}$/i.test(v) }, ASK = { open: 3, gap: 3 }, MARK = { test: m => typeof m === 'string' && /^[\w-]{8,40}:\d{1,12}$/.test(m) };
export const selfId = g => g.pid ||= crypto.randomUUID();
// Somebody else in the room plays a copy of this save. This one gets its own id, and its items new marks, so trades can tell the copies apart.
// What waits for the answer of this very save as the host goes on waiting for it under the new id.
export function anew(g) { const was = g.pid; g.pid = crypto.randomUUID(); for (const it of owned(g)) delete it.mark; for (const h of Object.values(g.held || {})) if (was && h.host === was) h.host = g.pid; for (const d of Object.values(g.deals || {})) if (d?.to) d.to = d.to.map(p => p === was ? g.pid : p); }
export const words = (t, n = 16) => String(t ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, n);

// ---------- items from another player ----------
// What is sent of an item. The mark stays with it for good, so the same item can never be in one save twice.
export function wrap(g, it) { it.mark ||= `${selfId(g)}:${it.id}`; const { sk, slot, b, br, rar, il, name, st, ti, u, ed, hid, mark, holes, set, word, wordSt, fx, cor, heat, asc, own: extra, rq } = it; return { ...(asc ? { asc: structuredClone(asc) } : {}), ...(rq ? { rq: 1 } : {}), ...(br == null ? {} : { br }), ...(heat && !cor ? { heat } : {}), ...(cor ? { cor: structuredClone(cor) } : {}), ...(fx ? { fx: { ...fx } } : {}), ...(extra ? { own: { ...extra } } : {}), ...(sk ? { sk: [...sk] } : {}), ...(holes ? { holes, ...(set?.length ? { set: [...set] } : {}), ...(word ? { word, wordSt: { ...wordSt } } : {}) } : {}), slot, b, rar, il, name, ed, st: { ...st }, ti: ti && { ...ti }, u, hid: !!hid, mark }; }
// Builds the item again from what arrived, and only if this game could have made it. Anything else gives null.
// heat: how often it was tempered, which sets the next price. Every temper adds one, only rolled items can have it, and corrupting ends it.
export function sound(o) { const it = made(o); try { if (!it || !checkCor(o, it) || !checkAsc(o, it)) return null; if (o.heat != null && !o.cor) { if (!it.rar || !whole(o.heat, 0, TOP)) return null; if (o.heat) it.heat = o.heat; } return it; } catch { return null; } }
function made(o) {
  try {
    if (!o || typeof o !== 'object' || !own(BASES, o.slot) || !whole(o.b, 0, BASES[o.slot].length - 1) || !whole(o.rar, 0, 3) || !whole(o.il, 1, TOP) || !o.st || typeof o.st !== 'object') return null;
    const base = BASES[o.slot][o.b], keys = Object.keys(o.st), out = { slot: o.slot, b: o.b, rar: o.rar, il: o.il, name: base[0], st: {}, hid: o.rar >= 2 && !!o.hid, tr: 1, ed: o.ed === 1 ? 1 : 2, tn: 2 }, old = out.ed === 1;
    if (CLASSGEAR) { const sk = soundKit(o); if (sk === false) return null; if (sk) out.sk = sk; } else if (o.sk != null) return null;
    if (!MARK.test(o.mark)) return null; out.mark = o.mark; if (o.br != null) { if (!base[2] || o.slot === 'weapon' || !whole(o.br, 0, 100)) return null; out.br = o.br; }
    if (o.slot === 'weapon' && CASTER.includes(base[5])) { const el = staffEl(o), [lo, hi] = staffRange(o.il, base[5]); if (!el || Object.keys(o.own).length !== 1 || !whole(o.own[STAVES[el]], lo, hi)) return null; out.own = { [STAVES[el]]: o.own[STAVES[el]] }; out.name = baseName(out); } else if (o.own != null && !Kinds.mayOwn(o.slot, rootOf(o), o.own)) return null; else out.name = baseName(out);
    if (o.own != null && !out.own) out.own = { ...o.own }; if (o.rq) out.rq = 1;
    if (o.rar === 3) {
      const u = UNIQUES.find(x => x[6] === o.u), make = u && uniqueMake(u, o.il), range = u && uniqueStats(u, make, o.il); if (!u || u[1] !== o.slot || !baseFits(u, make, o.b) || keys.length < Object.keys(u[4]).filter(k => !/^cap./.test(k)).length) return null; /* items found before uniques could raise a cap lack that line */
      for (const k of keys) { if (!own(u[4], k)) return null; const [lo, hi] = range[k]; if (!fits(k, o.st[k], lo, hi)) return null; out.st[k] = o.st[k]; }
      if (!checkFx(o.fx, u[6]) || !checkSockets(o, out)) return null; if (o.fx) out.fx = { ...o.fx };
      Object.assign(out, { name: u[0], lore: u[5], u: u[6] }); return { ...out, gr: gradeOf(out) };
    }
    if (base[1] > o.il + 1) return null;
    const places = [0, 2, 6][o.rar], cap = old ? places : o.rar === 1 ? 1 : 3 /* an item from before the rebalance can have all on one side */, count = { p: 0, s: 0 }, tag = S.itemTag(o.slot, o.b), ti = {}, named = {}; const slow = o.ti?.slow; if (slow != null && (!own(o.st, slow) || !own(o.st, 'slow') || slow === 'slow')) return null; if (keys.length - (slow ? 1 : 0) > places || (o.rar && !keys.length)) return null;
    if (keys.filter(k => Own.ONE.includes(k)).length > 1) return null;
    for (const k of keys) {
      if (k === 'slow' && slow) continue; // checked with the modifier it belongs to
      const gone = old && keptRow(o, k, tag), a = gone || affixOf(o, k, tag), t = o.ti?.[k]; if (!a || !whole(t, 0, a[4].length - 1) || !(old ? tiersOn : openTiers)(a[4], o.il).includes(t) || !(old && k === 'holes' ? whole(o.st[k], 1, 4) : fits(k, o.st[k], ...(gone ? keptSpan(k, a[4][t], o.il) : spanAt(k, a[4][t], o.il)))) || ++count[a[2]] > cap) return null;
      out.st[k] = o.st[k]; ti[k] = t; named[a[2]] = inName(a[3][t]); if (a[5]) { if (!whole(o.st.slow, ...a[5][t])) return null; out.st.slow = o.st.slow; ti.slow = k; }
    }
    if (o.rar === 1) out.name = `${named.p ? named.p + ' ' : ''}${baseName(out)}${named.s ? ' ' + named.s : ''}`;
    if (o.rar === 2) { const list = RARE_A.flatMap(a => (RARE_B[tag] || RARE_B[o.slot]).map(b => `${a} ${b}`)); out.name = list.includes(o.name) ? o.name : list[0]; }
    if (!checkSockets(o, out) || (o.fx != null && !out.fx)) return null;
    return { ...out, ti, gr: gradeOf({ ...out, ti }) };
  } catch { return null; }
}
const owned = g => [...g.bag, ...Object.values(g.hero.gear), ...g.stash.flatMap(t => t.items)].filter(Boolean);
// The marks of everything here, also what mercenaries wear and what is set aside.
const marks = g => new Set([...owned(g), ...Object.values(g.mercs || {}).flatMap(m => Object.values(m.gear || {})), ...Object.values(g.held || {}).flatMap(h => [...h.items, ...h.get.items])].map(x => x?.mark).filter(Boolean)), KEY = [1, 1];

// ---------- what teammates wear ----------
// The gear a player wants is judged by their own choice: damage, survival or balanced, and their main skill.
export const wish = g => ({ how: own(OPTIMIZE, g.want?.how) ? g.want.how : 'balanced', skill: g.want?.skill === 'basic' || SKILLS[g.want?.skill]?.hero === g.hero.cls ? g.want.skill : 'basic' });
// The loot filter goes along, so teammates know what this player looks for. Only plain values, and never more than a filter can hold.
const plainRule = r => { const o = {}; for (const [k, v] of Object.entries(r && typeof r === 'object' ? r : {}).slice(0, 12)) if (/^[a-z]{1,8}$/.test(k) && (typeof v === 'boolean' || Number.isFinite(v) || typeof v === 'string' && v.length <= 24)) o[k] = v; return o; };
export const plainLoot = l => (Array.isArray(l) ? l.slice(0, 20) : []).map(r => ({ ...plainRule(r), ...(Array.isArray(r?.more) ? { more: r.more.slice(0, 8).map(plainRule) } : {}) }));
export function card(g) { const h = g.hero; return { loot: plainLoot(g.ui?.loot), cls: h.cls, lvl: h.lvl, attr: { ...h.attr }, skills: { ...h.skills }, gear: Object.fromEntries(Object.entries(h.gear).filter(([, i]) => i).map(([k, i]) => [k, wrap(g, i)])), want: wish(g), plan: { how: g.hint?.length ? 'route' : g.policy, route: [...(g.hint?.length ? g.hint : g.route)], zone: g.pick ?? g.zone }, lost: (g.lost || []).filter(l => l.open).map(l => wrap(g, l.it)) }; }
export function readCard(o) {
  try {
    if (!own(HEROES, o.cls) || !whole(o.lvl, 1, HERO.maxLevel)) return null; const g = S.newGame(1, o.cls), h = g.hero; h.lvl = o.lvl;
    for (const k in h.attr) if (whole(o.attr?.[k], 0, 999)) h.attr[k] = o.attr[k];
    h.skills = {}; for (const k in o.skills) if (own(SKILLS, k) && SKILLS[k].hero === o.cls && whole(o.skills[k], 0, MAX_SKILL)) h.skills[k] = o.skills[k];
    h.gear = {}; let id = 1; for (const k in o.gear) { const it = own(SLOTS, k) && sound(o.gear[k]); if (it && it.slot === k.replace(/\d/, '')) h.gear[k] = { ...it, id: id++ }; }
    g.want = o.want; g.want = wish(g); g.loot = plainLoot(o.loot); g.d = null;
    const p = o.plan || {}, zone = z => whole(z, 0, ZONES.length - 1); g.plan = { how: p.how === 'route' ? 'route' : 'advance', route: Array.isArray(p.route) ? [...new Set(p.route.filter(zone))].slice(0, ZONES.length) : [], zone: zone(p.zone) ? p.zone : 0 };
    g.lost = (Array.isArray(o.lost) ? o.lost.slice(0, LOST.most) : []).map(sound).filter(Boolean).map(it => ({ it: { ...it, id: id++ }, open: true })); return g; // open: the host passes the card on to whoever joins later
  } catch { return null; }
}
// The bag of a player, for the teammates. What an unidentified item does stays a secret, also from them.
export const showBag = g => g.bag.slice(0, S.BAG).map(it => { const w = wrap(g, it); return { ...(it.hid ? { slot: w.slot, b: w.b, rar: w.rar, il: w.il, hid: true, mark: w.mark } : w), lock: !!it.lock }; });
export const readBag = l => (Array.isArray(l) ? l.slice(0, S.BAG) : []).map(o => {
  if (!o?.hid) { const it = sound(o); return it && { ...it, lock: !!o.lock }; }
  return own(BASES, o.slot) && whole(o.b, 0, BASES[o.slot].length - 1) && whole(o.rar, 0, 3) && whole(o.il, 1, TOP) && MARK.test(o.mark) ? { slot: o.slot, b: o.b, rar: o.rar, il: o.il, name: BASES[o.slot][o.b][0], st: {}, gr: 0, hid: true, mark: o.mark, lock: !!o.lock } : null;
}).filter(Boolean);
// Asking teammates for items. Both sides keep to the limits, so a changed game can't flood anyone.
export function asking(g, { post, changed }) {
  const open = [], no = new Set(), at = new Map(), mine = new Map(), key = (who, mark) => who + '|' + mark, of = who => mine.get(who) || mine.set(who, {}).get(who);
  const may = (it, n, last) => it && !it.lock && !it.hid && n < ASK.open && Date.now() - (last || 0) >= ASK.gap * 1000;
  return {
    of, get open() { return open.map(o => ({ who: o.who, it: g.bag.find(i => i.mark === o.mark) })).filter(o => o.it); },
    ask(who, it) { const list = of(who); if (!it || list[it.mark] || !may(it, Object.values(list).filter(v => v === 'sent').length, at.get('to' + who))) return false; at.set('to' + who, Date.now()); list[it.mark] = 'sent'; post(who, { k: 'ask', mark: it.mark }); return true; },
    dismiss(who, it) { const i = open.findIndex(o => o.who === who && o.mark === it?.mark); if (i < 0) return; open.splice(i, 1); no.add(key(who, it.mark)); post(who, { k: 'nope', mark: it.mark }); },
    hear(who, o) {
      if (typeof o.mark !== 'string') return;
      if (o.k === 'nope') { if (of(who)[o.mark] === 'sent') { of(who)[o.mark] = 'no'; changed('refused', { who, mark: o.mark }); } return; }
      const it = g.bag.find(i => i.mark === o.mark), key1 = key(who, o.mark); if (no.has(key1) || open.some(x => key(x.who, x.mark) === key1) || !may(it, open.filter(x => x.who === who).length, at.get(who))) return;
      at.set(who, Date.now()); open.push({ who, mark: o.mark }); changed('asked', { who, it });
    },
    // Forgets what is no longer in the bag, here or over there.
    tidy(bagOf) { for (let i = open.length; i--;) if (!g.bag.some(b => b.mark === open[i].mark && !b.lock)) open.splice(i, 1); for (const [who, list] of mine) { const bag = bagOf(who); if (bag) for (const m in list) if (!bag.some(b => b.mark === m)) delete list[m]; } },
    gone(who) { for (let i = open.length; i--;) if (open[i].who === who) open.splice(i, 1); mine.delete(who); at.delete(who); at.delete('to' + who); },
  };
}
const PLACES = { ring: ['ring', 'ring2'], charm: ['charm', 'charm2', 'charm3'] };
// How much better an item would make a player, in percent. 0 when it doesn't help or can't be worn yet.
export function gain(g, it) {
  if (!it || it.hid || S.canWear(g, it)) return 0; const { how, skill } = wish(g), [d, t] = OPTIMIZE[how];
  const rate = gear => { const w = S.judged(g, gear, skill); return Math.max(w.dps, .01) ** d * w.tough ** t; }, now = rate(g.hero.gear);
  if (it.slot === 'offhand' && S.twoHanded(g.hero.gear.weapon)) return 0;
  const best = Math.max(...(PLACES[it.slot] || [it.slot]).map(s => { const gear = { ...g.hero.gear, [s]: it }; if (S.twoHanded(it)) delete gear.offhand; return rate(gear); })), up = best / now - 1;
  return up > COOP.better ? Math.max(1, Math.round(100 * up)) : 0;
}
// Which teammates an item would help: [{who, name, up, how}], the most helped first.
export function helps(team, it) {
  const out = []; for (const m of team.values()) { if (!m.g) continue; const at = (m.seen ||= new Map()), key = it.id + (it.hid ? 'h' : ''); if (!at.has(key)) { if (at.size > 400) at.clear(); at.set(key, gain(m.g, it)); } const up = at.get(key); if (up) out.push({ who: m.who, name: m.name, up, how: OPTIMIZE_NAMES[m.g.want.how] }); }
  return out.sort((a, b) => b.up - a.up);
}

// ---------- the swap ----------
// Both sides put what they offer aside and save, then the host decides once and writes it down. So a lost connection
// leaves the goods set aside until the host's answer is known, and never in both bags or in none.
export function trader(g, { post, save = () => {}, changed = () => {}, host = () => selfId(g), accept = () => true }) {
  let t = null; const flat = l => l.map(it => wrap(g, it)), mine = () => t.items.map(id => g.bag.find(x => x.id === id));
  const free = it => it && !it.lock && !Object.values(g.wait).includes(it.id), say = (k, o = {}) => post(t.who, { k, id: t.id, ...o });
  const over = why => { t = null; S.offered.delete(g); changed(why); };
  function hold() {
    const list = mine(); if (!list.every(free) || g.gold < t.gold || g.bag.length - list.length + t.theirs.items.length > Math.max(S.bagSize(g), g.bag.length)) { say('close', { why: 'changed' }); return over('changed'); }
    const got = owned(g).map(x => x.mark).filter(Boolean); if (t.theirs.items.some(x => got.includes(x.mark))) { say('close', { why: 'changed' }); return over('copy'); }
    g.bag = g.bag.filter(x => !list.includes(x)); g.gold -= t.gold; (g.held ||= {})[t.id] = { host: host(), name: t.name, items: list, gold: t.gold, get: t.theirs }; t.held = true; save(); changed();
    post(0, { k: 'held', id: t.id, with: t.who, key: [t.rev, t.theirRev] });
  }
  const both = () => { if (t && t.ok && t.theirOk && !t.held) hold(); };
  // A gift that did not arrive goes back to where it was taken from.
  const putBack = (h, it) => { if (h.find) return void (g.lost ||= []).push({ ...h.find, it, open: true, till: Math.max(h.find.till || 0, g.runs + 1) }); const tab = h.gift && g.stash[h.tab]; (tab && (tab.uniq || tab.items.length < STASH.size) ? tab.items : g.bag).push(it); };
  // A gift from a teammate is only taken with a free place in the bag. Otherwise the giver has it back at once.
  function receive(from, name, o) {
    const { id } = o; if (!DEAL.test(id) || own(g.held || {}, id)) return; const it = sound(o.item), coming = Object.values(g.held || {}).reduce((n, h) => n + h.get.items.length, 0);
    const why = !it || it.hid ? 'bad' : marks(g).has(it.mark) ? 'copy' : g.bag.length + coming >= S.bagSize(g) ? 'full' : o.auto && !accept(name, it) ? 'unwanted' : ''; if (why) { post(from, { k: 'giftno', id, why }); return post(0, { k: 'drop', id }); }
    (g.held ||= {})[id] = { host: host(), name, items: [], gold: 0, get: { items: [it], gold: 0 }, gift: 1, ...(o.auto ? { auto: 1 } : {}) }; save(); post(0, { k: 'held', id, with: from, key: KEY });
  }
  return {
    get now() { return t && { who: t.who, name: t.name, items: mine(), gold: t.gold, theirs: t.theirs, ok: t.ok, theirOk: t.theirOk, held: !!t.held, asked: t.asked }; },
    open(who, name) { if (t) return false; t = { who, name, id: crypto.randomUUID(), items: [], gold: 0, theirs: { items: [], gold: 0 }, rev: 0, theirRev: 0 }; say('open'); changed(); return true; },
    // Puts up what this player gives. Any change clears both yeses.
    offer(ids, gold = t?.gold || 0) { if (!t || t.held) return false; const list = [...new Set(ids)].map(id => g.bag.find(x => x.id === id)).filter(free).slice(0, COOP.offer); t.items = list.map(x => x.id); S.offered.set(g, t.items); t.gold = Math.max(0, Math.min(Math.floor(gold) || 0, g.gold)); t.rev++; t.ok = t.theirOk = false; say('offer', { rev: t.rev, items: flat(list), gold: t.gold }); changed(); return true; },
    agree() { if (!t || t.ok) return false; if (g.bag.length - t.items.length + t.theirs.items.length > Math.max(S.bagSize(g), g.bag.length)) return 'full'; t.ok = true; say('agree', { rev: t.rev, saw: t.theirRev }); changed(); both(); return true; },
    // Gives one item from the bag or the stash away, without a trade. `auto`: the game chose it, so the other side only takes it when it is of use there.
    give(who, name, it, auto) {
      if (!it || it.hid || S.queued(g, it.id) || t?.items.includes(it.id)) return false; const tab = g.stash.findIndex(s => s.items.includes(it)), list = tab < 0 ? g.bag : g.stash[tab].items, i = list.indexOf(it); if (i < 0) return false;
      const id = crypto.randomUUID(), item = wrap(g, it); list.splice(i, 1); (g.held ||= {})[id] = { host: host(), name, to: who, items: [it], gold: 0, get: { items: [], gold: 0 }, gift: 1, tab, ...(auto ? { auto: 1 } : {}) }; save();
      post(0, { k: 'held', id, with: who, key: KEY }); post(who, { k: 'gift', id, item, ...(auto ? { auto: 1 } : {}) }); return true;
    },
    close() { if (!t) return; if (t.held) { post(0, { k: 'drop', id: t.id }); return; } say('close', { why: 'left' }); over(); },
    // The other player left. Goods already set aside wait for the host's answer.
    gone(who) { if (t?.who === who && !t.held) over('left'); },
    hear(from, name, o) {
      if (o.k === 'gift') return receive(from, name, o); if (o.k === 'giftno') { const h = g.held && own(g.held, o.id) && g.held[o.id]; if (h?.gift && h.to === from) h.why = o.why; return; }
      if (o.k === 'open') { if (t) { if (t.who === from && t.id > o.id) return; if (t.who !== from || t.held || t.items.length || t.rev) return post(from, { k: 'close', id: o.id, why: 'busy' }); } t = { who: from, name, id: String(o.id), items: [], gold: 0, theirs: { items: [], gold: 0 }, rev: 0, theirRev: 0, asked: true }; return changed('asked'); }
      if (!t || t.who !== from || t.id !== o.id) return;
      if (o.k === 'close') { if (!t.held) over(o.why === 'busy' ? 'busy' : o.why === 'changed' ? 'changed' : 'left'); else post(0, { k: 'drop', id: t.id }); return; }
      if (o.k === 'offer') {
        if (t.held) return post(0, { k: 'drop', id: t.id });
        const list = Array.isArray(o.items) && o.items.length <= COOP.offer ? o.items.map(sound) : [null], each = new Set(list.map(x => x?.mark));
        if (list.some(x => !x) || each.size !== list.length || !whole(o.gold, 0, GOLD) || !whole(o.rev, 1, 1e6)) { say('close', { why: 'left' }); return over('bad'); }
        t.theirs = { items: list, gold: o.gold }; t.theirRev = o.rev; t.ok = t.theirOk = false; t.asked = false; return changed();
      }
      if (o.k === 'agree' && o.saw === t.rev && o.rev === t.theirRev) { t.theirOk = true; changed(); both(); }
    },
    // The host's word on a trade: done or off. Only the host it waits for can say it. Once it is carried out and saved, that host is told and may forget it.
    settle(id, done) {
      const h = g.held && own(g.held, id) && g.held[id]; if (h && h.host !== host()) return; if (h) { const got = new Set(owned(g).map(x => x.mark)); delete g.held[id];
        if (done) { for (const it of h.get.items) if (!got.has(it.mark)) g.bag.push({ ...it, id: g.nextId++, from: h.name, ...(h.auto ? { sent: 1 } : {}) }); g.gold += h.get.gold; } else { for (const it of h.items) putBack(h, it); g.gold += h.gold; } save(); }
      if (done) post(0, { k: 'got', id }); if (h?.sale) return changed(done ? 'done' : 'off', { sale: h.find ? done ? 'sold' : 'back' : done ? 'bought' : 'gone' });
      if (h?.gift) { const [got] = h.get.items; return changed(done ? 'done' : 'off', { name: h.name, got: !!got, auto: !!h.auto, why: h.why || '', it: got ? g.bag.find(x => x.mark === got.mark) : h.items[0] }); }
      if (t?.id === id) over(done ? 'done' : 'off'); else if (h) changed(done ? 'done' : 'off');
    },
    pending: at => Object.entries(g.held || {}).filter(([, h]) => h.host === at).map(([id]) => id),
  };
}
// Buying what a teammate left behind. The owner's game answers, one request after the other, so a find is sold only once.
// Until the owner answers, the buyer's gold waits in g.wanted and comes back if the find is gone or the line drops. With the answer both sides
// set theirs aside like in a trade, and the host decides, so the find ends up with one of them and never with both or with nobody.
export function scavenger(g, { post, save = () => {}, changed = () => {}, host = () => selfId(g) }) {
  const back = mark => { const w = g.wanted && own(g.wanted, mark) && g.wanted[mark]; if (!w) return; g.gold += w.gold; delete g.wanted[mark]; save(); };
  const shut = () => { for (const m of Object.keys(g.wanted || {})) back(m); }; shut();
  const aside = (id, who, h) => { (g.held ||= {})[id] = { host: host(), sale: 1, ...h }; save(); post(0, { k: 'held', id, with: who, key: KEY }); };
  return {
    shut,
    buy(who, it) { const p = S.lostPrice(it, true); if (!g.town || g.gold < p || g.bag.length >= S.bagSize(g) || g.wanted?.[it.mark]) return false; const id = crypto.randomUUID(); g.gold -= p; (g.wanted ||= {})[it.mark] = { who, gold: p, id }; save(); post(who, { k: 'want', id, mark: it.mark }); return true; },
    gone(who) { for (const [m, w] of Object.entries(g.wanted || {})) if (w.who === who) back(m); },
    hear(from, name, o) {
      const mark = String(o.mark), { id } = o; if (!DEAL.test(id) || own(g.held || {}, id)) return;
      if (o.k === 'want') {
        const l = (g.lost || []).find(l => l.open && l.it.mark === mark); if (!l) { post(from, { k: 'gone', id, mark }); return changed('late'); }
        const { it, ...find } = l, item = wrap(g, it); g.lost = g.lost.filter(x => x !== l); aside(id, from, { name, to: from, items: [it], gold: 0, get: { items: [], gold: 0 }, find }); return post(from, { k: 'sold', id, mark, item });
      }
      const w = g.wanted && own(g.wanted, mark) && g.wanted[mark], ours = w && w.who === from && w.id === id, it = o.k === 'sold' && sound(o.item);
      if (ours && it && it.mark === mark && !marks(g).has(mark)) { delete g.wanted[mark]; return aside(id, from, { name, items: [], gold: w.gold, get: { items: [it], gold: 0 } }); }
      if (o.k === 'sold') post(0, { k: 'drop', id }); if (ours) { back(mark); changed('gone'); } // the owner has it back
    },
  };
}
// Kept by the host: each trade is decided once, and the answer is saved before anyone hears it. `pid` gives the save id of a player who is here.
// g.deals: 0 is off, { to: [save ids] } is done and those have yet to confirm it, 2 is done and confirmed by both, 1 is done in a save from before there were confirmations.
// What is done stays until both confirmed, however long that takes. So a trade nobody knows about never happened, or ended for both, and whoever still waits for it gets everything back.
const RULED = { keep: 300, open: 2000 };
export function judge(g, { tell, save = () => {}, pid = who => who }) {
  const open = new Map(), deals = g.deals ||= {}, over = d => d === 0 || d === 2, word = (who, id) => tell(who, { k: 'settle', id, done: deals[id] !== 0 });
  const end = (id, done, who) => {
    if (done && Object.values(deals).filter(d => !over(d)).length >= RULED.open) done = false; // rather no more trades than a forgotten one
    deals[id] = done ? { to: who.map(pid) } : 0; const all = Object.keys(deals).filter(k => over(deals[k]) && k !== id); for (const k of all.slice(0, Math.max(0, all.length - RULED.keep))) delete deals[k]; open.delete(id); save(); for (const w of who) word(w, id);
  };
  return {
    held(from, o) {
      const { id } = o; if (!DEAL.test(id)) return; if (own(deals, id)) return word(from, id); const p = open.get(id); if (!p) return pid(o.with) == null ? end(id, false, [from]) : void open.set(id, { from, with: o.with, key: o.key }); if (p.from === from) return;
      end(id, p.with === from && o.with === p.from && pid(from) != null && p.key?.[0] === o.key?.[1] && p.key?.[1] === o.key?.[0], [p.from, from]);
    },
    drop(from, o) { const { id } = o; if (!DEAL.test(id)) return; if (own(deals, id)) return word(from, id); const p = open.get(id); end(id, false, p ? [...new Set([p.from, p.with, from])] : [from]); },
    // A player carried out what was decided.
    got(from, o) { const { id } = o, d = DEAL.test(id) && own(deals, id) && deals[id]; if (!d?.to) return; d.to = d.to.filter(p => p !== pid(from)); if (!d.to.length) deals[id] = 2; },
    // The room closes: whatever is still open is called off, and both sides hear it.
    shut() { for (const [id, p] of [...open]) end(id, false, [p.from, p.with]); },
    left(who) { for (const [id, p] of [...open]) if (p.from === who || p.with === who) end(id, false, [p.from, p.with].filter(w => w !== who)); },
    // Somebody is back and asks about what they still have set aside. What they never confirmed is said again as well.
    answer(who, ids) {
      const asked = new Set(ids.filter(id => DEAL.test(id))); for (const id of asked) { const p = open.get(id); if (own(deals, id)) word(who, id); else end(id, false, [...new Set([who, ...(p ? [p.from, p.with] : [])])]); }
      for (const id of Object.keys(deals)) if (!asked.has(id) && deals[id].to?.includes(pid(who))) word(who, id);
    },
  };
}
