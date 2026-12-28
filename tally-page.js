// The counts of a visit or of the hero's whole life: damage taken, damage kept off, flasks, and what each skill did.
import { ELEMENTS, SKILLS } from './content.js';
import { KEPT, OTHER, freshTally, keptOff, total } from './tally.js';
const big = n => Math.round(n).toLocaleString('en-US'), many = (n, word) => `${n} ${word} flask${n === 1 ? '' : 's'}`;
const rows = (l, name) => Object.entries(l || {}).filter(([, n]) => n >= .5).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<div class="row"><span>${name(k)}</span><b>${big(n)}</b><span class="soft">${Math.round(100 * n / total(l))}%</span></div>`).join('');
export const flaskSay = t => { const u = t.used || {}, l = [many(u.life || 0, 'life'), many(u.spirit || 0, 'spirit')]; return `${l.join(' and ')}${u.merc ? `, and ${u.merc} given to the mercenary` : ''}`; };
// One line for the card at the end of a zone.
export const harmSay = t => t ? `${big(total(t.took))} damage taken, ${keptOff(t)}% kept off. ${flaskSay(t)}` : '';
export function skillTable(t) {
  const l = Object.entries(t.skills || {}).filter(([, o]) => o.n || o.dmg >= .5).sort((a, b) => b[1].dmg - a[1].dmg), all = l.reduce((n, [, o]) => n + o.dmg, 0) || 1; if (!l.length) return '';
  return `<table class="rt crit"><thead><tr><th></th><th>Uses</th><th>Damage</th><th>Share</th><th>Each use</th></tr></thead><tbody>${l.map(([k, o]) => `<tr><th>${SKILLS[k]?.name || OTHER[k] || k}</th><td>${o.n ? big(o.n) : '–'}</td><td>${big(o.dmg)}</td><td>${Math.round(100 * o.dmg / all)}%</td><td>${o.n && o.dmg ? big(o.dmg / o.n) : '–'}</td></tr>`).join('')}</tbody></table>`;
}
const harm = t => `<h4 class="sub">Damage taken, ${big(total(t.took))}</h4>${rows(t.took, k => ELEMENTS[k] || k) || '<p class="soft">None so far.</p>'}<h4 class="sub">Damage kept off, ${big(total(t.cut))}</h4><p class="soft small">${keptOff(t)}% of all damage meant for your hero. Blows that never land count with their full damage, before armor and resistances.</p>${rows(t.cut, k => KEPT[k] || k)}${t.merc?.took || t.merc?.cut ? `<p class="soft">Your mercenary took ${big(t.merc.took)} and kept off ${big(t.merc.cut)}.</p>` : ''}`;
// For the Stats page, over the hero's whole life so far.
export function lifeCounts(g) {
  const t = g.tally || freshTally(), secs = t.secs + (g.run ? (g.tick - g.run.start) / 20 : 0), rate = n => (n / Math.max(1, secs) * 600).toFixed(1);
  return `<h3 id="counts">Damage and flasks</h3><p class="soft small">Counted since this version of the game, by hand and by your rules.</p><p>${flaskSay(t)} used. That is ${rate(t.used.life || 0)} life and ${rate(t.used.spirit || 0)} spirit flasks every 10 minutes.</p>${harm(t)}<h3>What your skills did</h3>${skillTable(t) || '<p class="soft">Nothing yet.</p>'}`;
}
export const visitCounts = t => t ? `<h4 class="sub">What your skills did</h4>${skillTable(t)}${harm(t)}` : '';
