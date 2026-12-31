// How class gear works: which items are one, what they add, and how its uniques and rune words change a skill. Numbers and texts are in class-gear-data.js.
// sim.js calls this only while the switch is on, and hands over the few functions of its own that are needed here.
// An item of a class carries sk: [skill, levels]. The class is that of the skill.
import { dropRows, typeOf, TPS, SKILLS, BASES, EFFECTS, HERO_TEXT, bossy } from './content.js';
import { GEAR, KIT, UNIQUE, MAIN, pieceOf, armOk } from './class-gear-data.js';

export const classOf = it => it?.sk ? SKILLS[it.sk[0]]?.hero : null;
// Whether a hero of this class can use it. Everything that is not class gear is for everybody.
export const mine = (it, cls) => !it?.sk || classOf(it) === cls;
// For the item card: { id, n, text: '+2 to Needle Rain', who: 'Galewright' }, or null.
export const says = it => it?.sk ? { id: it.sk[0], n: it.sk[1], text: `+${it.sk[1]} to ${SKILLS[it.sk[0]].name}`, who: HERO_TEXT[classOf(it)].name } : null;
const sum = l => l.reduce((n, x) => n + x, 0);
// Helms and armor belong to the class whose attribute their base asks for.
const suited = (cls, slot, b) => { const k = slot !== 'weapon' && typeOf({ slot, b }); return !k || k[1] === MAIN[cls]; };
export const classesFor = (slot, b) => ['reaver', 'gale', 'rook'].filter(c => pieceOf(c, slot) && armOk(c, slot, BASES[slot][b]) && suited(c, slot, b));
// The skills an item of this level can raise. A weapon leaves out those that ask for another weapon.
export const skillsFor = (cls, slot, il) => Object.keys(SKILLS).filter(k => SKILLS[k].hero === cls && SKILLS[k].at[0] <= il && !(slot === 'weapon' && SKILLS[k].arms && !SKILLS[k].arms.includes(pieceOf(cls, 'arm'))));
export const oddsAt = il => GEAR.odds.findLast(o => o[0] <= il)?.slice(1) || GEAR.odds[0].slice(1);
// A base settles the class of a helm or armor, and every attribute drops equally often. So a base of the own attribute becomes class gear more often than others: over all three that gives GEAR.share, and GEAR.mine of it for the own class.
const pieceShare = (cls, can) => can.length > 1 ? GEAR.share : GEAR.share * 3 * (can[0] === cls ? GEAR.mine : (100 - GEAR.mine) / 2) / 100;
// What a new item adds, or null when it is an ordinary one. rnd() gives 0 to 1.
export function roll(cls, slot, b, il, rnd, free) {
  if (il < GEAR.from) return null; const can = classesFor(slot, b); if (!can.length || rnd() * 100 >= (free && slot !== 'weapon' ? pieceShare(cls, can) : GEAR.share)) return null;
  const others = can.filter(c => c !== cls), who = !others.length || (can.includes(cls) && rnd() * 100 < GEAR.mine) ? can.includes(cls) ? cls : can[0] : others[Math.floor(rnd() * others.length)];
  return sure(who, slot, il, rnd);
}
// The same for a piece that is made for a class.
export const from = GEAR.from;
export function sure(who, slot, il, rnd) {
  const l = skillsFor(who, slot, il), odds = oddsAt(il); let x = rnd() * sum(odds), n = 1; while (n < odds.length && (x -= odds[n - 1]) >= 0) n++;
  return [l[Math.floor(rnd() * l.length)], n];
}
// What a unique of a class adds, or null for any other unique.
export const uniqueRoll = (id, int) => UNIQUE[id] ? [UNIQUE[id].skill, int(...GEAR.unique)] : null;
// How often one of them is picked by this hero, compared with any other unique (1), or null for any other unique.
export const uniqueOdds = (id, cls) => !UNIQUE[id] ? null : GEAR.often * 3 * (UNIQUE[id].cls === cls ? GEAR.mine : (100 - GEAR.mine) / 2) / 100;
export const uniqueFor = (id, cls) => !UNIQUE[id] || UNIQUE[id].cls === cls;
export const wordFor = (w, it) => !w.cls || classOf(it) === w.cls;
// Whether what somebody else's item says is something this game could have made. Gives the checked pair, null for an ordinary item, or false.
export function sound(o) {
  const u = o.rar === 3 && UNIQUE[o.u]; if (o.sk == null) return u ? false : null;
  if (!Array.isArray(o.sk) || o.sk.length !== 2 || typeof o.sk[0] !== 'string' || !Object.hasOwn(SKILLS, o.sk[0]) || !Number.isInteger(o.sk[1])) return false; const [k, n] = o.sk, cls = SKILLS[k].hero;
  if (o.rar === 3) return u && u.skill === k && n >= GEAR.unique[0] && n <= GEAR.unique[1] ? [k, n] : false;
  return o.il >= GEAR.from && n >= 1 && n <= GEAR.most && classesFor(o.slot, o.b).includes(cls) && skillsFor(cls, o.slot, o.il).includes(k) ? [k, n] : false;
}
// The levels the worn items add, { skill: n }, or null.
export function plusOf(gear, both, cls) { let out = null; for (const k in gear) { const it = gear[k]; if (it?.sk && !(both && k === 'offhand') && classOf(it) === cls) (out ||= {})[it.sk[0]] = (out[it.sk[0]] || 0) + it.sk[1]; } return out; }
// Roughly how much more somebody does with these levels and effects, in percent, for whatever compares gear without a fight. Skills that are always on count by what they give.
export function worthOf(s, skills) {
  const top = Math.max(1, ...Object.keys(skills).filter(k => !SKILLS[k]?.passive).map(k => skills[k])), part = k => Math.min(1, (skills[k] || 0) / top); let n = 0;
  for (const k in s.plus || {}) if (!SKILLS[k].passive && SKILLS[k].aim !== 'self') n += GEAR.each * s.plus[k] * part(k);
  for (const id in s.fx || {}) { const e = EFFECTS[id]; if (e.by) n += e.worth * 100 * (e.all ? 1 : Math.max(0, ...e.by.map(part))); } return n;
}

