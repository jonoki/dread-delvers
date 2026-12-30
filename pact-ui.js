// The Pacts page of the Route tab and the line on the main screen. ui.js makes one of these with what it shares, as for replay-ui.js.
import { midName } from './words.js';
import { about } from './about.js';
import { ZONES, MONSTERS } from './content.js'; import { PACT, PACTS, PACT_TEXT, pactOf, pactsOpen, setPact, setEase, wake, worth, nextPact } from './pact.js';
const names = ids => ids.map(k => PACT_TEXT[k][0]).join(', '), pct = n => +(n * PACT.half).toFixed(1);
export function pactScreens(u) {
  const { icon, toast, tag } = u, boss = () => midName(MONSTERS[ZONES.find(z => z.boss).mons[0]].name);
  const same = (a, b) => (a?.ids || []).join() === (b?.ids || []).join();
  function page() {
    const g = u.g, p = pactOf(g), now = g.run?.pact, n = worth(p.ids), guest = !!g.guest;
    if (!pactsOpen(g) && !guest) return `<p class="soft">Take on handicaps of your own choice for better finds.</p><div class="row"><div><strong>Closed for now</strong><br><span class="soft">Beat ${boss()} once to open the pacts.</span></div></div>`;
    if (guest) return `<p class="soft">The host chooses the pacts for the group. Everybody shares the handicaps and the better finds.</p>${now ? `<h3>In this zone</h3>${now.ids.map(k => `<div class="row"><div><strong>${PACT_TEXT[k][0]}</strong><br><span class="soft">${PACT_TEXT[k][1]}</span></div>${icon(PACT_TEXT[k][2])}</div>`).join('')}<p>${now.more}% more rare items and gold, ${pct(now.more)}% more uniques and experience.</p>` : '<p class="soft">There is no pact in this zone.</p>'}`;
    return `${about('pacts', `Take on handicaps for better finds. They count from the start of the next zone, in every zone but not in the rift${g.mates ? ', and for the whole group' : ''}.`, 'Take on handicaps for better finds.')}
    <div class="nums pactsum"><div><b>+${n}%</b>rare items and gold</div><div><b>+${pct(n)}%</b>uniques and experience</div></div>
    ${p.rest > 0 ? `<div class="row"><div><strong>Set aside after ${PACT.falls} defeats</strong><br><span class="soft">Back after ${p.rest} more cleared zone${p.rest > 1 ? 's' : ''}</span></div><button class="btn" data-do="pactwake">Use them now</button></div>` : !same(now, nextPact(g)) && g.run && !g.run.rift && !g.run.chart ? `<div class="row"><div><strong>Counts from the next zone</strong><br><span class="soft">${now ? `This one still has ${names(now.ids)}` : 'This one has no pact'}</span></div><button class="btn" data-do="pactnow">Start this zone again</button></div>` : ''}
    <div class="pick pacts">${PACTS.map(k => { const [name, says, art] = PACT_TEXT[k]; return `<button data-do="pact" data-v="${k}" aria-pressed="${p.ids.includes(k)}">${icon(art)}<span>${name} <b>+${PACT.list[k].more}%</b><br><span class="soft small">${says}</span></span></button>`; }).join('')}</div>
    ${p.ids.length ? '<div class="btns"><button class="btn" data-do="pactnone">Drop all pacts</button></div>' : ''}
    <div class="row"><label for="pactease"><strong>Set pacts aside after ${PACT.falls} defeats in a row</strong><br><span class="soft">While the rules fight. They return after ${PACT.rest} cleared zones</span></label><input class="sw" type="checkbox" id="pactease" data-replay="pactease" ${p.ease ? 'checked' : ''}></div>
    ${p.best ? `<h3>Your heaviest pact</h3><div class="row"><div><strong>+${p.best.more}% in ${ZONES[p.best.z].name}, Peril ${p.best.peril}</strong> ${tag(p.best.lvl)}<br><span class="soft">${names(p.best.ids)}</span></div></div>` : ''}`;
  }
  return {
    has: id => id !== 'pacts' || PACT.on, page: id => id === 'pacts' ? page() : null,
    get key() { const g = u.g; return JSON.stringify([g.pact, g.run?.pact, !!g.run?.rift]); },
    // Beside the peril on the main screen.
    now: g => g.run?.pact && !g.run.rift && !g.run.chart && !g.run.trial ? `<button class="perilnow pactnow" data-do="page" data-v="pacts" title="${names(g.run.pact.ids)}">Pact +${g.run.pact.more}%</button> ` : '',
    // For the visit in Last visit.
    visit: r => r.pact ? `<p class="soft">${r.pact.length ? `Under ${names(r.pact)}: ` : ''}+${r.more ?? worth(r.pact)}% rare items and gold.</p>` : '',
    happened(e) {
      if (e.k === 'pactbest') toast(`<strong>Your heaviest pact yet</strong><br>+${e.more}% in ${ZONES[e.z].name}`, 'tap', 'page', 'pacts');
      if (e.k === 'pactrest') toast(`Two defeats in a row. Your pacts rest for ${e.n} zones`, 'tap', 'page', 'pacts');
      if (e.k === 'pactback') toast('Your pacts count again', 'tap', 'page', 'pacts');
    },
    flip(k, on) { if (k === 'pactease') setEase(u.g, on); },
    DO: {
      pact: v => setPact(u.g, v, !pactOf(u.g).ids.includes(v)), pactnone: () => { pactOf(u.g).ids = []; pactOf(u.g).rest = 0; }, pactwake: () => wake(u.g), pactnow: () => u.again(),
    },
  };
}
