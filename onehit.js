// Narrow Escape: a hero with plenty of life survives a hit that would kill, and gets a moment to recover. All settings of it are in ONEHIT.
// It looks at what a hit takes from life, so after armor, resistances and shields.
const TPS = 20;
export const ONEHIT = {
  on: true,
  above: 65,      // percent of full life the hero must have more than when the hit lands
  leave: 5,       // percent of full life the hero has after a hit that would have killed. Hits that don't kill change nothing
  unhurt: 1,      // seconds without any damage
  clean: 2,       // seconds without statuses. Those already there end
  rest: 10,       // seconds until it can happen again, counted from the hit
  daily: false, puzzle: false, // fixed fights do without it, so that their results stay comparable
};
const since = g => g.hero.savedAt == null ? Infinity : g.tick - g.hero.savedAt, within = (g, secs) => since(g) < secs * TPS;
export const escapes = g => ONEHIT.on && (!g.puzzle || (g.puzzle.day != null ? ONEHIT.daily : ONEHIT.puzzle));
export const unhurt = g => within(g, ONEHIT.unhurt), clean = g => within(g, ONEHIT.clean);
// Seconds for the status bar: how long it still protects, and until it is ready again.
export const escapeTimes = g => within(g, ONEHIT.rest) ? { left: Math.max(0, ONEHIT.clean - since(g) / TPS), cool: ONEHIT.rest - since(g) / TPS } : null;
// Whether it can happen now, for the rules. How much life the hero has is a condition of its own.
export const escapeReady = g => escapes(g) && !within(g, ONEHIT.rest);
// What a hit of `n` really takes. `most`: full life. `way`: 'pulse' for a pool or an aura, which never trigger it, and 'again' for what comes with the hit just before, such as the fire of a Burning enemy. That is one hit, so it counts from the life before both.
export function spared(g, n, most, way) {
  const h = g.hero; if (!escapes(g) || way === 'pulse') return n;
  const from = way === 'again' && h.hitFrom?.t === g.tick ? h.hitFrom.hp : h.hp; h.hitFrom = { t: g.tick, hp: from };
  if (h.hp - n > 0 || from <= most * ONEHIT.above / 100 || within(g, ONEHIT.rest)) return n;
  h.savedAt = g.tick; h.hp = Math.max(h.hp, most * ONEHIT.leave / 100); return h.hp - most * ONEHIT.leave / 100;
}
