// Two parts of the compendium that have a page for every tier: base items and item modifiers (Oki, 30 Dec 2026).
// A page opens with the first find of its tier and shows only what was found there. compendium.js records the finds in g.seen: base { 'helm-3-5': 1 } and tier { '12-4': 1 }, each ending in its tier.
import * as S from './sim.js';
import * as Content from './content.js';
import * as Rebal from './rebal.js';
import { PIECES, GEAR, armOk } from './class-gear-data.js';
import { pageAt, pageFrom, pageTo, pageName, PAGE_LAST } from './compendium.js';
import { lineOf, levelsOf } from './tierlist.js';
import { openHoles } from './sockets.js';
const { STATS, SLOTS, AFFIXES, RETIRED, BASES, META, HELD, WEAPONS, WEAPON_TEXT, HERO_TEXT, ATTRS, Kinds } = Content;
const range = (a, b) => a === b ? `${b}` : `${a} to ${b}`, big = n => n.toLocaleString('en'), upper = t => t[0].toUpperCase() + t.slice(1);
const and = (l, w = 'and') => l.length > 1 ? `${l.slice(0, -1).join(', ')} ${w} ${l.at(-1)}` : l[0] || '';
const EARLY = pageAt(Content.Own.TIERS.from); // the first page whose tier all bases share

