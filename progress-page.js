// The Progress page of the Hero tab: totals, best finds, achievements and the odds of the next upgrade. What is counted is in progress.js.
import * as S from './sim.js';
import * as G from './gear.js';
import { DROPS, LEADERS, MONSTERS, RANK, RARITY, SLOTS, slotOf, ZONES, LAST, END } from './content.js';
import { PROGRESS, DEEDS, ALL, GOALS4, progressOf, bestFinds, gainFor, lately, deed, earned, possible, eyeOpen, plugGain, playTime } from './progress.js';

// ---------- what a find adds to the build ----------
const log = (a, b) => Math.log(Math.max(b, .01) / Math.max(a, .01));
// Against what is worn at that moment, in the best place for it. Null for a weapon of another class.
export function gainOf(g, it, el) {
  if (!S.suits(g, it)) return null; const x = G.about(g, it), now = g.hero.gear, at = (k, e) => log(G.measure(g, now, k, e), x.after(k, e));
  return [at('dps', el), at('tough'), log(100 + G.measure(g, now, 'find'), 100 + x.after('find'))];
}

// ---------- the odds of an upgrade ----------
// A copy of the game to roll items in, so that looking never changes what drops next. Shrines and other short blessings don't count.
export function shadow(g, seed = 1) {
  const gear = Object.fromEntries(Object.entries(g.hero.gear).filter(([, i]) => i).map(([k, i]) => [k, { ...i, lock: false }])), run = g.run ? { ...g.run, mons: [], things: [], fields: [], items: [], marks: [], shots: [] } : null;
  return { ...g, ev: null, d: null, run, nextId: 1e12, rng: { ...g.rng, loot: g.rng.loot.map((n, i) => (n ^ Math.imul(seed + i, 0x9E3779B1)) >>> 0) }, hero: { ...g.hero, gear, bless: null, boons: {}, keen: 0 } };
}
// Whether the hero would be better off with this item right now, for a goal as the screens name them.
export function isBetter(g, aim, it) {
  it.hid = false; if (!S.suits(g, it) || S.canWear(g, it)) return false; const a = G.aimOf(aim.key, aim.el);
  if (!a) return !!aim.who && G.helps(g, aim.who, it, aim.key); if (!a.strict) return !!G.upgradeFor(g, a.how, a.el, [it]);
  return G.about(g, it).after(a.k, a.el) > G.measure(g, g.hero.gear, a.k, a.el) * 1.002 + .001;
}
const RARE_SLOTS = ['weapon', 'weapon', 'offhand', 'helm', 'body', 'hands', 'belt', 'feet', 'ring', 'ring', 'amulet']; // as rareSlot in sim.js: a rare drop is never a charm
// Works out how likely one kill brings an upgrade. How often each rarity drops is known exactly, so only "is an item of this rarity better" is found by trying items. Call step() until done.
export function oddsFor(g, aim, enough = 1000) {
  const q = shadow(g, g.tick), z = g.zone, zone = ZONES[z], lvl = S.here(g), peril = g.peril, reach = ZONES.flatMap((z, i) => z.boss && i <= g.unlocked ? [i] : []).at(-1) ?? LAST, lead = LEADERS.find(l => l.id === zone.lead), pools = {}, r = q.rng.loot;
  const pool = (l, rar, only) => pools[`${l}:${rar}:${only || ''}`] ||= { l, rar, only, n: 0, hit: 0, slots: {} };
  const rows = [
    { k: 'normal', name: 'Normal enemy', from: 'normal', lvl }, { k: 'champion', name: 'Champion', from: 'champion', lvl: lvl + RANK.champion.lvl },
    { k: 'leader', name: zone.boss || !lead ? 'Zone leader' : lead.name, sub: 'Sub-boss', from: 'leader', lvl: lvl + RANK.leader.lvl, gives: !zone.boss && lead?.gives ? lead : null },
    { k: 'boss', name: MONSTERS[ZONES[reach].mons[0]].name, sub: 'Act boss', from: 'boss', lvl: S.zoneLevel(reach, peril) + RANK.boss.lvl, zone: reach, sure: DROPS.boss.sure },
  ].map(o => { const own = o.k === 'boss' ? { ...q, run: null } : q, x = { ...DROPS[o.from] }, more = o.k === 'champion' || o.k === 'leader' ? S.usualFinds(o.k, o.lvl) : 1; x.unique *= more; x.rare *= more; const u = x.unique * S.dropLuck(own, 'unique', ...(o.k === 'boss' ? [peril] : [])), ra = x.rare * S.dropLuck(own, 'rare', ...(o.k === 'boss' ? [peril] : [])), share = [x.plain, Math.max(0, 1 - x.plain - u - ra), ra, u];
    return { ...o, more, items: x.items, share, luck: S.dropLuck(own, 'unique', ...(o.k === 'boss' ? [peril] : [])), pools: share.map((s, rar) => s > 0 || (o.sure && rar === 2) ? pool(o.lvl, rar) : null), gift: o.gives ? pool(o.lvl, 3, o.gives.gives) : null }; });
  const all = Object.values(pools), full = p => p.n >= enough;
  const one = p => { const it = S.makeItem(q, p.l, p.rar, p.only ? null : p.rar === 2 ? RARE_SLOTS[Math.floor(p.n % RARE_SLOTS.length)] : undefined, null, p.only); p.n++; if (isBetter(q, aim, it)) { p.hit++; p.slots[it.slot] = (p.slots[it.slot] || 0) + 1; } };
  const chance = p => p && p.n ? p.hit / p.n : 0;
  return {
    get done() { return all.every(full); }, get part() { return all.reduce((n, p) => n + Math.min(1, p.n / enough), 0) / all.length; }, lvl, zone: z, peril,
    step(ms = 20) { const end = performance.now() + ms; do { const p = all.filter(p => !full(p)).sort((a, b) => a.n - b.n)[0]; if (!p) return; for (let i = 0; i < 4; i++) one(p); } while (performance.now() < end); },
    // chance: that one kill brings at least one upgrade. slot: where it most likely is. few: too few hits to be sure, so `under` is what it surely stays below.
    rows: () => rows.map(o => {
      const each = share => share.reduce((n, s, rar) => n + s * chance(o.pools[rar]), 0), any = each(o.share), sure = o.sure ? each([0, 0, 1 - o.share[3], o.share[3]]) : any, n = o.items < 1 ? 1 : o.items, k = o.sure || 0;
      let miss = o.items < 1 ? 1 - o.items * any : (1 - sure) ** k * (1 - any) ** (n - k); if (o.gift) miss *= 1 - Math.min(1, o.gives.odds * o.more * o.luck) * chance(o.gift);
      const by = {}; o.pools.forEach((p, rar) => { if (p?.n) for (const s in p.slots) by[s] = (by[s] || 0) + (o.sure && rar === 2 ? (o.share[2] + k / n * (o.share[0] + o.share[1])) : o.share[rar]) * p.slots[s] / p.n; }); const top = Object.entries(by).sort((a, b) => b[1] - a[1])[0], total = Object.values(by).reduce((a, b) => a + b, 0);
      return { k: o.k, name: o.name, sub: o.sub, lvl: o.lvl, zone: o.zone, chance: 1 - miss, hits: o.pools.reduce((n, p) => n + (p?.hit || 0), 0), slot: top && [top[0], top[1] / total] };
    }),
  };
}

