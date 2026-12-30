// Where attribute and skill points go: the goals and plans that spend them by themselves, and the pictures of the talent trees.
// `u` is what ui.js lends: the game, the player's settings, and how to draw and say things.
import * as S from './sim.js'; import * as P from './grow.js'; import * as G from './gear.js'; import { PLANS, ROLES, moreBuilds, rolesOf, topBuilds } from './plans.js';
import { MAX_SKILL, ATTRS, SKILLS, HERO, TREES, TIERS } from './content.js';

export function pointScreens(u) {
  const { icon, chip, art, nodeFacts, aimFacts, toast, nums } = u;
  let planning = false; const undoAttr = [];
  // Points to come, joined where the same talent follows itself.
  function strip(list) {
    const runs = []; for (const p of list) { const r = runs.at(-1); if (r && r.id === p.id) { r.n++; r.to = p.lvl; } else runs.push({ ...p, n: 1, to: p.lvl }); }
    return runs.length ? `<ol class="strip">${runs.map(r => `<li><span class="niche">${icon(r.id)}</span><strong>${SKILLS[r.id].name}${r.n > 1 ? ` ×${r.n}` : ''}</strong><span class="soft">${r.lvl === u.g.hero.lvl ? r.to > r.lvl ? `Now to ${r.to}` : 'Now' : `Level ${r.lvl}${r.to > r.lvl ? `–${r.to}` : ''}`}</span></li>`).join('')}</ol>` : '';
  }
  // ---------- attribute points by themselves ----------
  const ATTR = { damage: 'Damage', survive: 'Survival', even: 'Balanced', steps: 'Step rules', plan: 'My plan' };
  // The switch above the goals. Turned off, it remembers the goal for the next time.
  const pointBox = (k, title, a, say, n) => { const on = a.how !== 'me'; return `<div class="row autoup"><label for="sp${k}"><strong>${title}</strong><br><span class="soft">${on ? `Points from each new level go in by themselves: ${say}.` : `Puts the points from each new level in for you, by your goal or your plan.`}${on && n ? ' Points you already have wait for the button below.' : ''}</span></label><input class="sw" type="checkbox" id="sp${k}" data-spend="${k}" ${on ? 'checked' : ''}></div>`; };
  const attrsNow = () => u.mine.attrs, attrName = k => ATTRS[k][0];
  function attrBox() {
    const a = attrsNow(), h = u.g.hero, skill = u.mine.goal.skill, x = a.how === 'me' ? null : P.attrsAhead(u.g, a, skill, a.how === 'plan' ? 99 : 8), pick = (on, attrs) => `<select ${attrs}>${Object.keys(ATTRS).map(k => `<option value="${k}" ${on === k ? 'selected' : ''}>${attrName(k)}</option>`).join('')}`;
    const runs = x?.runs || [], span = r => r.from === h.lvl && r.to === h.lvl ? 'now' : r.from === r.to ? `level ${r.from}` : `level ${r.from} to ${r.to}`;
    return `<section class="opt">${pointBox('attrs', 'Auto-spend attribute points', a, { damage: `for the most ${G.MEASURES.dps.pick[skill]} damage`, survive: 'for survival', even: 'balanced between damage and life', steps: 'by your step rules', plan: 'by your plan' }[a.how], h.attrPts)}${a.how === 'me' ? '' : `<div class="chips">${Object.entries(ATTR).map(([k, n]) => chip('attrhow', k, a.how === k, n)).join('')}</div>`}
    ${a.how === 'damage' ? `<div class="seek"><label for="askill">Skill</label><select id="askill">${Object.entries(G.MEASURES.dps.pick).map(([k, n]) => `<option value="${k}" ${skill === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>${aimFacts(skill)}<p class="soft small">Every point goes where it adds the most damage.</p>` : ''}${a.how === 'survive' ? '<p class="soft small">Every point goes where it makes your hero toughest.</p>' : ''}${a.how === 'even' ? '<p class="soft small">Shares the points between damage and life in a mix that suits your hero.</p>' : ''}
    ${a.how === 'steps' ? `<p class="soft small">Works from the top. Each step raises one attribute until it reaches the number. Bonuses from gear do not count.</p><ol class="steps">${a.steps.map((s, i) => `<li class="${h.attr[s.k] >= s.n ? 'met' : ''}">${pick(s.k, `data-astep="${i}" aria-label="Attribute of step ${i + 1}"`)}</select><span class="until">until</span><span class="num"><button class="btn" data-do="astep" data-v="${i},-5" aria-label="Less">−</button><b>${s.n}</b><button class="btn" data-do="astep" data-v="${i},5" aria-label="More">+</button></span><span class="soft small now">${h.attr[s.k] >= s.n ? 'Done' : `Now ${h.attr[s.k]}`}</span><span class="tools"><button class="ico" data-do="aup" data-v="${i}" ${i ? '' : 'disabled'} aria-label="Move step ${i + 1} up"><i class="arrow"></i></button><button class="ico x" data-do="acut" data-v="${i}" aria-label="Remove step ${i + 1}"></button></span></li>`).join('')}</ol><div class="btns">${a.steps.length < 8 ? '<button class="btn" data-do="aadd">Add a step</button>' : ''}</div><div class="seek" style="margin-top:10px"><label for="arest">After that</label>${pick(a.rest, 'id="arest"')}<option value="even" ${a.rest === 'even' ? 'selected' : ''}>Balanced</option><option value="keep" ${a.rest === 'keep' ? 'selected' : ''}>Keep the points</option></select></div>` : ''}
    ${a.how === 'plan' ? `<p class="soft small">Tap in the order you want your points. ${HERO.perLevel.attr} come with each level.</p><div class="adds">${Object.keys(ATTRS).map(k => `<div><strong>${attrName(k)}</strong><button class="btn" data-do="aplan" data-v="${k},1">+1</button><button class="btn" data-do="aplan" data-v="${k},5">+5</button></div>`).join('')}</div>` : ''}
    ${runs.length ? `<ol class="runs">${runs.slice(0, 12).map(r => `<li><b>${attrName(r.k)} +${r.n}</b><span>${span(r)}</span></li>`).join('')}${runs.length > 12 ? `<li><span>and ${runs.length - 12} more</span></li>` : ''}</ol><p class="soft small">At level ${x.lvl}: ${Object.keys(ATTRS).map(k => `${attrName(k)} ${x.attr[k]}`).join(', ')}.</p>` : a.how === 'plan' ? '<p class="soft" style="margin-top:8px">Nothing planned beyond the points you have spent.</p>' : ''}
    ${a.how === 'me' ? '' : `<div class="btns">${h.attrPts && P.attrNext(u.g, a, skill) ? `<button class="btn go" data-do="attrgo">Spend ${h.attrPts} now</button>` : ''}${a.how === 'plan' && a.plan.length ? '<button class="btn" data-do="aback">Undo last</button>' : ''}</div>`}</section>`;
  }
  const GROW = { max: 'Suggested build', even: 'Balanced', plan: 'My plan' };
  // The four skills of a suggested build, and the level at which each opens.
  const roles = k => { const l = rolesOf(k); return l ? `<ul class="buildroles">${l.map((s, i) => `<li data-tip="${s}"><span class="niche">${icon(s)}</span><span><small>${ROLES[i]}</small><strong>${SKILLS[s].name}</strong></span><small>${u.g.hero.skills[s] ? `${u.g.hero.skills[s]} of ${MAX_SKILL}` : `Level ${SKILLS[s].req}`}</small></li>`).join('')}</ul>` : ''; };
  // Three builds to start from, and the others below. A build that is no longer offered stays in the list for the hero who follows it.
  const buildPick = on => {
    const top = topBuilds(u.g.hero.cls), more = moreBuilds(u.g.hero.cls), mine = top.some(b => b.id === on), old = !mine && !more.includes(on) && SKILLS[on];
    return `<div class="centres" role="group" aria-label="Suggested builds">${top.map(b => `<button data-do="growskill" data-v="${b.id}" aria-pressed="${b.id === on}"><small>${b.centre}</small><span class="niche">${icon(b.id)}</span><strong>${SKILLS[b.id].name}</strong><span>${b.say}</span></button>`).join('')}</div>
    <div class="seek"><label for="gskill">More builds</label><select id="gskill">${mine ? '<option value="" disabled selected>Choose another skill</option>' : ''}${old ? `<option value="${on}" selected>${old.name} (no longer suggested)</option>` : ''}${more.map(k => `<option value="${k}" ${k === on ? 'selected' : ''}>${SKILLS[k].name}</option>`).join('')}</select></div>`;
  };
  function growBox() {
    const w = u.mine.grow, list = w.how === 'me' ? [] : P.ahead(u.g, w, w.how === 'plan' ? 99 : 8), now = list.filter(p => p.lvl === u.g.hero.lvl).length;
    return `<section class="opt">${pointBox('grow', 'Auto-spend skill points', w, { max: `into ${SKILLS[w.skill]?.name} first`, even: 'a balanced mix', plan: 'by your plan' }[w.how], now)}${w.how === 'me' ? '' : `<div class="chips">${Object.entries(GROW).map(([k, n]) => chip('growhow', k, w.how === k, n)).join('')}</div>`}
    ${w.how === 'max' ? `${buildPick(w.skill)}${aimFacts(w.skill)}${roles(w.skill)}<p class="soft small">At least every other point goes into the primary skill until it is full. The points in between open the other skills as soon as they can be learned. Then come the skills that raise the primary's damage, the secondary and the alternate. Your fight rules follow the build until you change one yourself.</p>` : w.how === 'even' ? '<p class="soft small">Mixes attacks, damage and staying alive, and picks up new skills as they open.</p>' : w.how === 'plan' && !list.length ? '<p class="soft small">Tap talents in the order you want them, and see the level you reach each one.</p>' : ''}
    ${strip(list)}${w.how === 'me' ? '' : `<div class="btns">${now ? `<button class="btn go" data-do="growgo">Spend ${now} now</button>` : ''}${w.how === 'plan' ? `<button class="btn ${list.length ? '' : 'go'}" data-do="plan">${list.length ? 'Change my plan' : 'Plan my route'}</button>` : ''}</div>`}</section>`;
  }
  // One branch of the talents. A teammate's branch uses the same picture.
  function skillTree(t, shut, does = planning ? 'plant' : 'skill', on = u.skill) {
    const h = u.g.hero, d = TREES[h.cls][t], ids = Object.keys(SKILLS).filter(k => SKILLS[k].hero === h.cls), spent = t => ids.reduce((n, k) => n + (SKILLS[k].tree === t ? h.skills[k] || 0 : 0), 0);
    return `<section data-tree="${t}" ${shut && (innerWidth < 1180 || does === 'matepick') ? 'hidden' : ''}><div class="head"><h3>${t}</h3><span class="soft">${spent(t)} spent</span></div><p class="soft small">${d}</p><div class="tree"><svg class="l" aria-hidden="true"></svg>${TIERS.map((r, y) => `<span class="lv ${h.lvl >= r ? '' : 'shut'}" style="grid-row:${y + 1}"><span class="hide">Opens at level </span>${r}</span>`).join('')}${ids.filter(k => SKILLS[k].tree === t).map(k => { const [r, x] = SKILLS[k].at, l = (planning && does !== 'matepick' ? P.planned(u.g, u.mine.grow.plan)[k] : h.skills[k]) || 0, up = planning || does === 'matepick' ? 0 : S.kitPlus(u.g, k), may = does === 'matepick' ? false : planning ? P.canPlan(u.g, u.mine.grow.plan, k) : S.canLearn(u.g, k); return `<button class="node ${may ? 'can' : ''} ${planning && does !== 'matepick' && l > (h.skills[k] || 0) ? 'due' : ''} ${l ? 'has' : 'not'} ${SKILLS[k].passive ? 'calm' : ''}" data-do="${does}" data-v="${k}" style="grid-row:${TIERS.indexOf(r) + 1};grid-column:${x + 2}" aria-pressed="${on === k}"><span class="niche ${on === k ? 'on' : ''}">${art(k)}</span>${l || may || up ? `<b>${l}${up ? `+${up}` : ''}</b>` : ''}<span>${SKILLS[k].name}</span>${nodeFacts(k)}</button>`; }).join('')}</div></section>`;
  }
  // Lines from each talent to what it needs first.
  function ropes() {
    for (const t of document.querySelectorAll('.tree')) {
      const o = t.getBoundingClientRect(); if (!o.width) continue; let d = '';
      const spot = k => { const r = t.querySelector(`[data-v="${k}"] .niche`).getBoundingClientRect(), n = t.querySelector(`[data-v="${k}"]`).getBoundingClientRect(); return [Math.round(r.x + r.width / 2 - o.x), r.y - o.y, n.bottom - o.y]; };
      for (const n of t.querySelectorAll('.node')) for (const from of SKILLS[n.dataset.v].needs) { const [x, , low] = spot(from), [X, top] = spot(n.dataset.v), mid = Math.round(top - 9); d += `<path d="M${x} ${low + 1}V${mid}H${X}V${top}" fill="none" stroke="${u.g.hero.skills[from] ? '#a98a63' : '#54434f'}" stroke-width="3"/>`; }
      t.querySelector('.l').innerHTML = d;
    }
  }
  return {
    attrBox, growBox, pointBox, skillTree, strip, ropes, attrName,
    get planning() { return planning; }, stop() { planning = false; },
    DO: {
      attrhow: v => { const a = attrsNow(); a.how = v; if (v === 'plan' && !a.plan.length) a.plan = P.startAttrs(u.g); }, attrgo: () => u.growAttrs(), astep: v => { const [i, d] = nums(v), s = attrsNow().steps[i]; s.n = Math.max(5, Math.min(200, s.n + d)); }, aup: v => { const l = attrsNow().steps, i = +v; [l[i - 1], l[i]] = [l[i], l[i - 1]]; }, acut: v => { attrsNow().steps.splice(+v, 1); }, aadd: () => { const l = attrsNow().steps, k = Object.keys(ATTRS).find(k => !l.some(s => s.k === k)) || l.at(-1).k; l.push({ k, n: Math.max(u.g.hero.attr[k], ...l.filter(s => s.k === k).map(s => s.n)) + 10 }); },
      aplan: v => { const [k, n] = v.split(','), l = attrsNow().plan, r = l.at(-1); if (r?.k === k) r.n += +n; else l.push({ k, n: +n }); undoAttr.push([k, +n]); }, aback: () => { const l = attrsNow().plan, r = l.at(-1), [k, n] = undoAttr.pop() || [r.k, r.n]; if (r.k !== k || (r.n -= n) <= 0) l.pop(); },
      growskill: v => { if (!PLANS[v]) return; u.mine.grow.skill = v; u.fight(); u.unpick(); }, growhow: v => { u.mine.grow.how = v; u.fight(); u.unpick(); }, growgo: () => { u.grow(); }, plan: () => { planning = true; u.unpick(); if (!u.mine.grow.plan.length) u.mine.grow.plan = P.startPlan(u.g); }, planned: () => { planning = false; }, plant: v => { if (P.canPlan(u.g, u.mine.grow.plan, v)) u.mine.grow.plan.push(v); else toast(SKILLS[v].needs.some(n => !P.planned(u.g, u.mine.grow.plan)[n]) ? `Plan ${SKILLS[v].needs.filter(n => !P.planned(u.g, u.mine.grow.plan)[n]).map(n => SKILLS[n].name).join(' and ')} first` : 'This is as far as it goes'); }, unplant: () => { u.mine.grow.plan.pop(); }, replan: () => { u.mine.grow.plan = P.startPlan(u.g); },
    },
  };
}
