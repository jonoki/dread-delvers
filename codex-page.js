// The page of the relic codex, a part of the compendium. The rules are in codex.js.
import { UNIQUES, SLOTS, BASES, WEAPON_TEXT, EFFECTS } from './content.js';
import { CODEX, CODEX_TEXT, codexPage, codexStats } from './codex.js';
const kindOf = u => u[1] === 'weapon' ? WEAPON_TEXT[BASES.weapon[u[2]][5]][0] : SLOTS[u[1]];
const ORDER = Object.keys(CODEX.gives), pageOf = u => ({ u, slot: u[1] });
const many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
// Said when a page opens or rises.
export const relicSays = e => `<strong>${e.level === 1 ? 'New relic page' : `Relic page ${e.level === CODEX.steps.length ? 'complete' : `now level ${e.level}`}`}</strong><br>${e.name}: ${CODEX_TEXT[codexPage({ codex: { [e.id]: CODEX.steps[e.level - 1] } }, e.id).stat](codexPage({ codex: { [e.id]: CODEX.steps[e.level - 1] } }, e.id).now)}`;

// u: g, esc, pic(item), reveal() says whether unfound entries show their names
export function codexView(u) {
  const g = u.g, all = UNIQUES.map(pageOf).map(x => ({ ...x, p: codexPage(g, x.u[6]) })).sort((a, b) => !!b.p.level - !!a.p.level || ORDER.indexOf(a.slot) - ORDER.indexOf(b.slot) || b.p.level - a.p.level), found = all.filter(x => x.p.level).length, levels = all.reduce((n, x) => n + x.p.level, 0), sum = codexStats(g.codex);
  const card = ({ u: q, p }) => {
    const show = p.level || u.reveal(), say = CODEX_TEXT[p.stat], left = p.next && p.next - p.n;
    return `<article class="beast entry relic ${p.level ? '' : 'new'}"><div class="who1"><span class="niche ${show ? 'r3' : ''}">${show ? u.pic({ slot: q[1], b: q[2], rar: 3 }) : '<span class="mark">?</span>'}</span><div><strong class="${show ? 'r3' : ''}">${show ? u.esc(q[0]) : 'Not found yet'}</strong><span class="soft small">${kindOf(q)}${p.level ? '' : `, from monster level ${Math.max(1, q[3] - 1)}`}</span>
      <span class="cxpips" role="img" aria-label="Page level ${p.level} of ${p.most}">${Array.from({ length: p.most }, (_, i) => `<i class="${i < p.level ? 'on' : ''}"></i>`).join('')}</span></div></div>
      <p class="${p.level ? 'up' : 'soft'}">${say(p.level ? p.now : p.then)}${p.level ? '' : ' for the first one'}</p>${p.level ? `<p class="soft small">${p.next ? `${many(left, 'more copy').replace('copys', 'copies')} for level ${p.level + 1}: ${say(p.then)}.` : 'This page is complete.'} ${many(p.n, 'copy').replace('copys', 'copies')} found.</p>${show ? `<button class="link" data-do="bkgo" data-v="unique:${q[6]}">See this unique</button>` : ''}` : ''}</article>`;
  };
  return `<p class="soft">Every unique has a page here. The first one you find opens it, and copies raise its level, up to ${CODEX.steps.length}. The bonuses count for all your heroes, and you can sell a unique once it is identified.</p>
  <div class="nums"><div><b>${found}/${all.length}</b>pages open</div><div><b>${levels}/${all.length * CODEX.steps.length}</b>page levels</div></div>
  <h3>What it gives your heroes</h3>${found ? `<ul class="chg gains">${Object.entries(sum).map(([k, n]) => `<li><span>${CODEX_TEXT[k](n)}</span></li>`).join('')}</ul>` : '<p class="soft">Nothing yet. Bosses, leaders and named enemies drop uniques far more often than others.</p>'}
  <p class="soft small">Uniques from other players open a page, but only your own finds raise it.</p>
  <h3>Pages</h3>${all.map(card).join('')}`;
}
