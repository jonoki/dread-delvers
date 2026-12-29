// Learned rules: every kind of enemy teaches the hero one ready-made rule once it is known well enough (LORE.steps.teach).
// They take no rule slot, each can be switched off, and every rule of the player's with a condition of its own is read first: they only replace the plain "always attack".
//   first: an enemy of this kind within so many paces is attacked before the others.
//   crowd: with so many of the kind close together, the strongest attack that hits several is used on them.
//   strong: the strongest attack that is ready is used on it.
import { SKILLS, MONSTERS, TPS } from './content.js';
export const LESSONS = {
  husk: { crowd: 3 }, gnaw: { crowd: 3 }, drowned: { crowd: 3 }, ember: { crowd: 3 },
  thorn: { first: 7 }, cinder: { first: 7 }, witch: { first: 7 }, wisp: { first: 7 },
  brute: { strong: 1 }, toll: { strong: 1, alone: true },
  ...(MONSTERS.founder ? {
    silt: { crowd: 3 }, bonehusk: { crowd: 3 }, netter: { crowd: 3 }, marrow: { first: 7 }, emberwisp: { first: 7 }, sexton: { first: 9 }, ladler: { strong: 1 },
    hullback: { strong: 1, when: m => m.phase >= 10, says: ['a Hullback is stuck after its rush', 'Use your strongest attack that is ready'] },
    stag: { strong: 1, alone: true }, founder: { strong: 1, when: m => m.phase >= 10, says: ['the Bellfounder is vulnerable', 'Use your strongest attack that is ready'] },
  } : {}),
  ...(MONSTERS.pikeman ? { pikeman: { crowd: 3 }, drifthound: { strong: 1, when: m => m.phase !== 1, says: ['a Drift Hound is out of the snow', 'Use your strongest attack that is ready'] }, hangfrost: { strong: 1 }, piper: { first: 9 }, snowgnaw: { crowd: 3 }, palehusk: { crowd: 3 }, rimearcher: { first: 7 }, gravebound: { strong: 1 } } : {}),
};
const an = n => `${/^[aeiou]/i.test(n) ? 'an' : 'a'} ${n}`;
export function lessonText(kind) {
  const l = LESSONS[kind], n = MONSTERS[kind].name; if (l.says) return l.says;
  return l.first ? [`${an(n)} is within ${l.first} paces`, 'Attack it first, with your strongest attack'] : l.crowd ? [`${l.crowd} or more of the kind ${n} stand close together`, 'Use your strongest attack that hits several'] : [`you fight ${l.alone ? n : an(n)}`, 'Use your strongest attack that is ready'];
}
// Whether an attack hits several enemies at once.
export const wide = id => ['arc', 'fan', 'topple'].includes(id) || ['around', 'point', 'sparks'].includes(SKILLS[id].aim);
const HITS = ['melee', 'around', 'shot', 'point'];
// The rules of the fight lend their own functions, so there is one answer to what is ready, in reach and in sight.
export function lessons({ knows, ready, reach, begin, near, dist, sees, flies, immune, skillDamage, duration, cooldown, stats }) {
  const taught = (g, kind) => !!LESSONS[kind] && !!MONSTERS[kind] && knows(g, kind, 'teach'), on = (g, kind) => taught(g, kind) && !g.unlearned?.[kind];
  // What an attack does in each second spent on it, now that it is ready.
  function worth(g, id, m) {
    const d = skillDamage(g, id, m); if (!d) return 0; if (id === 'basic') return d.dps; const len = duration(g, id); return d.dps * Math.max(len, cooldown(g, id)) / len;
  }
  function usable(g, id, t) {
    const h = g.hero, k = SKILLS[id], d = dist(h, t); if (!HITS.includes(k.aim) || !ready(g, id) || (k.el && immune(t, k.el))) return false;
    if (d > reach(g, id) + t.r - .3) return false;
    return k.aim === 'shot' ? flies(g.run, h, t, k.speed) : sees(g.run, h, t);
  }
  // Ranked once a second for each kind of enemy, because working out the damage takes time.
  function best(g, t, many) {
    const key = t.kind + (many ? '+' : ''), kept = g.run.ranks ||= {}; let l = kept[key];
    if (!l || l.at < g.tick - TPS || l.at > g.tick) { const plain = worth(g, 'basic', t); l = kept[key] = { at: g.tick, ids: Object.keys(g.hero.skills).filter(id => g.hero.skills[id] && SKILLS[id] && !SKILLS[id].passive && HITS.includes(SKILLS[id].aim) && (!many || wide(id))).map(id => [id, worth(g, id, t)]).filter(x => x[1] > plain).sort((a, b) => b[1] - a[1]).map(x => x[0]) }; }
    return l.ids.find(id => usable(g, id, t));
  }
  // Tries the learned rules on the enemies in view. True when one of them started an attack.
  function follow(g, list) {
    const h = g.hero; let pick = null, least = 1e9;
    for (const m of list) {
      const l = LESSONS[m.kind]; if (!l || !on(g, m.kind) || (l.when && !l.when(m))) continue;
      const d = dist(m, h); if (l.first && d > l.first) continue;
      if (l.crowd && list.filter(o => o.kind === m.kind && dist(o, m) < 2.4).length < l.crowd) continue;
      const v = d + (l.strong ? -20 : l.first ? -10 : 0); if (v < least) { least = v; pick = m; }
    }
    if (!pick) return false;
    const id = best(g, pick, !!LESSONS[pick.kind].crowd); if (!id) return false;
    h.rule = -1; h.lesson = pick.kind; begin(g, id, pick); return true;
  }
  // For the page of rules: everything learned so far, and whether it is on.
  const list = g => Object.keys(LESSONS).filter(k => taught(g, k)).map(kind => ({ kind, on: on(g, kind), text: lessonText(kind) }));
  const set = (g, kind, yes) => { g.unlearned ||= {}; if (yes) delete g.unlearned[kind]; else g.unlearned[kind] = true; };
  return { follow, list, set, taught };
}
