// The Maps page of the Route tab and the line on the main screen. ui.js makes one of these with what it shares, as for replay-ui.js.
import { midName } from './words.js';
import { about } from './about.js';
import * as S from './sim.js'; import { ZONES, MONSTERS, HERO } from './content.js'; import { PACT_TEXT } from './pact.js';
import { CHART, BOON_TEXT, CHART_RAR, chartsOpen, chartsOf, chartAuto, chartName, chartLevel, chartMore, chartCost, chartSale, workChart, sellChart, mergeable, mergeCharts, ready } from './charts.js';
const half = n => +(n / 2).toFixed(1);
export function chartScreens(u) {
  const { icon, chip, toast, tag } = u; let sel = 0;
  const mods = m => m.ids.length + m.boons.length ? `<ul>${m.ids.map(k => `<li class="bad">${PACT_TEXT[k][1]}</li>`).join('')}${m.boons.map(k => `<li class="good">${BOON_TEXT[k][1]}</li>`).join('')}</ul>` : '';
  const finds = m => `+${chartMore(m)}% rares and gold, +${half(chartMore(m))}% uniques and experience`;
  const look = (m, side, more = '') => { const [a, b, art] = u.theme(m.z); return `<div class="chart1" style="--t1:${a};--t2:${b}"><span class="niche">${icon(art)}</span><div><strong class="r${m.rar}">${chartName(m)}</strong> ${tag(chartLevel(m))}<br><span class="soft small">${finds(m)}</span>${mods(m)}</div><div class="btns work">${side}</div>${more}</div>`; };
  const work = (g, m, how, text) => { const n = chartCost(m, how); return n == null ? '' : `<button class="btn" data-do="chartwork" data-v="${m.id},${how}" ${g.gold < n ? 'disabled' : ''}>${text}, ${n} gold</button>`; };
  function page() {
    const g = u.g, now = g.run?.chart, guest = !!g.guest;
    if (!chartsOpen(g) && !guest) return `<p class="soft">Enemies drop maps of zones, with dangers and rewards of their own.</p><div class="row"><div><strong>Closed for now</strong><br><span class="soft">Beat ${midName(MONSTERS[ZONES.find(z => z.boss).mons[0]].name)} once, and maps start to drop.</span></div></div>`;
    const l = [...chartsOf(g)].sort((a, b) => b.rar - a.rar || chartLevel(b) - chartLevel(a)), a = chartAuto(g), next = ready(g);
    return `${about('maps', `A map is one visit to a zone, with dangers and rewards of its own. Extra items wait for you when it is cleared. A defeat costs a try, and every map has ${CHART.tries}.`, 'One visit to a zone with its own dangers and rewards.')}
    ${now ? `<h3>You are in this map</h3>${look(now, guest ? '' : '<button class="btn" data-do="chartleave">Leave</button>')}` : ''}
    ${guest ? '<p class="soft">Only the host can open maps for the group. The ones you find stay with you.</p>' : `<div class="row"><label for="chartauto"><strong>Open maps automatically</strong><br><span class="soft">While the rules fight, your hero opens each suitable map between two zones${a.on && l.length ? next ? `. Next: ${chartName(next)}` : '. None you have fits right now' : ''}</span></label><input class="sw" type="checkbox" id="chartauto" data-replay="chartauto" ${a.on ? 'checked' : ''}></div>
    ${a.on ? `<div class="mini"><span>${g.hero.lvl < HERO.maxLevel ? `Highest level above your hero's` : 'Highest level above the hardest zone you have cleared'}</span><button class="btn" data-do="chartover" data-v="-1" aria-label="Lower">−</button><b>${a.over}</b><button class="btn" data-do="chartover" data-v="1" aria-label="Higher">+</button></div><p class="soft small">Never open maps where:</p><div class="chips">${CHART.risky.map(k => chip('chartshun', k, a.shun.includes(k), PACT_TEXT[k][0])).join('')}</div>` : ''}`}
    <h3>Your maps <span class="soft">${l.length} of ${CHART.hold}</span></h3>
    ${[0, 1].filter(r => mergeable(g, r)).map(r => `<div class="row"><div><strong>Combine ${CHART.merge} ${CHART_RAR[r].toLowerCase()} maps</strong><br><span class="soft">Your ${CHART.merge} lowest become one ${CHART_RAR[r + 1].toLowerCase()} map</span></div><button class="btn" data-do="chartmerge" data-v="${r}">Combine</button></div>`).join('')}
    ${l.length ? l.map(m => look(m, `${guest ? '' : `<button class="btn go" data-do="chartopen" data-v="${m.id}">Open</button>`}<button class="btn" data-do="chartsel" data-v="${m.id}" aria-expanded="${sel === m.id}">${sel === m.id ? 'Close' : 'Improve'}</button>`, `${m.tries < CHART.tries ? '<p class="work down small">One try left</p>' : ''}${sel === m.id ? `<div class="btns work">${work(g, m, 'deep', 'One level higher')}${work(g, m, 'rare', `Make it ${m.rar ? 'rare' : 'magic'}`)}${work(g, m, 'turn', 'Change its modifiers')}<button class="btn" data-do="chartsell" data-v="${m.id}">Sell for ${chartSale(m)} gold</button></div>` : ''}`)).join('') : '<p class="soft">None yet. Any enemy can drop one. Champions, leaders and bosses drop them more often.</p>'}`;
  }
  return {
    has: id => id !== 'maps' || CHART.on, page: id => id === 'maps' ? page() : null,
    get key() { const g = u.g; return JSON.stringify([g.charts, g.chart, g.chartAuto, g.run?.chart?.id, sel, CHART.on && g.gold]); },
    now: g => g.run?.chart ? `<button class="perilnow r${g.run.chart.rar}" data-do="page" data-v="maps" title="${g.run.chart.boons.map(k => BOON_TEXT[k][0]).join(', ')}">Map +${g.run.pact.more}%</button> ` : '',
    again: g => { const id = g.chart?.id; if (!S.leaveChart(g)) return false; if (chartsOf(g).some(m => m.id === id)) S.openChart(g, id); else g.run = null; return true; },
    happened(e) {
      if (e.k === 'chart') toast(`<span class="r${e.rar}">Found a ${CHART_RAR[e.rar].toLowerCase()} map</span>: ${ZONES[e.z].name}, level ${e.lvl}`, 'tap', 'page', 'maps');
      if (e.k === 'chartend') toast(e.left > 0 ? `The ${ZONES[e.z].name} map has one try left` : `The ${ZONES[e.z].name} map is used up`, 'tap', 'page', 'maps');
    },
    flip(k, on) { if (k === 'chartauto') chartAuto(u.g).on = on; },
    DO: {
      chartopen: v => { if (S.openChart(u.g, +v)) { sel = 0; u.shut(); } }, chartleave: () => S.leaveChart(u.g), chartsel: v => { sel = sel === +v ? 0 : +v; }, chartsell: v => { const n = sellChart(u.g, +v); if (n) toast(`Sold for ${n} gold`); },
      chartwork: v => { const [id, how] = v.split(','); if (!workChart(u.g, +id, how)) toast('Not enough gold'); }, chartmerge: v => { const m = mergeCharts(u.g, +v); if (m) { sel = m.id; toast(`Made a ${CHART_RAR[m.rar].toLowerCase()} map of ${ZONES[m.z].name}`); } },
      chartover: v => { const a = chartAuto(u.g); a.over = Math.max(-10, Math.min(20, a.over + +v)); }, chartshun: k => { const a = chartAuto(u.g); a.shun = a.shun.includes(k) ? a.shun.filter(x => x !== k) : [...a.shun, k]; },
    },
  };
}
