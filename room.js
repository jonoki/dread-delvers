// A room: one player hosts, up to three more join with a code. The browsers talk to each other directly over WebRTC.
// The free PeerJS service only introduces them. Nothing here needs a key.
import * as S from './sim.js';
import { hosting, visiting } from './coop.js';
import { trader, judge, scavenger, card, readCard, showBag, readBag, asking, helps, selfId, anew, words } from './trade.js';
import { keeper, reader } from './chat.js';
import { COOP } from './content.js'; import { SHARE } from './share.js';
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', PREFIX = 'dread-delvers-', PART = 8000, QUIET = 12000, WAIT = 15000, FULL = 1 << 18;
export const readCode = t => String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
// This opening of the page. Two players can hold copies of one save (a second tab, a loaded backup), so the save's own id is not enough to tell them apart.
const visit = crypto.randomUUID(), PULSE = 4500;
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), v => LETTERS[v % LETTERS.length]).join('');
// Why a room could not be opened or joined, in words for the player.
export const WHY = {
  code: 'No room has that code. Check it with the host, and make sure their game is still open.', service: 'The service that connects players can\'t be reached. Check your connection, then try again.',
  direct: 'The room was found, but your two networks would not connect directly. Try another network, such as a phone hotspot.', full: 'That room already has four players.', hard: 'That room is for hardcore heroes only.', soft: 'Hardcore heroes can only join rooms of other hardcore heroes.', version: 'You and the host have different versions of the game. Reload the page on both sides.',
  lost: 'The connection to the host was lost.', closed: 'The host closed the room.', old: 'This browser can\'t connect to other players. Try a current version of Chrome, Edge, Firefox or Safari.',
};
const fail = k => Object.assign(new Error(WHY[k]), { why: k });
let lib = null; const library = () => lib ||= new Promise((ok, no) => { if (window.Peer) return ok(); const s = document.createElement('script'); s.src = 'lib/peerjs.min.js'; s.onload = ok; s.onerror = () => { lib = null; no(fail('service')); }; document.head.append(s); });
const options = () => window.DREAD_PEER || {};
// One connection that sends whole messages. Long ones travel in parts.
function wire(conn, hear, gone) {
  let part = '', last = Date.now(), open = true; const end = why => { if (!open) return; open = false; clearInterval(beat); try { conn.close(); } catch { /* already closed */ } gone(why); };
  const raw = s => { if (open && conn.open) { try { conn.send(s); } catch { /* closing */ } } }, beat = setInterval(() => { raw('p'); if (Date.now() - last > QUIET) end('lost'); }, 2000);
  conn.on('data', s => { last = Date.now(); if (typeof s !== 'string' || s === 'p') return; part += s.slice(1); if (part.length > 4e6) return end('lost'); if (s[0] === '+') return; let o = null; try { o = JSON.parse(part); } catch { /* skip it */ } part = ''; if (o && typeof o === 'object') hear(o); });
  conn.on('close', () => end('lost')); conn.on('error', () => end('lost'));
  // A slow line skips old positions and never skips anything else.
  return { send(o) { if (o.k === 'state' && conn.dataChannel?.bufferedAmount > FULL) return; const s = JSON.stringify(o); for (let i = 0; i < s.length; i += PART) raw((i + PART < s.length ? '+' : '.') + s.slice(i, i + PART)); }, end, get heard() { return last; } };
}
// Steps the game twenty times a second, also while the tab is hidden, where a normal timer would slow down.
// rate: how many times faster than normal. late(): the longest wait between two rounds since the last call, in ms, which grows when this device can't keep up.
export function clock(step) {
  let last = performance.now(), owed = 0, w = null, id = 0, rate = 1, worst = 0; const go = () => { const now = performance.now(), gap = now - last; worst = Math.max(worst, gap); owed = Math.min(owed + gap * rate, 1000 * rate); last = now; while (owed >= 50) { owed -= 50; step(); } };
  try { w = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 25)'], { type: 'text/javascript' }))); w.onmessage = go; } catch { id = setInterval(go, 25); }
  return { get part() { return Math.min(1, (owed + (performance.now() - last) * rate) / 50); }, set rate(n) { rate = n; }, late() { const n = worst; worst = 0; return n; }, stop() { w?.terminate(); clearInterval(id); } };
}
// The speed of the room. The host asks every player twice a second how they are doing. Everyone runs at the same speed: 1x while somebody
// plays by hand, or for a while after a player fell behind, and otherwise what the host chose.
export function pacer({ hand, late, tell }) {
  const P = COOP.pace, all = new Map([[0, { hand: false, bad: 0, good: 0, till: 0, wait: P.rest }]]); let want = 1, said = { want: 1, now: 1, why: '', who: 0 }, held = 0, last = 0;
  const judge = (p, ms, now) => { if (ms > P.slow) { p.bad++; p.good = 0; } else if (ms < P.fine) { p.good++; p.bad = 0; } if (p.bad >= P.strikes) { if (now >= p.till) { if (p.till) p.wait = Math.min(P.longest, p.wait * 2); } p.till = now + p.wait * 1000; } };
  function decide(now) {
    all.get(0).hand = hand(); const by = f => [...all].find(([, p]) => f(p))?.[0], h = by(p => p.hand), s = by(p => p.till > now || p.till && p.good < P.strikes);
    const why = want === 1 ? '' : h !== undefined ? 'hand' : s !== undefined ? 'slow' : '', next = { want, now: why ? 1 : want, why, who: why === 'hand' ? h : why === 'slow' ? s : 0 };
    if (JSON.stringify(next) === JSON.stringify(said)) return; const urgent = next.now < said.now || next.want !== said.want; if (!urgent && now < held) return; // slowing down is at once, speeding up waits a moment
    said = next; held = now + 2000; tell(said);
  }
  return {
    get now() { return said; }, choices: P.all,
    set(n) { if (P.all.includes(n)) { want = n; for (const p of all.values()) Object.assign(p, { bad: 0, good: 0, till: 0, wait: P.rest }); decide(performance.now()); } },
    join(who) { all.set(who, { hand: false, bad: 0, good: 0, till: 0, wait: P.rest, sent: [] }); }, leave(who) { all.delete(who); },
    heard(who, o) { const p = all.get(who); if (!p) return; p.hand = !!o.hand; if (o.n === undefined) return; const at = p.sent.find(s => s[0] === o.n); if (at) { p.sent = p.sent.filter(s => s[0] > o.n); judge(p, Math.max(performance.now() - at[1], +o.late || 0), performance.now()); } },
    // Called with every step. `ask` sends a question to one player.
    step(ask) {
      const now = performance.now(); if (now - last >= 500) { last = now; judge(all.get(0), late(), now); for (const [who, p] of all) if (who) { if (p.sent.length && now - p.sent[0][1] > P.slow) judge(p, now - p.sent[0][1], now); const n = Math.round(now); p.sent.push([n, now]); if (p.sent.length > 40) p.sent.shift(); ask(who, n); } }
      decide(now);
    },
  };
}
const SHOP = ['want', 'sold', 'gone'], LOOK = ['bag', 'ask', 'nope', 'ruleset'], TRADE = ['open', 'offer', 'agree', 'close', 'gift', 'giftno', ...SHOP, ...LOOK];
// What both sides share: teammates' cards, trades, and helping hands.
function shared(g, { save, changed, host, post, accept }) {
  const team = new Map(), lost = scavenger(g, { post, save, host, changed: why => changed('finds', why) }), deal = trader(g, { post, save, host, accept, changed: (why, gift) => gift?.sale ? changed('finds', gift.sale) : gift ? changed('gift', { ...gift, done: why === 'done' }) : changed('trade', why) }); let sent = '', n = 0;
  const asks = asking(g, { post, changed }); let bagSent = '', b = 0;
  // Every player shows the others their bag, a moment after it changed. Everything that arrives is checked.
  const showing = fresh => { if (fresh != null) return post(fresh, { k: 'bag', items: showBag(g) }); if (++b % 60 || !team.size) return; asks.tidy(who => team.get(who)?.bag); const items = showBag(g), s = JSON.stringify(items); if (s === bagSent) return; bagSent = s; for (const who of team.keys()) post(who, { k: 'bag', items }); };
  const look = (from, o) => { const m = team.get(from); if (!m) return; if (o.k === 'bag') { m.bag = readBag(o.items); changed('team'); } else if (o.k === 'ruleset') { if (typeof o.text === 'string' && o.text.length <= SHARE.longest && calm(from, 1000)) changed('ruleset', { who: from, text: o.text }); } else asks.hear(from, o); };
  // A ruleset for a teammate, as its code. Neither side takes them faster than people send them.
  const times = new Map(), calm = (k, ms) => { const now = Date.now(); if (now - (times.get(k) || 0) < ms) return false; times.set(k, now); return true; }, sendSet = (who, text) => { if (!team.has(who) || text.length > SHARE.longest || !calm(`to ${who}`, 2000)) return false; post(who, { k: 'ruleset', text }); return true; };
  return { team, deal, lost, sendSet, hear: (from, o) => LOOK.includes(o.k) ? look(from, o) : (SHOP.includes(o.k) ? lost : deal).hear(from, team.get(from)?.name || 'Player', o), helps: it => helps(team, it), meet(who, o) { const m = readCard(o.card), name = words(o.name) || 'Player'; if (m) { const had = team.get(who); team.set(who, { who, name, g: m, bag: had?.bag || null }); changed('team'); if (!had) showing(who); } }, leave(who) { const m = team.get(who); team.delete(who); deal.gone(who); lost.gone(who); asks.gone(who); changed('left', m?.name); }, asks, showing, card(force) { if (!force && ++n % 40) return null; const c = card(g), s = JSON.stringify(c); if (!force && s === sent) return null; sent = s; return c; } };
}
const common = (x, me) => ({ team: x.team, give: (who, it, auto) => x.team.has(who) && x.deal.give(who, x.team.get(who).name, it, auto), buyLost: x.lost.buy, sendSet: x.sendSet, helps: x.helps, asks: x.asks, trade: { get now() { return x.deal.now; }, open: who => x.deal.open(who, x.team.get(who)?.name || 'Player'), offer: x.deal.offer, agree: x.deal.agree, close: x.deal.close }, you: me });

