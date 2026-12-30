// The names of the modifiers' tiers. One list for each modifier: its names below item level 100, from weakest to strongest, then `|` and one name for each age of the base items:
// Dread (from 100), Sovereign (from 200) and Ageless (from 300). The ages count on as the bases do: Harrowing I to V, Kingslaying I to V, World-Ending I and on.
// p: in front of the item's name, s: behind it, and then "of " is left out here. A key with `-` is the version that slows attacks.
const P = {
  ownd: 'Hacking, Butchering, Pitiless, Red-Handed, Bone-Hewing, Widow-Making, Host-Breaking, Field-Reaping | Harrowing, Kingslaying, World-Ending',
  'ownd-': 'Leaden, Ponderous, Millstone, Landslide, Wall-Toppling, Tower-Felling, Hill-Levelling, Earth-Splitting | Gravebound, Throne-Crushing, Mountain-Grinding',
  spow: 'Murmuring, Chanting, Far-Heard, Air-Trembling, Horn-Voiced, Storm-Speaking, Sky-Cracking, World-Bending | Unspeakable, High-Spoken, First-Spoken',
  tfire: 'Kindling, Smouldering, Kiln-Hot, Pyre-Born, Star-Fed, Sun-Swallowing | Hell-Lit, Sun-Crowned, First-Lit',
  tcold: 'Drizzling, Sleeting, Hail-Bitten, Flood-Born, Glacier-Fed, Sea-Freezing | Grave-Cold, Winter-Crowned, Never-Thawing',
  tstorm: 'Cloudy, Rumbling, Thunderhead, Squall-Riding, Tempest-Born, Sky-Rending | Night-Thundering, Storm-Crowned, First-Struck',
  tblight: 'Mouldy, Festering, Fever-Bred, Plague-Fed, Marsh-Drowned, Harvest-Killing | Carrion-Fed, Plague-Crowned, Ever-Rotting',
  tphys: 'Weighty, Bruising, Bone-Breaking, Boulder-Heaving, Mountain-Felling | Rib-Caving, Giant-Crowned, Bedrock-Born',
  nfire: 'Thawing, Blistering, Slag-Making, Ash-Leaving | Cinder-Souled, Pyre-Ruling, Ember-Eating',
  ncold: 'Numbing, Frost-Splitting, Marrow-Freezing, Heart-Stilling | Tomb-Chilling, Frost-Ruling, Warmth-Forgetting',
  nstorm: 'Wire-Wrapped, Rod-Bearing, Cloud-Calling, Bolt-Drawing | Doom-Drawing, Storm-Ruling, Sky-Emptying',
  nblight: 'Souring, Rotting, Grave-Opening, Marrow-Spoiling | Corpse-Waking, Plague-Ruling, Root-Withering',
  nphys: 'Softening, Rust-Eating, Plate-Rending, Shell-Cracking | Armor-Haunting, Oath-Breaking, Stone-Crumbling',
  skills: 'Apprentice\'s, Mentor\'s, Old Master\'s, Grandmaster\'s | Whispering Master\'s',
  owna: 'Stout, Thick-Walled, Unyielding, Keep-Built, Gate-Hard, Siege-Proof, Citadel-Born, Cliff-Hewn | Crypt-Sealed, Throne-Guarding, Time-Weathered',
  armp: 'Warding, Sheltering, Bulwark | Rampart',
  rall: 'Warded, Hallowed, Twice-Blessed, Candle-Kept, Shrine-Born, Saint-Touched, Relic-Bearing | Vigil-Keeping, Halo-Crowned, Unburnt',
  spirit: 'Quiet, Deep, Still-Watered, Well-Fed, Fathomless, Sea-Minded | Haunted, Moon-Crowned, Boundless',
  find: 'Magpie\'s, Jackdaw\'s, Fated, Beachcomber\'s, Tomb-Robber\'s, Treasure-Drunk, Dragon-Hoarding | Grave-Lucky',
  cut: 'Padded, Iron-Bound, Bronze-Bound, Oak-Backed, Boulder-Backed, Tomb-Bronze, Anvil-Hearted | Coffin-Plated, Crown-Plated, Unworn',
  big: 'Bold, Troll-Baiting, Giant-Felling | Nightmare-Hunting', 'big-': 'Ox-Felling, Bull-Breaking, Colossus-Felling | Behemoth-Felling',
  acc: 'Steady, Sharp-Eyed, Never-Missing, Fated Aim',
  elite: 'Wary, Steadfast | Giant-Facing', wel: 'Blessed, Sanctified | Saint-Kept',
};
const S = {
  fire: 'Embers, the Hearthfire, the Forge, the Beacon, the Pyre, the Burning Barn, the Wildfire, the Sunken Sun | the Ninth Furnace, the Burning Crown, the First Fire',
  cold: 'Frost, Rime, the Icicle, the Dead Pond, the White Field, the Snowed-In House, the Glacier, Midwinter | the Frozen Grave, the Winter Throne, the Last Winter',
  storm: 'Sparks, the Hum, the Weathercock, Thunder, the Split Oak, the Black Cloud, the Squall, the Drowned Storm | the Howling Night, the Storm Throne, the First Thunder',
  oflat: 'Weight, the Mallet, the Dropped Anvil, the Falling Tree, the Battering Ram, the Rockslide, the Falling Tower, the Quake | the Gallows Drop, the Toppled King, the Fallen Moon',
  life: 'the Ox, the Boar, the Bear, the Aurochs, the Whale, the Mammoth, the Giant, the Colossus | the Gravedigger, the Old King, the Undying',
  rfire: 'Ash, the Kiln, the Salamander, the Smelter, the Firewalker, the Phoenix, the Ember Heart | the Unburnt Witch, the Cinder King, the Quenched Sun',
  rcold: 'Wool, the Hearth, the Long Night, the Fur Trader, the Ice Fisher, the Winter Wolf, the White Bear | the Frozen Watch, the Snow King, the Thawed Sea',
  rstorm: 'Clay, the Rod, the Deep Root, the Lightning Tree, the Cellar, the Kite Flyer, the Storm Eye | the Struck Tower, the Thunder King, the Silent Sky',
  rblight: 'Herbs, the Physic, the Saltmarsh, the Leech Doctor, the Plague Mask, the Clean Well, the Poison Taster | the Lone Survivor, the Rat King, the Pure Spring',
  move: 'Pace, the Hare, the Courier, the Greyhound, the Galloping Horse, the Falcon | the Fleeing Shadow',
  might: 'the Smith, the Ogre, the Quarryman, the Bull, the Pit Fighter, the Titan | the Hangman, the Iron King, the World-Bearer',
  agility: 'the Dancer, the Cat, the Acrobat, the Marten, the Knife Juggler, the Viper | the Burglar, the Dancing King, the Quicksilver',
  vigour: 'the Ploughman, the Oak, the Ferryman, the Mule, the Mountaineer, the Ironwood | the Pallbearer, the Tireless King, the Standing Stone',
  focus: 'the Reader, the Hermit, the Stargazer, the Scholar, the Astronomer, the Oracle | the Seance, the Wise King, the All-Seeing',
  block: 'the Gate, the Portcullis, the Drawbridge, the Gatehouse, the Curtain Wall, the Bastion | the Sealed Tomb', 
  thorns: 'Nettles, Briars, the Gibbet, the Hedgehog, the Hawthorn, the Spiked Pit, the Iron Maiden | the Bone Hedge, the Thorn Crown, the Rose Grave',
  gold: 'Coin, the Purse, the Vault, the Toll House, the Mint, the Gold Vein | the Buried Hoard',
  spregen: 'the Spring, the Tide, the Rain Barrel, the Mill Stream, the Waterfall, the River Mouth | the Black Well',
  critd: 'the Grim, the Merciless, the Headsman, the Bared Throat, the Executioner, the Massacre, Doom | the Final Verdict, the Red Throne, the Last Mercy',
  aceSp: 'the Held Breath, the Still Pool, the Calm Hour, the Clear Mind, the Silent Room, the Deep Trance | the Empty Grave',
  pierce: 'the Awl, the Bodkin, the Skewer, the Needle Rain, the Long Spear, the Nailed Door | the Impaler, the Pierced Crown, the Endless Arrow',
  cast: 'Haste, the Quick Tongue, the Hurried Prayer, the Racing Thought | the Breathless Chant',
  stunp: 'the Knock, the Anvil, the Church Door | the Cracked Skull', 'stunp-': 'the Hammer Blow, the Quarry, the Falling Beam | the Caved Roof',
  aceDmg: 'the Riposte, the Last Moment, the Turned Blade | the Ambush', aceLife: 'the Close Call, the Second Breath | the Cheated Grave', aceCd: 'the Eel, the Swallow, the Dragonfly | the Vanishing', dodge: 'the Sidestep, the Weasel | the Wraith',
  cripple: 'the Hobble, the Hamstring, the Bear Trap | the Broken Knee', rend: 'the Loose Strap, the Open Seam, the Parted Mail | the Torn Shroud',
  learn: 'the Pupil, the Scribe, the Sage | the Forbidden Book', regen: 'Mending, the Healer, Renewal | the Closing Wound', spkill: 'the Second Verse, the Chorus, the Great Choir | the Requiem',
  leech: 'the Tick, the Leech, the Red Cup, the Bat | the Vampire', sleech: 'the Sip, the Deep Draught | the Drained Well', holes: 'the Setting, the Jeweler | the Gem Cutter',
  ifire: 'the Bellows, the Furnace Door, the Open Flame | the Lit Fuse', icold: 'the Crack, Black Ice, the Winter Door | the Shattered Pane', istorm: 'the Wet Rope, the Bare Hill, the Open Sky | the Broken Rod', iblight: 'the Sore, the Open Grave, the Plague Pit | the Tainted Well',
  ias: 'Quick Hands, the Drummer, the Hornet, the Frenzy, the Hailstorm, the Mad Fiddler, the Whirlwind, the Thousand Cuts | the Possessed', crit: 'the Needle, the Hawk\'s Eye, the Weak Spot, Ruin | the Marked Man', slamRes: 'the Firm Foot, the Cliff | the Unmoved',
};
// How a tier's name stands in the name of an item: without its number, because the base item has one of its own (Haunted Dread I Warden Greaves).
export const inName = n => n.replace(/ [IVXL]+$/, '');
const cut = (o, of) => Object.fromEntries(Object.entries(o).map(([k, t]) => { const [own, ages = ''] = t.split(' | '); return [k, { own: own.split(', ').map(n => of + n), ages: ages.trim() ? ages.trim().split(', ').map(n => of + n) : [] }]; }));
export const TIER_NAMES = { p: cut(P, ''), s: cut(S, 'of ') };
const ROMAN = [[50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']], roman = n => ROMAN.reduce((s, [v, c]) => { while (n >= v) { s += c; n -= v; } return s; }, '');
// The names of a row, by the common step each tier stands for. Rows with fewer tiers below 100 take the stronger names, so that one name means about the same level in every place.
export function namesOf(key, side, steps) {
  const l = TIER_NAMES[side][key]; if (!l) return steps.map(() => 'Plain'); const low = steps.filter(s => s < 100).length, own = l.own.slice(Math.max(0, l.own.length - low));
  return steps.map((s, i) => { if (s < 100) return own[Math.min(i, own.length - 1)]; const n = Math.floor((s - 100) / 20), age = Math.min(2, Math.floor(n / 5)), name = l.ages[Math.min(age, l.ages.length - 1)] || own.at(-1); return `${name} ${roman(n - 5 * Math.min(age, 2) + 1)}`; });
}
