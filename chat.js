// Text messages in a room. The host keeps the last ones in its save, so a player who comes back sees what was written meanwhile. No screen code.
import { selfId, words } from './trade.js';

const KEEP = 100, LONG = 300, GAP = 600, BURST = 6, SPAN = 12000;
export const chatText = t => String(t ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g, ' ').trim().slice(0, LONG);
// Nobody can write faster than people do. One per writer.
function pace() { let l = []; return () => { const now = Date.now(); l = l.filter(t => now - t < SPAN); if (l.length >= BURST || now - (l.at(-1) || 0) < GAP) return false; l.push(now); return true; }; }
const line = m => m && Number.isInteger(m.n) && m.n > 0 && typeof m.pid === 'string' && chatText(m.text) ? { n: m.n, pid: m.pid.slice(0, 40), name: words(m.name) || 'Player', text: chatText(m.text), at: Number.isFinite(m.at) ? m.at : 0 } : null;

// The host's side. g.chat: { n, log, from }: the last number, the messages, and from which one on each player may read, by their id.
export function keeper(g, { name, send, save, heard }) {
  const c = g.chat ||= { n: 0, log: [], from: {} }, paces = new Map(); let here = new Map(); // player number -> id
  function add(pid, by, text) {
    text = chatText(text); if (!text) return false; if (!paces.has(pid)) paces.set(pid, pace()); if (!paces.get(pid)()) return false;
    const m = { n: ++c.n, pid, name: words(by) || 'Player', text, at: Date.now() }; c.log.push(m); if (c.log.length > KEEP) c.log.splice(0, c.log.length - KEEP);
    for (const who of here.keys()) send(who, { k: 'chat', list: [m] }); save?.(); heard([m]); return true;
  }
  return {
    get log() { return c.log; }, say: text => add(selfId(g), name(), text), hear: (who, by, o) => { if (here.has(who)) add(here.get(who), by, o.text); },
    // Somebody new reads from now on, somebody who was here before also what was written meanwhile.
    joined(who, pid) { here.set(who, pid); const from = Object.prototype.hasOwnProperty.call(c.from, pid) ? c.from[pid] : c.from[pid] = c.n; const ids = Object.keys(c.from); if (ids.length > 50) delete c.from[ids[0]]; send(who, { k: 'chat', list: c.log.filter(m => m.n > from) }); save?.(); },
    left(who) { here.delete(who); },
  };
}
// A guest's side: only what the host sent.
export function reader(g, { send, heard }) {
  const log = [], ok = pace();
  return { get log() { return log; }, say(text) { text = chatText(text); if (!text || !ok()) return false; send({ k: 'say', text }); return true; },
    hear(o) { const list = (Array.isArray(o.list) ? o.list.slice(-KEEP) : []).map(line).filter(m => m && !log.some(x => x.n === m.n)); if (!list.length) return; log.push(...list); log.sort((a, b) => a.n - b.n); if (log.length > KEEP) log.splice(0, log.length - KEEP); heard(list); } };
}
