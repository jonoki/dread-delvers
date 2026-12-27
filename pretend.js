// A room without a network, to try the screens. Three made-up teammates join, trade and lose loot on a practice hero.
import * as S from './sim.js';
import { SKILLS, BASES } from './content.js';
import { LETTERS, WHY } from './together.js';

const CREW = [['Mira', 'gale', 13, 'damage', 'needle'], ['Tobin', 'reaver', 11, 'survive', 'basic'], ['Ash', 'gale', 12, 'even', 'bolt']];
export function pretend(u, tell) {
  let room = null, timers = [], beat = 0, seq = 1; const later = (ms, f) => timers.push(setTimeout(() => { if (room) f(); }, ms)), pick = l => l[Math.floor(Math.random() * l.length)];
  const make = (rar, slot, il = 12) => { const it = S.makeItem(u.g, il, rar, slot); it.hid = false; return it; };
  function mate(i) {
    const [name, cls, lvl, how, skill] = CREW[i], h = S.newGame(i + 7, cls).hero; h.lvl = lvl; h.wear = 0; for (const k in h.attr) h.attr[k] += lvl; h.skills = { [skill in SKILLS ? skill : 'arc']: 7, [cls === 'gale' ? 'bolt' : 'heavy']: 3 };
    h.gear = Object.fromEntries(['weapon', 'helm', 'body', 'hands', 'feet', 'belt', 'amulet', 'ring1'].map((k, j) => [k, make(j % 3 ? 1 : 2, k.replace(/\d/, ''), 8 + j % 4)])); if (cls === 'gale') { const w = Array.from({ length: 40 }, () => make(1, 'weapon', 10)); h.gear.weapon = w.find(x => BASES.weapon[x.b][5] === 'wand') || w[0]; }
    return { who: i + 2, rev: 1, name, cls, lvl, hp: 260, max: 280, town: false, dead: false, gone: false, goal: { how, skill }, hero: h, route: [[1, 2], [2], [0, 2]][i] };
  }
  const join = i => { if (!room || room.people.length > 2) return; const p = mate(i); room.people.push(p); tell.joined(p); tell.changed(); };
  function open(code, host) { room = { code, host, state: host === 'me' ? 'opening' : 'joining', tries: 0, people: [], next: null, trade: null, lost: [] }; tell.room(room); }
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
  const count = () => { room.next = { at: Date.now() + 6000, zone: u.g.zone }; // the rules have already picked the next zone
    u.hold(true); tell.changed(); };
  return {
    preview: true, moments: { town: 'Teammate in town', fell: 'Teammate falls', trade: 'Trade request', lost: 'Lost loot', next: 'Zone cleared', drop: 'Lost connection' },
    open() { u.practice(() => { open(Array.from({ length: 6 }, () => pick([...LETTERS])).join(''), 'me'); later(900, start); [0, 1, 2].forEach(i => later(1800 + i * 1500, () => join(i))); later(9000, () => drop('me', 2)); later(11000, () => drop(3, 3)); }); },
    join(name, code) { if (code === 'XXXXXX') return tell.left(WHY.none); u.practice(() => { open(code, 2); later(1100, () => { start(); join(0); }); later(2600, () => join(1)); }); },
    leave() { stop(); tell.left(); u.leave(); }, say() { tell.changed(); }, route() { tell.changed(); },
    trade(who) { room.trade = { who, mine: [], gold: 0, theirs: [], theirGold: 0, meYes: false, theyYes: false, state: 'open', changed: 0, told: true, note: '' }; answer(); tell.changed(); },
    offer(l) { const t = room.trade; t.mine = l; t.note = ''; t.fresh = 0; const both = t.meYes || t.theyYes; t.meYes = t.theyYes = false; if (both) t.note = 'You changed the offer, so both need to agree again'; tell.changed(); answer(); },
    gold(n) { const t = room.trade; if (n === t.gold) return; t.gold = n; t.meYes = t.theyYes = false; tell.changed(); answer(); },
    agree(yes) { room.trade.meYes = yes; room.trade.note = ''; tell.changed(); done(); }, cancel() { room.trade = null; tell.changed(); }, go() { if (room.next) room.next.at = 0; step(); },
    pass(id) { room.lost = room.lost.filter(o => o.id !== id); tell.changed(); }, regain(id) { const o = room.lost.find(x => x.id === id), g = u.g; if (g.gold < o.price || g.bag.length >= S.BAG) return; g.gold -= o.price; g.bag.push(o.it); room.lost = room.lost.filter(x => x !== o); tell.say(`Bought ${o.it.name}`); tell.changed(); },
    cleared() { if (room && !room.next) count(); },
    moment(k) {
      const p = room.people[1] || room.people[0]; if (!p) return;
      if (k === 'town') { p.town = !p.town; p.dead = false; } if (k === 'fell') { p.dead = !p.dead; p.town = false; }
      if (k === 'trade' && !room.trade) { this.trade(p.who); room.trade.told = false; } if (k === 'lost') { drop('me', 1); drop(p.who, 2); } if (k === 'next') count();
      if (k === 'drop') { room.state = 'lost'; room.tries = 1; if (room.trade) room.trade.state = 'lost'; for (const q of room.people) q.gone = true; const ok = () => { room.state = 'open'; if (room.trade) room.trade.state = 'open'; for (const q of room.people) q.gone = false; tell.say('Connected again'); tell.changed(); }; later(2500, () => { room.tries = 2; tell.changed(); }); later(5000, ok); }
      tell.changed();
    },
  };
}
