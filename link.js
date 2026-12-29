// Connects the co-op screens (together.js) with a real room (room.js). It keeps the room the screens show and passes the player's wishes on.
import * as S from './sim.js';
import { ZONES, COOP } from './content.js';

const WANT = { damage: 'damage', survive: 'survival', even: 'balanced' }, HOW = { damage: 'damage', survival: 'survive', balanced: 'even' };
const TRADE = { left: 'The other player ended the trade. You keep everything', busy: 'That player is trading with someone else', changed: 'Something in the trade changed, so it was called off. You keep everything', bad: 'The offer could not be read, so the trade was called off', copy: 'You already own one of those items, so the trade was called off', off: 'The trade was called off. You have your things back' };
const numbers = new Map(); let count = 0; const number = key => { if (!numbers.has(key)) numbers.set(key, ++count); return numbers.get(key); }; // finds and offered items get a number the screens can use
// What the scavenger holds for this hero, the same alone and in a room.
export const ownLost = g => (g.lost || []).map(l => ({ id: number(`me:${l.it.id}`), it: l.it, owner: 'me', price: S.lostPrice(l.it), zones: Math.max(1, l.till - g.runs), open: !!l.open }));

// How far this player has read with a host. Kept in the save, so it also counts after a reload.
const readTo = (g, host) => g.heard?.[host] || 0;
function markRead(g, host, n) { if (n <= readTo(g, host)) return false; const h = g.heard ||= {}; h[host] = n; const ids = Object.keys(h); if (ids.length > 30) delete h[ids[0]]; return true; }

