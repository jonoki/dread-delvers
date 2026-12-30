// The Overall view of the gear pages: everything the worn gear gives, added up, with the share of each item, and the effects of uniques and rune words.
// The rules are in sim.js: derive and mercStats add gear up from given(it) and the bases, and the limits here are read from what they return.
import { counted } from './words.js';
import * as S from './sim.js';
import { carried, effectSays } from './effects.js'; import { blessingsOf, wordGives } from './ascend-data.js'; import { BEYOND } from './numbers.js'; import { corGives } from './sockets.js';
import { MOST } from './rebal.js';
import { Own, ARMOUR, baseOf, spellBase, lampBase, slotOf, SLOTS, STATS, ATTRS, WEAPONS, WEAPON_TEXT, ELEMENTS, SKILLS, EFFECTS, GIVES, HERO_TEXT, MERC_TEXT, F, EVADE, PACE, DODGE, TOWN } from './content.js';

const r1 = v => Math.round(v * 10) / 10, sign = v => v < 0 ? '−' : '+', size = v => String(r1(Math.abs(v))), low = t => t[0].toLowerCase() + t.slice(1), listed = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0] || '';
const P = v => `${sign(v)}${size(v)}%`, N = v => `${sign(v)}${size(v)}`, p = v => `${r1(v)}%`, n = v => String(r1(v)), ON = () => 'Active';
const RES = ['fire', 'cold', 'storm', 'blight'];
// key: [name, how its number is written]. Keys are those of STATS, besides wd (weapon damage), aps (attacks a second), def, reach and guard, which come from the bases. `slow` counts against ias, and rall in each resistance.
const GROUPS = {
  Attack: { wd: ['Weapon damage', v => `${v[0]} to ${v[1]}`], aps: ['Attacks a second', n], dmgp: ['Damage', P], more: ['Total damage', P], sp: ['Spell power', n], spellp: ['Spell damage', P], ...Object.fromEntries([...RES, 'phys'].flatMap(e => { const t = e === 'phys' ? 'physical' : low(ELEMENTS[e]); return [['t' + e, [`Total ${t} damage`, P]], ['n' + e, [`Taken from the ${t} resistance of enemies`, p]], ...(e === 'phys' ? [] : [['i' + e, [`Enemy ${t} resistance ignored`, p]]])]; })), sleech: ['Spell damage returned as life', p], ...Object.fromEntries(['fire', 'cold', 'storm'].map(e => [e, [`Added ${low(ELEMENTS[e])} damage`, N]])), ...Object.fromEntries(RES.map(e => ['p' + e, [`Increased ${low(ELEMENTS[e])} damage`, P]])),
    ias: ['Attack speed', P], cast: ['Casting speed', P], crit: ['Critical chance', P], critd: ['Critical damage', P], spcrit: ['Critical chance with spells', P], spcritd: ['Critical damage with spells', P], acc: ['Hit rating', N], sunder: ['Taken from the armor of enemies you hit', n], rend: ['Enemy armor ignored by weapon hits', p], reach: ['Reach in paces', N], leech: ['Damage returned as life', p], big: ['Damage to champions, leaders and bosses', P], cull: ['Damage to enemies below 35% life', P], aceDmg: ['Damage after a perfect dodge', P],
    kindle: ['Chance to set enemies on fire', p], gash: ['Chance to make enemies bleed', p], chillp: ['Chance to chill enemies', p], cripple: ['Chance to cripple', P], pierce: ['Chance for arrows to fly on through an enemy', p], stunp: ['Chance to stun', p], thorns: ['Damage to attackers', n], backfire: ['Chance for a block to burn the attacker', p], backgash: ['Chance for a block to wound the attacker', p], backchill: ['Chance for a block to chill the attacker', p] },
  'Armor and resistances': { def: ['Armor of the items', n], defp: ['Total armor', P], block: ['Chance to block', P], life: ['Life', N], lifep: ['Maximum life', P], regen: ['Life back each second', P], kill: ['Life for each kill', N], ...Object.fromEntries(RES.map(e => ['r' + e, [`${ELEMENTS[e]} resistance`, P]])), rall: ['All resistances', P], cap: ['Highest possible resistances', P], ...Object.fromEntries(RES.map(e => ['cap' + e, [`Highest possible ${ELEMENTS[e].toLowerCase()} resistance`, P]])), capphys: ['Highest possible share of physical damage kept out', P],
    dodge: ['Dodge chance', P], rollCd: ['Dodge ready sooner', p], iframe: ['Longer safety in a dodge, in seconds', v => String(v / 20)], aceCd: ['Dodge ready sooner after a perfect one', p], aceLife: ['Life for a perfect dodge', p], cut: ['Taken off each physical hit', n], wel: ['Less elemental damage taken', p], guard: ['Less damage taken', p], less: ['Less damage taken', p], ward: ['Less damage taken, by corruption or blessings', p], sip: ['Life from flasks', P], elite: ['Less damage from champions, leaders and bosses', p], slamRes: ['Less damage from marked ground', p] },
  Attributes: Object.fromEntries(Object.keys(ATTRS).map(k => [k, [ATTRS[k][0], N]])),
  Skills: { skills: ['All skills', N], arcFull: ['Cleaving Arc hits all around you', ON], stompR: ['Reach of Thunder Stomp', P], lungeCd: ['Lunging Strike ready sooner', p], spinLong: ['Length of Reaping Spin', P], hailLong: ['Length of Hailfield', P], kites: ['Kites of Storm Kite', N], frontCd: ['Storm Front ready sooner', p] },
  Other: { find: ['Magic find', P], gold: ['Gold found', P], learn: ['Experience', P], move: ['Movement speed', P], spirit: ['Spirit', N], spregen: ['Spirit recovery', P], spkill: ['Spirit for each kill', P], aceSp: ['Spirit for a perfect dodge', N], holes: ['Sockets', n] },
};
const TIED = { arcFull: 'arc', stompR: 'stomp', lungeCd: 'lunge', spinLong: 'spin', hailLong: 'hail', kites: 'kite', frontCd: 'front' };
export const KNOWN = new Set(Object.values(GROUPS).flatMap(Object.keys));