// ---------- base items ----------
const armOf = (slot, b) => slot === 'weapon' ? BASES.weapon[b][5] : slot === 'offhand' ? BASES.offhand[b][4] || slot : slot;
// The item levels at which a row drops, below the common tiers.
const levels = new Map(), dropsAt = (slot, b) => { const key = `${slot}-${b}`; if (!levels.has(key)) { const arm = armOf(slot, b), l = Array.from({ length: Content.Own.TIERS.from - 1 }, (_, i) => i + 1).filter(il => Content.dropRows(slot, il, slot === 'weapon' ? x => x[5] === arm : slot === 'offhand' ? x => (x[4] || slot) === arm : () => true).includes(b)); levels.set(key, l.length ? [l[0], l.at(-1)] : null); } return levels.get(key); };
// The row of a plain base on a page: { b, from, to }, or null where the base has no such tier.
function rowOn(slot, root, page) {
  const m = META[slot]; if (!m) return page ? null : { b: root, from: 1, to: null };
  if (page >= EARLY) return { b: root, from: pageFrom(page), to: pageTo(page) };
  const b = page ? BASES[slot].findIndex((x, i) => i !== root && m.roots[i] === root && !m.spare[i] && pageAt(x[1]) === page) : root, at = b >= 0 && !m.spare[b] && dropsAt(slot, b); return at ? { b, from: at[0], to: at[1] } : null;
}
const rootsOf = slot => META[slot] ? [...new Set(META[slot].roots)] : BASES[slot].map((_, i) => i);
const plain = Object.keys(BASES).flatMap(slot => rootsOf(slot).map(root => ({ id: `${slot}-${root}`, slot, roots: [root], name: BASES[slot][root][0] })));
const pieces = !Content.CLASSGEAR ? [] : Object.entries(PIECES).flatMap(([cls, p]) => ['helm', 'body', 'weapon'].map(slot => ({ id: `${slot}-${cls}`, slot, cls, name: p[slot], roots: rootsOf(slot).filter(b => armOk(cls, slot, BASES[slot][b])) })));
const pageRows = (e, page) => e.roots.map(r => rowOn(e.slot, r, page)).filter(Boolean).map(r => e.cls ? { ...r, from: Math.max(GEAR.from, r.from) } : r).filter(r => r.to == null || r.from <= r.to);
// The numbers of a base on a page, with how far they roll: every line as [what, value]. Class gear stands on several plain bases, so its lines go from the least to the most of those.
export function baseFacts(e, page) {
  const rows = pageRows(e, page), from = Math.min(...rows.map(r => r.from)), ends = rows.map(r => r.to), to = ends.includes(null) ? null : Math.max(...ends), its = rows.map(r => ({ slot: e.slot, b: r.b, il: r.from, rq: 1, st: {} })), last = rows.map((r, i) => ({ ...its[i], il: r.to ?? r.from })), out = [];
  const span = f => { const l = its.flatMap(f); return [Math.min(...l), Math.max(...l)]; }, raw = Content.rawBase, say = (a, b) => range(big(a), big(b));
  if (e.slot === 'weapon') {
    const lo = span(it => raw(it)[2]), hi = span(it => raw(it)[3]), arm = armOf(e.slot, its[0].b), extra = Object.entries(WEAPONS[arm]).filter(([k, v]) => v && STATS[k]).map(([k, v]) => STATS[k](v));
    out.push(['Base damage', e.cls ? `${say(...lo)} at the low end, ${say(...hi)} at the high end` : `${big(lo[0])} to ${big(hi[0])}`], ['Attacks a second', range(...span(it => raw(it)[4]))], ['Base spell power', say(...span(Content.spellBase))]);
    if (extra.length) out.push(['Built in', and(extra)]);
    if (arm === 'staff') { const a = Content.staffRange(from, arm), b = Content.staffRange(to ?? from, arm); out.push(['Kind of damage', and(Object.entries(Content.STAVES).map(([el, k]) => `${Content.STAFF_NAMES[el]}: ${STATS[k](range(a[0], b[1]))}`), 'or')]); }
  } else {
    if (raw(its[0])[2]) { const l = its.map(it => { const v = raw(it)[2], s = Content.spanOf(it); return [Math.max(1, Math.round(v * s[0])), Math.max(1, Math.round(v * s[1]))]; }); out.push(['Base armor', say(Math.min(...l.map(x => x[0])), Math.max(...l.map(x => x[1])))]); }
    if (e.slot === 'offhand') { const b = raw(its[0]); if (b[3]) out.push(['Chance to block', `${b[3]}%`]); if (b[4] === 'lamp') out.push(['Base spell power', say(...span(Content.lampBase))]); if (b[5]) out.push(['Less fire, cold, storm and blight damage taken', `${b[5]}%`]); }
    const pair = !e.cls && Kinds.pair(e.slot, Content.rootOf(its[0])); if (pair) out.push(['Always has one of these', and(pair.flatMap(o => Object.entries(o).map(([k, v]) => STATS[k](v))), 'or')]);
  }
  if (e.cls) out.push(['Skill bonus', `+1 to ${GEAR.most} to one skill of the ${HERO_TEXT[e.cls].name}`]);
  const needs = {}; for (const x of [...its, ...last]) { const it = { ...x, il: Math.max(x.il, Math.min(Kinds.NEEDS.from, to ?? 1)) }, n = S.needsAttr(it); for (const k in n) needs[k] = [Math.min(n[k], needs[k]?.[0] ?? Infinity), Math.max(n[k], needs[k]?.[1] ?? 0)]; }
  const asks = Object.entries(needs).map(([k, [a, b]]) => `${say(a, b)} ${ATTRS[k][0]}`), fame = [Kinds.renownFor(from), Kinds.renownFor(to ?? from)], lvl = span(S.needsLevel);
  if (META[e.slot]) { if (fame[1]) asks.push(`${say(...fame)} Renown`); if (lvl[1] > 1) asks.unshift(`level ${range(...lvl)}`); if (asks.length) out.push(['Needs', and(asks, asks.length > 2 && e.cls && Object.keys(needs).length > 1 ? 'or' : 'and')]); }
  const holes = Math.max(...last.map(openHoles)); if (holes) out.push(['Sockets', `up to ${holes}`]);
  return { from, to, lines: out, it: its[0] };
}
const kindSay = e => { const k = !e.cls && Kinds.kindOf(e.slot, Content.rootOf({ slot: e.slot, b: e.roots[0] })); return e.slot === 'weapon' ? WEAPON_TEXT[armOf(e.slot, e.roots[0])][0] : `${Content.slotOf({ slot: e.slot, b: e.roots[0] })}${k ? `, ${k[2]}, ${ATTRS[k[1]][0]}` : ''}`; };

// ---------- modifiers ----------
const GROWS = ['acc']; // the only one whose tiers grow with the item level by themselves
// The lines of a modifier on a page: { t, name, lo, hi, from, to, slow }.
export function tierFacts(i, tiers) {
  const a = AFFIXES[i]; return tiers.map(t => { const [from, to] = levelsOf(a[4], t), [lo, hi] = Content.spanAt(a[0], a[4][t], from); return { t, name: a[3][t], lo, hi, from, to, slow: a[5]?.[t], ...(GROWS.includes(a[0]) ? { late: [50, 100, 200].map(l => [l, Content.spanAt(a[0], a[4][t], l)]) } : {}) }; });
}

// The page of a tier. Start levels are spread around the common steps (100 is Dread I, 120 Dread II), so the step counts and not the level.
export const pageOf = (i, t) => pageAt(Rebal.STEP?.[i]?.[t] ?? AFFIXES[i][4][t][0]);

