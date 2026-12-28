// A new hero has four places for rules, and two classes fill them all before the first skill is learned. The skill then got no rule, so the hero never used it.
// Here such a rule waits and joins as soon as there is a place. g.owed: the rules a new hero waits for. g.ruled: skills that had a rule once, so one the player removed stays away.
export function owedRules(g, S) {
  if (!g.owed) return; const ruled = g.ruled ||= {}; for (const r of g.rules) ruled[r.a] = 1;
  for (const id in g.hero.skills) if (g.hero.skills[id] && !ruled[id] && S.suggest(g, id)) ruled[id] = 1;
  while (g.owed.length && g.rules.length < S.rulePlaces(g)) g.rules.push(g.owed.shift());
}
