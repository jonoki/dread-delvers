// Learned rules: what every kind of enemy teaches the hero once it is known well enough (LORE.steps.teach). They take no rule slot and each kind has one switch.
// They act before the player's own rules whenever they apply. Only rules that save the hero (run away, go to town, help the mercenary up) go first.
// Every kind teaches its weakness: a skill of that type takes the place of the attack the rules would use now, if it really does more. Some teach a trick as well:
//   stop: stun, freeze or finish it while its strong attack winds up. gap: stand between the arrows of a fan. roll: roll to where the hero can go on fighting.
import { SKILLS, MONSTERS, DODGE, TELLS, TPS } from './content.js';
import { flowOf } from './sluice.js';
// better: how much more the other attack must do. spare: the part of the spirit that is kept for the rules. clear: paces from an arrow's line. quiet: seconds before the same enemy is announced again, apart: before any other is.
// blow: the part of its life an attack must take to break off what an enemy is winding up. reel: seconds it reels afterwards. again: seconds before the same enemy can be broken off like that again.
export const TEACH = { better: 1.35, spare: .3, clear: .68, quiet: 45, apart: 8, blow: .12, reel: .7, again: 6, lee: .8, walk: 2.5 };
const STOP = ['brute', 'hullback', 'sexton', 'drifthound', 'piper', 'gravebound', 'husk', 'gnaw', 'ember', 'silt', 'snowgnaw', 'drowned', 'bonehusk', 'palehusk', 'netter', 'thorn', 'cinder', 'wisp', 'emberwisp', 'rimearcher'];
const TRICKS = { ...Object.fromEntries(STOP.map(k => [k, ['stop']])), marrow: ['gap'], hangfrost: ['gap'], toll: ['lee', 'roll'] };
export const LESSONS = Object.fromEntries(Object.entries(TRICKS).filter(([k]) => MONSTERS[k]));
// Whether an attack hits several enemies at once.
export const wide = id => ['arc', 'fan', 'topple'].includes(id) || ['around', 'point', 'sparks'].includes(SKILLS[id]?.aim);
const HITS = ['melee', 'around', 'shot', 'point'], STUNS = ['stomp', 'topple', 'pin', 'deadfall'];
const off = new Set((globalThis.process?.env?.TRICKS_OFF || '').split(',')); // for tools that measure one trick at a time
export function lessons({ knows, ready, reach, begin, near, dist, sees, flies, clear, open, move, immune, skillDamage, duration, cooldown, cost, worthIt, stats, notice, walkTo, inReach, plain, pace, rollOf, bossy, emit, tells, shrugs }) {
  const taught = (g, kind) => !!LESSONS[kind] && knows(g, kind, 'teach'), on = (g, kind) => taught(g, kind) && !g.unlearned?.[kind], can = (g, m, trick) => !off.has(trick) && LESSONS[m.kind]?.includes(trick) && on(g, m.kind);
  // Counts what a learned rule did, and announces it now and then.
  function used(g, kind, trick, more = 0) {
    const o = (g.taught ||= {})[kind] ||= {}; o[trick] = (o[trick] || 0) + 1; if (more) o.more = (o.more || 0) + more;
    const said = g.run.said ||= {}; if (said[kind] > g.tick - TEACH.quiet * TPS || said.any > g.tick - TEACH.apart * TPS) return; said[kind] = said.any = g.tick; emit(g, { k: 'taught', kind, trick, x: g.hero.x, y: g.hero.y });
  }
  // A wind-up the hero went for counts as broken off once it ends before its time.
  function settle(g) { const o = g.run.tried; if (!o) return; const gone = o.m.hp <= 0 || !o.m.act || !['strong', 'rush'].includes(o.m.act.k); if (gone && g.tick < o.till) used(g, o.m.kind, 'stop'); if (gone || g.tick >= o.till) g.run.tried = null; }
  // What an attack does in each second spent on it, now that it is ready. A wide one counts everybody it would hit.
  function worth(g, id, m) {
    const d = skillDamage(g, id, m); if (!d) return 0; if (id === 'basic') return d.dps; const len = duration(g, id);
    return (d.dps * Math.max(len, cooldown(g, id)) + (d.over || 0) * TPS) / len * (wide(id) ? 1 + .7 * Math.min(4, near(g, 2.2, m).length - 1) : 1);
  }
  function usable(g, id, t) {
    const h = g.hero, k = SKILLS[id], d = dist(h, t); if (!HITS.includes(k.aim) || !ready(g, id) || !worthIt(g, id, t) || (k.el && immune(t, k.el))) return false;
    if (d > reach(g, id) + t.r - .3) return false; return k.aim === 'shot' ? flies(g.run, h, t, k.speed) : sees(g.run, h, t);
  }
  const own = g => Object.keys(g.hero.skills).filter(id => g.hero.skills[id] > 0 && SKILLS[id] && !SKILLS[id].passive && HITS.includes(SKILLS[id].aim));
  // The attack that takes the place of `id` against t, or null. Called where a rule is about to attack.
  function better(g, id, t) {
    if (!t || !on(g, t.kind)) return null; const weak = off.has('weak') ? null : MONSTERS[t.kind].weak; if (!weak) return null;
    if (id !== 'basic' && !HITS.includes(SKILLS[id]?.aim)) return null; if (id !== 'basic' && SKILLS[id].el === weak) return null;
    const h = g.hero, full = stats(g).maxSp, was = worth(g, id, t), one = skillDamage(g, id, t); if (one && one.hit * (one.land ?? 1) > t.hp && (id === 'basic' || !wide(id))) return null;
    let b = null, most = was * TEACH.better; for (const o of own(g)) if (o !== id && SKILLS[o].el === weak && usable(g, o, t) && (h.sp - cost(g, o) > full * TEACH.spare || cost(g, o) <= (id === 'basic' ? 0 : cost(g, id)))) { const v = worth(g, o, t); if (v > most) { most = v; b = o; } }
    if (!b) return null; h.lesson = t.kind; h.trick = 'weak'; used(g, t.kind, 'weak', Math.min(2, was ? most / was - 1 : 2)); return b;
  }
  // Moments until an attack lands on t.
  const lands = (g, id, t) => { const k = SKILLS[id], len = id === 'lunge' ? 7 : Math.floor(duration(g, id) * .5); return len + (k?.aim === 'shot' ? dist(g.hero, t) / k.speed * TPS : 0) + (k?.wait || 0) * TPS + 1; };
  // A leap counts too where an attack only has to arrive in time.
  const arrives = (g, id, t) => SKILLS[id].aim === 'leap' ? ready(g, id) && dist(g.hero, t) > 2 && dist(g.hero, t) < SKILLS[id].range && clear(g.run, g.hero, t) : usable(g, id, t), all = g => g.hero.skills.lunge > 0 ? [...own(g), 'lunge'] : own(g);
  const frozen = (g, id, t) => SKILLS[id].el === 'cold' && t.wet > 0 && !t.rank && !(t.thaw > g.tick);
  function stop(g, list) {
    const h = g.hero; let b = null, soon = 1e9; for (const m of list) if (can(g, m, 'stop') && !bossy(m) && !(m.stun > 0) && (m.act?.k === 'strong' || m.act?.k === 'rush')) { const left = m.act.at - m.act.t; if (left < soon) { soon = left; b = m; } } if (!b) return false;
    let id = null, how = 'stun', least = 1e9; for (const o of all(g)) if (arrives(g, o, b) && lands(g, o, b) < soon && (STUNS.includes(o) || frozen(g, o, b))) { if (cost(g, o) < least) { least = cost(g, o); id = o; } }
    if (!id) { how = 'finish'; for (const o of all(g)) if (arrives(g, o, b) && lands(g, o, b) < soon && cost(g, o) < least) { const d = skillDamage(g, o, b); if (d && d.hit * .85 > b.hp) { least = cost(g, o); id = o; } } }
    if (!id && !(b.reeled > g.tick)) { how = 'break'; for (const o of ['basic', ...all(g)]) if ((o === 'basic' ? inReach(g, b) : arrives(g, o, b)) && lands(g, o, b) < soon) { const d = skillDamage(g, o, b), c = o === 'basic' ? 0 : cost(g, o); if (d && d.hit * .85 > b.max * TEACH.blow && c < least) { least = c; id = o; } } }
    if (!id) return false; h.rule = -1; h.lesson = b.kind; h.trick = 'stop'; g.run.tried = { m: b, till: g.tick + soon }; if (how === 'break') b.aimed = g.tick + Math.ceil(lands(g, id, b)) + 3; if (id === 'basic') plain(g, b); else begin(g, id, b); return true;
  }
  // Every blow that lands on m, with its damage. One aimed at a wind-up that takes enough of its life breaks it off.
  function struck(g, m, n) {
    if (!(m.aimed >= g.tick) || n < m.max * TEACH.blow || !(m.act?.k === 'strong' || m.act?.k === 'rush')) return; m.aimed = 0; m.reeled = g.tick + TEACH.again * TPS; if (shrugs(g, m)) return;
    m.act = null; m.stun = Math.max(m.stun || 0, Math.round(TEACH.reel * TPS)); emit(g, { k: 'broke', x: m.x, y: m.y, id: m.id });
  }
  // Steps out of the three lines of a fan, into the nearest gap or past the outer arrow.
  function gap(g, list) {
    const h = g.hero, run = g.run; for (const m of list) {
      const a = m.act; if (!(a?.how === 'fan') || !can(g, m, 'gap')) continue; notice(g, tells(m), a); if (a.luck > DODGE.most) continue; // no roll answers a fan, so there is nothing to practise: whoever knows it sees it as often as the best practised roll
      const o = MONSTERS[m.kind].strong, d = dist(h, m), now = Math.atan2(h.y - m.y, h.x - m.x), side = q => Math.abs(Math.sin(now - a.to - q * o.spread)) * d; if (d > 9 || ![-1, 0, 1].some(q => side(q) < TEACH.clear && Math.cos(now - a.to - q * o.spread) > 0)) continue;
      const past = o.spread + Math.asin(Math.min(1, TEACH.clear / Math.max(d, .9))), ways = [...(Math.sin(o.spread / 2) * d >= TEACH.clear * .8 ? [-o.spread / 2, o.spread / 2] : []), -past, past].map(q => ({ x: m.x + Math.cos(a.to + q) * d, y: m.y + Math.sin(a.to + q) * d })).sort((p, q) => dist(p, h) - dist(q, h));
      const v = pace(g), time = a.at - a.t + d / MONSTERS[m.kind].shot * TPS, to = ways.find(p => dist(p, h) / v < time && [.33, .66, 1].every(n => open(run, h.x + (p.x - h.x) * n, h.y + (p.y - h.y) * n, .3))); if (!to) continue;
      const l = dist(to, h), n = Math.min(v, l); if (l < .05) continue; h.fx = (to.x - h.x) / l; h.fy = (to.y - h.y) / l; h.moving = 3; move(run, h, h.fx * n, h.fy * n, .3); h.rule = -1; h.lesson = m.kind; h.trick = 'gap'; if (!a.told) { a.told = 1; used(g, m.kind, 'gap'); } return true;
    }
    return false;
  }
  // Behind the Sluicekeeper, seen along his current, coffins run into him instead of the hero. Each new current is worth a short walk.
  function lee(g, list) {
    const m = list.find(m => can(g, m, 'lee')), f = m && flowOf(m); if (!f || m.act?.k === 'slam') return false; const h = g.hero, run = g.run, x = h.x - m.x, y = h.y - m.y, along = x * f.x + y * f.y, side = Math.abs(x * f.y - y * f.x); if (along > .4 && side < TEACH.lee) return false;
    if (run.lee?.x !== f.x || run.lee.y !== f.y) { run.lee = { x: f.x, y: f.y, till: g.tick + TEACH.walk * TPS }; used(g, m.kind, 'lee'); } if (g.tick > run.lee.till) return false;
    const far = shoots(g) ? 3.5 : m.r + .9, p = { x: m.x + f.x * far, y: m.y + f.y * far }; if (!open(run, p.x, p.y, .3) || !walkTo(g, p, .3)) return false; h.rule = -1; h.lesson = m.kind; h.trick = 'lee'; return true;
  }
  // Everything that acts by itself. True when it did.
  const act = (g, list) => (settle(g), stop(g, list)) || gap(g, list) || lee(g, list);
  // The end of a blow that has already landed can be cut short for it.
  function hurry(g, list) { settle(g); const h = g.hero, a = h.act; if (!a || a.t <= a.at || h.roll > 0 || ['portal', 'spin', 'lunge', 'step'].includes(a.id) || !list().length) return; const was = [h.rule, h.lesson, h.trick]; h.act = null; if (!act(g, list())) { h.act = a; [h.rule, h.lesson, h.trick] = was; } }
  const shoots = g => own(g).some(id => ['shot', 'point'].includes(SKILLS[id].aim) && reach(g, id) > 4);
  // Which way to roll out of a marked blow: over free floor, out of everything that is about to land, and to where the hero can go on: beside its enemy for a melee hero, away from the others for one that shoots.
  function roll(g, k, x, y) {
    const kind = k.foe?.kind || k.tell?.split('-')[0]; if (!kind || !can(g, { kind }, 'roll')) return [x, y];
    const h = g.hero, run = g.run, far = rollOf(g).far, reachOf = Math.max(1.4 + (stats(g).reach || 0), ...own(g).map(id => reach(g, id))), melee = !shoots(g), up = run.mons.filter(m => m.hp > 0 && m.wake && dist(m, h) < 9), base = Math.atan2(y, x); let b = null, most = -1e9;
    for (let i = 0; i < 16; i++) {
      const a = base + i * Math.PI / 8, p = { x: h.x, y: h.y }; let n = 0; for (; n < far - .01; n += .25) { const q = { x: p.x + Math.cos(a) * .25, y: p.y + Math.sin(a) * .25 }; if (!open(run, q.x, q.y, .3)) break; p.x = q.x; p.y = q.y; } if (n < far * .6) continue;
      let v = -(i > 8 ? 16 - i : i) * .06; for (const o of run.marks) if (o.kind !== 'line' && o.kind !== 'ring' && !o.calm && dist(o, p) < o.r + .25 && (o.t < o.wait ? o.wait - o.t > 6 : o.stay)) v -= 3;
      const gaps = up.map(m => dist(m, p) - m.r); if (melee) { const best = Math.min(9, ...gaps); v -= Math.max(0, best - reachOf + .5) * .8; v -= gaps.filter(d => d < 1).length * .5; } else v += Math.min(4, ...gaps) * .7 - gaps.filter(d => d < 1.5).length * .5;
      if (v > most) { most = v; b = a; }
    }
    if (b == null) return [x, y]; if (Math.abs(b - base) > .1) used(g, kind, 'roll'); return [Math.cos(b), Math.sin(b)];
  }
  const list = g => Object.keys(LESSONS).filter(k => taught(g, k)).map(kind => ({ kind, on: on(g, kind), text: lessonText(kind), used: g.taught?.[kind] || null }));
  const set = (g, kind, yes) => { g.unlearned ||= {}; if (yes) delete g.unlearned[kind]; else g.unlearned[kind] = true; };
  return { act, hurry, struck, better, roll, list, set, taught };
}
// What each trick is, for the page of rules: a title and what it means. The kinds that teach it are listed below it.
export const SAYS = {
  stop: ['Break off strong attacks', `Your hero answers a wind-up with a stun, a freeze, a finishing blow or one hit that takes ${Math.round(100 * TEACH.blow)}% of its life. Any of them stops the attack.`],
  gap: ['Stand in the gap', 'Your hero steps between the arrows of a fan, or past the outer one.'],
  boss: ['Bosses', 'Where to stand, and which way to roll.'],
};
export const groupOf = kind => LESSONS[kind].includes('gap') ? 'gap' : LESSONS[kind].includes('stop') ? 'stop' : 'boss';
const BOSSES = { toll: 'Stands downstream of him, so his coffins run into him. Picks the best side when it rolls' };
// One line for each kind: what the hero does against it.
export const lessonText = kind => { const t = TELLS[MONSTERS[kind].strong?.id]?.text; return BOSSES[kind] || (groupOf(kind) === 'gap' ? `When they ${t}` : `When they wind up to ${t}`); };
// The few words that show in the fight.
export const NOTES = { stop: 'Attack broken off', gap: 'Stepped into the gap', weak: 'Used their weakness', roll: 'Rolled to the best side', lee: 'Went downstream of him' };
