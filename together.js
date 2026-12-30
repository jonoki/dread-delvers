// Playing together: the room page, teammates on the fight screen, trading, items that suit a teammate, routes and lost loot.
// ui.js hands over what it has (`u`), and a link does the talking. pretend.js is a link without a network, for trying the screens.
// What a link keeps in the room, and what it must be able to do, is listed in README.md.
import { glint } from './glint.js';
import * as S from './sim.js';
import * as G from './gear.js';
import { ownLost } from './link.js';
import { kindOf } from './stones.js';
import { SKILLS, slotOf, RARITY, ZONES, HERO_TEXT, COOP, LOST, unnamed, ELEMENTS } from './content.js';

export const NPC = 'Maud the Gleaner', LETTERS = 'ABCDEFGHJKMNPQRTUVWXY346789', MOST = 12; // code letters that cannot be mistaken for each other, and items on one side of a trade
export const WHY = { none: 'No room has that code. Check it with your friend.', full: 'That room already has four players.', version: 'Your friend plays another version of the game. Reload the page on both sides.', closed: 'The host has closed this room.', reach: 'Your browsers could not reach each other. Try another network, or let your friend open the room.' };
const WAYS = { damage: 'damage', survive: 'toughness', even: 'balanced' };

export function together(u) {
  const { esc, icon, chip, html, set, nicheOf, pic, toast } = u;
  let mark = 0, markSays = '', draft = '', touched = Date.now(), gone = false, since = 0; const muted = new Set(); // the chat: where the unread part starts, what is being written, and names that are muted
  let room = null, link = null, name = '', code = '', why = '', trade = '', look = 0, only = '', lit = '', rev = 0; const worth = new Map();
  const others = () => room?.people || [], person = who => others().find(p => p.who === who), nameOf = who => esc(person(who)?.name || 'A teammate');
  const colour = who => ['#f08bb4', '#b9d96a', '#9fc4ff'][Math.max(0, others().findIndex(p => p.who === who)) % 3];
  const badge = (who, more = '') => `<i class="who" style="--p:${colour(who)}">${esc([...(person(who)?.name || '?')][0].toUpperCase())}${more}</i>`;
  const clock = s => `${Math.floor(s / 60)}:${String(Math.max(0, Math.ceil(s % 60))).padStart(2, '0')}`, secs = at => Math.max(0, (at - Date.now()) / 1000);
  const goalOf = p => `${G.DRESS[p.goal.how][0]}${p.goal.how === 'survive' ? '' : `, ${p.goal.skill === 'basic' ? 'plain attack' : SKILLS[p.goal.skill]?.name || 'plain attack'}`}`;
  const lost = () => room ? room.lost : ownLost(u.g);

  // How much better an item is for a teammate, by what that teammate optimizes for. 0 when it is no upgrade.
  function gain(p, it) {
    if (!it || it.hid || !p.hero) return 0; const key = `${p.who}|${p.rev}|${it.id}`; if (worth.has(key)) return worth.get(key); if (worth.size > 2000) worth.clear();
    const f = { hero: p.hero, zone: u.g.zone, wait: {}, bag: [], stash: [] }; let n = 0;
    try { if (!G.blocked(f, it)) { const x = G.about(f, it), el = p.goal.skill, [k, other] = { damage: ['dps', 'tough'], survive: ['tough', 'dps'], even: ['both', 'tough'] }[p.goal.how]; n = Math.round(x.change(k, el)); if (n < 1 || x.change(other, el) < -40) n = 0; } } catch { n = 0; } // an item or hero from another version
    worth.set(key, n); return n;
  }
  // The same for the hero in play, by the same choice of what counts.
  const self = it => gain({ who: 0, rev: JSON.stringify([u.g.hero.cls, u.g.hero.lvl, u.g.hero.skills, u.g.hero.attr, u.mine.goal, Object.values(u.g.hero.gear).map(i => i?.id)]), hero: u.g.hero, goal: u.mine.goal }, it);
  const suits = it => others().map(p => ({ p, n: gain(p, it) })).filter(x => x.n > 0).sort((a, b) => b.n - a.n);
  const marks = it => { const l = suits(it); return l.length ? `<span class="fits">${l.map(x => badge(x.p.who)).join('')}</span>` : ''; };
  // What a teammate would do with an item: { n, why }, or null. Their goal comes first, then what their loot filter asks for or always keeps.
  // "Keep while best for a goal" alone doesn't count, because it says nothing about the item.
  const asks = new Map();
  function use1(p, it) {
    const n = gain(p, it); if (n) return { n, why: `+${n}% ${WAYS[p.goal.how]}` }; const key = `${p.who}|${p.rev}|${it.id}`; if (asks.has(key)) return asks.get(key); if (asks.size > 2000) asks.clear();
    const was = G.COPIES.of, own = [...Object.values(p.hero.gear || {}), ...(p.bag || [])].filter(Boolean), f = { hero: p.hero, zone: u.g.zone, wait: {}, bag: [], stash: [] }; let out = null;
    try { G.COPIES.of = x => G.among(own, x); if ((it.rar === 3 || !G.blocked(f, it)) && ['ask', 'always', 'hold'].includes(G.verdict('loot', p.loot || [], { ...G.about(f, it), helps: () => false })?.a)) out = { n: 0, why: 'their loot filter wants it' }; } catch { out = null; } finally { G.COPIES.of = was; } // a filter from another version
    asks.set(key, out); return out;
  }
  // The teammate who gets an item nobody here needs: the one it helps most. `full`: they have no room right now.
  const full = new Map(), noRoom = p => (full.get(p.who) || 0) > Date.now() || !!p.bag && p.bag.length >= S.bagSize({ hero: p.hero });
  function taker(it) {
    if (!giving()) return null; const l = able1().filter(p => p.bag && !it.no?.includes(p.name) && !p.bag.some(i => i.mark && i.mark === it.mark)).map(p => ({ p, use: use1(p, it) })).filter(x => x.use).sort((a, b) => b.use.n - a.use.n), x = l.find(x => !noRoom(x.p)) || l[0];
    return x ? { who: x.p.who, name: x.p.name, why: x.use.why, full: noRoom(x.p) } : null;
  }
  // Whether this player has a use for what a teammate's game sends by itself. The last word is here, not with the sender.
  const useful = it => self(it) > 0 ? `+${self(it)}% ${WAYS[u.mine.goal.how]}` : ['ask', 'always', 'hold'].includes(u.call(it)) ? 'your loot filter wants it' : '';
  const told = new Map(); // why an item was sent, until it has arrived
  const notice = (...a) => { toast(...a); document.getElementById('toasts').lastChild?.classList.add('vital'); };
  const giving = () => !!link?.give && room?.state === 'open', able1 = () => others().filter(p => !p.gone), mineAt = id => [...u.g.bag, ...u.g.stash.flatMap(t => t.items), ...Object.values(u.g.hero.gear)].find(i => i?.id === id);
  // One teammate: the button names them. More: it opens a list. The badges say whose build the item would improve.
  const giveBtn = it => { const l = able1(); return !giving() || !l.length || it.hid ? '' : l.length === 1 ? `<button class="btn" data-do="give" data-v="${l[0].who},${it.id}">Give to ${esc(l[0].name)}${gain(l[0], it) ? ` <span class="up">+${gain(l[0], it)}%</span>` : ''}</button>` : `<button class="btn" data-do="giveto" data-v="${it.id}">Give to… ${suits(it).filter(x => !x.p.gone).map(x => badge(x.p.who)).join('')}</button>`; };
  function giveBox(it) {
    const f = p => ({ hero: p.hero, zone: u.g.zone, wait: {}, bag: [], stash: [] }), row = p => { const n = gain(p, it), no = G.blocked(f(p), it); return `<div class="suit">${badge(p.who)}<span><strong>${esc(p.name)}</strong> <span class="soft">level ${p.lvl} ${HERO_TEXT[p.cls].name}</span><br>${n ? `<span class="up">+${n}%</span> <span class="soft">${WAYS[p.goal.how]}</span>` : `<span class="soft">${no || 'No better than what they wear'}</span>`}</span><button class="btn ${n ? 'go' : ''}" data-do="give" data-v="${p.who},${it.id}" ${p.gone ? 'disabled' : ''}>${p.gone ? 'Away' : 'Give'}</button></div>`; };
    u.ask('Give to a teammate', `<p class="r${it.word ? 'w' : it.rar}"><strong>${esc(it.name)}</strong></p>${[...others()].sort((a, b) => gain(b, it) - gain(a, it)).map(row).join('')}<p class="soft small">It goes straight to their bag. You get nothing back.</p>`, { stop: false });
  }
  // What was set aside while a room broke off. The host of that room knows whether it arrived, so it waits for them.
  function waiting() { const l = Object.values(u.g.held || {}).filter(h => h.items.length && (!room || room.state !== 'open')); return l.length ? `<div class="note"><strong>Set aside safely</strong>${l.map(h => `<p class="soft">${h.items.map(i => esc(i.name)).join(', ')} for ${esc(h.name || 'a teammate')}. ${h.host === u.g.pid ? 'Open a room again to settle it.' : 'Join the same host again to settle it.'}</p>`).join('')}</div>` : ''; }
  const says = (it, offer) => suits(it).map(({ p, n }) => `<div class="suit">${badge(p.who)}<span><strong>Better for ${esc(p.name)}</strong><br><span class="up">+${n}%</span> <span class="soft">${WAYS[p.goal.how]}</span></span>${offer ? `<div class="duo">${giving() ? `<button class="btn go" data-do="give" data-v="${p.who},${it.id}" ${p.gone ? 'disabled' : ''}>Give</button>` : ''}${offer === 'give' ? '' : `<button class="btn" data-do="offer" data-v="${p.who},${it.id}" ${it.lock ? 'disabled' : ''}>${it.lock ? 'Locked' : 'Trade'}</button>`}</div>` : ''}</div>`).join('');
  // Small gains stay quiet: the mark on the item is enough.
  function found(it) { const [x] = suits(it); if (x?.n >= 5) toast(`${badge(x.p.who)} <span class="r${it.word ? 'w' : it.rar}">${esc(it.name)}</span> is ${x.n}% better for ${esc(x.p.name)}`, 'tap', 'offer', `${x.p.who},${it.id}`); }

  // ---------- the room page ----------
  function page() {
    const m = u.mine, note = link?.preview ? '<p class="note">This is a preview with pretend teammates and a level 12 practice hero. Your own hero waits.</p>' : '';
    if (!room) return `${waiting()}<p class="soft">Up to ${COOP.most} heroes share one fight. Everyone keeps their own loot, and enemies grow tougher with each player.</p>
      <h3><label for="pname">Your name</label></h3><input class="field" id="pname" maxlength="16" autocomplete="nickname" placeholder="What friends see" required value="${esc(name)}">
      <h3>Open a room</h3><p class="soft">You get a code to send to friends. Your route and difficulty count for everyone.</p><div class="btns"><button class="btn go" data-do="roomopen">Open a room</button></div>
      <h3><label for="pcode">Join a friend</label></h3><div class="joinrow"><input class="field code" id="pcode" maxlength="7" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="CODE" value="${esc(code)}"><button class="btn" data-do="roomjoin">Join</button></div>${why ? `<p class="down" role="alert" style="margin-top:8px">${why}</p>` : ''}`;
    if (room.state === 'opening' || room.state === 'joining') return `${note}<h3>${room.state === 'opening' ? 'Opening a room' : `Joining ${esc(room.code)}`}</h3><div class="bar life busybar"><i></i></div><div class="btns"><button class="btn" data-do="roomleave">Cancel</button></div>`;
    const free = COOP.most - 1 - others().length, own = u.g.hero;
    return `${note}${room.state === 'lost' ? `<div class="alarm"><strong>Connection lost</strong><p>Trying again, ${room.tries} of 5. Your hero fights on alone, and anything you offered in a trade is set aside safely.</p></div>` : ''}
      ${room.trade && !trade ? `<div class="note suit">${badge(room.trade.who)}<strong>${nameOf(room.trade.who)} wants to trade</strong><button class="btn go" data-do="trade" data-v="${room.trade.who}">Open</button></div>` : ''}<div class="codebox"><div><span class="soft">Room code</span><b aria-label="${[...room.code].join(' ')}">${esc(room.code)}</b></div><button class="btn go" data-do="codecopy">Copy</button></div>
      ${asksNow().length ? `<h3>They ask for</h3>${asksNow().map(a => `<div class="suit"><span class="niche r${a.it.word ? 'w' : a.it.rar}">${pic(a.it)}</span>${askSays(a)}</div>`).join('')}` : ''}${u.setsGot()}${link.write ? `<div class="btns"><button class="btn" data-tab="chat">Open the chat${unread() ? `, ${unread()} new` : ''}</button></div>` : ''}
      <h3>Players</h3><ul class="team"><li><span class="niche">${icon(u.FACE[own.cls])}</span><div><strong>${esc(name || 'No name yet')}</strong> <span class="soft">you${room.host === 'me' ? ', host' : ''}</span><br><span class="soft">Level ${own.lvl} ${HERO_TEXT[own.cls].name}</span></div>${link.rename ? '<button class="btn" data-do="rename">Change name</button>' : ''}</li>
      ${others().map(p => `<li><span class="niche" style="--c:${colour(p.who)}">${icon(u.FACE[p.cls])}</span><div>${badge(p.who)} <strong>${esc(p.name)}</strong>${room.host === p.who ? ' <span class="soft">host</span>' : ''}<br><span class="soft">Level ${p.lvl} ${HERO_TEXT[p.cls].name}${p.gone ? ', <span class="down">reconnecting</span>' : p.dead ? ', <span class="down">fallen</span>' : p.town ? ', in town' : ''}<br>Wants ${goalOf(p)}</span></div><div class="duo"><button class="btn" data-do="mate" data-v="${p.who}">Look</button><button class="btn" data-do="trade" data-v="${p.who}" ${p.gone || room.state !== 'open' ? 'disabled' : ''}>Trade</button></div></li>`).join('')}
      ${free > 0 ? `<li class="free"><span class="niche empty">${icon('hero')}</span><span class="soft">${free} free place${free > 1 ? 's' : ''}. Send the code to a friend.</span></li>` : ''}</ul>
      <section class="opt"><h4>What should teammates look for?</h4><p class="soft small">They see a mark on items that help you with this.</p><div class="chips">${Object.entries(G.FIGHTS).map(([k, [n]]) => chip('wish', k, m.goal.how === k, n)).join('')}</div>${m.goal.how === 'survive' ? '' : `<div class="seek"><label for="goalskill">Skill</label><select id="goalskill">${u.aims()}</select></div>`}</section>
      ${u.shareBox()}${paceBox()}<h3>Coming back from town</h3>${back()}
      <div class="btns"><button class="btn" data-do="roomleave">${room.host === 'me' ? 'Close the room' : 'Leave the room'}</button></div>${link.preview ? `<h3>Preview</h3><p class="soft">Try the moments that only happen with real players.</p><div class="chips">${Object.entries(link.moments).map(([k, n]) => `<button data-do="moment" data-v="${k}">${n}</button>`).join('')}</div>` : ''}`;
  }
  const back = () => { const m = u.mine; return `<div class="chips">${chip('back2', 'mates', m.back === 'mates', 'Beside teammates')}${chip('back2', 'portal', m.back === 'portal', 'Through my portal')}</div><p class="soft small">${m.back === 'mates' ? 'You arrive at a safe spot near the others.' : 'You arrive where you opened your portal, even if the others moved on.'}</p>`; };

  // ---------- asking for an item in a teammate's bag ----------
  const hush = who => muted.has(person(who)?.name), asksNow = () => (room?.asks || []).map(a => ({ who: a.who, it: u.g.bag.find(i => i.id === a.id) })).filter(a => a.it && person(a.who) && !hush(a.who));
  const askSays = a => `<span><strong>${nameOf(a.who)} asks for this</strong><br><span class="r${a.it.word ? 'w' : a.it.rar}">${esc(a.it.name)}</span></span><div class="duo">${giving() ? `<button class="btn go" data-do="give" data-v="${a.who},${a.it.id}">Give</button>` : ''}<button class="btn ${giving() ? '' : 'go'}" data-do="offer" data-v="${a.who},${a.it.id}" ${a.it.lock ? 'disabled' : ''}>${a.it.lock ? 'Locked' : 'Trade'}</button><button class="btn" data-do="unask" data-v="${a.who},${a.it.id}">No thanks</button></div>`;
  const askRow = it => asksNow().filter(a => a.it === it).map(a => `<div class="suit asks">${badge(a.who)}${askSays(a)}</div>`).join('');
  const askFlag = it => { const a = asksNow().find(a => a.it === it); return a ? `<span class="flag fit" style="--p:${colour(a.who)}">Asked</span>` : ''; };
  // The button under an item of a teammate.
  function askFor(p, it) {
    if (!link?.ping || it.hid) return ''; const sent = p.asked?.[it.id];
    return `<button class="btn go" data-do="askfor" data-v="${it.id}" ${sent || it.lock || p.gone ? 'disabled' : ''}>${it.lock ? `${esc(p.name)} keeps this` : sent === 'no' ? `${esc(p.name)} said no` : sent ? `${esc(p.name)} knows you want it` : 'Ask for it'}</button>`;
  }

  // ---------- chat ----------
  // The room keeps the messages and knows which are new to this player.
  const lines = () => (room?.chat || []).filter(m => m.me || !muted.has(m.name)), unread = () => lines().filter(m => m.new && !m.me).length, byName = n => others().find(p => p.name === n);
  const day = at => new Date(at).toDateString(), hour = at => new Date(at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }), when = at => day(at) === day(Date.now()) ? hour(at) : `${new Date(at).toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${hour(at)}`;
  function openChat() { const l = lines().find(m => m.new && !m.me); mark = l?.n || 0; markSays = gone ? 'While you were away' : 'New'; gone = false; draft = ''; }
  const talk = () => { let before = ''; return lines().map(m => { const who = m.me ? 'me' : m.name, top = m.n === mark ? `<li class="mark"><span>${markSays}</span></li>` : '', same = before === who && !top, p = byName(m.name); before = who; return `${top}<li class="${m.me ? 'own' : ''} ${same ? 'same' : ''}">${same ? '' : `<p class="by">${m.me ? 'You' : `${p ? badge(p.who) : ''} <strong>${esc(m.name)}</strong>`} <span class="soft">${when(m.at)}</span></p>`}<p class="said">${esc(m.text)}</p></li>`; }).join('') || '<li class="soft">No messages yet.</li>'; };
  const chatPage = () => !room ? '<p class="soft">Chat works while you play together.</p><div class="btns"><button class="btn" data-tab="party">Play together</button></div>' : `<ol id="lines" class="lines" aria-live="polite">${talk()}</ol>${muted.size ? `<p class="soft small">${[...muted].map(esc).join(' and ')} muted. Tap a teammate to change that.</p>` : ''}`;
  const chatFoot = () => room ? `<div class="joinrow"><input class="field" id="say" maxlength="300" autocomplete="off" enterkeyhint="send" aria-label="Message" placeholder="Write to the group" value="${esc(draft)}"><button class="btn go" data-do="say" ${room.state === 'open' ? '' : 'disabled'}>Send</button></div>` : '';
  const low = () => { const b = document.getElementById('body'); if (b) b.scrollTop = b.scrollHeight; };
  function chatNow() { // new messages are added without a repaint, which would close the keyboard
    const n = document.getElementById('lines'); if (!n || u.tab !== 'chat') return; const b = document.getElementById('body'), end = b.scrollHeight - b.scrollTop - b.clientHeight < 60, t = talk(); if (!document.hidden && unread()) link.read?.(); if (n.now === t) return; const first = !n.now; n.now = t; n.innerHTML = t;
    if (first) { const m = n.querySelector('.mark'); if (m) m.scrollIntoView({ block: 'start' }); else low(); } else if (end) low();
  }
  function say() { const n = document.getElementById('say'), t = n?.value.trim(); if (!t || room?.state !== 'open') return; if (link.write(t) === false) return toast('Wait a moment before the next message'); n.value = draft = ''; mark = 0; n.focus(); setTimeout(() => { chatNow(); low(); }, 60); }

  // ---------- the speed of the room ----------
  // room.pace: { want, now, why, who }. The host picks `want`. The room slows down to `now` while somebody plays by hand or has a slow connection.
  const slowed = () => { const p = room.pace; if (p.now >= p.want) return ''; const me = p.who === 'me', n = nameOf(p.who); return p.why === 'hand' ? (me ? 'you play by hand' : `${n} plays by hand`) : p.why === 'slow' ? (me ? 'your connection is slow' : `slow connection to ${n}`) : 'waiting for the others'; };
  const paceSays = () => { const p = room.pace, why = slowed(); return why ? `Now ${p.now}×, because ${why.replace(/^slow connection to (.*)$/, 'the connection to $1 is slow')}. It goes back to ${p.want}× by itself.` : p.want > 1 ? `Everyone plays at ${p.want}×. It drops to 1× while somebody plays by hand.` : 'Everyone plays at normal speed.'; };
  const paceBox = () => !room.pace ? '' : `<section class="opt"><h4>Game speed</h4>${room.host === 'me' ? `<div class="chips">${(link.paces || [1, 2]).map(n => chip('pace', n, room.pace.want === n, `${n}×`)).join('')}</div>` : `<p><strong>${room.pace.want}×</strong> <span class="soft">chosen by ${nameOf(room.host)}, the host</span></p>`}<p class="${slowed() ? 'warn' : 'soft'} small" aria-live="polite">${paceSays()}</p></section>`;

  // ---------- the fight screen ----------
  function hud() {
    const pace = document.getElementById('pace'), quick = room?.pace?.want > 1 && room.state === 'open'; if (pace) { pace.hidden = !quick; if (quick) { const why = slowed(); html(pace, `<b>${room.pace.now}×</b>${why ? ` ${why}` : ' speed'}`); pace.classList.toggle('held', !!why); } }
    const c = document.getElementById('chat'); if (c) { c.hidden = !room || !link.write; const n = c.hidden ? 0 : unread(); c.classList.toggle('has', n > 0); set(c.lastChild, n ? String(Math.min(99, n)) : ''); c.setAttribute('aria-label', n ? `Chat, ${n} new` : 'Chat'); } chatNow();
    const n = document.getElementById('mates'), next = document.getElementById('next'), b = document.getElementById('party'); b.classList.toggle('on', !!room); b.classList.toggle('call', !!room?.trade && !trade || asksNow().length > 0); n.hidden = !others().length; next.hidden = !room?.next;
    if (!n.hidden) {
      html(n, others().map(p => `<button data-do="mate" data-v="${p.who}" style="--p:${colour(p.who)}" aria-label="${esc(p.name)}, level ${p.lvl}">${badge(p.who)}<span><b>${esc(p.name)}</b><small>${p.lvl}</small></span><div class="bar life"><i></i><em></em></div></button>`).join(''));
      others().forEach((p, i) => { const [bar] = n.children[i].getElementsByClassName('bar'); bar.style.setProperty('--w', p.town || p.gone || p.dead ? 0 : Math.max(0, Math.min(1, p.hp / p.max)).toFixed(3)); set(bar.lastChild, p.gone ? 'Reconnecting' : p.dead ? 'Fallen' : p.town ? 'In town' : ''); n.children[i].classList.toggle('low', !p.town && !p.gone && p.hp / p.max < .35); });
    }
    if (room?.next) html(next, `<div><strong>Moving on in ${Math.ceil(secs(room.next.at))}</strong><span>${ZONES[room.next.zone].name}${u.inTown() ? '. You go along from town' : ', all together'}</span></div>${room.host === 'me' ? '<button class="btn go" data-do="gonow">Go now</button>' : ''}`);
    if (room?.trade && !trade && !room.trade.told) { room.trade.told = true; toast(`${badge(room.trade.who)} ${nameOf(room.trade.who)} wants to trade`, 'tap', 'trade', room.trade.who); }
    if (trade && lit !== sign()) table();
  }

  // ---------- trading ----------
  // Both sides must agree to the same offers. Any change takes back both answers, and a changed offer cannot be accepted for two seconds.
  const sign = () => { const t = room?.trade; return t ? [rev, t.state, look, only, secs(t.changed + 2000) > 0, room.state, u.g.bag.length].join() : 'none'; };
  const total = l => l.length ? `${l.length} item${l.length > 1 ? 's' : ''}` : '';
  function table() {
    const t = room?.trade, g = u.g; lit = sign(); if (!t) { trade = ''; u.close(); return; }
    const p = person(t.who), who = nameOf(t.who), typing = document.activeElement?.id === 'tgold' ? document.activeElement.value : null, top = u.box.querySelector('.in')?.scrollTop || 0, on = document.activeElement?.dataset || {};
    if (t.state === 'finishing') { u.ask('Trading', `<p>Both agreed. The items change hands now.</p><div class="bar life busybar"><i></i></div>`, { stop: false, shut: false }); return; }
    if (t.state === 'lost') { u.ask('Trade on hold', `<p>The connection to ${who} dropped. ${t.mine.length || t.gold ? 'What you offered is set aside, so it cannot be lost or sold.' : 'You had not offered anything yet.'}</p><p class="soft" style="margin-top:8px">The trade goes on when ${who} is back. Cancel to take everything back now.</p><div class="btns"><button class="btn" data-do="tcancel">Cancel the trade</button></div>`, { stop: false, shut: false }); return; }
    const wait = secs(t.changed + 2000) > 0, room4 = g.bag.length - t.mine.length + t.theirs.length <= S.bagSize(u.g), empty = !t.mine.length && !t.gold && !t.theirs.length && !t.theirGold, sel = [...t.mine, ...t.theirs].find(i => i.id === look), ours = t.mine.includes(sel);
    const fitFlag = it => { const n = gain(p, it); return n ? `<span class="flag fit" style="--p:${colour(p.who)}">+${n}%</span>` : ''; };
    const tile = (it, d) => nicheOf(it, `data-do="${d}" data-v="${it.id}"`, look === it.id, t.fresh === it.id ? '<span class="flag">New</span>' : t.mine.includes(it) ? fitFlag(it) : '');
    const side = (title, list, yes, gold, own) => `<section class="side ${yes ? 'yes' : ''}"><div class="head"><h3>${title}</h3><span class="${yes ? 'up' : 'soft'}">${yes ? 'Agreed' : 'Not agreed yet'}</span></div><div class="grid">${list.map(i => tile(i, 'tlook')).join('')}${list.length ? '' : `<p class="soft none">${own ? 'Tap items in your bag below.' : 'Nothing yet.'}</p>`}</div>${own ? `<label class="gold">${icon('gold')}<span>Gold</span><input class="field" id="tgold" type="number" inputmode="numeric" min="0" max="${g.gold}" value="${typing ?? t.gold}"><span class="soft">of ${g.gold}</span></label>` : `<p class="gold">${icon('gold')}<span>${gold ? `<strong>${gold}</strong> gold` : 'No gold'}</span></p>`}</section>`;
    const fit = g.bag.filter(i => !i.hid && !t.mine.includes(i)), list = (only ? fit.filter(i => gain(p, i)) : fit).sort((a, b) => gain(p, b) - gain(p, a) || b.rar - a.rar), kept = g.bag.filter(i => i.hid).length;
    const x = sel && !ours && !G.blocked(g, sel) ? G.about(g, sel) : null;
    u.ask(`Trade with ${who}`, `<div class="deal">${side('You give', t.mine, t.meYes, t.gold, true)}${side(`${who} gives`, t.theirs, t.theyYes, t.theirGold)}</div>
      ${sel ? `<div class="peek"><p class="name r${sel.word ? 'w' : sel.rar}">${esc(sel.name)}</p><p class="soft">${kindOf(sel)} ${slotOf(sel).toLowerCase()}, Lv ${sel.il}${sel.rar ? `, roll ${sel.gr}%` : ''}</p>${ours ? says(sel) : G.blocked(g, sel) ? `<p class="down">${G.blocked(g, sel)}</p>` : `<div class="diff">${u.bar('Damage', Math.round(x.change('dps', u.bySkill)))}${u.bar('Toughness', Math.round(x.change('tough')))}</div>`}${u.traits(sel, ours ? null : g.hero.gear[x?.slot || sel.slot] || null)}${ours ? `<div class="btns"><button class="btn" data-do="tdrop" data-v="${sel.id}">Take it back</button></div>` : ''}</div>` : ''}
      <h3>Your bag</h3><div class="chips">${chip('tonly', '', !only, 'All')}${chip('tonly', 'fit', !!only, `Better for ${who}`)}</div><div class="grid">${list.map(i => nicheOf(i, `data-do="tadd" data-v="${i.id}" ${t.mine.length >= MOST || i.lock ? 'disabled' : ''}`, false, i.lock ? '<span class="flag kept">Locked</span>' : askFlag(i) || fitFlag(i))).join('')}</div>${list.length ? '' : `<p class="soft">${only ? `Nothing in your bag is better for ${who}.` : 'Your bag is empty.'}</p>`}${kept ? `<p class="soft small" style="margin-top:8px">${kept} unidentified item${kept > 1 ? 's' : ''} must be revealed before a trade.</p>` : ''}
      <div class="btns keep"><p class="${t.note ? 'warn' : 'soft'} small" aria-live="polite">${t.theyYes ? `<strong class="up">${who} agreed.</strong> ` : ''}${t.note || `${total(t.mine) || 'Nothing'}${t.gold ? ` and ${t.gold} gold` : ''} for ${total(t.theirs) || 'nothing'}${t.theirGold ? ` and ${t.theirGold} gold` : ''}`}</p><button class="btn go" data-do="tyes" ${empty || !room4 || (wait && !t.meYes) ? 'disabled' : ''}>${!room4 ? 'Your bag is full' : t.meYes ? 'Take back my yes' : wait ? 'Check the change' : 'Agree'}</button><button class="btn" data-do="tcancel">Cancel</button></div>`, { stop: false });
    u.box.querySelector('.in').scrollTop = top; if (typing !== null) u.box.querySelector('#tgold').focus(); else if (on.do) u.box.querySelector(`[data-do="${on.do}"]${on.v ? `[data-v="${on.v}"]` : ''}`)?.focus({ preventScroll: true });
  }

  // ---------- the route of the group ----------
  const hosting = () => room?.host === 'me', guest = () => !!room && !hosting();
  function routes() {
    if (!room) return ''; const l = others().filter(p => p.route?.length);
    if (guest()) return `<div class="lead"><p><strong>${nameOf(room.host)} hosts, so that route counts.</strong><br><span class="soft">The zones you switch on show up as your suggestion.</span></p></div>`;
    return `<div class="lead"><p><strong>You host, so your route counts for everyone.</strong></p>${l.map(p => `<div class="suit">${badge(p.who)}<span><strong>${esc(p.name)} suggests</strong><br><span class="soft">${p.route.map(z => ZONES[z].name).join(', ')}</span></span><button class="btn" data-do="useroute" data-v="${p.who}" ${p.route.some(z => z <= u.g.unlocked) ? '' : 'disabled'}>Use it</button></div>`).join('') || '<p class="soft">Nobody has suggested a route yet.</p>'}</div>`;
  }
  const onStop = z => { if (!room) return ''; const by = others().filter(p => p.route?.includes(z)), host = guest() && by.find(p => p.who === room.host); return by.length ? `<span class="picks">${host ? `<b>${esc(host.name)}'s route</b>` : ''}${by.filter(p => p !== host).map(p => badge(p.who)).join('')}</span>` : ''; };

  // ---------- loot left on the ground ----------
  const wanted = o => o.owner !== 'me' && ['keep', 'ask', 'always', 'hold'].includes(u.call(o.it)), forSale = () => lost().filter(o => o.until === undefined || secs(o.until) > 0);
  function gleaner() {
    const g = u.g, here = u.inTown(), every = forSale(), worth = o => o.it.hid ? 0 : u.gains(o.it).length, all = every.filter(o => u.whoFits(o.it)).sort((a, b) => !!worth(b) - !!worth(a)), mine = all.filter(o => o.owner === 'me'), rest = all.filter(o => o.owner !== 'me'), team = rest.filter(wanted), hid = rest.length - team.length;
    const row = o => { const { it } = o, own = o.owner === 'me', first = !own && secs(o.first) > 0, block = G.blocked(g, it), x = block ? null : G.about(g, it), d = x && [u.shift(x.change('dps', u.bySkill), '%', 'damage'), u.shift(x.change('tough'), '%', 'toughness')].filter(Boolean).join(' '), poor = g.gold < o.price, full = g.bag.length >= S.bagSize(u.g);
      return `<article class="left"><button class="look" data-do="leftlook" data-v="${o.id}" aria-expanded="${look === o.id}"><span class="niche r${it.word ? 'w' : it.rar}">${it.hid ? '<span class="mark">?</span>' + glint(it) + u.sockets(it) : pic(it)}${marks(it)}</span><span class="tell"><strong class="r${it.word ? 'w' : it.rar}">${it.hid ? unnamed(it) : esc(it.name)}</strong>${it.hid ? '' : `<span class="soft">Lv ${it.il}${it.rar ? `, roll ${it.gr}%` : ''}</span>`}${it.hid ? '' : block ? `<span class="down">${block}</span>` : `<span class="moves">${d || 'Same damage and toughness'}</span>`}${it.hid ? u.whoMark(it) : worth(o) ? `<span class="up">Upgrade for ${u.gains(it).join(', ')}</span>` : u.whoMark(it)}<span class="soft">${own ? o.zones ? `Gone after ${o.zones} more zone${o.zones > 1 ? 's' : ''}${o.open && room ? ', teammates can buy it too' : ''}` : `Gone in ${clock(secs(o.until))}` : `${badge(o.owner)} ${nameOf(o.owner)}'s drop${first ? `, first choice for ${clock(secs(o.first))}` : o.until === undefined ? '' : `, gone in ${clock(secs(o.until))}`}`}</span></span></button><div class="btns"><button class="btn ${first ? '' : 'go'}" data-do="regain" data-v="${o.id}" ${here && !poor && !full && !first ? '' : 'disabled'}>${first ? `${nameOf(o.owner)} chooses` : full ? 'Bag is full' : `Buy for ${o.price}`}</button>${own && room && !o.open ? `<button class="btn" data-do="pass" data-v="${o.id}">Pass to team</button>` : ''}</div>${look === o.id && !it.hid ? `<div class="peek">${u.own(it)}${u.traits(it, x ? g.hero.gear[x.slot] || null : null)}</div>` : ''}</article>`; };
    return `<p class="soft">${NPC} picks up what you leave on the ground and sells it back. Prices follow item level and rarity.</p>${hold()}${bulk()}${every.length ? u.whoBar(every.map(o => o.it)) : ''}
      <h3>Yours</h3>${mine.map(row).join('') || '<p class="soft">You left nothing behind.</p>'}
      ${room ? `<h3>From teammates</h3><p class="soft small">Only what your loot filter wants. It costs half as much again as the owner pays.</p>${team.map(row).join('')}${team.length ? '' : '<p class="soft" style="margin-top:6px">Nothing here matches your loot filter.</p>'}${hid ? `<p class="soft small" style="margin-top:8px">${hid} more ${hid > 1 ? 'do' : 'does'} not match your filter.</p>` : ''}` : ''}`;
  }
  // How full Maud is, and one tap for everything that would be worn: the best first, as far as gold and room go.
  const own = () => forSale().filter(o => o.owner === 'me'), held = () => own().length;
  function hold() { const n = held(), most = LOST.most, near = n >= most * .8; return `<div class="hold ${near ? 'near' : ''}"><span><strong>${n} of ${most}</strong> places used</span><i style="--w:${Math.min(1, n / most)}"></i>${near ? `<p class="down">${n >= most ? 'Maud is full. When you leave more behind, she lets the least useful items go.' : 'Maud is nearly full. Buy back what you want to keep.'}</p>` : ''}</div>`; }
  const upgrades = () => own().filter(o => !o.it.hid && !(secs(o.first) > 0) && u.gains(o.it).length).sort((a, b) => u.gains(b.it).length - u.gains(a.it).length || b.it.gr - a.it.gr);
  function able() { let gold = u.g.gold, room = S.bagSize(u.g) - u.g.bag.length; return upgrades().filter(o => o.price <= gold && room > 0 && (gold -= o.price, room--, true)); }
  function bulk() {
    const l = upgrades(), can = able(), sum = x => x.reduce((n, o) => n + o.price, 0); if (!l.length) return ''; const some = can.length && can.length < l.length;
    return `<div class="btns"><button class="btn go" data-do="regainall" ${u.inTown() && can.length ? '' : 'disabled'}>${some ? `Buy ${can.length} of ${l.length} upgrades for ${sum(can)} gold` : `Buy ${l.length > 1 ? `all ${l.length} upgrades` : 'the upgrade'} for ${sum(l)} gold`}</button>${can.length < l.length ? `<p class="soft small">${u.g.bag.length + l.length > S.bagSize(u.g) && sum(l) <= u.g.gold ? 'Your bag has no room for all of them.' : `You have ${u.g.gold.toLocaleString('en-US')} gold.`}</p>` : ''}</div>`;
  }
  const count = () => forSale().filter(o => o.owner === 'me' || wanted(o)).length;

  // ---------- what the page tells the rest ----------
  const changed = () => { rev++; u.paint(); };
  function use(l) { link = l; }
  const tell = { // what a link reports
    room(r) { room = r; muted.clear(); gone = false; mark = 0; since = Date.now(); u.open('party'); changed(); }, changed,
    left(text) { room = null; why = text || ''; if (trade) { trade = ''; u.close(); } if (text) toast(text); changed(); },
    joined: p => toast(`${badge(p.who)} ${esc(p.name)} joined`), gone: p => toast(`${esc(p.name)} left`), say: t => toast(esc(t)),
    traded(got, gave) { trade = ''; u.close(); toast(`Trade done. You got ${got || 'nothing'}`); changed(); },
    over(text) { if (trade) { trade = ''; u.close(); } toast(esc(text)); changed(); }, wants: o => wanted(o),
    lost(n, owner) { toast(owner === 'me' ? `${NPC} has ${n} item${n > 1 ? 's' : ''} you left behind` : `${badge(owner)} ${NPC} has something from ${nameOf(owner)} that your filter wants`, 'tap', 'toleft'); changed(); },
  };
  addEventListener('pointerdown', () => { touched = Date.now(); }, true); addEventListener('keydown', () => { touched = Date.now(); }, true);
  Object.assign(tell, {
    // What became of a gift, on both sides. These notices also show over an open menu on a phone.
    takes: (n, it) => u.takes() && !muted.has(n) && !!useful({ ...it, id: it.mark }),
    gift({ name: n, done, got, why, it, auto }) {
      if (it && !got && auto && !done) { if (why === 'full') full.set(byName(n)?.who, Date.now() + 30000); else if (why) it.no = [...new Set([...(it.no || []), n])]; told.delete(it.id); return changed(); } // it stays here, and nobody has to do anything
      if (it && done) { const use = auto ? got ? useful(it) : told.get(it.id) || '' : got ? 'a gift' : 'you gave it'; told.delete(it.id); u.logShared(it, got, n, use, auto); if (auto) { const p = byName(n), b = p ? badge(p.who) + ' ' : '', what = `<span class="r${it.word ? 'w' : it.rar}">${esc(it.name)}</span>`; if (got) { notice(`${b}${esc(n)} sent you ${what}${use ? `: ${use}` : ''}. <u>Look at it</u>`, 'tap', 'toask', it.id); u.bought(); } else toast(`${b}${esc(n)} gets your ${what}${use ? `: ${use}` : ''}. <u>See all</u>`, 'tap', 'toshared'); return changed(); } }
      if (!it) return changed(); const what = `<span class="r${it.word ? 'w' : it.rar}">${esc(it.name)}</span>`, p = byName(n), b = p ? badge(p.who) + ' ' : '';
      if (got) { if (!done) return; u.stay(it); notice(`${b}${esc(n)} gave you ${what}. <u>Look at it</u>`, 'tap', 'toask', it.id); u.bought(); }
      else notice(done ? `${b}${esc(n)} has your ${what}` : why === 'full' ? `${b}${esc(n)} has no room, so ${what} came back to you` : why ? `${what} could not be given, so you still have it` : `The connection broke off, so ${what} came back to you`); changed();
    },
    asked(who, id) { const it = u.g.bag.find(i => i.id === id); if (!it || hush(who)) return; toast(`${badge(who)} ${nameOf(who)} asks for your <span class="r${it.word ? 'w' : it.rar}">${esc(it.name)}</span>`, 'tap', 'toask', id); changed(); },
    ruleset(who, text) { if (hush(who)) return; const b = badge(who), n = person(who)?.name || 'A teammate'; u.gotSet(n, text).then(o => o && notice(`${b} ${esc(n)} sent you a ruleset: ${o.name}, ${o.kind}. <u>Look at it</u>`, 'tap', 'rslook', o.id)); },
    refused(who, id) { const it = person(who)?.bag?.find(i => i.id === id); toast(`${badge(who)} ${nameOf(who)} keeps ${it ? esc(it.name) : 'the item'}`); changed(); },
    heard(list) { const l = list.filter(m => !muted.has(m.name)), m = l.at(-1); if (!m) return; if (document.hidden || l.length > 1 || Date.now() - since < 8000 || Date.now() - touched > 60000) gone = true; if (u.tab !== 'chat') toast(l.length > 1 ? `${l.length} messages while you were away` : `${byName(m.name) ? badge(byName(m.name).who) : ''} <strong>${esc(m.name)}</strong> ${esc(m.text.length > 70 ? m.text.slice(0, 68) + '…' : m.text)}`, 'tap', 'tochat'); },
  });
  const word = () => { const n = document.getElementById('pname'); if (n) name = n.value.trim().slice(0, 16); const c = document.getElementById('pcode'); if (c) code = c.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); try { localStorage.setItem('hollowmark.name', name); } catch { /* fine without */ } };
  const start = who => { trade = who; look = 0; only = ''; lit = ''; };
  // Friends see the name, so host and guests both choose one before the room opens.
  const named = () => { if (name) return true; toast('Choose a name first'); why = ''; setTimeout(() => document.getElementById('pname')?.focus()); return false; };
  const DO = {
    rename: () => u.naming('Your name', name, n => { name = n.replace(/[<>]/g, '').trim().slice(0, 16) || name; try { localStorage.setItem('hollowmark.name', name); } catch { /* fine without */ } link.rename(name); changed(); }),
    pace: v => { if (room?.host === 'me') link.pace?.(+v); }, roomopen: () => { word(); if (!named()) return; why = ''; link.open(name); }, roomjoin: () => { word(); if (!named()) return; why = code.length === 6 ? '' : 'A code has 6 letters and numbers.'; if (!why) link.join(name, code); }, roomleave: () => link.leave(),
    codecopy: async () => { try { await navigator.clipboard.writeText(room.code); toast('Code copied'); } catch { toast(`The code is ${esc(room.code)}`); } },
    wish: v => { u.mine.goal.how = v; link.say(u.mine.goal); }, back2: v => { u.mine.back = v; link.back?.(v); }, moment: v => link.moment(v),
    mate: v => { if (!room) return; if (room.trade?.who === +v) return DO.trade(v); u.look(+v); },
    askfor: v => { const p = person(u.mate); if (!p?.bag?.some(i => i.id === +v)) return toast('That item is no longer there'); if (link.ping(p.who, +v) === false) return toast('Wait a moment. You can ask each teammate for three things at a time'); toast(`${esc(p.name)} sees that you want it`); changed(); },
    giveto: v => { const it = mineAt(+v); if (it) giveBox(it); },
    give: v => {
      const [who, id, sure] = v.split(',').map(Number), it = mineAt(id), p = person(who), g = u.g; if (!it || !p) return notice('That item is no longer yours to give'); if (!giving() || p.gone) return notice('Wait until the connection is back');
      const worn = Object.keys(g.hero.gear).find(k => g.hero.gear[k] === it), next = S.queued(g, id) || u.later(id), held = g.stash.some(t => t.items.includes(it)); if (held && !u.near()) return notice('Your stash is out of reach here');
      const why = [worn && 'You are wearing it.', next && 'It is about to be worn.', it.lock && 'You locked it.', it.rar === 3 && 'It is a unique.', it.word && 'It is a rune word item.', it.cor && 'It is corrupted.'].filter(Boolean);
      if (why.length && !sure) return u.ask(`Give it to ${esc(p.name)}?`, `<p class="r${it.word ? 'w' : it.rar}"><strong>${esc(it.name)}</strong></p><p>${why.join(' ')} It goes straight to their bag, and you get nothing back.</p><div class="btns"><button class="btn go" data-do="give" data-v="${who},${id},1">Give it</button><button class="btn" data-do="close">Keep it</button></div>`, { stop: false });
      if (next) u.unwait(id); if (worn) { if (g.bag.length >= S.bagSize(g) && it.slot !== 'charm') return notice('Make room in your bag first, to take it off'); S.unequip(g, worn); if (!g.bag.includes(it)) { S.unqueue(g, worn); return notice('You can only take it off in town'); } }
      if (u.box.open) u.close(); if (!link.give(who, it)) notice('It could not be given just now. You still have it'); changed();
    },
    unask: v => { const [who, id] = v.split(',').map(Number); link.unask(who, id); changed(); }, toask: v => u.openItem(+v),
    mute: v => { const n = person(+v).name; if (!muted.delete(n)) muted.add(n); changed(); }, tochat: () => { openChat(); u.open('chat'); }, say, gonow: () => link.go(),
    trade: v => { start(+v); if (room.trade?.who !== +v) { if (room.trade) link.cancel(); link.trade(+v); } table(); },
    offer: v => { const [who, id] = v.split(',').map(Number), it = u.g.bag.find(i => i.id === id); if (!it || !person(who)) return toast('That item is no longer in your bag'); if (room.state !== 'open') return toast('Wait until the connection is back'); DO.trade(who); if (!room.trade.mine.includes(it)) link.offer([...room.trade.mine, it]); look = id; table(); },
    tlook: v => { look = look === +v ? 0 : +v; table(); }, tonly: v => { only = v; table(); }, tadd: v => { const it = u.g.bag.find(i => i.id === +v); if (it && !it.lock && room.trade.mine.length < MOST) { link.offer([...room.trade.mine, it]); look = 0; } table(); }, tdrop: v => { link.offer(room.trade.mine.filter(i => i.id !== +v)); look = 0; table(); },
    tyes: () => { link.agree(!room.trade.meYes); table(); }, tcancel: () => { link.cancel(); trade = ''; u.close(); toast('Trade canceled. You keep everything'); },
    useroute: v => { const l = person(+v).route.filter(z => z <= u.g.unlocked); u.farm(l); toast(`You took ${nameOf(+v)}'s route. It is the first rule of yours now`, 'tap', 'toroute'); link.route(l); },
    toleft: () => { u.open('town', 'lost'); }, leftlook: v => { look = look === +v ? 0 : +v; }, regainall: () => { for (const o of able()) { u.stay(o.it); link.regain(o.id); } u.bought(); }, regain: v => { const o = lost().find(x => x.id === +v); if (o) { u.stay(o.it); link.regain(o.id); } }, pass: v => { link.pass(+v); toast('Your teammates can buy it now'); },
  };
  // Closing the trade window by its cross or the Escape key ends the trade.
  const closed = () => { if (trade) setTimeout(changed); if (trade && room?.trade && room.trade.state === 'open') { link.cancel(); toast('Trade canceled. You keep everything'); } trade = ''; };
  try { name = localStorage.getItem('hollowmark.name') || ''; } catch { /* fine without */ }
  // Sends one item by itself, and remembers why.
  const send = (it, to) => { told.set(it.id, to.why); const ok = link.give(to.who, it, true); if (!ok) told.delete(it.id); return ok; };
  return { DO, taker, send, useful, get sharing() { return giving() && able1().length ? [others().map(p => [p.who, p.rev, p.gone, noRoom(p)])] : 0; }, paceSays, self, page, hud, marks, says, giveBtn, found, routes, onStop, typed: word, askRow, askFlag, askFor, chatPage, chatFoot, openChat, say, person, goalOf, colour, muted: hush, wrote: v => { draft = v; }, get asks() { return asksNow().length; }, gleaner, held, back, count, use, tell, closed, badge, guest, get levels() { return others().map(p => p.lvl).filter(Boolean); },
    get room() { return room; }, get key() { return [rev, look, why, lost().length && document.querySelector('.left') ? Math.floor(Date.now() / 1000) : 0].join(); }, get busy() { return !!trade; },
    gold: v => { if (room?.trade) { link.gold(Math.max(0, Math.min(u.g.gold, Math.floor(+v || 0)))); } }, skill: v => { u.mine.goal.own = !!v; u.mine.goal.skill = v || u.primary(); link?.say(u.mine.goal); }, suggest: l => link.route(l), called: v => { name = v.trim() || name; try { localStorage.setItem('hollowmark.name', name); } catch { /* fine without */ } } };
}