// What every worn item adds: { key: { v, from: [{ it, slot, v, parts: [[where, v]] }] } }. merc: the bonuses a weapon class has for the hero don't count.
export function tally(gear, merc = false) {
  const out = {}, both = !merc && S.twoHanded(gear.weapon);
  for (const slot of Object.keys(SLOTS)) {
    const it = gear[slot]; if (!it || (both && slot === 'offhand')) continue; const b = baseOf(it), own = {}, st = S.given(it);
    const add = (k, v, where) => { if (!v) return; const o = own[k] ||= { it, slot, v: 0, parts: [] }, was = o.parts.find(x => x[0] === where); if (k === 'wd' || k === 'arcFull') o.v = v; else { o.v += v; if (was) was[1] += v; else o.parts.push([where, v]); } };
    const all = (st, where) => { for (const k in st) if (k === 'slow') add('ias', -st[k], where); else if (k === 'rall' && !merc) for (const e of RES) add('r' + e, st[k], where); else if (k === 'armp') add('defp', st[k], where); else if (k === 'alld') add('more', st[k], where); else if (k === 'twin') { add('more', st[k], where); add('defp', Own.OWN.pair * st[k], where); } else if (!['holes', 'ownd', 'owna', 'oflat', 'spow'].includes(k)) add(k, st[k], where); }; // what counts for its own item only is in that item's damage and armor
    if (it.slot === 'weapon') { add('wd', Own.edge(b, st).map(Math.round)); if (!merc) { add('aps', b[4], 'the weapon'); add('sp', Math.round(spellBase(it) * (1 + (st.spow || 0) / 100)), 'the weapon'); for (const [k, v] of Object.entries(WEAPONS[b[5]])) if (['dmgp', 'cast', 'reach', 'guard'].includes(k)) add(k, v, 'the weapon type'); } }
    else { if (b[2]) add('def', Own.plate(b, st), 'the item'); if (it.slot === 'offhand') { add('block', b[3], 'the shield'); if (!merc) { add('wel', b[5] || 0, 'the reliquary'); if (b[4] === 'lamp') add('sp', Math.round(lampBase(it) * (1 + (st.spow || 0) / 100)), 'the lamp'); } } }
    // The parts are those of given(it), which is what the rules add.
    all(it.st, 'its modifiers'); all(it.own, 'its built-in bonus'); for (const id of it.set || []) all(S.given({ slot: it.slot, b: it.b, st: {}, set: [id] }), S.STONES.find(s => s.id === id)?.name || 'a socket'); all(wordGives(it, BEYOND.grows), 'the rune word'); for (const b of blessingsOf(it)) for (const k of b.k) add(k, b.v, 'its blessing'); all(corGives(it), 'its corruption'); add('holes', it.holes, 'the item');
    for (const k in own) { const o = out[k] ||= { v: 0, from: [] }; o.v = Array.isArray(own[k].v) || k === 'arcFull' ? own[k].v : o.v + own[k].v; o.from.push(own[k]); }
  }
  for (const k in out) if (!Array.isArray(out[k].v) && Math.abs(out[k].v) < 1e-9 && out[k].from.length < 2) delete out[k]; else if (!Array.isArray(out[k].v)) out[k].from.sort((a, b) => b.v - a.v); return out;
}

