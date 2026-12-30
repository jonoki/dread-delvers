// "Maximize a skill": the four skills each suggested build is made of, the order its points go in, and the rules it fights by.
// Order (Oki): at least every other point into the primary skill until it is full. The points in between open new skills, each as soon as it can be
// learned: secondary, then utility, then alternate. After that the skills that raise the primary's damage, then the secondary, then the alternate.
import * as S from './sim.js';
import { SKILLS } from './content.js';
// primary: [secondary, utility, alternate, more skills worth one point]
export const PLANS = {
  heavy: ['spin', 'stomp', 'arc', ['craft']], hurl: ['spin', 'stomp', 'arc', ['craft']], brand: ['spin', 'stomp', 'arc', ['craft']], rust: ['spin', 'stomp', 'arc', ['craft']], lunge: ['spin', 'stomp', 'arc', ['craft']], stitch: ['arc', 'stomp', 'heavy', ['craft']],
  arc: ['heavy', 'stomp', 'spin', ['craft']], spin: ['arc', 'stomp', 'heavy', ['craft']], topple: ['arc', 'stomp', 'heavy', ['craft']], stomp: ['spin', 'dread', 'heavy', ['arc', 'craft']],
  needle: ['front', 'surge', 'seeds', ['coat']], bolt: ['front', 'surge', 'needle', ['coat']], surge: ['front', 'coat', 'needle', ['seeds']], seeds: ['front', 'surge', 'needle', ['coat']], burst: ['front', 'surge', 'needle', ['coat']], hail: ['front', 'surge', 'needle', ['coat']], front: ['needle', 'surge', 'seeds', ['coat']], illwind: ['front', 'surge', 'needle', ['coat']], devil: ['front', 'surge', 'needle', ['coat']],
  bead: ['rain', 'pin', 'fan', []], fan: ['rain', 'pin', 'bead', []], pin: ['rain', 'wire', 'bead', ['fan']], skewer: ['bead', 'pin', 'rain', ['fan']], rain: ['fan', 'pin', 'bead', []], wire: ['deadfall', 'pin', 'bead', ['fan']], pitch: ['deadfall', 'wire', 'bead', ['fan']], deadfall: ['wire', 'pin', 'bead', ['fan']], swarm: ['rain', 'pin', 'bead', ['fan']], murder: ['swarm', 'pin', 'bead', ['fan']],
};
// The three builds each class is offered first (Oki): one for single enemies, one for groups, one that controls the fight. Which skill it is and the sentence: suggestions.
export const CENTRES = ['Single target', 'AoE', 'Utility'];
export const TOP = {
  reaver: [['heavy', 'Hits one enemy hardest.'], ['arc', 'Sweeps through everyone in front of you.'], ['stomp', 'Stuns whole packs, and hits less hard for it.']],
  gale: [['bolt', 'One great stroke on the strongest enemy.'], ['hail', 'Covers whole packs in hail and slows them.'], ['illwind', 'Poisons, and spreads every ailment through the pack.']],
  rook: [['bead', 'One heavy arrow after another.'], ['pitch', 'Burns whole packs from afar.'], ['wire', 'Holds, stuns and cripples enemies before they reach you.']],
};
// Builds that die too often to be suggested. Nobody is offered them any more, but a hero who follows one goes on with its plan above.
export const DROPPED = ['lunge', 'rust', 'skewer'];
export const topBuilds = cls => (TOP[cls] || []).map(([id, say], i) => ({ id, say, centre: CENTRES[i] }));
export const moreBuilds = cls => Object.keys(PLANS).filter(k => SKILLS[k].hero === cls && !DROPPED.includes(k) && !topBuilds(cls).some(b => b.id === k));
export const ROLES = ['Primary', 'Secondary', 'Utility', 'Alternate'], MOST = 10; // the most rules such a build gets by itself
export const rolesOf = main => PLANS[main] ? [main, ...PLANS[main].slice(0, 3)] : null;
const need = (id, o = []) => { for (const n of SKILLS[id].needs || []) need(n, o); if (!o.includes(id)) o.push(id); return o; };
const plus = (g, id) => ({ ...g, ev: null, d: null, hero: { ...g.hero, skills: { ...g.hero.skills, [id]: (g.hero.skills[id] || 0) + 1 } } });
// The skill for the next point, or null when nothing of the plan can be raised. h.put is the skill the point before went into.
export function planNext(g, main) {
  const h = g.hero.skills, can = k => S.canLearn(g, k), [sec, util, alt, more] = PLANS[main], req = k => SKILLS[k].req;
  if (can(main) && (!h[main] || g.hero.put !== main)) return main;
  const way = k => need(k).filter(w => !h[w]), step = k => way(k).find(can), slack = k => Math.floor((req(k) - g.hero.lvl) / (h[main] ? 2 : 1)) - (way(k).length - 1), hits = k => S.skillDamage(g, k);
  // The very first point goes into an attack, if the primary and the utility skill still open in time.
  if (!Object.keys(h).some(k => h[k] && hits(k)?.hit)) { const a = [main, sec, alt].find(can), a1 = req(main), a2 = req(util), miss = new Set([...way(util), ...(a1 < a2 ? way(main) : [])].filter(k => k !== util && k !== main && k !== a)); if (a && miss.size + 1 <= (a1 < a2 ? a1 - 1 + Math.floor((a2 - a1) / 2) : a2 - 1)) return a; }
  for (const k of [sec, util]) if (!h[k] && can(k)) return k;
  // What has to be learned on the way: to the primary, to the utility skill, to the secondary. The alternate goes before the last of these while there is time for both.
  if (!h[main] && step(main) && !(step(util) && slack(main) > 0 && req(util) < req(main))) return step(main);
  if (step(util)) return step(util);
  if (!h[alt] && can(alt) && (!step(sec) || slack(sec) > 0)) return alt;
  for (const k of [main, sec, alt, ...more]) if (step(k)) return step(k);
  if (can(main)) return main;
  const up = Object.keys(SKILLS).filter(can);
  if (h[main]) { const now = hits(main).dps, x = up.map(k => [k, S.skillDamage(plus(g, k), main).dps - now]).filter(x => x[1] > 1e-6).sort((a, b) => b[1] - a[1])[0]; if (x) return x[0]; }
  // Before the primary opens: the strongest known attack, those that raise it first.
  else { const raise = (SKILLS[main].syn || []).map(x => x[0]), dmg = k => h[k] && hits(k)?.dps || 0, l = up.filter(k => dmg(k) > 0).sort((a, b) => raise.includes(b) - raise.includes(a) || dmg(b) - dmg(a)); if (l[0]) return l[0]; }
  return [sec, alt, util].find(can) || null;
}
// The attacks of the build that are known by now, in the places primary, secondary, alternate, and the utility skill last. A place that isn't open yet is empty.
export const planHits = (g, main) => { const [a, s, u, t] = rolesOf(main); return [a, s, t, u].map(k => g.hero.skills[k] ? k : null); };
// The hero also remembers what it is made for: of two attacks about as good, it takes its own (best.js).
export const planRules = (g, main) => { g.hero.fav = main; return S.classRules(g, planHits(g, main), MOST); };
