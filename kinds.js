// Armor for each attribute, light and heavy types, and what an item asks of the hero: attributes and Renown (Oki, 29 Dec 2026).
// content.js builds the bases from this file, so it never imports content.js or sim.js.
export const KINDS = {
  on: true,
  // The bases of each place: [name, attribute, weight, item level it starts at]. The first four are the rows there always were, in their order. New ones only at the end, and never moved, because items are saved with the number of their row.
  helm: [['Sackcloth Hood', 'focus', 'light', 1], ['Kettle Cap', 'agility', 'heavy', 5], ['Barred Helm', 'might', 'heavy', 11], ['Warden Visor', 'might', 'light', 11], ['Padded Cowl', 'focus', 'heavy', 1], ["Fowler's Hood", 'agility', 'light', 5]],
  body: [['Quilted Coat', 'focus', 'heavy', 1], ['Ring Hauberk', 'agility', 'heavy', 5], ['Warden Plate', 'might', 'light', 11], ['Cast-Bronze Plate', 'might', 'heavy', 11], ['Vestry Robe', 'focus', 'light', 1], ["Poacher's Jerkin", 'agility', 'light', 5]],
  hands: [['Rag Wraps', 'focus', 'light', 1], ['Studded Mitts', 'agility', 'heavy', 5], ['Splint Gauntlets', 'might', 'heavy', 11], ['Warden Gauntlets', 'might', 'light', 11], ['Felt Gloves', 'focus', 'heavy', 1], ["Trapper's Gloves", 'agility', 'light', 5]],
  feet: [['Peat Shoes', 'focus', 'light', 1], ['Riding Boots', 'agility', 'heavy', 5], ['Iron Greaves', 'might', 'heavy', 11], ['Warden Greaves', 'might', 'light', 11], ['Waxed Boots', 'focus', 'heavy', 1], ["Stalker's Boots", 'agility', 'light', 5]],
  // Armor against the average of a place, from item level 100 on. Below that the level of the base sets it, and only the weight counts.
  armor: { might: { heavy: 1.2, light: 1 }, agility: { heavy: 1.09, light: .91 }, focus: { heavy: .98, light: .82 } }, early: { heavy: 1.09, light: .91 },
  // What a light piece has built in: one of the two, settled when it drops. It never grows.
  light: {
    helm: { focus: [{ spcrit: 2 }, { spcritd: 10 }], else: [{ crit: 2 }, { critd: 10 }] },
    body: { else: [{ move: 2 }, { rollCd: 5 }] },
    hands: { focus: [{ cast: 2 }, { spcrit: 1 }], else: [{ ias: 2 }, { crit: 1 }] },
    feet: { else: [{ move: 3 }, { iframe: 1 }] },
  },
};
// What new items ask for. Up to item level `bend` so much for each level, from there `after` for each more. Items from before have no `rq` and keep the old rules.
export const NEEDS = {
  on: true, from: 10, bend: 100, weapon: [2.6, 1.3], armor: [2.2, 1.1], light: .85,
  arms: { axe: 'might', great: 'might', thrust: 'agility', bow: 'agility', staff: 'focus', wand: 'focus' }, offhand: 'might', held: { lamp: 'focus', relic: 'focus' }, shields: { vesper: 'focus' }, // lamps and reliquaries ask for as much as a weapon, the shield for casters for as much as other shields
  // Renown: `first` from item level 150, `next` from 160, then `more` every 20 levels.
  renown: { from: 150, first: 50, second: 160, next: 60, every: 20, more: 25 },
};
export const PLACES = ['helm', 'body', 'hands', 'feet'];
export const kindOf = (slot, root) => KINDS.on && PLACES.includes(slot) ? KINDS[slot][root] : null;
// The average armor of a place from item level 100 on is that of today's four bases. ref: today's best plain base, [name, level, armor].
export const REF = { helm: ['', 17, 26], body: ['', 17, 64], hands: ['', 17, 18], feet: ['', 17, 18] }, MEAN = 1.0225;

export const luck = (s, salt = 0) => { let z = (Math.imul(s[0], 0x9e3779b1) ^ s[1] ^ Math.imul(s[2], 0x85ebca6b) ^ Math.imul(s[3], 0xc2b2ae35) ^ salt) >>> 0; z = Math.imul(z ^ z >>> 15, 0x2c1b3c6d); return (z ^ z >>> 13) >>> 0; };
// The two bonuses a light piece can have, or null.
export const pair = (slot, root) => { const k = kindOf(slot, root); if (!k || k[2] !== 'light') return null; const l = KINDS.light[slot]; return l[k[1]] || l.else; };
// Whether this built-in bonus is one the piece can have.
export const mayOwn = (slot, root, own) => { const l = pair(slot, root); return !!l && !!own && l.some(o => Object.keys(o).length === Object.keys(own).length && Object.keys(o).every(k => own[k] === o[k])); };

// {might: 220} or null.
// arm: the class of a weapon, or 'lamp', 'relic' or 'vesper'.
export function asks(slot, root, arm, il) {
  if (!NEEDS.on || il < NEEDS.from) return null; const k = kindOf(slot, root), who = slot === 'weapon' ? NEEDS.arms[arm] : slot === 'offhand' ? NEEDS.held[arm] || NEEDS.shields[arm] || NEEDS.offhand : k?.[1]; if (!who) return null;
  const [a, b] = slot === 'weapon' || NEEDS.held[arm] ? NEEDS.weapon : NEEDS.armor; return { [who]: Math.round((a * Math.min(il, NEEDS.bend) + b * Math.max(0, il - NEEDS.bend)) * (k?.[2] === 'light' ? NEEDS.light : 1)) };
}
export const renownFor = il => { const r = NEEDS.renown; return !NEEDS.on || il < r.from ? 0 : il < r.second ? r.first : r.next + r.more * Math.floor((il - r.second) / r.every); };

// The worn pieces whose attribute isn't reached any more, for example after a ring came off. They stay on and give nothing until it is, as in Diablo 2. needs(it): what it asks, gives(it): what it adds.
export function idle(attr, gear, needs, gives) {
  const l = []; for (const k in gear) if (gear[k]?.rq) { const n = needs(gear[k]); if (n) l.push([k, n]); } if (!l.length) return null;
  const sum = {}, add = (it, x) => { const st = gives(it); for (const a in attr) if (st[a]) sum[a] = (sum[a] || 0) + x * st[a]; }; for (const k in gear) if (gear[k]) add(gear[k], 1);
  let off = null; for (let again = true; again;) { again = false; for (const [k, n] of l) if (!off?.has(k)) for (const a in n) if (attr[a] + (sum[a] || 0) - (gives(gear[k])[a] || 0) < n[a]) { (off ||= new Set()).add(k); add(gear[k], -1); again = true; break; } } return off;
}