// The numbers. They only read, so they can be worked out without the fight.
export function gearNumbers({ stats, near }) {
  const fx = (g, id) => stats(g).fx?.[id], close = g => near(g, KIT.umbrella.r).length > 0;
  return {
    fx, close,
    // What a skill does to one enemy over time, compared with the skill as it was.
    factor(g, id) {
      const s = stats(g); let q = 1; if (!s.fx) return q;
      if (fx(g, 'paid-in-red') && SKILLS[id]?.hero !== 'gale') q *= fx(g, 'paid-in-red') / 100;
      if (fx(g, 'one-more-thing') && KIT.grudge.skills.includes(id)) q *= 1 + fx(g, 'one-more-thing') / 100; // with one of the other two
      if (id === 'surge' && fx(g, 'inside-out')) q *= 1 + fx(g, 'inside-out') / 100; if (id === 'swarm' && fx(g, 'fetch')) q *= 1 + .5 * fx(g, 'fetch') / 100;
      if (id === 'fan' && fx(g, 'close-friends')) q *= 1 + 2 * fx(g, 'close-friends') / 100; return q; // three of five arrows
    },
  };
}
export function classGear(use) {
  const { near, dist, stats, strike, zap, emit, values, skillLevel, lasts, hushed, num } = use, { fx } = num;
  const more = (v, q) => ({ ...v, hit: v.hit.map(n => n * q) }), lay = (g, o) => g.run.fields.push({ t: 0, ...o }), at = (g, sec) => g.tick + Math.round(sec * TPS), level = (g, id) => Math.max(1, skillLevel(g, id));
  // What a hero remembers during a run. It starts again with every zone.
  const mem = g => g.run.kit ||= { used: {}, crier: 0, spark: 0, loose: 0 };
  const crowd = g => near(g, KIT.crier.r).filter(m => m.wake), due = g => fx(g, 'hear-ye') && mem(g).crier <= g.tick;
  return {
    // A skill starts.
    used(g, id) { if (fx(g, 'one-more-thing') && KIT.grudge.skills.includes(id)) mem(g).used[id] = g.tick; },
    // How much more a use of a skill does.
    power(g, id) { const v = fx(g, 'one-more-thing'); if (!v || !KIT.grudge.skills.includes(id)) return 1; const u = mem(g).used; return 1 + v / 100 * KIT.grudge.skills.filter(k => k !== id && u[k] != null && g.tick - u[k] <= KIT.grudge.sec * TPS).length; },
    // After a skill has done what it does.
    after(g, id) { if ((id === 'roar' || id === 'dread') && due(g)) { const h = g.hero; mem(g).crier = at(g, KIT.crier.every); emit(g, { k: 'blast', x: h.x, y: h.y, r: KIT.crier.r }); hushed(() => { for (const m of near(g, KIT.crier.r)) strike(g, m, fx(g, 'hear-ye'), id); }); } },
    // Whether a roar is wanted for its blow, although it still lasts.
    calls: g => !!due(g) && crowd(g).length > 0,
    // Needle Rain has met an enemy. wet: whether it was soaked before.
    needle(g, m, wet) {
      const v = fx(g, 'first-thunder'), k = v && mem(g); if (!v || !wet || k.spark > g.tick) return; k.spark = at(g, KIT.thunder.every);
      const old = g.run.fields.filter(f => f.k === 'spark' && f.free); if (old.length >= KIT.thunder.most) g.run.fields = g.run.fields.filter(f => f !== old[0]);
      const own = values(g.hero, 'seeds', level(g, 'seeds')); lay(g, { k: 'spark', x: m.x, y: m.y, from: [m.x, m.y], life: lasts(g, 'seeds', own) * TPS, v: more(own, v / 100), free: 1 });
    },
    // An arrow has hit: the flocks go there and strike once more.
    arrow(g, m) {
      const v = fx(g, 'fetch'); if (!v || m.hp <= 0) return;
      for (const f of g.run.fields) if (f.k === 'swarm' && f.t < f.life) { f.on = m.id; if ((f.peck || 0) > g.tick || m.hp <= 0) continue; f.peck = at(g, KIT.errand.every); hushed(() => zap(g, m, 'swarm', more(f.v, v / 100))); }
    },
    // The hero hops away from p.
    hop(g, p) { const v = fx(g, 'left-behind'), k = v && mem(g); if (!v || k.loose > g.tick) return; k.loose = at(g, KIT.loose.every); lay(g, { k: 'wire', x: p.x, y: p.y, life: SKILLS.wire.life * TPS, v: more(values(g.hero, 'wire', level(g, 'wire')), v / 100), free: 1 }); use.newest(g, 'wire', SKILLS.wire.most + KIT.loose.more); },
    catches: KIT.loose.r, snares: g => fx(g, 'left-behind') ? KIT.loose.more : 0,
    // Whether a free snare can hold this enemy. It remembers that it did.
    holds(g, f, m) { if (!f.free) return true; if (m.freed > g.tick) return false; m.freed = at(g, KIT.loose.every); return true; },
    // Loose Handful: how wide it spreads, and what an arrow does to an enemy that others have hit.
    wide: g => fx(g, 'close-friends') ? KIT.five.wide : 1,
    again: g => fx(g, 'close-friends') / 100 || 0,
    // More damage from the hero to an enemy with a sickness.
    sick(g, m) { const v = fx(g, 'going-round'); return v ? 1 + v / 100 * ((m.venom > 0) + (m.wet > 0 || m.burn > 0)) : 1; },
    // The part of a blow that arrives while somebody is close.
    kept(g) { const v = fx(g, 'under-the-ribs'); return v && num.close(g) ? 1 - v / 100 : 1; },
    // The automatic hero makes something of these items with any rules. Whether a step back becomes a hop now:
    hops: g => !!fx(g, 'left-behind') && mem(g).loose <= g.tick,
    // Whether it walks up to an enemy before using a skill: with the umbrella until somebody is close, with Close Friends to one strong enemy.
    nearer(g, id, t, d) { if (g.hero.hp < stats(g).maxHp * .4) return false; return fx(g, 'inside-out') ? SKILLS[id].hero === 'gale' && d > KIT.umbrella.r + t.r && !num.close(g) : id === 'fan' && !!fx(g, 'close-friends') && (bossy(t) || !!t.mod) && d > 3.5; },
    // Three Grudges: the one of the three that waited longest goes before a blow at the same enemy that isn't much stronger.
    instead(g, id, t, d) {
      if (!fx(g, 'one-more-thing') || !['melee', 'around'].includes(SKILLS[id].aim) || SKILLS[id].cd > 6) return null; const u = mem(g).used, hit = k => use.skillDamage(g, k, t)?.hit * (KIT.grudge.skills.includes(k) ? this.power(g, k) : 1) || 0, now = hit(id);
      return KIT.grudge.skills.filter(k => use.ready(g, k) && d <= use.reach(g, k) + t.r - .3 && hit(k) >= .7 * now).sort((a, b) => (u[a] ?? -1) - (u[b] ?? -1))[0] || null;
    },
    // Whether the automatic hero should use a skill now: true or false, or null where the usual reasons hold.
    worth(g, id, t) { if (id !== 'swarm' || !fx(g, 'fetch')) return null; const all = g.run.fields.filter(f => f.k === 'swarm' && f.t < f.life); return all.length < SKILLS.swarm.most || all.some(f => f.life - f.t < TPS); },
  };
}
