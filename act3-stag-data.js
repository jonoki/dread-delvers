// The boss and the named enemies of the third act, "The White Hush", with their unique items and all their words.
// Loaded by content.js right after act3.js, which brings the zones and the regular monsters. Without those zones nothing here changes the game.
import * as N from './numbers.js';
import * as T from './names.js';
import { STAG, MUSTER, FEAST } from './act3-stag.js';
const zone = t => N.ZONES.find(z => z.theme === t);
export const STAG_ON = !!zone('throne');
if (STAG_ON) {
  const LEADERS = [
    ['stair', { id: 'whitemaw', kind: 'drifthound', with: 'drifthound', n: [3, 5], aura: 'haste', power: 'trails' }, 'Whitemaw'],
    ['tarn', { id: 'varrick-the-drowned', kind: 'pikeman', with: 'pikeman', n: [3, 4], aura: 'might', power: 'muster' }, 'Varrick the Drowned'],
    ['court', { id: 'malgrave-the-ninth-course', kind: 'palehusk', with: 'palehusk', n: [4, 6], aura: 'chill', power: 'feast' }, 'Malgrave, the Ninth Course'],
  ];
  for (const [t, l, name] of LEADERS) { zone(t).lead = l.id; N.LEADERS.push(l); T.LEADERS[l.id] = name; }
  Object.assign(T.POWERS, {
    trails: 'dives into the snow and sends three trails at you, and only one of them is real',
    muster: `passes half of every wound on to the Pikemen who still stand`,
    feast: `eats fallen husks to heal and hit harder, ${['no', 'once', 'twice', 'three times'][FEAST.most]} at most, unless you hurt him enough while he eats`,
  });
  Object.assign(N.MONSTERS, {
    stag: { weak: 'fire', hp: 35, dmg: 2.5, spd: 1.35, r: 1, ai: 'boss', fight: 'stag', el: 'phys', im: [], xp: 70, art: 'stag', cripple: 75, gives: 'the-stopped-hour', odds: .05 },
    hushking: { weak: 'fire', hp: 1.6, dmg: 0, spd: .62, r: .4, ai: 'still', fight: 'hushking', el: 'cold', im: [], xp: 2, art: 'hushking', cripple: 60 },
  });
  Object.assign(T.MONSTERS, { stag: 'The Hollow Stag', hushking: 'The Hush King' });
  Object.assign(N.TELLS, {
    'stag-rake': { kind: 'stag', src: 'Antler rake' }, 'stag-icicle': { kind: 'stag', src: 'Falling icicle' }, 'stag-hour': { kind: 'stag', src: 'Stopped Hour' },
    'stag-leap': { kind: 'stag', src: 'Leap' }, 'stag-kick': { kind: 'stag', src: 'Back kick' }, 'stag-stamp': { kind: 'stag', src: 'Antler shards' },
  });
  Object.assign(T.TELLS, { 'stag-rake': 'rake to both sides with the antlers', 'stag-icicle': 'bring down icicles', 'stag-hour': 'let the Stopped Hour end', 'stag-leap': 'leap at you', 'stag-kick': 'kick out behind', 'stag-stamp': 'stamp up shards of antler' });
  Object.assign(T.HABITS, {
    stag: [
      'His antlers have a life of their own. Hits on them do not hurt the rest of him', `Without antlers he takes ${Math.round(STAG.worth * 100 - 100)}% more damage, but runs ${Math.round(STAG.faster * 100 - 100)}% faster and leaps, kicks and stamps`,
      `With them, his king can stop the hour for ${STAG.long} seconds. All damage waits, then lands at once. Enough of it breaks the hour, and the icicles never fall`, 'Rakes to both sides, and leaves room in front of him and behind him',
    ],
    hushking: ['Limps to his lost saddle', 'Once there, he stops the hour one last time. Kill him first and it never comes'],
  });
  T.CONDITIONS.antlers = { t: 'The antlers of the target are', st: 'whole' }; T.TARGETS.antlers = 'antlers first';
  const UNIQUES = [
    ['whitemaw', .013, ['whitemaws-collar', 'amulet', 0, 26, { move: [6, 10], crit: [4, 7], rcold: [20, 30], agility: [8, 14] }], ['Whitemaw\'s Collar', 'The name on it was scratched out from the inside.'], 'third-trail', { on: ['roll', 'evade'], v: [20, 32], cool: 5, blast: { r: 2.4, el: 'cold', put: 1 } }, ['The Third Trail', (v, e) => `Dodging bursts into powder snow: cold damage of ${v}% of a common enemy's life to everyone within ${e.blast.r} paces, which also chills them`]],
    ['varrick-the-drowned', .013, ['the-drowned-muster', 'offhand', 3, 29, { block: [12, 17], life: [35, 60], defp: [30, 50], vigour: [8, 14] }], ['The Drowned Muster', 'Every name on the roll still answers.'], 'shared-wounds', { on: ['hurt'], v: [4, 6], sec: 5, most: 5, give: ['less'] }, ['Shared Wounds', (v, e) => `Each hit you take makes you take ${v}% less damage for ${e.sec} seconds, up to ${e.most} times`]],
    ['malgrave-the-ninth-course', .013, ['the-silver-lid', 'helm', 3, 32, { life: [40, 65], leech: [2, 4], rall: [10, 16], vigour: [8, 14] }], ['The Silver Lid', 'Do not lift it.'], 'clean-plate', { on: ['kill'], cool: 6, v: [5, 8], heal: 1, spirit: 1 }, ['Clean Plate', (v, e) => `A kill gives back ${v}% of your life and spirit`]],
    ['stag', 0, ['the-stopped-hour', 'body', 3, 35, { life: [50, 80], rcold: [25, 35], cut: [8, 13], rall: [8, 14] }], ['The Stopped Hour', 'The army never came home. The year is still waiting.'], 'last-second', { on: ['low'], below: 50, v: [60, 90], cool: 14, blast: { r: 4, el: 'cold', stun: 2 } }, ['The Last Second', (v, e) => `A hit that leaves you below ${e.below}% life stops everyone within ${e.blast.r} paces for ${e.blast.stun} seconds and deals cold damage of ${v}% of a common enemy's life. Bosses do not stop`]],
  ];
  for (const [who, odds, row, words, fx, how, says] of UNIQUES) { N.UNIQUES.push(row); T.UNIQUES[row[0]] = words; N.EFFECTS[fx] = { from: row[0], ...how }; T.EFFECTS[fx] = says; const l = N.LEADERS.find(n => n.id === who); if (l) Object.assign(l, { gives: row[0], odds }); }
}
