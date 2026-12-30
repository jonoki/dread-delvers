// What a rule suggests, all in one place. The rule editor shows these on top, and everything else below them.
// A new condition, action or skill needs at most one line here. Whatever the rules don't know yet is left out by the page.
const is = (c, op, n, more) => ({ c, op, n, ...more });

// What a skill is for, so that a new skill needs no line of its own.
export const purpose = (a, skill) => !a ? '' : !skill ? (['attack', 'best', 'best1'].includes(a) ? 'strike' : a === 'bestn' ? 'area' : a) : { around: 'area', point: 'area', sparks: 'area', self: 'boon', away: 'escape' }[skill.aim] || 'strike';

// Conditions that suit what the rule does, the most useful first.
const WHEN = {
  '': [is('life', '<', 40), is('crowd', '>=', 3, { r: 3 }), { c: 'tell' }, { c: 'tough' }, is('flasks', '<', 1), { c: 'always' }],
  town: [is('flasks', '<', 1), is('alone', '<', 1), is('life', '<', 30), is('crowd', '<', 2, { r: 6 }), is('wear', '>', 60), is('bag', '>', 35), { c: 'mdown' }],
  flee: [is('life', '<', 30), is('flasks', '<', 1), is('crowd', '>=', 6, { r: 4 }), is('mlife', '<', 25), { c: 'spared', not: true }],
  back: [is('crowd', '>=', 2, { r: 2 }), is('far', '<', 3), is('life', '<', 50), { c: 'style', el: 'melee' }],
  roll: [{ c: 'tell' }, { c: 'cornered' }, is('life', '<', 40), is('crowd', '>=', 4, { r: 2 })],
  avoid: [{ c: 'always' }, is('life', '<', 90), is('life', '<', 50), { c: 'tough' }, is('flasks', '<', 1), { c: 'spared', not: true }],
  gather: [is('crowd', '<', 4, { r: 4 }), is('life', '>', 80), is('flasks', '>=', 1)],
  chase: [is('alone', '<=', 1), { c: 'style', el: 'ranged' }, { c: 'doing', el: 'flee' }, is('hurt', '<', 30)],
  aid: [is('mlife', '<', 40), is('flasks', '>=', 2)],
  visit: [is('shrine', '<=', 25), is('chest', '<=', 25), is('alone', '<', 1)],
  area: [is('crowd', '>=', 3, { r: 3 }), is('group', '>=', 3), is('far', '<', 5), is('spirit', '>', 40), { c: 'tough' }],
  strike: [is('far', '<', 4), is('hurt', '<', 30), is('alone', '<=', 2), { c: 'tough' }, { c: 'immune', not: true }, is('spirit', '>', 40)],
  boon: [{ c: 'fresh' }, { c: 'tough' }, is('crowd', '>=', 3, { r: 4 }), is('life', '<', 60), { c: 'sick' }],
  escape: [is('crowd', '>=', 2, { r: 2 }), { c: 'cornered' }, is('life', '<', 40), { c: 'tell' }],
};
// Conditions that go well with one the rule already has.
const WITH = {
  life: [is('flasks', '<', 1), is('crowd', '>=', 3, { r: 3 })], flasks: [is('life', '<', 40), is('crowd', '<', 2, { r: 6 })], mdown: [is('alone', '<', 1), is('life', '>', 50)],
  antlers: [is('hurt', '>', 60), is('life', '>', 50)], crowd: [is('life', '<', 50), is('spirit', '>', 40)], style: [is('far', '>', 5), is('alone', '<=', 1)], tough: [is('life', '>', 50), { c: 'fresh' }], wear: [is('alone', '<', 1)], bag: [is('alone', '<', 1)], kind: [is('far', '<', 4), is('life', '<', 50)],
};
// Actions that answer a condition. The names of WHEN stand for every skill of that purpose the hero knows.
const DO = { always: ['avoid'], life: ['flee', 'avoid', 'roll', 'town', 'escape', 'back'], flasks: ['town', 'flee', 'avoid'], vials: ['town'], dry: ['town', 'flee'], mdown: ['town'], mlife: ['aid', 'flee'], wear: ['town'], bag: ['town'], tell: ['roll', 'avoid', 'back', 'escape'], cornered: ['roll', 'escape', 'area'], spared: ['flee', 'avoid', 'back'], pinned: ['area', 'strike'], crowd: ['area', 'back', 'boon'], few: ['area', 'gather'], group: ['area'], alone: ['strike', 'chase'], far: ['chase', 'strike', 'back'], style: ['chase', 'strike'], doing: ['chase', 'strike'], hurt: ['strike', 'chase'], quick: ['strike'], tough: ['boon', 'strike', 'roll', 'avoid'], modded: ['boon', 'strike', 'back'], fresh: ['boon'], sick: ['boon', 'flee'], chest: ['visit'], shrine: ['visit'], kind: ['strike', 'area', 'back'], weakto: ['strike', 'area'], immune: ['strike', 'area'], resist: ['strike', 'area'] };
// Whom to aim at.
const AIM = { area: ['packed', 'near'], strike: ['near', 'soon'], chase: ['shooter', 'soon'], roll: ['near'] }, AIMWITH = { antlers: ['antlers'], style: ['shooter'], hurt: ['weak'], quick: ['soon', 'weak'], tough: ['leader', 'minion'], modded: ['leader', 'minion'], group: ['packed'], alone: ['near'] };
// The other pages: by what their rule does.
const PAGES = {
  loot: { '': ['rarity', 'up', 'beat', 'grade', 'slot'], keep: ['up', 'beat', 'rarity', 'owned', 'grade', 'sock'], ask: ['up', 'beat', 'rarity', 'owned', 'grade'], always: ['beats', 'beat', 'owned', 'rarity', 'up'], sell: ['plain', 'low', 'rarity', 'slot'] },
  equip: { '': ['dps', 'tough', 'life'], keep: ['dps', 'tough', 'life'], ask: ['dps', 'tough', 'speed'], never: ['life', 'tough', 'res'] },
  sets: { '': ['boss', 'element', 'zone', 'route'] },
};
// Ways to handle a portal or a slow cast that damage breaks off.
export const CUTS = [['Keep trying', { again: 9, rest: 0, life: 0 }], ['Wait until it is safe', { again: 0, rest: 'calm', life: 0 }], ['Give up when hurt', { again: 2, rest: 10, life: 40 }]];

const once = l => l.filter((x, i) => l.findIndex(y => (y.c || y) === (x.c || x)) === i);
export function conditions(page, act, has, skill) {
  const l = page === 'rules' ? [...has.flatMap(c => WITH[c] || []), ...WHEN[purpose(act, skill)] || []] : (PAGES[page]?.[act] || PAGES[page]?.[''] || []).map(c => ({ c }));
  return once(l).filter(x => !has.includes(x.c) && (x.c !== 'always' || !has.length));
}
// skills: the ones the hero knows, as [id, skill].
export const actions = (has, skills) => once(has.flatMap(c => DO[c] || []).flatMap(k => WHEN[k] && ['area', 'strike', 'boon', 'escape'].includes(k) ? [...skills.filter(([id, s]) => purpose(id, s) === k).map(([id]) => id), ...(k === 'strike' ? ['best', 'best1', 'attack'] : k === 'area' ? ['bestn'] : [])] : [k]));
export const targets = (act, has, skill) => once([...has.flatMap(c => AIMWITH[c] || []), ...AIM[purpose(act, skill)] || []]);