// on(what, detail): 'team', 'left' (name), 'trade' (why), 'wait', 'back', 'finds' (why: lost loot), 'lost' (why: the room is over).
export async function openRoom(g, { name = 'Player', save, on = () => {}, late = () => 0, accept } = {}) {
  await library(); if (!window.RTCPeerConnection) throw fail('old'); name = words(name) || 'Player'; let peer, code, over = false;
  for (let tries = 0; ; tries++) { code = newCode(); peer = new window.Peer(PREFIX + code, options()); const e = await new Promise(ok => { const t = setTimeout(() => ok('service'), WAIT); peer.once('open', () => { clearTimeout(t); ok(null); }); peer.once('error', e => { clearTimeout(t); ok(e.type); }); }); if (!e) break; peer.destroy(); if (e !== 'unavailable-id' || tries > 3) throw fail(e === 'browser-incompatible' ? 'old' : 'service'); }
  peer.on('error', () => {}); peer.on('disconnected', () => { if (!over) setTimeout(() => { if (!over && !peer.destroyed) peer.reconnect(); }, 3000); });
  const H = hosting(g, name), lines = new Map(), law = judge(g, { save, pid: who => who === 0 ? selfId(g) : lines.get(who)?.pid, tell: (who, o) => who === 0 ? x.deal.settle(o.id, o.done) : lines.get(who)?.send(o) });
  const post = (to, o, from = 0) => { if (o.k === 'held') return law.held(from, o); if (o.k === 'drop') return law.drop(from, o); if (o.k === 'got') return law.got(from, o); if (o.k === 'gift' && to !== 0 && !lines.has(to)) return law.drop(from, o); if (to === 0) x.hear(from, o); else lines.get(to)?.send({ ...o, from }); };
  const x = shared(g, { save, changed: on, host: () => selfId(g), post, accept });
  const talk = keeper(g, { name: () => name, save, send: (who, o) => lines.get(who)?.send(o), heard: l => on('chat', l) });
  const pace = pacer({ hand: () => !!g.manual, late, tell: o => { for (const l of lines.values()) l.send({ k: 'pace', ...o }); on('pace', o); } });
  law.answer(0, x.deal.pending(selfId(g)));
  peer.on('connection', conn => {
    let who = 0, asked = false; const slow = setTimeout(() => { if (!who) conn.close(); }, WAIT);
    const line = wire(conn, o => {
      if (!who) {
        if (o.k !== 'hello' || typeof o.pid !== 'string' || asked) return; asked = true; clearTimeout(slow); const no = why => { line.send({ k: 'no', why }); setTimeout(() => line.end('no'), 500); }; if (o.v !== COOP.v) return no('version'); if (!!o.hard !== !!g.hard) return no(g.hard ? 'hard' : 'soft');
        if (o.pid === selfId(g)) return no('twin'); const old = [...lines.values()].find(l => l.pid === o.pid.slice(0, 40));
        // The same player coming back, or somebody else with a copy of that save? A line that still sends has a player at its other end.
        if (old && old.visit !== o.visit) { const at = Date.now(); setTimeout(() => { if (lines.has(old.who) && old.heard > at) no('twin'); else { old.end('again'); admit(o, no); } }, PULSE); return; }
        old?.end('again'); return admit(o, no);
      }
      if (o.k === 'card') { x.meet(who, o); H.rename(who, words(o.name) || 'Player'); for (const [w, l] of lines) if (w !== who) l.send({ k: 'card', who, name: words(o.name), card: o.card }); }
      else if (o.k === 'beat') pace.heard(who, o); else if (o.k === 'say') talk.hear(who, x.team.get(who)?.name, o); else if (o.k === 'held') law.held(who, o); else if (o.k === 'drop') law.drop(who, o); else if (o.k === 'got') law.got(who, o); else if (TRADE.includes(o.k)) post(o.to, o, who); else H.hear(who, o);
    }, () => { clearTimeout(slow); if (!who) return; lines.delete(who); pace.leave(who); talk.left(who); H.leave(who); law.left(who); x.leave(who); });
    function admit(o, no) {
      if (!conn.open) return;
      who = H.join(m => line.send(m), words(o.name) || 'Player'); if (!who) return no('full'); Object.assign(line, { pid: o.pid.slice(0, 40), visit: o.visit, who }); lines.set(who, line);
      line.send({ k: 'welcome', who, pid: selfId(g) }); line.send({ k: 'card', who: 0, name, card: x.card(true) }); for (const m of x.team.values()) line.send({ k: 'card', who: m.who, name: m.name, card: card(m.g) });
      pace.join(who); line.send({ k: 'pace', ...pace.now }); talk.joined(who, o.pid.slice(0, 40)); if (Array.isArray(o.held)) law.answer(who, o.held.filter(h => h?.[1] === selfId(g)).map(h => h[0]));
    }
  });
  // Another name during the room: the next card carries it to everyone.
  const rename = v => { v = words(v); if (!v || v === name) return; name = v; H.rename(0, v); for (const l of lines.values()) l.send({ k: 'card', who: 0, name, card: x.card(true) }); };
  return { ...common(x, 0), rename, host: true, code, chat: talk, pace, get hostId() { return selfId(g); }, get players() { return H.players; }, step() { H.step(); pace.step((who, n) => lines.get(who)?.send({ k: 'beat', n })); x.showing(); const c = x.card(); if (c) for (const l of lines.values()) l.send({ k: 'card', who: 0, name, card: c }); },
    leave() { if (over) return; over = true; x.deal.close(); law.shut(); x.lost.shut(); for (const l of lines.values()) l.send({ k: 'bye' }); H.stop(); const all = [...lines.values()]; setTimeout(() => { all.forEach(l => l.end('bye')); peer.destroy(); }, 400); } };
}
export async function joinRoom(g, code, { name = 'Player', save, on = () => {}, late = () => 0, accept } = {}) {
  await library(); if (!window.RTCPeerConnection) throw fail('old'); code = readCode(code); if (code.length < 6) throw fail('code'); name = words(name) || 'Player';
  let twins = 0, hand = false, line = null, you = 0, hostId = '', over = false, V = null; const send = o => line?.send(o), post = (to, o) => send({ ...o, to }), x = shared(g, { save, changed: on, host: () => hostId, post, accept }), talk = reader(g, { send, heard: l => on('chat', l) });
  async function connect() {
    const peer = new window.Peer(options());
    try {
      await new Promise((ok, no) => {
        let found = false; const t = setTimeout(() => no(fail(found ? 'direct' : 'service')), WAIT);
        peer.on('error', e => { clearTimeout(t); no(fail(e.type === 'peer-unavailable' ? 'code' : e.type === 'browser-incompatible' ? 'old' : e.type === 'webrtc' ? 'direct' : 'service')); });
        peer.on('open', () => { found = true; const conn = peer.connect(PREFIX + code, { reliable: true, serialization: 'raw' });
          conn.on('open', () => { let in1 = false; const l = wire(conn, o => {
            if (o.k === 'no') { clearTimeout(t); if (o.why === 'twin') return no(Object.assign(fail('closed'), { why: 'twin' })); return no(fail(WHY[o.why] ? o.why : 'closed')); }
            if (o.k === 'welcome') { clearTimeout(t); in1 = true; you = o.who; hostId = String(o.pid); line = l; l.peer = peer; V ||= visiting(g, m => send(m)); send({ k: 'card', name, card: x.card(true) }); return ok(); }
            if (!in1) return; if (o.k === 'bye') { over = true; stop(); return on('lost', 'closed'); }
            if (o.k === 'beat') l.send({ k: 'beat', n: o.n, hand: g.manual ? 1 : 0, late: Math.round(late()) }); else if (o.k === 'pace') on('pace', { want: +o.want || 1, now: COOP.pace.all.includes(o.now) ? o.now : 1, why: ['hand', 'slow'].includes(o.why) ? o.why : '', who: o.who === you ? 'me' : +o.who || 0 }); else if (o.k === 'chat') talk.hear(o); else if (o.k === 'card') { if (o.who !== you) x.meet(o.who, o); } else if (o.k === 'settle') x.deal.settle(String(o.id), !!o.done); else if (TRADE.includes(o.k)) x.hear(o.from, o);
            else { V.hear(o); if (o.k === 'left') x.leave(o.who); }
          }, () => { peer.destroy(); if (in1 && !over) again(); else no(fail('direct')); });
          l.send({ k: 'hello', visit, v: COOP.v, ...(g.hard ? { hard: 1 } : {}), name, pid: selfId(g), held: Object.entries(g.held || {}).map(([id, h]) => [id, h.host]) }); }); });
      });
    } catch (e) { peer.destroy(); if (e.why !== 'twin' || twins++) throw e; anew(g); save?.(); return connect(); }
  }
  // A dropped line is tried again before the player goes back to their own game.
  async function again() { line = null; on('wait'); for (const m of [...x.team.values()]) { x.team.delete(m.who); x.deal.gone(m.who); x.lost.gone(m.who); x.asks.gone(m.who); } g.with = []; for (let i = 0; i < 3 && !over; i++) { try { await connect(); on('back'); return; } catch (e) { if (e.why === 'full' || e.why === 'version') break; await new Promise(ok => setTimeout(ok, 1500 * (i + 1))); } } if (!over) { over = true; stop(); on('lost', 'lost'); } }
  function stop() { V?.stop(); x.lost.shut(); const l = line; line = null; if (l) setTimeout(() => l.end('bye'), 300); }
  await connect();
  const rename = v => { v = words(v); if (!v || v === name) return; name = v; send({ k: 'card', name, card: x.card(true) }); };
  return { ...common(x, 0), rename, get you() { return you; }, host: false, code, chat: talk, get hostId() { return hostId; }, get players() { return x.team.size + 1; }, step() { V.step(); if (hand !== !!g.manual) { hand = !!g.manual; send({ k: 'beat', hand: hand ? 1 : 0 }); } if (line) x.showing(); const c = x.card(); if (c && line) send({ k: 'card', name, card: c }); }, leave() { if (over) return; x.deal.close(); over = true; stop(); } };
}
