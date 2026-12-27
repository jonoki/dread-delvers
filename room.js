// A room: one player hosts, up to three more join with a code. The browsers talk to each other directly over WebRTC.
// The free PeerJS service only introduces them. Nothing here needs a key.
import * as S from './sim.js';
import { hosting, visiting } from './coop.js';
import { trader, judge, scavenger, card, readCard, showBag, readBag, asking, helps, selfId, words } from './trade.js';
import { keeper, reader } from './chat.js';
import { COOP } from './content.js';
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', PREFIX = 'dread-delvers-', PART = 8000, QUIET = 12000, WAIT = 15000, FULL = 1 << 18;
export const readCode = t => String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), v => LETTERS[v % LETTERS.length]).join('');
// Why a room could not be opened or joined, in words for the player.
export const WHY = {
  code: 'No room has that code. Check it with the host, and make sure their game is still open.', service: 'The service that connects players can\'t be reached. Check your connection, then try again.',
  direct: 'The room was found, but your two networks would not connect directly. Try another network, such as a phone hotspot.', full: 'That room already has four players.', version: 'You and the host have different versions of the game. Reload the page on both sides.',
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
  return { send(o) { if (o.k === 'state' && conn.dataChannel?.bufferedAmount > FULL) return; const s = JSON.stringify(o); for (let i = 0; i < s.length; i += PART) raw((i + PART < s.length ? '+' : '.') + s.slice(i, i + PART)); }, end };
}
// Steps the game twenty times a second, also while the tab is hidden, where a normal timer would slow down.
export function clock(step) {
  let last = performance.now(), owed = 0, w = null, id = 0; const go = () => { const now = performance.now(); owed = Math.min(owed + now - last, 1000); last = now; while (owed >= 50) { owed -= 50; step(); } };
  try { w = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 25)'], { type: 'text/javascript' }))); w.onmessage = go; } catch { id = setInterval(go, 25); }
  return { get part() { return Math.min(1, (owed + performance.now() - last) / 50); }, stop() { w?.terminate(); clearInterval(id); } };
}
const SHOP = ['want', 'sold', 'gone'], LOOK = ['bag', 'ask', 'nope'], TRADE = ['open', 'offer', 'agree', 'close', ...SHOP, ...LOOK];
// What both sides share: teammates' cards, trades, and helping hands.
function shared(g, { save, changed, host, post }) {
  const team = new Map(), lost = scavenger(g, { post, save, changed: why => changed('finds', why) }), deal = trader(g, { post, save, host, changed: why => changed('trade', why) }); let sent = '', n = 0;
  const asks = asking(g, { post, changed }); let bagSent = '', b = 0;
  // Every player shows the others their bag, a moment after it changed. Everything that arrives is checked.
  const showing = fresh => { if (fresh != null) return post(fresh, { k: 'bag', items: showBag(g) }); if (++b % 60 || !team.size) return; asks.tidy(who => team.get(who)?.bag); const items = showBag(g), s = JSON.stringify(items); if (s === bagSent) return; bagSent = s; for (const who of team.keys()) post(who, { k: 'bag', items }); };
  const look = (from, o) => { const m = team.get(from); if (!m) return; if (o.k === 'bag') { m.bag = readBag(o.items); changed('team'); } else asks.hear(from, o); };
  return { team, deal, lost, hear: (from, o) => LOOK.includes(o.k) ? look(from, o) : (SHOP.includes(o.k) ? lost : deal).hear(from, team.get(from)?.name || 'Player', o), helps: it => helps(team, it), meet(who, o) { const m = readCard(o.card), name = words(o.name) || 'Player'; if (m) { const had = team.get(who); team.set(who, { who, name, g: m, bag: had?.bag || null }); changed('team'); if (!had) showing(who); } }, leave(who) { const m = team.get(who); team.delete(who); deal.gone(who); lost.gone(who); asks.gone(who); changed('left', m?.name); }, asks, showing, card(force) { if (!force && ++n % 40) return null; const c = card(g), s = JSON.stringify(c); if (!force && s === sent) return null; sent = s; return c; } };
}
const common = (x, me) => ({ team: x.team, buyLost: x.lost.buy, helps: x.helps, asks: x.asks, trade: { get now() { return x.deal.now; }, open: who => x.deal.open(who, x.team.get(who)?.name || 'Player'), offer: x.deal.offer, agree: x.deal.agree, close: x.deal.close }, you: me });

