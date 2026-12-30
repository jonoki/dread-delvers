// Explanations that wait behind a "?" instead of standing on the page.
// askq(name, html): a small "?" beside a heading. Hovering, tapping or the keyboard shows the text in the game's tooltip.
// about(page, html, short): what a page is about. It opens from the "?" beside the page's title. `short` is a line that stays on the page, for places nobody can guess.
// GUIDE: how the parts of the game work together, opened from Settings, the search, the tutorial and every page's "?".
const hints = new Map(), pages = new Map();
const safe = t => t.replace(/<[^>]*>/g, '').replace(/&/g, '&amp;').replace(/"/g, '&quot;');
export const askq = (name, html) => { const k = safe(name); hints.set(k, `<h4>${name}</h4>${/^\s*</.test(html) ? html : `<p>${html}</p>`}`); return `<button class="q" data-do="hint" data-v="${k}" data-tip="hint:${k}" aria-label="About ${k}">?</button>`; };
export const hintText = k => hints.get(safe(k)) || '';
export const about = (page, html, short = '') => { pages.set(page, /^\s*</.test(html) ? html : `<p>${html}</p>`); return short ? `<p class="soft">${short}</p>` : ''; };
export const aboutText = page => pages.get(page) || '';
// Which chapter of the guide belongs to a page.
export const CHAPTER = { hero: 'stats', talents: 'points', trials: 'modes', renown: 'points', progress: 'points', family: 'points', gear: 'gear', bag: 'bag', stash: 'bag', gems: 'gems', sets: 'gear', merc: 'merc', mercarts: 'merc', mercgear: 'merc', hire: 'merc', revive: 'merc', rules: 'rules', loot: 'bag', equip: 'gear', auto: 'bag', builds: 'rules', advice: 'rules', world: 'route', zones: 'route', report: 'dodge', training: 'dodge', jobs: 'route', pacts: 'route', nemesis: 'route', odd: 'route', merchant: 'bag', gamble: 'bag', lost: 'bag', sockets: 'gems', altar: 'gems', forge: 'gems', village: 'route', rift: 'modes', maps: 'modes', puzzles: 'modes', daily: 'modes', book: 'dodge' };
export const GUIDE = {
  points: ['Levels and points', 'Each level brings 5 attribute points and 1 skill point. Turn on auto-spend on the Stats and Talents pages and they go in by themselves. You can reset all points for free, so nothing you choose is final.'],
  stats: ['Reading your stats', 'The three large numbers matter most: damage a second, life and armor. The lines below them open when you tap them. Resistances shrink elemental damage, armor shrinks physical damage, and the dodge chance makes ordinary attacks miss. Strong attacks are marked on the ground and have to be walked or rolled out of.'],
  rules: ['Fight rules', 'Your hero reads the rules from the top and does the first one that fits. Put what saves your life at the top, special cases in the middle, and your usual attack at the bottom. Drag a rule by the hand to move it. A ruleset is a whole list you can switch, and a build switches several lists at once.'],
  gear: ['Choosing gear', 'Pick a goal on the Worn page, such as Damage or Survival. The goal decides what the arrows point at, what auto-equip puts on and what bag sorting keeps. Lock an item to keep it on. A gear set that fits a zone goes first.'],
  bag: ['Bag, loot filter and sorting', 'The loot filter decides first what is sold. Sorting then keeps the best item for each of your goals, stores what belongs to another goal and sells the rest. It runs by itself when the bag gets full. You can buy back what was sold on the History page of the bag.'],
  gems: ['Sockets, gems and crafting', 'Gems and runes go into items with sockets and take no room in the bag. Three of a kind make the next level. In town you can add sockets, and later change items at the altar and raise them at the forge.'],
  merc: ['Your mercenary', 'One mercenary fights beside you and always has your level. Each brings another benefit. They wear their own gear, and your hero chooses first. The Recovery page sets when they get one of your flasks and when your hero pays for a revival in town.'],
  route: ['Route and peril', 'The route list decides where your hero goes. The usual list pushes to new zones and clears easier ones after some defeats. Beating the last boss opens the next peril: higher monsters, better finds, and less resistance for you.'],
  dodge: ['Dodging and mastery', 'Every kill teaches you about that kind of enemy, for all your heroes. You get better at dodging it, do more damage to it, and learn a rule from it. Being hit by a strong attack, and rolling out of it in time, trains your hero to notice it sooner.'],
  modes: ['Other modes', 'The Modes button lists everything beside the journey: the Rift, zone maps, trials, the daily dungeon and puzzles. It is also the way back.'],
};