// u: g, item (the item picked on the gear page), icon(it), esc, clear() takes the pick away
export function overall(u) {
  let shown = false; const open = new Set(); // which totals show their items: h: the hero's, m: the mercenary's
  const isOn = () => shown && !u.item, name = id => MERC_TEXT[id][0].replace('Old ', '').split(' ')[0];

  // ---------- what a total means, in words ----------
  const spare = (v, most) => v > most + .004 ? `You are ${counted(r1(v - most), 'point')} above the limit. That makes up for what higher perils take away.` : '', over = (v, most, what) => v > most + .004 ? `${what} stops at ${r1(most)}%, so the extra ${r1(v - most)}% does nothing.` : '';
  function heroSays(k, v, gear) {
    const g = u.g, h = g.hero, s = S.derive(g, gear), cls = HERO_TEXT[h.cls].name, e = k.slice(1), all = (x, most, what) => ({ warn: over(x, most, what), text: x >= most ? `In all you have ${r1(most)}%, which is the most that counts.` : `In all you have ${r1(x)}%, and ${r1(most)}% is the most that counts.` });
    if (k in ATTRS) {
      const a = S.derive({ ...g, hero: { ...h, attr: { ...h.attr, [k]: h.attr[k] - v } } }, gear), d = [['dmgp', 'damage', '%'], ['spellp', 'spell damage', '%'], ['def', 'armor', ''], ['maxHp', 'life', ''], ['maxSp', 'spirit', '']].map(([f, t, x]) => [s[f] - a[f], t, x]).concat([[s.up.crit - a.up.crit, 'critical chance with weapons', '%']], Object.keys(s.at).map(f => [s.at[f] - a.at[f], { regen: 'of your life back each second' }[f] || low(GIVES[f]), '%'])).filter(x => Math.abs(x[0]) >= .05);
      return { text: `In all you have ${r1(s.attr[k])}. ${d.length ? `What gear adds here brings ${listed(d.map(([x, t, y]) => `${r1(x)}${y} ${t}`))}.` : 'What gear adds here changes nothing right now.'}` };
    }
    if (RES.includes(e) && k[0] === 'r') { const o = all(s['x' + e], s.tops[e]), lost = F.perilRes(S.resPeril(g)).el; return { warn: '', text: [o.text, lost ? `${S.resPeril(g) === g.peril ? `Peril ${g.peril}` : 'This floor of the rift'} has already taken ${counted(r1(lost), 'point')}.` : '', spare(s['x' + e], s.tops[e])].filter(Boolean).join(' ') }; }
    if (TIED[k]) { const id = TIED[k], own = SKILLS[id]; return { warn: own.hero !== h.cls ? `Does nothing for a ${cls}.` : h.skills[id] ? '' : `Does nothing until you learn ${own.name}.` }; }
    const kind = s.arm.added || 1;
    switch (k) {
      case 'block': { const a = all(v, F.blockCap, 'The chance to block'); return { ...a, text: `${a.text} A block keeps out all physical damage of an ordinary blow or shot. Fire, cold, storm and blight, and strong attacks with a mark, get through.` }; } case 'move': return all(s.move, F.speedCap, 'Added movement speed');
      case 'dodge': return all(s.dodge, EVADE.cap, 'The dodge chance'); case 'crit': return { warn: over(h.cls === 'gale' ? s.scrit : s.crit, 100, 'The critical chance'), text: `In all you have ${r1(s.crit)}% with weapons and ${r1(s.scrit)}% with spells.` };
      case 'critd': return { text: `In all a critical hit does ${r1(100 + s.critd)}% damage with weapons and ${r1(100 + s.scritd)}% with spells.` };
      case 'ias': return { warn: v < PACE.least ? `Attacks never get more than ${-PACE.least}% slower.` : over(v, PACE.most, 'Added attack speed') }; case 'aceCd': { const most = 100 * (DODGE.mostBack - DODGE.back); return { warn: over(v, most, 'This'), text: `At most ${r1(most)}% counts.` }; }
      case 'leech': case 'sleech': case 'stunp': case 'regen': return { warn: over(v, MOST[k], 'This'), text: `At most ${MOST[k]}% counts.` }; case 'cripple': return { warn: over(s.cripple, MOST.cripple, 'The chance to cripple'), text: `In all you have ${r1(s.cripple)}%, and ${MOST.cripple}% is the most that counts, before what a skill adds.` };
      case 'sp': return { text: 'Spells do a share of it. It has nothing to do with weapon hits.' }; case 'ifire': case 'icold': case 'istorm': case 'iblight': return { warn: over(v, MOST.ignore, 'This'), text: 'Counts before what lowers the resistance.' }; case 'cast': return h.cls === 'gale' ? {} : { warn: `Does nothing for a ${cls}.` };
      case 'dmgp': return { text: 'Counts for weapon hits, not for spells.' }; case 'spellp': return { text: 'Counts for spells, not for weapon hits.' };
      case 'fire': case 'cold': case 'storm': return { text: `Counts for weapon hits, not for spells.${kind === 1 ? '' : ` With your ${low(WEAPON_TEXT[S.armOf(gear.weapon)][0])}, each hit adds ${r1(100 * kind)}% of it.`}` };
      case 'rend': return { warn: over(v, MOST.rend, 'This'), text: 'Counts for physical weapon hits, not for spells.' }; case 'sunder': return { text: `Armor never keeps out more than ${ARMOUR.cap}% of a weapon hit. Counts for weapon hits, not for spells.` };
      case 'defp': return { text: `Raises the armor you have from items and Agility. In all you have ${Math.round(s.def)} armor.` }; case 'cut': return { text: 'At least 40% of a hit always gets through.' };
      case 'find': { const more = k => r1(100 * (S.findBonus(s.find, k) - 1)); return { text: `In all you have ${r1(s.find)}%. Rare items drop ${more('rare')}% more often and unique items ${more('unique')}% more often. It never adds more items, and each further point does a little less.` }; }
      case 'ward': return { text: `Physical damage: counts together with your armor, up to the limit of ${F.physCap}%. Fire, cold, storm and blight: comes on top of your resistances.` };
      case 'less': case 'elite': case 'slamRes': return { warn: over(v, F.cutMost[k], 'This'), text: `At most ${F.cutMost[k]}% counts. Whatever protects you, at least ${100 * F.leastHit}% of a hit gets through.` }; case 'skills': return { text: 'Counts for every skill you have learned.' }; default: return {};
    }
  }
  // For a mercenary the difference is measured: the same gear, with something that takes this total away again.
  const plain = (k, v) => ({ slot: 'charm', b: 0, st: { [k]: v } });
  const works = (id, k) => { const at = v => JSON.stringify(S.mercStats(u.g, id, { body: { slot: 'body', b: 0, st: {} }, a: plain(k, v) })); return ['wd', 'def', 'holes'].includes(k) || at(0) !== at(20); }; // the coat gives increased defense something to increase
  function mercSays(id, k, v, gear) {
    const s = S.mercStats(u.g, id, gear), who = name(id); if (k === 'wd' || k === 'holes') return {}; if (k === 'def') return { text: `In all ${who} takes ${r1(s.cut)}% less from physical hits, and 65% is the most.` };
    const a = S.mercStats(u.g, id, { ...gear, less: plain(k, -v) }), d = [[s.dmg - a.dmg, 'damage for each hit', ''], [s.max - a.max, 'life', ''], [s.cut - a.cut, 'less damage from physical hits', '%'], [1 / s.every - 1 / a.every, 'attacks a second', '']].filter(x => Math.abs(x[0]) >= .05);
    return { warn: k === 'block' ? over(v, F.blockCap, 'The chance to block') : '', text: d.length ? `For ${who} this means ${listed(d.map(([x, t, y]) => `${x < 0 ? N(x) : r1(x)}${y} ${t}`))}.` : k === 'rall' ? `In all ${who} has ${r1(s.res)}%, and ${F.resistCap}% is the most.` : '' };
  }

  // ---------- the page ----------
  const share = (x, f, k) => `<li><span class="niche ${tint(x.it)}">${u.icon(x.it)}</span><span><strong class="${tint(x.it)}">${u.esc(x.it.name)}</strong><small class="soft">${slotOf(x.it)}${k === 'holes' ? `, ${x.it.set?.length || 0} filled` : x.parts.length > 1 || (x.parts[0] && !['its modifiers', 'the item', 'the weapon', 'the shield'].includes(x.parts[0][0])) ? `: ${x.parts.length > 1 ? listed(x.parts.map(([w, v]) => `${f(v)} from ${u.esc(w)}`)) : `from ${u.esc(x.parts[0][0])}`}` : ''}</small></span><b>${f(x.v)}</b></li>`;
  const tint = it => `r${it.word ? 'w' : it.rar}`;
  function line(k, t, f, x, says, who) {
    const key = `${who}:${k}`, on = open.has(key), w = says(k, x.v);
    return `<li class="${on ? 'on' : ''}"><button data-do="ovopen" data-v="${key}" aria-expanded="${on}" ${on ? `aria-controls="ov-${who}-${k}"` : ''}><span>${t}${w.warn ? `<small class="warn">${w.warn}</small>` : ''}</span><b>${f(x.v)}</b><i></i></button>${on ? `<div id="ov-${who}-${k}">${w.text ? `<p class="soft small">${w.text}</p>` : ''}<ul>${x.from.map(y => share(y, f, k)).join('')}</ul></div>` : ''}</li>`;
  }
  function effects(gear, id) {
    const fx = carried(gear, !id && S.twoHanded(gear.weapon)); if (!fx) return '';
    return `<h3>Special effects</h3>${Object.entries(fx).map(([e, v]) => { const its = Object.entries(gear).filter(([k, it]) => it?.fx && e in it.fx && !(!id && k === 'offhand' && S.twoHanded(gear.weapon))).map(x => x[1]), best = its.find(it => it.fx[e] === v), m = id && S.hiredSpecial(id, best).find(o => o.id === e); return `<div class="special ovfx"><span class="niche ${tint(best)}">${u.icon(best)}</span><div><strong>${EFFECTS[e].name}</strong><p>${effectSays(e, v)}</p>${m?.note ? `<p class="${m.idle ? 'down' : 'soft'}">${m.note}</p>` : ''}<small class="soft">From ${u.esc(best.name)}${its.length > 1 ? `. You wear it ${its.length === 2 ? 'twice' : `${its.length} times`}, and only the best one counts` : ''}</small></div></div>`; }).join('')}`;
  }
  const sum = l => `<div class="nums ovsum">${l.map(([t, a, b, x = '']) => { const d = Math.round(a) - Math.round(b); return `<div><b>${Math.round(a)}${x}</b>${t}<br><span class="${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${d ? `${N(d)}${x} by gear` : 'Same without gear'}</span></div>`; }).join('')}</div>`;
  function page(id = '') {
    const g = u.g, worn = id ? g.mercs[id].gear : g.hero.gear, off = id ? null : S.idleGear(g), gear = off ? Object.fromEntries(Object.entries(worn).filter(([k]) => !off.has(k))) : worn, all = tally(gear, !!id), who = id ? 'm' : 'h', says = (k, v) => id ? mercSays(id, k, v, gear) : heroSays(k, v, gear), idle = id ? Object.keys(all).filter(k => !works(id, k)) : [];
    if (!Object.values(worn).some(Boolean)) return `<section class="ovnone"><h3>Nothing worn</h3><p class="soft">${id ? `${name(id)} wears no gear yet, so there are no bonuses. Tap a place above to give something.` : 'Your hero wears no gear yet, so there are no bonuses. Tap a place above to choose something.'}</p></section>`;
    const other = Object.keys(all).filter(k => !KNOWN.has(k) && STATS[k]), rows = (l, keep) => l.filter(([k]) => all[k] && keep(k)).map(([k, [t, f]]) => line(k, t, f, all[k], keep.idle ? () => ({}) : says, who)).join('');
    const used = k => !idle.includes(k), spare = Object.assign(k => !used(k), { idle: true }), part = (t, l) => l ? `<section><h3>${t}</h3><ul class="ovlist">${l}</ul></section>` : '', every = { ...GROUPS, Other: { ...GROUPS.Other, ...Object.fromEntries(other.map(k => [k, [k, v => STATS[k](v)]])) } };
    const s = !id && S.derive(g, gear), bare = !id && S.derive(g, {}), m = id && S.mercStats(g, id, gear), alone = id && S.mercStats(g, id, {});
    return `${id ? sum([['life', m.max, alone.max], ['damage a hit', m.dmg, alone.dmg], ['less from physical hits', m.cut, alone.cut, '%']]) : sum([['life', s.maxHp, bare.maxHp], ['armor', s.def, bare.def], ['spirit', s.maxSp, bare.maxSp]])}
    <p class="soft small">Everything ${id ? `${name(id)} wears` : 'you wear'}, added up. Tap a line to see which items it comes from.${id ? '' : ' Effects that only last a moment are listed below and not counted.'}</p>
    ${!id && g.hero.wear > TOWN.tired ? `<p class="warn small ovwarn">Your gear is ${Math.round(g.hero.wear)}% worn. Until you repair it, you lose ${TOWN.weaker} points of your damage bonus and ${TOWN.weaker}% of your armor. The totals below are without that loss.</p>` : ''}${!id && gear.offhand && S.twoHanded(gear.weapon) ? '<p class="warn small ovwarn">Your weapon needs both hands, so your shield does not count.</p>' : ''}
    <div class="ovgroups">${Object.entries(every).map(([t, l]) => part(t, rows(Object.entries(l), used))).join('')}${id ? part(`Does nothing for ${name(id)}`, Object.values(every).map(l => rows(Object.entries(l), spare)).join('')) : ''}</div>${effects(gear, id)}`;
  }
  const pick = () => `<div class="chips ovpick" role="group" aria-label="What to show">${[['', 'Choose gear'], ['1', 'Overall']].map(([v, t]) => `<button data-do="ovshow" data-v="${v}" aria-pressed="${isOn() === !!v}">${t}</button>`).join('')}</div>`;
  const DO = { ovshow: v => { shown = !!v; if (shown) u.clear(); }, ovopen: k => { if (!open.delete(k)) open.add(k); } };
  return { page, pick, DO, leave: () => { shown = false; }, get on() { return isOn(); }, get key() { return isOn() && u.g.hero.wear > TOWN.tired; } };
}
