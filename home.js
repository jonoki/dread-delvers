// Numbers, names and switches of the two features that grow a home between fights: rebuilding the village, and expeditions of the heroes that wait.
// One switch for each, off until its release. With both off nothing of them shows, nothing is saved, and the game plays exactly as it did without these files.
// Expeditions start from the wayhouse, a building of the village, so they need the village as well.
export const HOME = { village: true, trips: true };
export const tripsOn = () => HOME.village && HOME.trips;

// Materials are shared by all heroes, like the stash. from: the zones they come from, by theme. A cleared zone brings `clear` of its own, and one more for each peril up to `most` more.
// A boss brings `boss` bronze and nothing else. A cleared floor of the rift brings `floor`, of the three common ones in turn.
export const MATS = { timber: { from: ['wood', 'harbour', 'stair'] }, stone: { from: ['heath', 'bone', 'court'] }, iron: { from: ['crypt', 'cloister', 'tarn'] }, bronze: { from: ['tower', 'foundry', 'throne'] } };
export const GATHER = { clear: 4, most: 4, boss: 2, floor: 2 };

// What the levels of a building cost. Each has a main material and a second one. A level needs the one before.
export const LEVELS = [{ gold: 2500, main: 20, second: 10 }, { gold: 15000, main: 50, second: 25 }, { gold: 60000, main: 110, second: 60, bronze: 6 }];
// at: where it stands in the village. show: the pieces it is drawn from, [picture, x, y] from there. The first list is the ruin, and every level adds its own pieces.
export const BUILDINGS = {
  market: { main: 'timber', second: 'stone', at: [19, 32], show: [[['wheel', 1, 0], ['heap', 0, 1]], [['stall', 1, 0]], [['crates', 0, 1], ['crates', 3, 0]], [['stall', 2, 0], ['bonecart', 0, 0]]] },
  smithy: { main: 'iron', second: 'stone', at: [24, 32], show: [[['mouldbroken', 1, 0]], [['crucible', 1, 0], ['coal', 0, 1]], [['bellows', 2, 0], ['ingots', 3, 1]], [['mould', 0, 0], ['brickpillar', 3, 0]]] },
  chapel: { main: 'stone', second: 'timber', at: [29, 32], show: [[['rubble', 1, 0]], [['saint', 1, 0], ['candles', 0, 1]], [['basin', 2, 0], ['candles', 3, 1]], [['shrine-gold', 0, 0], ['shrine-gold', 3, 0]]] },
  hall: { main: 'timber', second: 'iron', at: [20, 37], show: [[['heap', 1, 0]], [['ribarch', 1, 0], ['skulls', 0, 1]], [['banner', 3, 0], ['skullpile', 2, 0]], [['banner', 0, 0], ['tripod', 3, 1]]] },
  wayhouse: { trips: true, main: 'timber', second: 'iron', at: [28, 37], show: [[['logs', 1, 0]], [['tent', 1, 0], ['lamppost', 0, 1]], [['tent', 2, 0], ['crates', 3, 1]], [['banner', 0, 0], ['lamppost', 3, 0]]] },
};

// The market. A restock costs `price` times the hero's level, and twice as much each time until the merchant's own goods arrive. more: how many extra goods, by level.
// rar: the odds for common, magic and rare goods. Shelves that were paid for never hold a unique, so gold can't buy those faster. order: the share of an order that is of the kind asked for.
export const MARKET = { price: 60, times: 2, more: [0, 0, 4, 4], rar: [20, 50, 30, 0], order: .5 };
// The smithy rolls the numbers of an item again, each within its own range. Price: (5 + item level) times this for magic, rare and unique, and `again` more for every time that item was tempered before.
// The iron it takes, by the same. hold: how much dearer it is with one number held.
export const TEMPER = { price: [0, 8, 25, 60], iron: [0, 1, 2, 4], again: .15, hold: 1.5, unique: 2, holdAt: 3 };
// The chapel's lamps. n: percent, as at the shrines. at: the level that lights it. Prices are `price` times the hero's level. mins: minutes of fighting, by level. places: how many burn at once, by level. early: renewed once fewer minutes than this are left.
export const LAMPS = { price: 60, mins: [0, 30, 60, 60], places: [0, 1, 1, 2], early: 5, keep: [0, 1000, 5000, 20000], usual: 1000,
  kinds: { ember: { n: 8, at: 1 }, salt: { n: 8, at: 1 }, magpie: { n: 25, at: 1 }, post: { n: 8, at: 2 }, candle: { n: 10, at: 2 } } };