// on(what, detail): 'team', 'left' (name), 'trade' (why), 'wait', 'back', 'finds' (why: lost loot), 'lost' (why: the room is over).
export async function openRoom(g, { name = 'Player', save, on = () => {} } = {}) {
  await library(); if (!window.RTCPeerConnection) throw fail('old'); name = words(name) || 'Player'; let peer, code, over = false;
  for (let tries = 0; ; tries++) { code = newCode(); peer = new window.Peer(PREFIX + code, options()); const e = await new Promise(ok => { const t = setTimeout(() => ok('service'), WAIT); peer.once('open', () => { clearTimeout(t); ok(null); }); peer.once('error', e => { clearTimeout(t); ok(e.type); }); }); if (!e) break; peer.destroy(); if (e !== 'unavailable-id' || tries > 3) throw fail(e === 'browser-incompatible' ? 'old' : 'service'); }
  peer.on('error', () => {}); peer.on('disconnected', () => { if (!over) setTimeout(() => { if (!over && !peer.destroyed) peer.reconnect(); }, 3000); });
  const H = hosting(g, name), lines = new Map(), law = judge(g, { save, tell: (who, o) => who === 0 ? x.deal.settle(o.id, o.done) : lines.get(who)?.send(o) });
  const post = (to, o, from = 0) => { if (o.k === 'held') return law.held(from, o); if (o.k === 'drop') return law.drop(from, o); if (to === 0) x.hear(from, o); else lines.get(to)?.send({ ...o, from }); };
  const x = shared(g, { save, changed: on, host: () => selfId(g), post });
  const talk = keeper(g, { name: () => name, save, send: (who, o) => lines.get(who)?.send(o), heard: l => on('chat', l) });
  law.answer(0, x.deal.pending(selfId(g)));
  peer.on('connection', conn => {
    let who = 0; const slow = setTimeout(() => { if (!who) conn.close(); }, WAIT);
    const line = wire(conn, o => {
      if (!who) {
        if (o.k !== 'hello' || typeof o.pid !== 'string') return; clearTimeout(slow); const no = why => { line.send({ k: 'no', why }); setTimeout(() => line.end('no'), 500); }; if (o.v !== COOP.v) return no('version');
        for (const [w, l] of lines) if (l.pid === o.pid) l.end('again'); // the same player coming back
        who = H.join(m => line.send(m), words(o.name) || 'Player'); if (!who) return no('full'); line.pid = o.pid; lines.set(who, line);
        line.send({ k: 'welcome', who, pid: selfId(g) }); line.send({ k: 'card', who: 0, name, card: x.card(true) }); for (const m of x.team.values()) line.send({ k: 'card', who: m.who, name: m.name, card: card(m.g) });
        talk.joined(who, o.pid.slice(0, 40)); if (Array.isArray(o.held)) law.answer(who, o.held.filter(h => h?.[1] === selfId(g)).map(h => h[0])); return;
      }
      if (o.k === 'card') { x.meet(who, o); H.rename(who, words(o.name) || 'Player'); for (const [w, l] of lines) if (w !== who) l.send({ k: 'card', who, name: words(o.name), card: o.card }); }
      else if (o.k === 'say') talk.hear(who, x.team.get(who)?.name, o); else if (o.k === 'held') law.held(who, o); else if (o.k === 'drop') law.drop(who, o); else if (TRADE.includes(o.k)) post(o.to, o, who); else H.hear(who, o);
    }, () => { clearTimeout(slow); if (!who) return; lines.delete(who); talk.left(who); H.leave(who); law.left(who); x.leave(who); });
  });
  // Another name during the room: the next card carries it to everyone.
  const rename = v => { v = words(v); if (!v || v === name) return; name = v; H.rename(0, v); for (const l of lines.values()) l.send({ k: 'card', who: 0, name, card: x.card(true) }); };
  return { ...common(x, 0), rename, host: true, code, chat: talk, get hostId() { return selfId(g); }, get players() { return H.players; }, step() { H.step(); x.showing(); const c = x.card(); if (c) for (const l of lines.values()) l.send({ k: 'card', who: 0, name, card: c }); },
    leave() { if (over) return; over = true; x.deal.close(); for (const l of lines.values()) l.send({ k: 'bye' }); H.stop(); const all = [...lines.values()]; setTimeout(() => { all.forEach(l => l.end('bye')); peer.destroy(); }, 400); } };
}
export async function joinRoom(g, code, { name = 'Player', save, on = () => {} } = {}) {
  await library(); if (!window.RTCPeerConnection) throw fail('old'); code = readCode(code); if (code.length < 6) throw fail('code'); name = words(name) || 'Player';
  let line = null, you = 0, hostId = '', over = false, V = null; const send = o => line?.send(o), post = (to, o) => send({ ...o, to }), x = shared(g, { save, changed: on, host: () => hostId, post }), talk = reader(g, { send, heard: l => on('chat', l) });
  async function connect() {
    const peer = new window.Peer(options());
    try {
      await new Promise((ok, no) => {
        let found = false; const t = setTimeout(() => no(fail(found ? 'direct' : 'service')), WAIT);
        peer.on('error', e => { clearTimeout(t); no(fail(e.type === 'peer-unavailable' ? 'code' : e.type === 'browser-incompatible' ? 'old' : e.type === 'webrtc' ? 'direct' : 'service')); });
        peer.on('open', () => { found = true; const conn = peer.connect(PREFIX + code, { reliable: true, serialization: 'raw' });
          conn.on('open', () => { let in1 = false; const l = wire(conn, o => {
            if (o.k === 'no') { clearTimeout(t); return no(fail(WHY[o.why] ? o.why : 'closed')); }
            if (o.k === 'welcome') { clearTimeout(t); in1 = true; you = o.who; hostId = String(o.pid); line = l; l.peer = peer; V ||= visiting(g, m => send(m)); send({ k: 'card', name, card: x.card(true) }); return ok(); }
            if (!in1) return; if (o.k === 'bye') { over = true; stop(); return on('lost', 'closed'); }
            if (o.k === 'chat') talk.hear(o); else if (o.k === 'card') { if (o.who !== you) x.meet(o.who, o); } else if (o.k === 'settle') x.deal.settle(String(o.id), !!o.done); else if (TRADE.includes(o.k)) x.hear(o.from, o);
            else { V.hear(o); if (o.k === 'left') x.leave(o.who); }
          }, () => { peer.destroy(); if (in1 && !over) again(); else no(fail('direct')); });
          l.send({ k: 'hello', v: COOP.v, name, pid: selfId(g), held: Object.entries(g.held || {}).map(([id, h]) => [id, h.host]) }); }); });
      });
    } catch (e) { peer.destroy(); throw e; }
  }
  // A dropped line is tried again before the player goes back to their own game.
  async function again() { line = null; on('wait'); for (const m of [...x.team.values()]) { x.team.delete(m.who); x.deal.gone(m.who); x.lost.gone(m.who); x.asks.gone(m.who); } g.with = []; for (let i = 0; i < 3 && !over; i++) { try { await connect(); on('back'); return; } catch (e) { if (e.why === 'full' || e.why === 'version') break; await new Promise(ok => setTimeout(ok, 1500 * (i + 1))); } } if (!over) { over = true; stop(); on('lost', 'lost'); } }
  function stop() { V?.stop(); const l = line; line = null; if (l) setTimeout(() => l.end('bye'), 300); }
  await connect();
  const rename = v => { v = words(v); if (!v || v === name) return; name = v; send({ k: 'card', name, card: x.card(true) }); };
  return { ...common(x, 0), rename, get you() { return you; }, host: false, code, chat: talk, get hostId() { return hostId; }, get players() { return x.team.size + 1; }, step() { V.step(); if (line) x.showing(); const c = x.card(); if (c && line) send({ k: 'card', name, card: c }); }, leave() { if (over) return; x.deal.close(); over = true; stop(); } };
}