// ---------- the page ----------
const num = n => Math.round(n).toLocaleString('en-US'), short = n => n >= 1e6 ? `${+(n / 1e6).toFixed(1)}m` : n >= 1e5 ? `${Math.round(n / 1e3)}k` : num(n), some = n => n >= 10 ? num(n) : String(+n.toFixed(1));
const time = s => s >= 3600 ? `${num(Math.floor(s / 3600))}h ${Math.floor(s % 3600 / 60)}m` : `${Math.floor(s / 60)}m`, clock = s => `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;
const by = v => { const n = 100 * (Math.exp(v) - 1); return `${n > 0 ? '+' : '−'}${Math.abs(n) >= 10 ? Math.round(Math.abs(n)) : Math.abs(n).toFixed(1)}%`; };
const PARTS = { sum: 'Overview', finds: 'Best finds', deeds: 'Achievements', odds: 'Upgrade odds' };
const oneIn = c => c >= .995 ? 'Almost every kill' : c >= .4 ? `${Math.round(c * 100)}% of kills` : `1 in ${num(1 / c)}`;
export const deedSays = e => { const d = ALL.find(d => d.id === e.id); return `<strong>${d.name}${d.steps.length > 1 ? ` ${e.step}` : ''}</strong><br>${num(e.at)} ${d.what}`.replace(/ % /, '% ') + (e.id === 'bosses' && e.step === 1 ? '. You can now see your upgrade odds' : ''); };
// u: g, icon, chip, nicheOf, traits, ask, esc, tag(level), goal() -> { key, el, who, name }, has(page id), level(), upgrades() -> [[name, value, page id, part from 0 to 1]]
export function progressScreen(u) {
  let part = 'sum', last = 10, how = 'all', odds = null, key = '';
  plugGain((g, it) => gainOf(g, it, u.goal().el));
  const bar = v => `<span class="pgbar"><i style="width:${Math.max(0, Math.min(100, 100 * v)).toFixed(1)}%"></i></span>`;
  function overview(g) {
    const p = progressOf(g), a = lately(g, 10), b = lately(g, 100), s = p.sum, k = Math.max(1, s.runs), all = { runs: s.runs, won: 100 * (1 - s.lost / k), secs: s.secs / k, kills: s.kills / k, rare: s.rare / k, unique: s.unique, hour: null }, box = (n, t) => `<div><b>${n}</b>${t}</div>`;
    const row = (n, f) => `<tr><th scope="row">${n}</th>${[a, b, all].map(x => `<td>${x.runs ? f(x) : '–'}</td>`).join('')}</tr>`;
    return `<div class="nums pgnums">${box(time(playTime(g)), 'played')}${box(short(g.kills), 'kills')}${box(short(g.runs), 'zones cleared')}${box(short(g.champs), 'champions')}${box(short(g.bossKills), 'act boss wins')}${box(short(g.deaths), 'defeats')}</div>
    <h3>Your runs</h3><table class="pgt"><thead><tr><td></td><th scope="col">Last 10</th><th scope="col">Last 100</th><th scope="col">All</th></tr></thead><tbody>${row('Won', x => `${Math.floor(x.won)}%`)}${row('Time', x => clock(x.secs))}${row('Kills', x => some(x.kills))}${row('Rares a run', x => some(x.rare))}${row('Uniques', x => num(x.unique))}${row('Gold an hour', x => x.hour == null ? '–' : short(x.hour))}</tbody></table>
    <p class="soft small">A run is one visit to a zone, a map or a Rift floor, won or lost.${p.from ? ' Your hero is older than this page, so runs, finds and win streaks count from the update that added it.' : ''}</p>
    <h3>Upgrades</h3>${u.upgrades().filter(x => u.has(x[2])).map(([n, v, id, q]) => `<div class="row pgup"><div><strong>${n}</strong><br><span class="soft small">${v}</span>${q == null ? '' : bar(q)}</div><button class="btn" data-do="page" data-v="${id}" aria-label="Open ${n}">Open</button></div>`).join('')}`;
  }
  const goalKey = () => { const k = u.goal().key.replace('!', '').split(':')[0]; return GOALS4[k] ? k : 'even'; };
  function finds(g) {
    const n = last || Infinity, build = how === 'build' && last, goal = build ? goalKey() : null, l = bestFinds(g, n, goal), p = progressOf(g);
    const card = (f, i) => { const it = f.it, own = Object.values(g.hero.gear).some(x => x?.id === it.id && x.name === it.name) ? 'Worn' : [...g.bag, ...g.stash.flatMap(t => t.items)].some(x => x.id === it.id && x.name === it.name) ? 'Owned' : '';
      return `<button class="look pgfind ${i ? '' : 'first'}" data-do="pgfind" data-v="${p.finds.indexOf(f)}">${u.nicheOf(it, '', 0).replace(/^<button/, '<span').replace(/<\/button>$/, '</span>')}<span><strong class="r${it.word ? 'w' : it.rar}">${u.esc(it.name)}</strong><br><span class="soft small">${RARITY[it.rar]}, level ${it.il}, roll ${it.gr}%</span><br><span class="small ${build ? 'up' : 'soft'}">${build ? gains(f, goal) : `${ZONES[f.z]?.name || ''}, Peril ${num(f.pr)}`}</span></span><span class="pgscore">${build ? '' : `<b>${num(f.s)}</b>score`}${own ? `<em>${own}</em>` : ''}</span></button>`; };
    return `<div class="chips">${[[10, 'Last 10 runs'], [100, 'Last 100 runs'], [0, 'All time']].map(([v, t]) => u.chip('pglast', v, last === v, t)).join('')}</div>${last ? `<div class="chips">${u.chip('pghow', 'all', how === 'all', 'Best overall')}${u.chip('pghow', 'build', how === 'build', 'Best for my build')}</div>` : ''}
    <p class="soft small">${build ? `What helped your goal most, against what you wore when you found it: <strong>${u.goal().name}</strong>.` : 'The score combines item level, rarity and roll quality. A rare with a great roll can beat a weak unique.'}</p>
    ${l.map(card).join('') || `<p class="soft">${build ? 'Nothing better than your gear turned up in these runs.' : 'No finds yet. Items count once they are revealed.'}</p>`}
    ${build ? '' : `<details><summary>How the score works</summary><p class="soft small">Item level plus 10, times the rarity (magic ${PROGRESS.rare[1]}, rare ${PROGRESS.rare[2]}, unique ${PROGRESS.rare[3]}), times the roll: half at 0% and one and a half at 100%.</p></details>`}`;
  }
  const gains = (f, goal) => { const [d, t, m] = f.g, l = [[d, 'damage'], [t, 'toughness'], [goal === 'find' ? m : 0, 'magic find']].filter(([v]) => Math.abs(v) >= .005); return l.map(([v, n]) => `${by(v)} ${n}`).join(', '); };
  function show(i) {
    const g = u.g, f = progressOf(g).finds[i]; if (!f) return; const it = f.it, k = gainFor(f, goalKey()) ? gains(f, goalKey()) : '';
    u.ask(`<span class="r${it.word ? 'w' : it.rar}">${u.esc(it.name)}</span>`, `<p class="soft">${RARITY[it.rar]} ${slotOf(it).toLowerCase()}, item level ${it.il}. Found in ${ZONES[f.z]?.name || 'the field'} at Peril ${num(f.pr)}, when you were level ${f.lvl}.</p>${k ? `<p class="up">Against your gear then: ${k}</p>` : ''}${u.traits(it)}`);
  }
  function deeds(g) {
    return `<div class="rank"><div class="lv"><small>Earned</small><b>${earned(g)}</b></div><div>${bar(earned(g) / possible)}<span class="soft">of ${possible} steps. All your heroes share them, and each hero counts on its own.</span></div></div>
    ${Object.entries(DEEDS).map(([t, l]) => `<h3>${t}</h3>${l.map(([id]) => { const d = deed(g, ALL.find(x => x.id === id)), at = d.next ?? d.steps.at(-1), unit = d.what.startsWith('%') ? '%' : '', what = d.what.replace(/^% /, ''), from = d.step ? d.steps[d.step - 1] : 0;
      return `<div class="row deed ${d.step ? 'has' : ''} ${d.next ? '' : 'full'}"><span class="niche ${d.step ? 'r' + (d.next ? 1 : 2) : 'empty'}">${u.icon(d.icon)}</span><div><strong>${d.name}</strong><br><span class="soft small">${num(Math.min(d.best, d.next ?? d.best))}${unit}${d.next ? ` of ${num(at)}${unit}` : ''} ${what}${d.now < d.best ? `, this hero ${num(d.now)}${unit}` : ''}</span>${d.next ? bar((d.best - from) / (at - from)) : ''}</div><span class="pips2" role="img" aria-label="${d.step} of ${d.steps.length} steps">${d.steps.map((_, i) => `<i class="${i < d.step ? 'on' : ''}"></i>`).join('')}</span></div>`; }).join('')}`).join('')}`;
  }
  // The odds belong to one hero, outfit, goal and place. Anything else starts them again.
  const oddKey = (g, a) => JSON.stringify([g.hero.cls, g.hero.lvl, g.hero.attr, g.hero.skills, a.key, G.partsKey(g, a.el), a.who?.equip, S.here(g), g.zone, g.peril, g.unlocked, Object.values(g.hero.gear).map(i => [i?.id, i?.cor?.k, i?.set]), Math.round(S.magicFind(shadow(g)))]);
  function work() { const g = u.g; if (part !== 'odds' || !eyeOpen(g) || g.puzzle) return; const a = u.goal(), k = oddKey(g, a); if (k !== key) { key = k; odds = oddsFor(g, a); } if (!odds.done) odds.step(); }
  function chances(g) {
    if (!eyeOpen(g)) return `<div class="folk pglock"><span class="niche empty">${u.icon('search')}</span><div><h3>Appraiser's eye</h3><p class="soft">Beat the Sluicekeeper once to learn how likely your next upgrade is: for normal enemies, champions, sub-bosses and act bosses, judged by what you optimize for.</p></div></div>`;
    if (!odds) work(); const rows = odds.rows(), a = u.goal(), kills = lately(g, 10).kills, normal = rows[0].chance, lead = rows[2].chance, boss = ZONES[g.zone].boss, champs = Math.min(kills / 4, (ZONES[g.zone].packs - 1) * RANK.champion.chance * 1.5), run = kills && !boss ? 1 - (1 - normal) ** Math.max(0, kills - 1 - champs) * (1 - rows[1].chance) ** champs * (1 - lead) : 0;
    return `<p>How likely one kill drops something better than what you wear, for <strong>${a.name}</strong>. <button class="link" data-do="page" data-v="gear">Change goal</button></p><p class="soft small">${ZONES[g.zone].name} at Peril ${num(g.peril)}, with your magic find.</p>
    ${rows.map(r => `<div class="row pgodd"><div><strong>${r.name}</strong> ${u.tag(r.lvl)}<br><span class="soft small">${[r.sub, r.zone != null && r.zone !== g.zone ? ZONES[r.zone].name : '', r.slot && r.hits >= 5 ? `${Math.round(100 * r.slot[1])}% of upgrades: ${SLOTS[r.slot[0]].toLowerCase()}` : ''].filter(Boolean).join(', ') || '&nbsp;'}</span></div><span class="pgbig">${r.chance ? `<b>${oneIn(r.chance)}</b><small>${r.chance >= .4 ? '' : `${+(100 * r.chance).toPrecision(2)}%`}</small>` : `<b>${odds.done ? 'Very rare' : '…'}</b>`}</span></div>`).join('')}
    ${run > 0 ? `<p class="pgsum">About <strong>one upgrade every ${run > .67 ? 'run' : `${num(1 / run)} runs`}</strong> in this zone, with the ${num(kills)} kills a run you make now.</p>` : ''}
    <p class="soft small">${odds.done ? 'Worked out by trying thousands of possible drops against your gear.' : `Trying possible drops against your gear, ${Math.floor(100 * odds.part)}% done.`} Only items you can wear right now count. Chests, bounties and other rewards come on top.</p>`;
  }
  return {
    page: () => { const g = u.g; return `<div class="chips pgtabs">${Object.entries(PARTS).map(([k, n]) => u.chip('pgpart', k, part === k, n)).join('')}</div>${{ sum: overview, finds, deeds, odds: chances }[part](g)}`; },
    // Asked five times a second while the page is open, so the odds go on from here.
    get key() { const g = u.g; if (!PROGRESS.on) return ''; work(); const p = progressOf(g); return [part, last, how, p.n, p.finds.length, p.finds.at(-1)?.it.id, u.goal().key, part === 'odds' && odds ? key + Math.floor(odds.part * 20) : '', part === 'sum' || part === 'deeds' ? Math.floor(g.tick / 200) : ''].join(); },
    open: k => { part = k; },
    DO: { pgpart: k => { part = k; const b = globalThis.document?.getElementById('body'); if (b) b.scrollTop = 0; }, pglast: v => { last = +v; }, pghow: v => { how = v; }, pgfind: v => show(+v) },
  };
}