// u: g, mine, save(), chores(events), practising, quiet(). tell: see README.md.
export function connect(u, tell) {
  let room = null, R = null, clock = null, tries = 0, turn = 0, going = 0, sign = '';
  const drawn = () => { const s = JSON.stringify([room?.state, room?.pace, room?.people.map(p => [p.who, p.rev, p.town, p.dead, p.gone, p.asked]), room?.asks, room?.chat.at(-1)?.n, room?.unread, room?.next?.zone, room?.trade && [room.trade.state, room.trade.meYes, room.trade.theyYes, room.trade.changed, room.trade.mine.map(i => i.id), room.trade.gold], room?.lost.map(l => [l.id, l.open])]); if (s === sign) return; sign = s; tell.changed(); };
  const plan = p => p.how === 'route' && p.route.length ? p.route : [p.zone];
  function people() {
    const was = new Map(room.people.map(p => [p.who, p])), with1 = new Map((u.g.with || []).map(w => [w.who, w]));
    room.people = [...R.team.values()].sort((a, b) => a.who - b.who).map(m => {
      const old = was.get(m.who), p = old || { who: m.who, rev: 0, hp: 1, max: 1 }, w = with1.get(m.who);
      if (p.card !== m.g || p.name !== m.name) Object.assign(p, { card: m.g, rev: p.rev + 1, name: m.name, loot: m.g.loot, cls: m.g.hero.cls, lvl: m.g.hero.lvl, hero: { ...m.g.hero, wear: 0 }, goal: { how: HOW[m.g.want.how], skill: m.g.want.skill }, route: plan(m.g.plan) });
      p.gone = false; if (p.bagOf !== m.bag) { p.bagOf = m.bag; p.bag = m.bag?.map(it => ({ ...it, id: -number(it.mark) })) || null; p.rev++; } p.asked = Object.fromEntries(Object.entries(R.asks.of(m.who)).map(([k, v]) => [-number(k), v])); if (w?.hero) Object.assign(p, { hp: w.hero.hp, max: w.hero.max || 1, town: !!w.town, dead: !!w.dead });
      return p;
    });
    for (const p of room.people) if (!was.has(p.who)) tell.joined(p);
  }
  function trading() {
    let n = R.trade.now; const old = room.trade; if (!n) { room.trade = null; return; }
    // Something offered is gone from the bag: the offer goes on without it, so nobody waits for a trade that can't happen.
    const gone = !n.held && n.items.some(i => !i); if (gone) { R.trade.offer(n.items.filter(Boolean).map(i => i.id), n.gold); n = R.trade.now; }
    const same = old && old.who === n.who, theirs = n.theirs.items.map(it => (it.id ??= -number(it.mark), it)), t = same ? old : { who: n.who, told: !n.asked, note: '', changed: 0, fresh: 0, theirs: [], mine: [] };
    if (same && (t.source !== n.theirs)) { const had = new Set(t.theirs.map(i => i.id)); t.fresh = theirs.find(i => !had.has(i.id))?.id || 0; if (t.source) { t.changed = Date.now(); t.note = t.meYes ? 'The other offer changed, so both need to agree again' : ''; } }
    if (!n.held) t.mine = n.items.filter(Boolean);
    Object.assign(t, { source: n.theirs, gold: n.gold, theirs, theirGold: n.theirs.gold, meYes: n.ok, theyYes: n.theirOk, state: room.state === 'lost' ? 'lost' : n.held ? 'finishing' : 'open' }); if (gone) t.note = 'Something you offered is no longer in your bag'; room.trade = t;
  }
  function lost() {
    const l = ownLost(u.g); for (const m of R.team.values()) for (const { it } of m.g.lost) l.push({ id: number(`${m.who}:${it.mark}`), it, owner: m.who, price: S.lostPrice(it, true), open: true });
    for (const o of l) if (o.owner !== 'me' && !room.lost.some(x => x.id === o.id) && tell.wants(o)) tell.lost(1, o.owner); room.lost = l;
  }
  // room.chat: [{ n, me, name, text, at, new }], oldest first. room.unread: how many of the others' messages weren't read yet.
  function chat() { const to = readTo(u.g, R.hostId); room.chat = R.chat.log.map(m => ({ ...m, me: m.pid === u.g.pid, new: m.n > to && m.pid !== u.g.pid })); room.unread = room.chat.filter(m => m.new).length; }
  function look() {
    if (!room || !R) return; people(); trading(); lost(); chat(); room.asks = R.asks.open.map(o => ({ who: o.who, id: o.it.id })); const run = u.g.run, left = run?.left <= 0 ? run.going || 0 : 0;
    if (left !== going) { going = left; room.next = left ? { at: Date.now() + left * 1000 / room.pace.now, zone: Math.max(0, Math.min(ZONES.length - 1, run.to ?? S.upNext(u.g))) } : null; } drawn();
  }
  function heard(what, why) {
    if (!room) return;
    if (what === 'pace') { room.pace = { ...why, who: why.why && room.host === 'me' && why.who === 0 ? 'me' : why.who }; if (clock) clock.rate = room.pace.now; return drawn(); }
    if (what === 'wait') { if (clock) clock.rate = 1; room.pace = { ...room.pace, now: 1, why: '' }; room.state = 'lost'; room.tries = ++tries; if (room.trade) room.trade.state = 'lost'; for (const p of room.people) p.gone = true; return drawn(); }
    if (what === 'back') { room.state = 'open'; tries = 0; tell.say('Connected again'); }
    if (what === 'left') tell.gone({ name: why });
    if (what === 'chat') { look(); const l = why.filter(m => m.pid !== u.g.pid && m.n > (R ? readTo(u.g, R.hostId) : 0)); if (l.length) tell.heard?.(l); return; }
    if (what === 'asked') { look(); return tell.asked?.(why.who, why.it.id); } if (what === 'refused') { look(); return tell.refused?.(why.who, -number(why.mark)); }
    if (what === 'ruleset') return tell.ruleset?.(why.who, why.text);
    if (what === 'gift') { look(); return tell.gift?.(why); }
    if (what === 'finds' && why === 'bought') tell.say('Bought. It is in your bag'); if (what === 'finds' && why === 'gone') tell.say('Somebody was faster. You have your gold back'); if (what === 'finds' && why === 'sold') tell.say('A teammate bought something you left behind');
    if (what === 'trade' && why === 'done') { const t = room.trade; room.trade = null; tell.traded([t?.theirs.map(i => i.name).join(', '), t?.theirGold ? `${t.theirGold} gold` : ''].filter(Boolean).join(' and ')); } else if (what === 'trade' && TRADE[why]) { room.trade = null; tell.over(TRADE[why]); }
    if (what === 'lost') return end(why === 'closed' ? 'The host closed the room. Your hero is back in its own game.' : 'The connection to the host was lost. Your hero is back in its own game.');
    look();
  }
  function end(why) { clock?.stop(); clock = null; R = null; room = null; sign = ''; delete u.g.hint; u.save(); tell.left(why); }
  async function begin(name, code) {
    if (room) return; if (u.practising) return tell.left('Go back to your own hero first. Playing together is for your own hero.');
    const me = ++turn, g = u.g; room = { code: code || '', host: code ? 0 : 'me', state: code ? 'joining' : 'opening', tries: 0, people: [], next: null, trade: null, lost: [], asks: [], chat: [], unread: 0, pace: { want: 1, now: 1, why: '', who: 0 } }; tries = going = 0; wish(); g.homeward = u.mine.back; g.hint = code && u.mine.picks.length ? [...u.mine.picks] : undefined; tell.room(room);
    try {
      const { openRoom, joinRoom, clock: timer } = await import('./room.js'), o = { name, save: u.save, on: heard, late: () => clock?.late() || 0, accept: (name, it) => !!tell.takes?.(name, it) }, r = await (code ? joinRoom(g, code, o) : openRoom(g, o));
      if (me !== turn) return r.leave(); R = r; room.code = r.code; room.state = 'open';
      clock = timer(() => { if (!R) return; R.step(); if (document.hidden && g.ev.length) { u.chores(g.ev); g.ev = []; } }); clock.rate = room.pace.now; look();
    } catch (e) { if (me !== turn) return; room = null; delete g.hint; tell.left(e.why ? e.message : 'The room could not be opened. Try again in a moment.'); if (!e.why) console.error(e); }
  }
  function wish() { const { how, skill } = u.mine.goal; u.g.want = { how: WANT[how], skill }; }
  setInterval(look, 250);
  return {
    // While a room is open it keeps the time itself, also in a hidden tab.
    get live() { return !!clock; }, get part() { return clock ? clock.part : 0; },
    open: name => begin(name), join: (name, code) => begin(name, code),
    leave() { turn++; const r = R; if (r) r.leave(); if (r?.host) S.closeParty(u.g); if (room) end(''); },
    // The speed of the room, for the host. room.pace says how fast it really runs, and why when that is slower.
    paces: COOP.pace.all, pace(n) { if (R?.host) R.pace.set(n); },
    // Another name while the room is open. Without a room the next one gets it from open or join.
    rename(name) { R?.rename(name); },
    // write sends a message, false when it was empty or came too fast. read marks everything as read, once the player really sees it.
    write(text) { const ok = !!R?.chat.say(text); if (ok) look(); return ok; }, read() { if (R && room && markRead(u.g, R.hostId, R.chat.log.at(-1)?.n || 0)) { u.save(); look(); } },
    // Asks a teammate for an item in their `bag`. room.asks: what others want from this one. `asked` on a person: what became of the own questions.
    ping(who, id) { const it = room?.people.find(p => p.who === who)?.bag?.find(i => i.id === id), ok = !!it && !!R?.asks.ask(who, it); if (ok) look(); return ok; },
    unask(who, id) { R?.asks.dismiss(who, u.g.bag.find(i => i.id === id)); if (room) look(); },
    say: wish, back(v) { u.g.homeward = v; }, route(l) { if (room && room.host !== 'me') u.g.hint = [...l]; },
    // Gives an item from the bag or the stash to a teammate. tell.gift says what became of it.
    give(who, it, auto) { const ok = !!R?.give(who, it, auto); if (ok) look(); return ok; },
    // Sends the code of a ruleset. false when it came too fast or nobody is there.
    sendSet(who, text) { return !!R?.sendSet(who, text); },
    trade(who) { if (R && R.trade.open(who)) { trading(); drawn(); } },
    offer(items) { R?.trade.offer(items.map(i => i.id), room.trade?.gold || 0); look(); }, gold(n) { if (R && room.trade && n !== room.trade.gold) { R.trade.offer(room.trade.mine.map(i => i.id), n); look(); } },
    agree(yes) { if (!R || !room.trade) return; if (yes) R.trade.agree(); else R.trade.offer(room.trade.mine.map(i => i.id), room.trade.gold); look(); }, cancel() { R?.trade.close(); if (room) look(); },
    go() { S.hurry(u.g); },
    regain(id) { const o = (room ? room.lost : ownLost(u.g)).find(l => l.id === id); if (!o) return; if (o.owner === 'me' ? S.buyLost(u.g, o.it.id) : R?.buyLost(o.owner, o.it)) { if (o.owner === 'me') tell.say(`Bought ${o.it.hid ? 'it' : o.it.name}`); } look(); tell.changed(); },
    pass(id) { const o = (room ? room.lost : ownLost(u.g)).find(l => l.id === id); if (o) S.passLost(u.g, o.it.id); look(); tell.changed(); },
  };
}
