// A simple automated player: spends points, reveals finds and wears the strongest gear.
// Used by the ready-made practice hero and by the test tools.
import * as S from './sim.js';
import { TPS, SKILLS, LAST, RANGED } from './content.js';
export const BUILDS = {
  blow: { sk: ['heavy', 'craft', 'roar', 'brand', 'lunge', 'heavy', 'heavy', 'craft', 'heavy'], at: ['might', 'might', 'vigour', 'vigour', 'agility'] },
  arc: { sk: ['arc', 'craft', 'roar', 'brand', 'arc', 'heavy', 'arc', 'stomp', 'arc'], at: ['might', 'might', 'vigour', 'vigour', 'agility'] },
  shout: { sk: ['arc', 'roar', 'brand', 'stomp', 'dread', 'roar', 'stomp', 'hide', 'stomp'], at: ['might', 'vigour', 'vigour', 'focus', 'agility'] },
  spin: { sk: ['arc', 'arc', 'craft', 'roar', 'brand', 'wound', 'spin', 'spin', 'wind', 'spin'], at: ['might', 'vigour', 'vigour', 'focus', 'agility'] },
  storm: { cls: 'gale', sk: ['needle', 'needle', 'seeds', 'surge', 'needle', 'tail', 'drench', 'coat', 'needle', 'hail', 'surge', 'front', 'front', 'front', 'surge', 'front', 'front', 'drench'], at: ['focus', 'focus', 'vigour'] },
  sparks: { cls: 'gale', sk: ['seeds', 'needle', 'live', 'seeds', 'tail', 'burst', 'seeds', 'coat', 'burst', 'charge', 'seeds', 'bolt', 'bolt', 'bolt', 'burst', 'bolt'], at: ['focus', 'focus', 'vigour'] },
  embers: { cls: 'gale', sk: ['tail', 'devil', 'devil', 'step', 'devil', 'illwind', 'devil', 'coat', 'devil', 'illwind', 'devil', 'clear', 'devil', 'illwind', 'devil'], at: ['focus', 'focus', 'vigour'] },
  careless: { sk: [], at: [] },
  // For the next update.
  ...(RANGED ? {
    quill: { cls: 'rook', sk: ['bead', 'bead', 'fan', 'swarm', 'pin', 'bead', 'fan', 'eye', 'swarm', 'barbs', 'skewer', 'fan', 'rain', 'bead', 'rain', 'barbs', 'rain'], at: ['agility', 'agility', 'vigour', 'agility', 'focus'] },
    snares: { cls: 'rook', sk: ['wire', 'bead', 'pitch', 'wire', 'pitch', 'pitch', 'lime', 'straw', 'pitch', 'wire', 'deadfall', 'deadfall', 'lime', 'deadfall'], at: ['agility', 'agility', 'vigour', 'agility', 'focus'] },
    crows: { cls: 'rook', sk: ['eye', 'bead', 'swarm', 'swarm', 'swarm', 'feast', 'swarm', 'bead', 'wings', 'wings', 'swarm', 'murder', 'murder', 'wings', 'murder'], at: ['agility', 'agility', 'vigour', 'agility', 'focus'] },
  } : {}),
};
export function tend(g, b, st) {
  for (const i of [...g.bag]) if (i.hid) S.reveal(g, i.id);
  if (!g.merc && b.at.length && S.canHire(g)) S.hire(g, b.merc || (b.cls === 'gale' || b.cls === 'rook' ? 'hesper' : 'corvin'));
  while (g.hero.attrPts > 0 && b.at.length) S.addAttr(g, b.at[st.a++ % b.at.length]);
  // Points go in the listed order. Points wait for a new skill that opens within four levels, anything else out of reach is skipped.
  for (let k = 0; g.hero.skillPts > 0 && b.sk.length && k < 40; k++) { const id = b.sk[st.s % b.sk.length], gap = SKILLS[id].req - g.hero.lvl; if (!g.hero.skills[id] && gap > 0 && gap < 5) break; st.s++; S.learn(g, id); }
  if (!b.at.length) return;
  for (const i of [...g.bag]) {
    if (!g.bag.includes(i) || S.canWear(g, i) || !S.suits(g, i)) continue;
    if (S.queued(g, i.id)) continue;
    const gear = S.planned(g), slot = S.bestSlot(g, i), a = S.power(g, gear), next = { ...gear, [slot]: i }; if (S.twoHanded(i)) delete next.offhand; if (slot === 'offhand' && S.twoHanded(gear.weapon)) continue; const n = S.power(g, next);
    if (n.dps * n.tough > a.dps * a.tough * 1.01) S.equip(g, i.id, slot);
  }
  // Leftovers go to the mercenary when they are better than what it wears.
  if (g.merc) for (const i of [...g.bag]) { if (i.hid || !['weapon', 'helm', 'body'].includes(i.slot)) continue; const gear = g.mercs[g.merc.id].gear, w = () => { const s = S.mercStats(g); return s.dmg / s.every * s.max / (1 - s.cut / 100); }, was = gear[i.slot], a = w(); gear[i.slot] = i; const b1 = w(); if (was) gear[i.slot] = was; else delete gear[i.slot]; if (b1 > a) S.giveGear(g, i.id); }
  for (const i of [...g.bag]) if (i.rar < 3 && !S.queued(g, i.id)) S.sell(g, i.id);
}
// Plays a new hero up to a level and leaves it at the door of the last zone.
export function readyHero(seed, lvl, build = 'arc') {
  const b = BUILDS[build], g = S.newGame(seed, b.cls), st = { a: 0, s: 0 };
  for (let i = 0; g.hero.lvl < lvl && i < 5 * 3600 * TPS; i++) { S.step(g); if (i % 200 === 0) tend(g, b, st); if (g.zone === LAST) S.setRoute(g, [LAST - 1]); }
  tend(g, b, st);
  if (g.hero.cls === 'reaver' && !g.hero.skills.lunge) { g.hero.skillPts++; S.learn(g, 'lunge'); }
  g.unlocked = LAST; return g;
}