// Trophies: what each enemy with a name leaves behind. [stat, how much]. ranks: the wins from which it counts `times` as much.
export const TROPHIES = {
  'maud-kindle': ['lifep', 3], 'the-ninth-hanged-man': ['move', 4], 'sister-brine': ['spregen', 14], 'harbourmaster-coyle': ['gold', 8], 'orrick-the-bonemason': ['defp', 12], 'abbot-sear': ['cull', 8],
  'cousin-rook': ['gold', 6], 'widow-tansy': ['kill', 2], marrowjack: ['thorns', 10], 'brother-tinder': ['learn', 4], 'the-quiet-one': ['spkill', .6], 'barnacle-bess': ['find', 10], toll: ['big', 5], founder: ['lifep', 4], whitemaw: ['move', 4], 'varrick-the-drowned': ['defp', 12], 'malgrave-the-ninth-course': ['kill', 2], stag: ['big', 5],
};
export const RANKS = [{ wins: 1, times: 1 }, { wins: 25, times: 1.5 }, { wins: 100, times: 2 }];

export const MAT_TEXT = { timber: ['Timber', 'logs'], stone: ['Stone', 'blocks'], iron: ['Iron', 'gear'], bronze: ['Old bronze', 'ingots'] };
// name, picture, who works there and what they say, and what each level brings.
export const HOME_TEXT = {
  market: { name: 'Market', pic: 'stall', folk: 'Tilda Crane', job: 'Runs the stalls', say: 'Everything has an owner. Today that could be you.', brings: ['Pay to bring in new goods at once', 'Four more goods on the shelves', 'Order one kind of item'] },
  smithy: { name: 'Smithy', pic: 'crucible', folk: 'Hob Tarrow', job: 'Smith', say: 'Good steel. Badly hit. I can hit it better.', brings: ['Temper magic and rare items: roll their numbers again', 'Temper uniques', 'Hold one number while the others roll'] },
  chapel: { name: 'Chapel', pic: 'saint', folk: 'Mother Aldous', job: 'Keeps the lamps', say: 'It burns as long as you do. Try to make it last.', brings: ['Light a lamp for a blessing of 30 minutes', 'Two more blessings, and all last an hour', 'Two lamps at once'] },
  hall: { name: 'Trophy hall', pic: 'ribarch', folk: 'Old Fenwick', job: 'Hangs what you bring', say: 'That one still blinks. Leave it to me.', brings: ['Hang one trophy for its bonus', 'Hang two trophies', 'Hang three trophies'] },
  wayhouse: { name: 'Wayhouse', pic: 'tent', folk: 'Wat Farrow', job: 'Plans the expeditions', say: 'Roads are bad. Pay is good. Who goes?', brings: ['Send one waiting hero on an expedition', 'Two heroes at once, and they can go again by themselves', 'Expeditions for old bronze, and a quarter more of everything'] },
};
// Expeditions. A trip brings (base + each times the hero's level) an hour, of one material. good: the class that is better at it, times `good` below. at: the wayhouse level that opens it.
// hours: how long a trip can last, and how much of the full rate it brings, so shorter ones are worth looking in for. places: heroes out at once, by level. again: the level from which they go again by themselves, for `day` hours at most. last: what level 3 adds to everything.
export const TRIPS = { kinds: { wood: { mat: 'timber', base: 10, each: .4, good: 'reaver', at: 1 }, quarry: { mat: 'stone', base: 10, each: .4, good: 'gale', at: 1 }, mine: { mat: 'iron', base: 10, each: .4, good: 'rook', at: 1 }, tower: { mat: 'bronze', base: .25, each: .01, at: 3, hours: [8] } },
  hours: { 1: 1, 4: .9, 8: .8 }, good: 1.25, places: [0, 1, 2, 2], again: 2, day: 24, last: 1.25 };
export const TRIP_TEXT = { wood: ['Fell the gallows trees', 'timber'], quarry: ['Break up the old walls', 'stone'], mine: ['Search the flooded shafts', 'iron'], tower: ['Dig through the old foundry', 'old bronze'] };
