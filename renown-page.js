// The Renown page of the Hero tab. The rules are in renown.js.
import { RENOWN, RENOWN_TEXT, renownOf, renownOpen, freeRenown, worthOf, putRenown, resetRenown, setRenown } from './renown.js';
import { about } from './about.js';
const many = (n, t) => `${n} ${t}${n === 1 ? '' : 's'}`;
export const renownSays = e => `<strong>Renown ${e.rank}</strong><br>${e.free ? `${many(e.free, 'point')} to place` : `${e.n > 1 ? `${e.n} points` : 'The point'} went in by ${e.n > 1 ? 'themselves' : 'itself'}`}`;
const FAR = { force: 'attack', giant: 'boss', endure: 'life', hide: 'defence', steady: 'tough', brace: 'stomp', well: 'spirit', stride: 'move', eye: 'find', purse: 'gold', study: 'learn' };
// u: g, icon, chip, left() -> the line about the next rank
export function renownScreen(u) {
  function page() {
    const g = u.g, r = renownOf(g), free = freeRenown(g), used = r.rank - free;
    const line = k => { const [name, say] = RENOWN_TEXT.board[k], o = RENOWN.board[k], n = r.put[k] || 0, full = o.most && n >= o.most;
      return `<div class="row renown1"><div><strong>${u.icon(FAR[k])}${name} <span class="soft">${n}${o.most ? ` of ${o.most}` : ''}</span></strong><br><span class="${n ? 'up' : 'soft'} small">${say(worthOf(k, n || 1))}${n ? '' : ' for each point'}</span></div>${full ? '<span class="soft">Full</span>' : [1, 10].map(x => `<button class="btn" data-do="renownput" data-v="${k},${x}" ${free >= x ? '' : 'disabled'} aria-label="Put ${x} in ${name}">+${x}</button>`).join('')}</div>`; };
    return `<div class="rank"><div class="lv"><small>Renown</small><b>${r.rank}</b></div><div><div class="bar xp"><i></i></div><span class="soft" id="xpleft">${u.left()}</span></div></div>
    ${about('renown', `At the highest level, experience becomes Renown. Every rank gives a point for this board, and there is no last rank. Each one needs more than the one before, and monsters above level 100 give much more experience for it.`)}
    <section class="opt"><h3>Where points go</h3><div class="chips">${Object.entries(RENOWN_TEXT.mixes).map(([k, n]) => u.chip('renownhow', k, r.how === k, n)).join('')}</div><p class="soft small">${r.how === 'me' ? 'New points wait until you place them.' : 'New points go in by themselves. Points already placed stay where they are.'}</p></section>
    <div class="head"><h3>Board</h3><span class="${free ? 'up' : 'soft'}">${free} to place</span></div>${Object.entries(RENOWN_TEXT.groups).map(([t, l]) => `<h4 class="sub">${t}</h4>${l.map(line).join('')}`).join('')}
    <div class="btns"><button class="btn" data-do="renownback" ${used ? '' : 'disabled'}>Take all points back</button></div><p class="soft small">This is free. It also switches to "I choose", so the points wait for you.</p>`;
  }
  return {
    page, open: () => renownOpen(u.g), get key() { return RENOWN.on ? JSON.stringify(u.g.renown) : ''; },
    DO: { renownput: v => { const [k, n] = v.split(','); putRenown(u.g, k, +n); }, renownback: () => resetRenown(u.g), renownhow: v => setRenown(u.g, v) },
  };
}
