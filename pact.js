// Peril pacts: handicaps the player takes on for better finds. Everything about them is here: the switch, the numbers, the texts and the rules.
// A pact is fixed when a zone starts and stays the same until it ends. sim.js asks bound() at the places a pact changes. While the switch is off no zone ever has one, and nothing of it shows.
const K = {}; export const plug = o => Object.assign(K, o);

// on: the switch. more: how many percent more rare items and gold each pact brings. uniques and experience grow by `half` of that, so uniques stay special.
// Handicaps that bring more enemies are left out on purpose: more enemies already mean more finds, so such a pact paid without costing anything.
// from: how many boss wins open them. rest: after two defeats in a row they are set aside for this many cleared zones, if the player wants that.
export const PACT = {
  on: true, from: 1, half: .5, falls: 2, rest: 3,
  list: {
    dry: { more: 20 }, cruel: { more: 15, dmg: 40 }, iron: { more: 30, life: 60 }, thin: { more: 15, life: 40 },
    alone: { more: 20 }, raw: { more: 10, el: 25, phys: 12 }, burst: { more: 10, r: .8, dmg: 1 }, swift: { more: 10, speed: 40 },
  },
};
export const PACT_TEXT = {
  dry: ['Dry throat', 'You and your mercenary drink no flasks', 'flasks'], thin: ['Thin blood', `Your life is ${PACT.list.thin.life}% lower`, 'life'], burst: ['Restless dead', 'Every enemy bursts into flames a moment after it dies', 'mod-burning'],
  iron: ['Iron hides', `Enemies have ${PACT.list.iron.life}% more life`, 'mod-stone'], alone: ['Walk alone', 'Your mercenary stays in the village', 'merc'], raw: ['Raw nerves', `You lose ${PACT.list.raw.el} points of every elemental resistance and ${PACT.list.raw.phys} of physical`, 'immune'],
  cruel: ['Cruel hands', `Enemies hit ${PACT.list.cruel.dmg}% harder`, 'maul'], swift: ['Quick dead', `Enemies move ${PACT.list.swift.speed}% faster`, 'mod-swift'],
};
export const PACTS = Object.keys(PACT.list);

const fresh = () => ({ ids: [], ease: true, rest: 0, best: null });
export const pactOf = g => g.pact ||= fresh();
export const pactsOpen = g => PACT.on && g.bossKills >= PACT.from;
export const worth = ids => ids.reduce((n, k) => n + (PACT.list[k]?.more || 0), 0);
export function setPact(g, id, on) { if (!pactsOpen(g) || !PACT.list[id]) return false; const p = pactOf(g); p.ids = PACTS.filter(k => k === id ? on : p.ids.includes(k)); p.rest = 0; return true; }
export const setEase = (g, on) => { const p = pactOf(g); p.ease = !!on; if (!on) p.rest = 0; };
export const wake = g => { pactOf(g).rest = 0; };
// What the next zone starts with, or null. A guest gets the host's from the card of the zone.
export const nextPact = g => { const p = g.pact; if (!pactsOpen(g) || g.guest || !p?.ids.length || p.rest > 0) return null; return { ids: [...p.ids], more: worth(p.ids) }; };

// ---------- what a pact changes ----------
export const bound = (g, id) => g.run?.pact?.ids.includes(id) ? PACT.list[id] : null;
// How many flasks a rule sees. A rule that goes to town for more sees the real number, or the hero would go back and forth for flasks it can't drink.
export const belt = (g, rule, n) => bound(g, 'dry') && rule?.a !== 'town' ? 0 : n;
// How many times as much a hero finds here. kind: 'rare', 'gold', 'unique' or 'xp'.
export const plenty = (g, kind) => { const n = g.run?.pact?.more; return n ? 1 + n / 100 * (kind === 'rare' || kind === 'gold' ? 1 : PACT.half) : 1; };

// ---------- after a zone ----------
export function pactDone(g, lvl) {
  const p = pactOf(g), now = g.run.pact; if (!now) { if (p.rest > 0 && !g.guest && !g.run.rift && --p.rest === 0) K.emit(g, { k: 'pactback' }); return; }
  const best = { more: now.more, ids: now.ids, z: g.run.z, peril: g.peril, lvl }; if (!p.best || best.more > p.best.more || (best.more === p.best.more && lvl > p.best.lvl)) { const first = !p.best || best.more > p.best.more; p.best = best; if (first) K.emit(g, { k: 'pactbest', more: now.more, z: g.run.z }); }
}
// Two defeats in a row under a pact: the hero tries the same zone without it, before it goes anywhere easier. True when that happened.
export function easeOff(g, had) { const p = g.pact; if (!had || !PACT.on || g.guest || !p?.ease || p.rest > 0 || g.losses < PACT.falls) return false; p.rest = PACT.rest; g.losses = 0; K.emit(g, { k: 'pactrest', n: p.rest }); return true; }