// use: g(), shown() whether all is revealed, esc, pic, where(source) the places a level is found at, types { tag: name }
export function tierPages(use) {
  let page = 0;
  // What was found, as Map(entry -> Map(page -> tiers)). A reveal adds all there is up to PAGE_LAST.
  const real = part => { const out = new Map(), add = (id, p, t) => { if (!out.has(id)) out.set(id, new Map()); const m = out.get(id); if (!m.has(p)) m.set(p, []); if (!m.get(p).includes(t)) m.get(p).push(t); };
    if (part === 'base') for (const k in use.g().seen?.base || {}) { const at = k.lastIndexOf('-'), n = +k.slice(at + 1); add(k.slice(0, at), n, n); }
    else for (const k in use.g().seen?.tier || {}) { const [i, t] = k.split('-').map(Number); if (AFFIXES[i]?.[4][t] && !RETIRED[i]) add(i, pageOf(i, t), t); } return { out, add }; };
  const found = part => real(part).out;
  let whole = {}; const all = part => whole[part] ||= (() => { const out = new Map(); if (part === 'base') for (const e of [...plain, ...pieces]) { const m = new Map(); for (let p = 0; p <= PAGE_LAST; p++) if (pageRows(e, p).length) m.set(p, [p]); out.set(e.id, m); }
    else AFFIXES.forEach((a, i) => { if (RETIRED[i] || !a[1].length) return; const m = new Map(); a[4].forEach((_, k) => { const p = pageOf(i, k); if (p <= PAGE_LAST) m.set(p, [...(m.get(p) || []), k]); }); out.set(i, m); }); return out; })();
  const show = part => { const { out, add } = real(part); if (use.shown()) for (const [id, m] of all(part)) for (const [p, l] of m) for (const t of l) add(id, p, t); return out; };
  const pagesOf = m => [...new Set([...m.values()].flatMap(x => [...x.keys()]))].sort((a, b) => a - b);
  const settle = pages => { if (!pages.includes(page)) page = pages.filter(p => p < page).at(-1) ?? pages[0] ?? 0; };
  const label = pageName, full = (part, n) => part === 'affix' ? `${pageName(n)}, from ${n ? 'about ' : ''}item level ${pageFrom(n)}` : n < EARLY ? pageName(n) : `${pageName(n)}, item level ${pageFrom(n)} to ${pageTo(n)}`;
  const hop = (part, pages) => { const at = pages.indexOf(page), one = (n, text, dir) => `<button class="btn" data-do="bktier" data-v="${n ?? ''}" ${n == null ? 'disabled' : ''} aria-label="${n == null ? `No ${dir} tier found` : `${upper(dir)} tier, ${label(n)}`}">${text}</button>`;
    return `<div class="tierhop">${one(pages[at - 1], '‹ Previous', 'previous')}<label class="hide" for="bktier">Tier</label><select id="bktier" data-bk="tier">${pages.map(n => `<option value="${n}" ${n === page ? 'selected' : ''}>${full(part, n)}</option>`).join('')}</select>${one(pages[at + 1], 'Next ›', 'next')}</div>`; };
  // The same entry on the pages next to this one.
  const beside = (part, id, m) => { const l = [...(m.get(id)?.keys() || [])].sort((a, b) => a - b), at = l.indexOf(page), go = (n, text) => n == null ? '' : `<button class="btn" data-do="bktier" data-v="${n}">${text}</button>`; return l.length > 1 ? `<div class="btns">${go(l[at - 1], `‹ ${label(l[at - 1])}`)}${go(l[at + 1], `${label(l[at + 1])} ›`)}</div>` : ''; };
  const types = Object.keys(use.types), order = x => Math.min(...x.types.map(t => types.indexOf(t)));
  const byId = { base: Object.fromEntries([...plain, ...pieces].map((e, n) => [e.id, { kind: 'base', id: e.id, n, name: e.name, types: [Content.tagAt(e.slot, e.roots[0])], words: `${kindSay(e)} ${e.cls ? HERO_TEXT[e.cls].name : ''}`, e }])),
    affix: Object.fromEntries(AFFIXES.map((a, i) => [i, { kind: 'affix', id: i, n: i, name: lineOf(a[0]), types: a[1], words: a[3].join(' ') }]).filter(([i, x]) => !RETIRED[i] && x.types.length)) };
  // One entry on this page, ready for a card.
  function entry(part, id, m, was) {
    const x = byId[part][id], tiers = m.get(id).get(page), has = !!was.get(id)?.has(page);
    if (part === 'base') { const f = baseFacts(x.e, page), main = f.lines[0], dull = page && META[x.e.slot] ? `${pageName(page)} ` : ''; return { ...x, has, name: `${dull}${x.name}`, under: `${kindSay(x.e)}${x.e.cls ? `, only for a ${HERO_TEXT[x.e.cls].name}` : ''}${main && META[x.e.slot] ? `<br>${main[0]} ${main[1]}` : ''}`, it: { ...f.it, rar: 0 },
      body: () => `${f.lines.length ? `<h4>What the base gives and needs</h4><ul class="spots basefacts">${f.lines.map(([a, b]) => `<li><span class="soft">${a}</span><b>${b}</b></li>`).join('')}</ul>${META[x.e.slot] ? `<p class="soft small">${x.e.slot === 'weapon' ? 'The damage of the base is fixed. Only modifiers change it.' : main[0] === 'Base armor' ? 'Each find rolls its base armor in this range.' : ''}</p>` : ''}` : '<p class="soft">It has no numbers of its own. Everything it gives comes from its modifiers.</p>'}<div class="btns"><button class="btn" data-do="bkrolls" data-v="${x.types[0]}">Modifiers it can roll</button></div>${beside(part, id, m)}${use.where({ lvl: f.from, top: f.to, ways: ['drop', 'chest', 'shop'] })}` }; }
    const a = AFFIXES[id], l = tierFacts(id, [...tiers].sort((p, q) => p - q)), lo = Math.min(...l.map(t => t.lo)), hi = Math.max(...l.map(t => t.hi)), top = l.some(t => t.to == null) ? null : Math.max(...l.map(t => t.to)), side = a[2] === 'p' ? 'Prefix' : 'Suffix', know = was.get(id)?.get(page) || [];
    return { ...x, has, name: STATS[a[0]](range(lo, hi)), under: `${side} on ${and(a[1].map(t => use.types[t].toLowerCase()))}`, icon: 'trait',
      body: () => `<h4>${l.length > 1 ? 'Tiers' : 'Tier'} on this page</h4><ol class="tiers"><li class="soft small"><span>Name</span><span>Roll</span><span>Item level</span></li>${l.map(t => `<li><span>${use.esc(t.name)}${know.includes(t.t) ? '' : ' <small class="up">not found yet</small>'}${t.slow ? `<br><small class="soft">${range(...t.slow)}% slower attacks</small>` : ''}</span><b>${range(t.lo, t.hi)}</b><span>${t.to ? `${t.from} to ${t.to}` : `${t.from}+`}</span>${t.late ? `<small class="soft wide">${t.late.map(([at, r]) => `${range(...r)} at item level ${at}`).join(', ')}</small>` : ''}</li>`).join('')}</ol><p class="soft small">${side === 'Prefix' ? 'Its name goes before' : 'Its name goes after'} the name of a magic item.${l.some(t => t.late) ? ' These numbers grow with the item level.' : ''}${a[0] === 'holes' ? ' An item never gets more sockets than its base can have.' : ''}</p>${beside(part, id, m)}${use.where({ lvl: Math.min(...l.map(t => t.from)), top, ways: ['drop', 'chest', 'shop'] })}` };
  }
  return {
    parts: ['base', 'affix'], get page() { return page; }, turn(n) { page = n; },
    // Everything on the page of the chosen tier: { list, total, had, head, none }.
    view(part) {
      const m = show(part), was = found(part), pages = pagesOf(m); settle(pages); const n = [...all(part).values()].filter(x => x.has(page)).length, had = [...was.keys()].filter(id => byId[part][id] && was.get(id).has(page)).length;
      const list = [...m.keys()].filter(id => byId[part][id] && m.get(id).has(page)).map(id => entry(part, id, m, was)).sort((a, b) => order(a) - order(b) || a.n - b.n), end = page === pages.at(-1), what = part === 'base' ? 'base items' : 'modifiers';
      return { list, had, total: page > PAGE_LAST ? 0 : n, head: pages.length ? `${hop(part, pages)}<p class="soft small">${page > PAGE_LAST ? `${had} ${what} found in this tier.` : `${had} of ${n} ${what} found in this tier.`} ${end ? `The next page opens when you find ${part === 'base' ? 'an item' : 'a modifier'} of a higher tier.` : ''}</p>` : `<p class="soft">Nothing here yet. ${part === 'base' ? 'Every kind of item you find' : 'Every modifier on the items you find'} opens its page.</p>` };
    },
    // For the search over the whole game, and for links to an entry.
    names: part => [...show(part).keys()].filter(id => byId[part][id]).map(id => ({ id, name: byId[part][id].name, types: byId[part][id].types })),
    at(part, id) { const l = [...(show(part).get(part === 'affix' ? +id : id)?.keys() || [])].sort((a, b) => a - b); if (l.length && !l.includes(page)) page = l[0]; },
  };
}
