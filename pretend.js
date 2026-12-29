// A room without a network, to try the screens. Three made-up teammates join, trade and lose loot on a practice hero.
import * as S from './sim.js';
import { SKILLS, BASES, RANGED } from './content.js';
import { LETTERS, WHY } from './together.js';

const CREW = [['Mira', 'gale', 13, 'damage', 'needle'], ['Tobin', 'reaver', 11, 'survive', 'basic'], RANGED ? ['Ash', 'rook', 12, 'even', 'rain'] : ['Ash', 'gale', 12, 'even', 'bolt']];
export function pretend(u, tell) {
  let room = null, timers = [], beat = 0, seq = 1; const later = (ms, f) => timers.push(setTimeout(() => { if (room) f(); }, ms)), pick = l => l[Math.floor(Math.random() * l.length)];
  const make = (rar, slot, il = 12) => { const it = S.makeItem(u.g, il, rar, slot); it.hid = false; return it; };
  function mate(i) {
    const [name, cls, lvl, how, skill] = CREW[i], h = S.newGame(i + 7, cls).hero; h.lvl = lvl; h.wear = 0; for (const k in h.attr) h.attr[k] += lvl; h.skills = { [skill in SKILLS ? skill : 'arc']: 7, [{ gale: 'bolt', rook: 'bead' }[cls] || 'heavy']: 3 };
    h.gear = Object.fromEntries(['weapon', 'helm', 'body', 'hands', 'feet', 'belt', 'amulet', 'ring1'].map((k, j) => [k, make(j % 3 ? 1 : 2, k.replace(/\d/, ''), 8 + j % 4)])); if (cls !== 'reaver') { const w = Array.from({ length: 40 }, () => make(1, 'weapon', 10)); h.gear.weapon = w.find(x => BASES.weapon[x.b][5] === (cls === 'gale' ? 'wand' : 'bow')) || w[0]; }
    const bag = [make(2, 'weapon', 14), make(3, 'ring', 14), make(2, 'body', 12), make(1, 'helm', 9), make(2, 'amulet', 13), make(2, 'feet', 12), make(1, 'charm', 10), make(2, 'hands', 14)]; bag[3].lock = true; bag[6].hid = true;
    return { who: i + 2, rev: 1, bag, asked: {}, name, cls, lvl, hp: 260, max: 280, town: false, dead: false, gone: false, goal: { how, skill }, hero: h, route: [[1, 2], [2], [0, 2]][i] };
  }
  const join = i => { if (!room || room.people.length > 2) return; const p = mate(i); room.people.push(p); tell.joined(p); tell.changed(); };
  function open(code, host) { room = { code, host, state: host === 'me' ? 'opening' : 'joining', tries: 0, people: [], next: null, trade: null, lost: [], chat: [], asks: [], pace: { want: 1, now: 1, why: '', who: 0 } }; tell.room(room); }
  const start = () => { room.state = 'open'; tell.changed(); beat = setInterval(step, 500); };
  function step() { for (const p of room.people) if (!p.town && !p.dead) { p.hp = Math.max(40, Math.min(p.max, p.hp + (Math.random() - .46) * 50)); } if (room.next && room.next.at <= Date.now()) { room.next = null; u.hold(false); tell.changed(); } const n = room.lost.length; room.lost = room.lost.filter(o => o.until > Date.now()); if (n !== room.lost.length) tell.changed(); }
  const stop = () => { timers.forEach(clearTimeout); timers = []; clearInterval(beat); room = null; u.hold(false); };
  // The other side answers like a person would: it looks, adds something, and agrees when it likes the deal.
  function answer() {
    const t = room.trade, was = t.turn = (t.turn || 0) + 1, still = f => () => { if (room.trade === t && t.turn === was && t.state === 'open') f(); };
    later(1600, still(() => { if (!t.theirs.length && !t.theirGold) { if (t.mine.length) t.theirGold = 150 * t.mine.length; const it = make(2, pick(['ring', 'amulet', 'helm', 'feet'])); t.theirs.push(it); t.fresh = it.id; turn(`${room.people.find(p => p.who === t.who).name} changed the offer`); } }));
    later(4200, still(() => { if (t.mine.length || t.gold) { t.theyYes = true; tell.changed(); done(); } }));
  }
  function turn(note) { const t = room.trade; t.note = t.meYes ? `${note}, so both need to agree again` : note; t.meYes = t.theyYes = false; t.changed = Date.now(); tell.changed(); }
  function done() {
    const t = room.trade; if (!t.meYes || !t.theyYes) return; t.state = 'finishing'; tell.changed();
    later(1300, () => { if (room.trade !== t) return; const g = u.g; g.bag = g.bag.filter(i => !t.mine.includes(i)); g.gold += t.theirGold - t.gold; for (const it of t.theirs) g.bag.push(it); room.trade = null; tell.traded([t.theirs.map(i => i.name).join(', '), t.theirGold ? `${t.theirGold} gold` : ''].filter(Boolean).join(' and ')); });
  }
  function drop(owner, n) { for (let i = 0; i < n; i++) { const it = make(pick([2, 2, 3]), pick(['weapon', 'helm', 'ring', 'body', 'feet'])), price = S.askingPrice(it); room.lost.push({ id: seq++, it, owner, price: owner === 'me' ? price : Math.ceil(price * 1.5), first: owner === 'me' ? 0 : Date.now() + 25000, until: Date.now() + 240000 }); } tell.lost(n, owner); }
  const LINES = ['The leader here hits hard, watch the red ground', 'I have a staff you might want', 'Going to town for a minute', 'Nice dodge', 'One more run after this?']; let told = 0;
  const write = (p, text, at = Date.now()) => { const m = { n: seq++, me: false, name: p.name, text, at, new: true }; room.chat.push(m); return m; };
  const count = () => { room.next = { at: Date.now() + 6000, zone: u.g.zone }; // the rules have already picked the next zone
    u.hold(true); tell.changed(); };
  return {
    preview: true, moments: { town: 'Teammate in town', fell: 'Teammate falls', trade: 'Trade request', lost: 'Lost loot', next: 'Zone cleared', drop: 'Lost connection', ask: 'Teammate asks for an item', gift: 'Teammate gives you an item', chat: 'Teammate writes', away: 'Messages while away', hand: 'Teammate plays by hand', slow: 'Slow connection' }, paces: [1, 2],
    pace(n) { Object.assign(room.pace, { want: n, now: room.pace.why ? 1 : n }); tell.changed(); },
    ping(who, id) { const p = room.people.find(x => x.who === who); if (p.asked[id] || Object.values(p.asked).filter(x => x === 'sent').length > 2) return false; p.asked[id] = 'sent'; later(2500, () => { const it = p.bag.find(i => i.id === id); if (it.rar === 3 || room.trade) { p.asked[id] = 'no'; return tell.refused(who, id); } p.bag = p.bag.filter(i => i !== it); p.rev++; this.trade(who); Object.assign(room.trade, { theirs: [it], told: false }); tell.changed(); }); },
    rename() {}, unask(who, id) { room.asks = room.asks.filter(a => a.who !== who || a.id !== id); },
    sendSet: () => true,
    write(text) { room.chat.push({ n: seq++, me: true, name: 'You', text, at: Date.now() }); later(2200, () => tell.heard([write(pick(room.people), pick(LINES))])); }, read() { for (const m of room.chat) m.new = false; },
    open() { u.practice(() => { open(Array.from({ length: 6 }, () => pick([...LETTERS])).join(''), 'me'); later(900, start); [0, 1, 2].forEach(i => later(1800 + i * 1500, () => join(i))); later(9000, () => drop('me', 2)); later(11000, () => drop(3, 3)); }); },
    join(name, code) { if (code === 'XXXXXX') return tell.left(WHY.none); u.practice(() => { open(code, 2); later(1100, () => { start(); join(0); }); later(2600, () => join(1)); }); },
    leave() { stop(); tell.left(); u.leave(); }, say() { tell.changed(); }, route() { tell.changed(); },
    give(who, it, auto) { const p = room.people.find(x => x.who === who), l = [u.g.bag, ...u.g.stash.map(t => t.items)].find(l => l.includes(it)); if (!p || !l) return false; l.splice(l.indexOf(it), 1); later(700, () => { p.bag = [...p.bag, { ...it, lock: false }]; p.rev++; tell.gift({ name: p.name, done: true, got: false, auto: !!auto, it }); }); return true; },
    trade(who) { room.trade = { who, mine: [], gold: 0, theirs: [], theirGold: 0, meYes: false, theyYes: false, state: 'open', changed: 0, told: true, note: '' }; answer(); tell.changed(); },
    offer(l) { const t = room.trade; t.mine = l; t.note = ''; t.fresh = 0; const both = t.meYes || t.theyYes; t.meYes = t.theyYes = false; if (both) t.note = 'You changed the offer, so both need to agree again'; tell.changed(); answer(); },
    gold(n) { const t = room.trade; if (n === t.gold) return; t.gold = n; t.meYes = t.theyYes = false; tell.changed(); answer(); },
    agree(yes) { room.trade.meYes = yes; room.trade.note = ''; tell.changed(); done(); }, cancel() { room.trade = null; tell.changed(); }, go() { if (room.next) room.next.at = 0; step(); },
    pass(id) { room.lost = room.lost.filter(o => o.id !== id); tell.changed(); }, regain(id) { const o = room.lost.find(x => x.id === id), g = u.g; if (g.gold < o.price || g.bag.length >= S.bagSize(g)) return; g.gold -= o.price; g.bag.push(o.it); room.lost = room.lost.filter(x => x !== o); tell.say(`Bought ${o.it.name}`); tell.changed(); },
    cleared() { if (room && !room.next) count(); },
    moment(k) {
      const p = room.people[1] || room.people[0]; if (!p) return;
      if (k === 'hand' || k === 'slow') { const on = room.pace.why !== k; Object.assign(room.pace, { why: on ? k : '', who: on ? p.who : 0, now: on ? 1 : room.pace.want }); }
      if (k === 'town') { p.town = !p.town; p.dead = false; } if (k === 'fell') { p.dead = !p.dead; p.town = false; }
      if (k === 'trade' && !room.trade) { this.trade(p.who); room.trade.told = false; } if (k === 'lost') { drop('me', 1); drop(p.who, 2); } if (k === 'next') count();
      if (k === 'ask') { const p = pick(room.people), it = pick(u.g.bag.filter(i => !i.hid && !i.lock)); if (it) { room.asks.push({ who: p.who, id: it.id }); tell.asked(p.who, it.id); } }
      if (k === 'gift') { const it = make(2, pick(['helm', 'ring', 'body'])); u.g.bag.push(it); tell.gift({ name: p.name, done: true, got: true, it }); }
      if (k === 'chat') tell.heard([write(pick(room.people), LINES[told++ % LINES.length])]); if (k === 'away') { room.chat = []; const h = 36e5, n = Date.now(); [[0, 9 * h, 0], [1, 8.9 * h, 1], [1, 8.8 * h, 2], [2, 2 * h, 4]].forEach(([p, ago, t]) => write(room.people[p % room.people.length], LINES[t], n - ago)); tell.heard(room.chat); }
      if (k === 'drop') { room.state = 'lost'; room.tries = 1; if (room.trade) room.trade.state = 'lost'; for (const q of room.people) q.gone = true; const ok = () => { room.state = 'open'; if (room.trade) room.trade.state = 'open'; for (const q of room.people) q.gone = false; tell.say('Connected again'); tell.changed(); }; later(2500, () => { room.tries = 2; tell.changed(); }); later(5000, ok); }
      tell.changed();
    },
  };
}
