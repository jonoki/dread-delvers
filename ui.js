// The interface over the fight. sim.js runs the game, draw.js paints it, this file is everything you touch.
import { BOLT } from './rebal.js';
import { ONEHIT } from './onehit.js';
import { aFind, aFoe, counted, forMerc, loss, midName } from './words.js';
import * as Suggest from './suggest.js';
import * as Fx from './status.js';
import { STATES } from './numbers.js';
import { says as kitSays } from './class-gear.js'; import * as S from './sim.js'; import * as Road from './road.js'; import { roadPage, heroRoad, storedRoad, takeLimits } from './road-page.js'; const { mode } = Road;
import { tierOf, peek, plugDone } from './appraise.js'; import { scoreRow, scoreSays, plugScored } from './godscore.js'; import { tierTable, affixTip } from './tierlist.js'; import { paceLine, paceTip, speedName } from './pace-ui.js'; import { GLINTS, plugGlint, glintHow, glint, glintSays, glintKey, appraisal, shines, fell } from './glint.js'; import { replayScreens } from './replay-ui.js'; import { pointScreens } from './points-ui.js'; import { dragRules } from './drag-ui.js'; import { oddScreens } from './odd-ui.js'; import { familyScreens } from './family-ui.js'; import { villageScreens } from './village-ui.js'; import { altarScreens, scar, corLine, corShort, withGift } from './corrupt-ui.js'; import { forgeScreens, crest } from './ascend-ui.js'; import { ASCEND } from './ascend-data.js'; import { renownScreen, renownSays } from './renown-page.js'; import { progressScreen, deedSays } from './progress-page.js'; import { PROGRESS, carry } from './progress.js'; import { pool as poolKnown, knownOf } from './known.js'; import { codexPage } from './codex.js'; import { TRIALS } from './trials-data.js'; import { renownOf, renownOpen, freeRenown } from './renown.js'; import { pactScreens } from './pact-ui.js'; import { trialScreens } from './trials-ui.js'; import { chartScreens } from './charts-ui.js';
import { lessonText, groupOf as lessonGroup, SAYS, NOTES } from './lessons.js';
import { HAZARD_GROUPS, hazardList } from './avoid.js';
import { flaskSay, harmSay, lifeCounts, visitCounts } from './tally-page.js';
import { watchDoes, watchOn, watchToast } from './routewatch-page.js';
import { setWatch, watchSettings } from './routewatch.js';
import { makeView } from './draw.js';
import { ink, setLook, loadArt, picUrl, sheet as spriteOf } from './sprites.js';
import { readyHero } from './autoplay.js';
import { ICONS } from './icons.js';
import { INK } from './icons-ink.js';
import * as G from './gear.js';
import * as Plans from './plans.js';
import * as P from './grow.js';
import { together } from './together.js';
import { connect } from './link.js';
import { stones, kindOf } from './stones.js';
import { gambling, GAMBLES } from './gamble.js';
import { overall } from './overall.js';
import { VERSION, fresher } from './fresh.js';
import { gambler, spin, plan } from './autogamble.js';
import { autogamblePage } from './autogamble-page.js';
import { compendium, toZone } from './book.js'; import { gather } from './codex.js'; import { relicSays } from './codex-page.js';
import { buyer, errand, newGoods, justBought } from './buyer.js';
import { buyerPage } from './buyer-page.js';
import * as Sound from './sound.js';
import { jukebox } from './jukebox.js';
import { minimap } from './minimap.js';
import { puzzleScreens } from './puzzle-ui.js'; import { dailyScreens, pair } from './daily-ui.js'; import { rulesetScreens } from './rulesets-ui.js'; import { shareScreens } from './share-ui.js'; import { SHARE } from './share.js'; import { tutorScreens, newTutor, TUTOR } from './tutor.js'; import { owedRules as owedOnly } from './owed.js'; import * as Handover from './handover.js'; import { adviceScreens } from './advice-ui.js'; import { ADVICE } from './advice.js';
import { SMALL } from './drops.js'; import { HELD_ICONS } from './held-art.js';
import { MOD_ICON, RANKS, modsOf, rankOf } from './plates.js';
import * as Content from './content.js';
import { PAD, aimHelp, beside, createPad, moveFocus } from './pad.js';
import * as Next from './ranged-ui.js';
const MODS = Content.MODS || {};
import { TPS, ATTRS, SKILLS, TITLE, LAST, NAMED, POWERS, SHRINES, SHRINE_TEXT, UNIQUES, STASH, TREES, MAX_SKILL, MAX_RULES, MAX_JOINED, CONDITIONS, TARGETS, ACTIONS, ROLL_USE, ELEMENTS, ZONES, SLOTS, BASES, STATS, RARITY, HERO, TOWN, HEROES, HERO_TEXT, MERCS, MERC_TEXT, LIGHTS, LIGHT_TEXT, HIRE } from './content.js';

const $ = id => document.getElementById(id), root = document.body, box = $('box');
const LIKE = { best: 'strong', best1: 'alone', bestn: 'packed', cripple: 'feet', dodge: 'dodge', rust: 'wound', thrust: 'blade', great: 'blade', sear: 'mod-burning', rinse: 'drench', illwind: 'st-blight', modded: 'mod-stone', sick: 'st-blight', ailing: 'mod-burning', vials: 'at-vial', dry: 'flasks', chest: 'stash', visit: 'stash', shrine: 'spirit', ember: 'brand', salt: 'defence', magpie: 'find', post: 'move', candle: 'learn', soon: 'quick', late: 'strong' }; // names that share an icon
if (!ink) $('look').href = 'pixel.css'; // each art style has its own frames, lettering and icons
const icon = k => { if (HELD_ICONS[k]) return `<svg class="i" viewBox="0 0 512 512" aria-hidden="true"><path fill-rule="evenodd" d="${HELD_ICONS[k]}"/></svg>`; if (ink || (INK[k] && !ICONS[k] && !ICONS[LIKE[k]])) return `<svg class="i" viewBox="0 0 512 512" aria-hidden="true"><path d="${INK[k] || INK[LIKE[k]] || INK.always}"/></svg>`; const [m, d, l] = ICONS[k] || ICONS[LIKE[k]] || ICONS.always; return `<svg class="i" viewBox="0 0 24 24" shape-rendering="crispEdges" aria-hidden="true"><path d="${m}"/><path class="d" d="${d}"/><path class="l" d="${l}"/></svg>`; };
let g, tab = null, open = -1, item = 0, skill = null, tree = '', filter = 'all', speed = 1, touch = matchMedia('(pointer:coarse)').matches, paused = false;
let book = 'rules', shop = 'merchant', deep = false, tabAt = 0, find = '', sort = 'best', quick = false, place = 'weapon', by = 'goal', bySkill = 'arc', pit = [], wasGear = null; // what each menu is showing
// The player's filters, gear sets and plans. Kept in the hero's save as g.ui.
const fresh = (main, show) => ({
  loot: [{ c: 'rarity', el: '3', more: [{ j: 'and', c: 'beat' }], a: 'ask' }, { c: 'trait', el: 'find', n: 15, a: 'ask' }, { c: 'up', a: 'keep' }, { c: 'plain', a: 'sell' }],
  equip: [{ c: 'dps', el: main, n: 5, more: [{ j: 'and', c: 'tough', n: -5 }], a: 'keep' }, { c: 'tough', n: 5, more: [{ j: 'and', c: 'dps', el: main, n: -5 }], a: 'keep' }],
  sets: show ? [{ name: 'Lucky boss gear', c: 'boss', el: String(LAST), best: { k: 'find' }, min: [{ k: 'life', n: main === 'arc' ? 220 : 130 }, { k: 'dps', el: main, n: main === 'arc' ? 50 : 20 }] }] : [],
  auto: { wear: true, reveal: 2 }, grow: { how: 'me', skill: main, plan: [] },
  bag: null, later: {}, // an outfit with pieces from the stash, which goes on at the next visit to town. The game itself keeps changes that only need the bag
});
let mine; // g.ui of the hero in play
plugGlint(() => mine?.glint); S.plugPrize(tierOf, (h, it) => h === g && excess().has(it)); let rankings = 0; plugDone(() => { rankings++; }); plugScored(() => { rankings++; again(); }); // the next repaint shows the stars of items that were judged meanwhile
let rest = {}, home = null, busy = false, hush = false, halt = false, crowned = null, due = false; // the heroes that wait, the real hero during practice, time away being played, no messages, how the boss just fell, gear waiting for town
let undo = [], last = 0, owed = 0, sig = '', press = false, held = false, firing = null, stay = false, mouse = null;
let view; // the drawing, made once its art is loaded

// ---------- words ----------
const clock = s => `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;
// Aflame, poisoned and chilled: the icon, and the seconds left. The words come from content.js.
const ailText = k => { const t = Content.STATE_TEXT?.[k]; return Array.isArray(t) ? t : [t?.name || t?.t || t || first(k), t?.text || '']; };
const AILS = { any: 'Aflame, poisoned or chilled', fire: ailText('fire')[0], blight: ailText('blight')[0], cold: ailText('cold')[0] };
const ails = (el, e, most) => Fx.row(el, g, e ? Fx.effectsOf(g, e) : [], icon, most);
// What a condition without a sign has always meant.
const USUAL = { life: '<', hurt: '<', dry: '<', flasks: '<', vials: '<', few: '<', mlife: '<', wear: '>', far: '>', alone: '<=', quick: '<=', edge: '<=', exit: '<=', chest: '<=', shrine: '<=' }, OLD = { over: { far: '>' }, under: { far: '<=', alone: '<=' } };
const signIn = c => book !== 'rules' ? G.signOf(book, c) : signR(c), signR = c => S.signOf?.(c) || (OLD[c.op] ? OLD[c.op][c.c] || (c.op === 'over' ? '>=' : '<') : c.op || (c.c === 'speed' ? c.el === 'under' ? '<' : '>=' : USUAL[c.c] || '>='));
const none = c => !c.not && ['< 1', '= 0', '<= 0'].includes(`${signR(c)} ${c.n}`), than = (c, unit = '') => `${G.SIGNS[signR(c)]} ${c.n}${unit}`, pc = c => than(c, c.u === 'flat' ? '' : '%'), pcs = c => than(c, c.n === 1 ? ' pace' : ' paces');
const PHRASE = {
  always: () => 'any time', life: (n, _, c) => `your life ${pc(c)}`, dry: (n, _, c) => `no flasks and life ${pc(c)}`, flasks: (n, _, c) => `life flasks ${than(c)}`, vials: (n, _, c) => `spirit flasks ${than(c)}`, wear: (n, _, c) => `gear wear ${than(c, '%')}`, bag: (n, _, c) => `items in the bag ${than(c)}`,
  crowd: (n, _, c) => none(c) ? `no enemies within ${c.r || 3} paces` : `enemies within ${c.r || 3} paces ${than(c)}`, few: (n, _, c) => `enemies within ${c.r || 3} paces ${than(c)}`, alone: (n, _, c) => none(c) ? 'no enemies are awake nearby' : `enemies still fighting ${than(c)}`,
  sick: (n, k) => `you are ${AILS[k].toLowerCase()}`, ailing: (n, k) => `target is ${(PICKS.ailing[k] || 'soaked').toLowerCase()}`, modded: (n, id) => `target is ${MODS[id]?.name || 'a champion with a modifier'}`, far: (n, _, c) => `distance to the target ${pcs(c)}`, immune: (n, el) => `target is immune to ${ELEMENTS[el].toLowerCase()}`, ranged: () => 'target attacks from range', tough: () => 'target is a champion or boss', hurt: (n, _, c) => `target life ${pc(c)}`, mlife: (n, _, c) => `mercenary life ${than(c, '%')}`, mdown: () => 'mercenary has fallen', chest: (n, _, c) => `distance to a chest ${pcs(c)}`, shrine: (n, _, c) => `distance to a shrine ${pcs(c)}`, spirit: (n, _, c) => `your spirit ${pc(c)}`,
  resist: (n, el, c) => `target ${ELEMENTS[el].toLowerCase()} resistance ${than(c, '%')}`, blow: (n, _, c) => `hit from the target ${than(c, c.u === 'flat' ? ' damage' : '% of your life')}`, style: (n, k) => ({ melee: 'target fights up close', ranged: 'target shoots', spell: 'target casts spells' })[k],
  speed: (n, k, c) => ({ faster: 'target is faster than you', slower: 'target is slower than you' })[k] || `target speed ${pcs(c)} a second`, open: () => 'target is vulnerable', antlers: (n, k) => `target's antlers are ${k === 'broken' ? 'broken' : 'whole'}`, doing: (n, k) => k === 'flee' ? 'target is running away' : 'target is about to attack from range', cornered: () => 'you are cornered', spared: () => 'Narrow Escape is ready', pinned: () => 'target is cornered', group: (n, _, c) => `enemies within 2.6 paces of the target ${than(c)}`, soaked: () => 'target is soaked',
  tell: (n, id) => { const t = tellOf(id); return t ? `${aFoe(beastName(t.kind))} is about to ${esc(t.text)}` : 'an enemy attack is coming'; },
  kind: (n, k) => `the enemy is ${aFoe(beastName(k))}`, weakto: (n, el) => `target is weak to ${ELEMENTS[el].toLowerCase()}`,
  zone: (n, z) => `the zone is ${ZONES[z]?.name || 'gone'}`, route: (n, k) => `the route is ${k === 'farm' ? 'farming' : 'pushing'}`, edge: (n, _, c) => `distance to unexplored ground ${pcs(c)}`, exit: (n, _, c) => `distance to a way out ${pcs(c)}`,
  quick: (n, _, c) => `time to kill the target ${than(c, n === 1 ? ' second' : ' seconds')}`, fresh: () => 'its effect has worn off',
};
// "Not" goes behind the first verb of the sentence and stands out, so nobody reads past it.
const NOT = '<b class="not">not</b>', deny = t => /\b(is|are|am|has)\b/.test(t) ? t.replace(/\b(is|are|am|has)\b/, `$1 ${NOT}`) : t.replace(/\b(fights|shoots|casts|attacks|deal|deals|wears?)\b/, v => v.endsWith('s') ? `does ${NOT} ${v.slice(0, -1)}` : `do ${NOT} ${v}`), says = (c, t) => c.not ? deny(t) : t;
const phrase = c => !c.c ? 'choose when' : book === 'rules' ? fight(c) : says(c, G.COND[book][c.c].say(c)), fight = c => says(c, PHRASE[c.c](c.n, c.el, c)), CFACE = { resist: 'mod-ward', style: 'attack', blow: 'maul', speed: 'mod-swift', doing: 'flee', cornered: 'defence', spared: 'tough', pinned: 'near', kind: 'tough', weakto: 'weak', tell: 'blow', zone: 'world', route: 'move', edge: 'way', exit: 'way' }, iconOf = c => !c ? icon('ask') : book === 'rules' ? CFACE[c] ? icon(CFACE[c]) : condIcon(c) : icon(G.COND[book][c].icon), first = s => s.replace(/^((?:<i class="whose.*?<\/i>)?(?:<b[^>]*>)?)(.)/s, (_, tags, l) => tags + l.toUpperCase());
// ---------- what the hero knows about each kind of monster ----------
const tellOf = id => S.tells?.(g).find(t => t.id === id);
const LORE = !!S.lore, beastName = k => Content.MONSTERS[k]?.name || 'Unknown';
// Only kinds the hero has met can be picked, so the list gives nothing away.
const beastPick = cur => Object.fromEntries(S.beasts().filter(k => k === cur || S.lore(g, k).met).map(k => [k, beastName(k)]));
const elName = el => el === 'phys' ? 'Physical' : ELEMENTS[el] || first(el), span2 = (a, b) => Math.round(a) === Math.round(b) ? `${Math.round(a)}` : `${Math.round(a)} to ${Math.round(b)}`;
const STYLE = { melee: 'Fights up close', ranged: 'Shoots from range', spell: 'Casts spells' };
const FACTS = {
  life: ['Life', 'life', (x, l) => `${span2(x.low ?? x, x.high ?? x)}${l.lvl ? ` at level ${l.lvl}` : ''}`],
  weak: ['Weakness', 'weak', x => x.els ? `${x.weak ? `Weak to ${elName(x.weak).toLowerCase()}` : 'No weakness'}. Resistances: ${Object.entries(x.els).map(([el, n]) => `${elName(el).toLowerCase()} ${n >= 100 ? 'immune' : `${n < 0 ? '−' : ''}${Math.abs(n)}%`}`).join(', ')}${x.half?.includes('phys') ? '. Half of a physical hit goes through it' : ''}` : `${x.weak ? `Weak to ${elName(x.weak).toLowerCase()}${x.more ? `, +${x.more}% damage` : ''}` : 'No weakness'}${x.immune?.length ? `. Immune to ${x.immune.map(e => elName(e).toLowerCase()).join(' and ')}` : ''}${x.half?.length ? `. Takes half damage from ${x.half.map(e => elName(e).toLowerCase()).join(' and ')} attacks` : ''}`],
  hit: ['Damage of one hit', 'maul', x => `${span2(x.low, x.high)} ${elName(x.el).toLowerCase()}`],
  speed: ['Speed', 'move', x => `${x.pace.toFixed(1)} paces a second, ${x.faster ? 'faster' : 'slower'} than you${x.shot ? `. Shots fly ${x.shot} paces a second` : ''}`],
  skills: ['How it fights', 'attack', x => [STYLE[x.style], ...x.habits].filter(Boolean).join('. ').replace(/\.\.+/g, '.')],
};
// The head of the figure, cut from its own art. A kind nobody has met is a dark shape.
function portrait(k, met) { const a = Content.MONSTERS[k]?.art, n = [k, a === 'archer' ? 'thorn' : a].find(x => x && spriteOf(x)), p = n && spriteOf(n); if (!p) return `<span class="face ${met ? '' : 'dark'}">${icon(Content.MONSTERS[k]?.shot ? 'ranged' : 'tough')}</span>`; return `<span class="face ${met ? '' : 'dark'}"><i style="background-image:url(${p.src || p.file});background-size:${p.wide || p.cols * (p.cell[0] ?? p.cell)}px auto;background-position:${32 - p.anchor[0]}px ${Math.min(6, 6 - (p.anchor[1] - p.height))}px"></i></span>`; }
const kindsWith = test => S.beasts().filter(k => { const l = S.lore(g, k); return l.met && test(l); }).map(beastName);
// What the hero already knows, beside the condition it helps with.
function wise(c) {
  if (!LORE) return ''; const met = S.beasts().map(k => S.lore(g, k)).filter(l => l.met), line = (names, none) => `<p class="wise">${icon('learn')}<span>${names.length ? `You know: ${names.join(', ')}` : none}</span></p>`, blank = fact => met.filter(l => !l[fact]).length, more = fact => blank(fact) ? `. ${blank(fact)} kind${blank(fact) > 1 ? 's' : ''} still unknown` : '';
  if (c.c === 'weakto') return line(kindsWith(l => l.weak?.weak === c.el), 'No kind you know is weak to this') + (blank('weak') ? `<p class="soft small">Unknown for ${blank('weak')} more. Kills reveal it.</p>` : '');
  if (c.c === 'immune') return line(kindsWith(l => l.weak?.immune?.includes(c.el) || l.weak?.half?.includes(c.el)), 'No kind you know is immune to this') + (blank('weak') ? `<p class="soft small">Unknown for ${blank('weak')} more. Kills reveal it.</p>` : '');
  if (c.c === 'style') return line(kindsWith(l => l.skills?.style === c.el), 'No kind you know fights like this');
  if (c.c === 'blow') return line(met.filter(l => l.hit).map(l => `${l.name} ${span2(l.hit.low, l.hit.high)}`), 'Kills reveal how hard each kind hits');
  if (c.c === 'speed') return line(met.filter(l => l.speed).map(l => `${l.name} ${l.speed.pace.toFixed(1)}`), 'Kills reveal how fast each kind is');
  if (c.c === 'kind') { const l = S.lore(g, c.el), f = Object.keys(FACTS).filter(k => l[k]); return f.length ? `<ul class="facts">${f.map(k => `<li>${icon(FACTS[k][1])}<span>${FACTS[k][2](l[k], l)}</span></li>`).join('')}</ul>` : '<p class="soft small">Nothing known about it yet. Kills reveal it.</p>'; }
  return '';
}
// The bestiary: one track of rewards for each kind and each modifier, and the player's own record against it.
let loreOpen = '';
const PERK = { teach: 'rules', guard: 'defence', edge: 'attack', tells: 'dodge', what: 'learn', much: 'grade', rule: 'rules', ease: 'defence' };
const count3 = (n, t) => `<div><b>${Math.round(n).toLocaleString('en')}</b>${t}</div>`;
const allKnown = o => new Proxy(o, { get: () => 1e9 }), openBook = on => on ? { ...g, know: allKnown(g.know), traits: allKnown(g.traits) } : g;
function track(m, l, reveal) {
  const next = m.steps.find(s => !s.has);
  return `<ol class="track">${m.steps.map(s => { const f = FACTS[s.id], big = !f && !['what', 'much'].includes(s.id), known = (s.has || reveal) && (f ? l[s.id] && f[2](l[s.id], l) : s.id === 'what' ? l.what : s.text); return `<li class="${s.has ? 'has' : s === next ? 'next' : ''} ${big ? 'big' : ''}"><b>${s.has ? '✓' : s.at}</b>${icon(f ? f[1] : PERK[s.id] || 'learn')}<span><strong>${f ? f[0] : s.name}</strong>${known || (big || s.has || reveal ? s.text : 'Unknown')}</span></li>`; }).join('')}</ol>`;
}
function mastery(m) { const left = Math.ceil(m.to - m.points), next = m.steps.find(s => !s.has); return m.done || !next ? '<span class="up small">Mastered</span>' : `<div class="bar lore"><i style="--w:${Math.max(0, Math.min(1, (m.points - m.from) / Math.max(1, m.to - m.from)))}"></i></div><span class="soft small">${left} more point${left === 1 ? '' : 's'}: ${(FACTS[next.id]?.[0] || next.name).toLowerCase()}</span>`; }
const loreCard = (id, met, name, pic1, where, m, body) => { const open = loreOpen === id; return `<article class="beast ${met ? '' : 'new'}" id="foe-${id}"><button class="who1" data-do="loreopen" data-v="${id}" aria-expanded="${open}" ${met ? '' : 'disabled'}>${pic1}<div><strong>${met ? name : 'Not met yet'}</strong><span class="soft small">${where}</span>${met ? `<span class="small">Mastery ${m.level} of ${m.most}</span>${mastery(m)}` : ''}</div></button>${open && met ? body() : ''}</article>`; };
function beastCard(k, reveal) {
  const l = S.lore(openBook(reveal), k), m = S.lore(g, k).mastery;
  return loreCard(k, l.met, l.name, portrait(k, l.met), l.zones.map(z => ZONES[z].name).join(', '), m, () => { const r = l.record || {}, told = reveal || m.steps.find(s => s.id === 'tells')?.has; return `<p class="small">Found in ${l.zones.map(toZone).join(', ')}</p><h4>Rewards</h4>${track(m, l, reveal)}${attackList(l)}${S.dodgeAgainst ? (x => `<h4>Your dodge chance against it</h4><p><strong>${tidy(x.chance)}%</strong> at level ${l.lvl}. <span class="soft">${dodgeWhy(x)}.</span></p><p class="small">Against its strong attacks: <strong>${tidy(x.mastery)}%</strong>, from mastery alone. Mastery adds up to ${Content.EVADE.mastery}% for every hero, and nothing lowers it.</p>`)(S.dodgeAgainst(g, k, l.lvl)) : ''}${holdsOff(l) ? `<ul class="facts">${holdsOff(l)}</ul>` : ''}${told && !l.attacks && l.tells?.length ? `<h4>Its attacks</h4><ul class="facts">${l.tells.map(t => `<li>${icon('blow')}<span>${first(esc(t.text))}</span></li>`).join('')}</ul>` : ''}
    <h4>Record of all your heroes</h4>${r.kills || r.deaths || r.taken ? `<div class="nums rec">${count3(r.kills, `kill${r.kills === 1 ? '' : 's'}, ${r.hand} by hand`)}${count3((r.champs || 0) + (r.leaders || 0), 'champions and leaders')}${count3(r.deaths, `defeat${r.deaths === 1 ? '' : 's'} by it`)}${count3(r.dealt, 'damage dealt')}${count3(r.taken, 'damage taken')}${count3(r.top, 'hardest hit on you')}${`<div><b>${r.faced ? `${Math.round(100 * r.dodged / r.faced)}%` : '–'}</b>attacks avoided</div>`}${count3(r.perfect, 'perfect dodges')}<div><b>${r.fastest ? `${fmt(r.fastest)} s` : '–'}</b>fastest kill</div></div>` : '<p class="soft small">Nothing recorded yet. It counts from now on.</p>'}
    ${CONDITIONS.kind ? `<button class="btn" data-do="hunt" data-v="${k}">Make a rule for it</button>` : ''}`; });
}
function modCard(id, reveal) {
  const l = S.modLore(openBook(reveal), id), m = S.modLore(g, id).mastery, r = l.record || {};
  return loreCard('mod:' + id, l.met, l.name, `<span class="face ${l.met ? '' : 'dark'}">${icon(MOD_ICON[id] || 'tough')}</span>`, l.met && l.what ? l.what : 'Carried by champions and leaders', m, () => `<h4>Rewards</h4>${track(m, l, reveal)}<h4>Record of all your heroes</h4><div class="nums rec">${count3(r.kills || 0, 'beaten with it')}${count3(r.hand || 0, 'by hand')}${count3(r.falls || 0, 'defeats by them')}</div>`);
}
function beastPage(part, reveal) {
  const mods = S.modList?.() || [], foes = part === 'foes' || !mods.length;
  return `<p class="soft small">${foes ? `Each kill gives 1 mastery point, or ${Content.LORE.champion} for a champion and ${Content.LORE.leader} for a leader. A kill by hand counts ${Content.LORE.hand || 3} times.` : 'Beating a champion with the modifier gives 1 point, a leader or unique 3. Kills by hand count more.'} All your heroes share these points.</p>${(foes ? S.beasts() : mods).map(k => (foes ? beastCard : modCard)(k, reveal)).join('')}`;
}
// ---------- critical hits and perfect dodges ----------
const SOURCE = { base: 'Base', attributes: 'Attributes', skills: 'Skills', gear: 'Gear' };
function critTable(s) {
  if (!S.critParts) return ''; const c = S.critParts(g), of = (l, k) => l.filter(x => x[0] === k).reduce((a, x) => a + x[1], 0), f = v => Math.round(v * 10) / 10;
  return `<h3>Critical hits</h3><table class="rt crit"><thead><tr><th></th><th>Total</th>${Object.values(SOURCE).map(t => `<th>${t}</th>`).join('')}</tr></thead><tbody>${[['Chance', c.crit, f(s.crit), 0], ['Damage', c.critd, f(100 + s.critd), 100], ...(c.spell ? [['Spell chance', c.spell.crit, f(c.spell.crit.reduce((a, x) => a + x[1], 0)), 0], ['Spell damage', c.spell.critd, f(100 + c.spell.critd.reduce((a, x) => a + x[1], 0)), 100]] : [])].map(([t, l, all, plus]) => `<tr><th>${t}</th><td><b>${all}%</b></td>${Object.keys(SOURCE).map(k => { const v = f(of(l, k)) + (k === 'base' ? plus : 0); return `<td class="${v ? '' : 'none'}">${v}</td>`; }).join('')}</tr>`).join('')}</tbody></table>`;
}
const acePct = k => Math.max(0, Math.round(S.aceChance(g, k) * 10) / 10);
const escapeBox = () => `<h3>${Content.STATUS.escape[0]}</h3><p>${Content.STATUS.escape[1](ONEHIT)}</p><p class="soft small">A blow and the fire that comes with it count as one hit. Poison, burning, pools and auras don't set it off. The daily dungeon and puzzles are played without it.</p>`;
function aceBox(s) {
  if (!S.aceChance) return ''; const gain = ['aceDmg', 'aceLife', 'aceSp', 'aceCd'].filter(k => s[k] && STATS[k]), best = Math.max(0, ...Object.keys(g.lessons).map(acePct)), cd = Math.round(Math.min(100 * Content.DODGE.mostBack, 100 * Content.DODGE.back + (s.aceCd || 0)));
  return `<h3>Perfect dodges</h3><p>${cd}% of the wait for the next dodge is skipped after a perfect one.${gain.length ? '' : ' <span class="soft">Some gear adds more.</span>'}</p>${gain.length ? `<ul class="facts">${gain.map(k => `<li>${icon('dodge')}<span>${STATS[k](s[k])}</span></li>`).join('')}</ul>` : ''}
  <p class="soft small">When the rules fight, your hero's best learned chance of a perfect dodge is ${best}%. The most possible is ${Content.DODGE.ace}%. Each attack is learned by itself, listed on the Route page.</p>`;
}
// ---------- attributes, the dodge chance and roll training ----------
// The dodge chance is a stat: an ordinary attack misses. Roll training is how regularly the rules roll away from one strong attack. The two never share a name.
const GIFT = { cripple: 'Chance to cripple with weapon hits', dodge: 'Dodge chance', defence: 'Armor', life: 'Life', lifep: 'Maximum life', regen: 'Life back each second', ailment: 'Shorter and weaker statuses', spirit: 'Spirit', spellpower: 'Spell damage', spellcrit: 'Spell critical chance', spellcritd: 'Spell critical damage' };
const PCT = ['regen', 'lifep', 'cripple', 'dodge', 'ailment', 'spellpower', 'spellcrit', 'spellcritd'], tidy = v => String(Math.round(v * 10) / 10), united = (id, v) => `${tidy(v)}${PCT.includes(id) ? '%' : ''}`;
function attrLines(k) {
  return `<ul class="gives2">${S.attrFacts(g, k).map(f => { const more = Math.round((f.next - f.now) * 100) / 100, done = f.max != null && f.now >= f.max; return `<li><span>${f.name || GIFT[f.id] || first(f.id)}</span><b>${united(f.id, f.now)}</b>${f.max != null ? `<i class="reach"><u style="width:${Math.max(0, Math.min(100, 100 * f.now / f.max))}%"></u></i>` : ''}<small class="soft">${done ? '<span class="up">At its maximum</span>' : `${more ? `Next point +${more}${PCT.includes(f.id) ? '%' : ''}` : 'Rises after a few more points'}${f.max != null ? `. Maximum ${united(f.id, f.max)}${f.need ? `, ${f.need} more point${f.need === 1 ? '' : 's'} at your level` : ''}` : ''}`}</small></li>`; }).join('')}</ul>`;
}
const training = (who, k) => Math.round((S.rollTraining || S.dodgeChance)(who, k));
function hitBox(s) {
  const p = S.hitParts(g), M = Content.HIT, here = zoneLvl(g.zone), pct = l => tidy(100 * S.hitAt(g, l)), armed = g.hero.gear.weapon;
  return `<h3>Hit chance</h3><p>Your weapon hits land <strong>${pct(here)}%</strong> of the time on enemies of level ${here}, the level of this zone.</p><table class="rt hitrt"><thead><tr><th></th><th>Total</th><th>Weapon</th><th>Rolls</th><th>Most useful</th></tr></thead><tbody><tr><th>Hit rating</th><td><b>${fmt(p.all)}</b></td>${[p.weapon, p.rolls, p.most].map(v => `<td class="${v ? '' : 'none'}">${fmt(v)}</td>`).join('')}</tr></tbody></table>
  ${s.early ? `<p>This includes a bonus of <strong>+${tidy(s.early)}%</strong> for heroes of your level. It shrinks with every level and ends at level ${M.early.until}.</p>` : ''}
  <h4 class="sub">${armed ? `With your level ${p.lvl} weapon` : 'With bare hands'}</h4><ul class="foes2">${[0, 5, 10, 15, 20, 25, 30].map(n => `<li><span>Level ${p.lvl + n} enemies</span><b>${pct(p.lvl + n)}%</b></li>`).join('')}</ul>
  <p class="soft small">A weapon gives ${M.arm} hit rating for each of its item levels, whatever its kind. Rolls on weapon, gloves, rings and amulet add more, and higher item levels roll higher. Each level an enemy is above your weapon takes ${M.level}% off your hit chance, each level below adds as much. It never falls below ${M.least}%. Spells never miss.</p>`;
}
function dodgeBox(s) {
  if (!S.dodgeParts) return ''; const l = S.dodgeParts(g), of = k => l.filter(x => x[0] === k).reduce((a, x) => a + x[1], 0), foes = [...new Set(ZONES[g.zone].mons)].filter(k => S.lore(g, k).met);
  return `<h3>Dodge chance</h3><p>Ordinary attacks miss your hero <strong>${tidy(s.dodge)}%</strong> of the time, against an enemy of your own level.</p><table class="rt crit"><thead><tr><th></th><th>Total</th>${['attributes', 'skills', 'gear'].map(k => `<th>${SOURCE[k]}</th>`).join('')}</tr></thead><tbody><tr><th>Chance</th><td><b>${tidy(s.dodge)}%</b></td>${['attributes', 'skills', 'gear'].map(k => `<td class="${of(k) ? '' : 'none'}">${tidy(of(k))}</td>`).join('')}</tr></tbody></table>
  ${foes.length ? `<h4 class="sub">In ${ZONES[g.zone].name}</h4><ul class="foes2">${foes.map(k => { const x = S.dodgeAgainst(g, k, zoneLvl(g.zone)); return `<li><span>${beastName(k)}</span><b>${tidy(x.chance)}%</b><small class="soft">${dodgeWhy(x)}</small></li>`; }).join('')}</ul>` : ''}
  <p class="soft small">Agility gives up to 25%, and gear adds to it. Lower levels are easier to dodge, higher ones harder. Then mastery over a kind of enemy adds up to ${Content.EVADE.mastery}%, the same for every hero and at every peril. The most possible is ${Content.EVADE.cap}%.</p><p class="soft small">Strong attacks are marked on the ground. Only the part from mastery works against them, so step or roll away. How well your rules do that is called roll training, on the Route page.</p>`;
}
const dodgeWhy = x => [`${tidy(x.base)}% from you`, x.level ? `${tidy(Math.abs(x.level))}% ${x.level > 0 ? 'better' : 'worse'} for its level` : '', x.mastery ? `plus ${tidy(x.mastery)}% from mastery` : ''].filter(Boolean).join(', ') + (x.cap ? `. Held at the limit of ${x.cap}%` : '');
// The attacks of one kind: the ordinary one, which can miss, and the strong one, which needs a step or a roll.
function attackList(l) {
  return l.attacks?.length ? `<h4>Its attacks</h4><ul class="blows">${l.attacks.map(a => `<li>${icon(a.strong ? 'tough' : 'attack')}<span><strong>${a.strong ? 'Strong attack' : 'Ordinary attack'}</strong>${a.text ? first(esc(a.text)) : 'Not known yet'}${a.low != null ? `<br>${span2(a.low, a.high)} ${elName(a.el).toLowerCase()} damage` : ''}${a.windup != null ? `<br><span class="soft">${a.strong ? `Winds up for ${fmt(a.windup)} s. Roll or step away` : `Strikes after ${fmt(a.windup)} s`}</span>` : ''}${a.strong && a.src != null ? `<br><span class="soft">Roll training ${training(g, a.src)}%</span>` : ''}</span></li>`).join('')}</ul>` : '';
}
const plated = a => !a ? '' : `<li>${icon('defence')}<span><strong>Physical</strong>${a.share > 1 ? `Your physical weapon hits do ${Math.round(100 * a.share - 100)}% more` : `Takes ${Math.round(100 - 100 * a.share)}% off your physical weapon hits, 50% at most`}</span></li>`;
const holdsOff = l => l.resists?.cripple == null ? '' : `${plated(l.resists.armour)}<li>${icon('cripple')}<span><strong>Cripple</strong>${l.resists.cripple >= 100 ? 'Cannot be crippled' : l.resists.cripple > 0 ? `Resists it by ${Math.round(l.resists.cripple)}%` : 'No resistance'}</span></li>`;
// The conditions as a tree: who it is about, then what about them. Only what the rules know is offered. An older name for the same thing (few, ranged, soaked) shows only in rules that already have it.
const TREE = {
  Hero: { Health: ['life'], Spirit: ['spirit'], Status: ['sick'], Flasks: ['flasks', 'vials', 'dry'], 'Position: cornered': ['cornered'], ...(ONEHIT.on ? { 'Death protection': ['spared'] } : {}), 'Gear and bag': ['wear', 'bag'], 'This skill': ['fresh'] },
  Enemy: { Distance: ['far', 'group'], Health: ['hurt', 'quick'], Number: ['crowd', 'few', 'alone'], 'Kind of monster': ['kind'], Resistance: ['weakto', 'immune', 'resist', ...(CONDITIONS.open ? ['open'] : [])], ...(CONDITIONS.antlers ? { 'Antlers of the Hollow Stag': ['antlers'] } : {}), 'Attack type': ['style', 'ranged', 'blow'], 'Its attacks': ['tell'], Movement: ['speed', 'doing'], 'Position: cornered': ['pinned'], Status: ['ailing', 'soaked'], Rank: ['tough', 'modded'] },
  Mercenary: { Health: ['mlife'], 'Has fallen': ['mdown'] }, Location: { Zone: ['zone'], Route: ['route'], 'Unexplored ground': ['edge'], 'Way out': ['exit'], 'Chests and shrines': ['chest', 'shrine'] }, 'No condition': { Always: ['always'] },
};
const NEWER = { few: 'cornered', low: 'grade', ranged: 'style', soaked: 'cornered' }, OPS = !!CONDITIONS.cornered; // cornered came together with "above or below" and the other choices
// Choices beside the number and its sign.
const SIGNED = !!S.signOf, CHOICE = OPS ? { life: { u: 1 }, hurt: { u: 1 }, spirit: { u: 1 }, crowd: { r: 1 }, blow: { u: 1 } } : {}; // SIGNED: the game's rules know the five signs
const PICKS = { sick: AILS, ailing: { ...AILS, any: 'Aflame, poisoned, chilled or bleeding', bleed: ailText('bleed')[0], ...(OPS ? { wet: 'Soaked' } : {}) }, style: { melee: 'Up close', ranged: 'Shoots', spell: 'Casts spells' }, speed: { faster: 'Faster than you', slower: 'Slower than you', over: 'Compare its speed' }, doing: { flee: 'Running away', aim: 'About to shoot' }, antlers: { whole: 'Whole', broken: 'Broken' }, route: { push: 'Pushing', farm: 'Farming' } }; // kept in the field st
const LABEL = { antlers: 'His antlers are whole or broken', open: 'Vulnerable after a big attack', tell: 'An attack is coming', kind: 'Which kind of monster', weakto: 'Weak to', life: 'My life', spirit: 'My spirit', sick: 'I am', flasks: 'Life flasks left', vials: 'Spirit flasks left', dry: 'No flasks and low life', cornered: 'I am cornered', spared: 'Narrow Escape is ready', wear: 'Worn gear', bag: 'Items in the bag', fresh: 'Its effect has worn off', far: 'Distance to the target', group: 'Enemies around the target', hurt: 'Life of the target', quick: 'Time to kill the target', crowd: 'Enemies within a distance', few: 'Enemies within a distance', zone: 'Which zone', route: 'What the route is doing', edge: 'Distance to unexplored ground', exit: 'Distance to a way out', alone: 'Enemies still fighting', immune: 'Immune to', resist: 'Resistance', style: 'How it attacks', ranged: 'Attacks from range', blow: 'Damage of one hit', speed: 'Speed', doing: 'What it is doing', pinned: 'Target is cornered', ailing: 'Target is', soaked: 'Target is soaked', tough: 'Champion or boss', modded: 'Has the modifier', mlife: 'Mercenary life', mdown: 'Mercenary has fallen', chest: 'A chest is near', shrine: 'A shrine is near', always: 'Any time' };
const WORDS = { antlers: 'boss stag horns deer break part', open: 'boss weak soft skin cracked hardened armor burst', mdown: 'dead died revive down', tell: 'dodge skill trigger slam cast about to', kind: 'monster type name target specific', weakto: 'weakness element vulnerable', zone: 'map place area', route: 'push farm progress new zones repeat', edge: 'fog of war unexplored dark', exit: 'gate door leave', life: 'hp', hurt: 'hp', spirit: 'mana', vials: 'mana potions', flasks: 'health potions', far: 'near close proximity range', crowd: 'near close proximity', group: 'pack', style: 'ranged melee caster magic', ranged: 'ranged archer shoots', resist: 'weakness', immune: 'resistance', sick: 'burning', ailing: 'burning', tough: 'unique elite', doing: 'fleeing ranged', pinned: 'stuck trapped if', cornered: 'stuck trapped surrounded if', spared: 'death protection one hit kill survive save cooldown available', speed: 'fast slow' }; // other words people search for
const FACES = { Hero: 'hero', Enemy: 'tough', Mercenary: 'mlife', Location: 'world', 'No condition': 'always' };
const treeOf = keep => { const t = book === 'rules' ? TREE : { '': G.GROUP[book] }, all = book === 'rules' ? CONDITIONS : G.COND[book], ok = k => all[k] && (k === keep || !all[NEWER[k]]); return Object.fromEntries(Object.entries(t).map(([w, gs]) => [w, Object.fromEntries(Object.entries(gs).map(([n, l]) => [n, l.filter(ok)]).filter(([, l]) => l.length))]).filter(([, gs]) => Object.keys(gs).length)); };
const ACT = { attack: 'Plain attack', best: 'Highest damage, any skill', best1: 'Highest damage, single target', bestn: 'Highest damage, AoE', chase: 'Chase it down', flee: 'Run away and recover', gather: 'Round up more enemies', back: 'Step back', roll: 'Dodge roll', town: 'Portal to town', aid: 'Flask to mercenary', visit: 'Go to the chest or shrine', avoid: 'Avoid hazards and area attacks' };
ICONS.roll ||= ICONS.dodge; INK.roll ||= INK.dodge; ICONS.avoid ||= ICONS[LIKE.edge] || ICONS.move; INK.avoid ||= INK.edge || INK.move; // the roll uses the picture of the dodge button
const ROLL_WAY = { away: ['Away from enemies', 'To open ground, or sideways out of a charge'], through: ['Through them', 'Past the enemy, if there is room behind it'], toward: ['Toward the target', 'Closes the gap to the enemy you aim at'] }, rollWay = r => ROLL_WAY[r.dir] ? r.dir : 'away', aims = r => !!r.a && (!noTarget(r.a) || (r.a === 'roll' && rollWay(r) === 'toward'));
const act = a => ACT[a] || SKILLS[a].name, noTarget = a => ['flee', 'gather', 'town', 'back', 'roll', 'aid', 'visit', 'avoid'].includes(a) || ['self', 'around', 'away'].includes(SKILLS[a]?.aim);
const condIcon = c => icon(c === 'bag' ? 'bagc' : c);
// Conditions as groups: "and" inside a group, "or" between groups. The game stores the same thing as one flat list.
const groups = r => { const part = m => ({ c: m.c, n: m.n, el: m.mod || m.st || m.el, op: m.op, u: m.u, r: m.r, not: m.not }), out = [[part(r)]]; for (const m of r.more || []) { const c = part(m); m.j === 'or' ? out.push([c]) : out.at(-1).push(c); } return out; };
function regroup(r, gs) {
  gs = gs.filter(x => x.length); if (!gs.length) gs = [[{ c: '' }]]; // without a condition the rule is unfinished and does nothing
  const flat = gs.flatMap((x, i) => x.map((c, k) => ({ ...c, ...(c.c === 'modded' ? { mod: c.el, el: undefined } : PICKS[c.c] && book === 'rules' ? { st: c.el, el: undefined } : {}), j: k ? 'and' : 'or' }))), [a, ...more] = flat;
  Object.assign(r, { c: a.c, n: a.n, el: a.el, mod: a.mod, st: a.st, op: a.op, u: a.u, r: a.r, not: a.not }); if (!r.not) delete r.not; if (more.length) r.more = more; else delete r.more;
}
// Colors that carry meaning in the rules. Each one comes with a word, a number or an icon, so nobody has to tell colors apart.
const POOL = { life: 'life', hurt: 'life', mlife: 'life', flasks: 'life', dry: 'life', spirit: 'spirit', vials: 'spirit' }, inkOf = c => POOL[c] ? 'in-' + POOL[c] : '';
const tint = t => t.replace(/\b(life|spirit)( flasks?)?\b/gi, (m, k) => `<b class="in-${k.toLowerCase()}">${m}</b>`).replace(/(&[lg]t;|[<>=≥≤]) (?=\d)/g, '$1\u00a0');
const kin = c => book === 'rules' && c && ['Hero', 'Enemy'].includes(nestOf(c)?.[0]) ? nestOf(c)[0] : '';
const kinMark = (c, word) => { const w = kin(c); return !w ? '' : word ? `<i class="whose is-${w.toLowerCase()}">${icon(FACES[w])}${w}</i>` : `<i class="whose is-${w.toLowerCase()}" role="img" aria-label="${w}">${icon(FACES[w])}</i>`; };
const badge3 = (i, short) => `<small class="as a${i}"><b>${+i + 1}</b>${short ? HIT[i].replace(' attack', '') : HIT[i]}</small>`;
const told = c => book === 'rules' ? kinMark(c.c) + tint(phrase(c)) : phrase(c);
const saying = r => groups(r).map(x => x.map(told).join(' <em>and</em> ')).join('<br><em>or</em> ');
const plain = r => groups(r).map(x => x.map(fight).join(' and ')).join(' or ');

// ---------- the clock ----------
// Every button name belongs to one place. A second one would silently take over the first, so it is called out.
const join = (to, ...more) => { for (const m of more) for (const k in m) { if (k in to) console.error(`Two actions are called "${k}"`); to[k] = m[k]; } };
function toast(html, cls = '', does = 'report', v = '') { if (hush || $('toasts').lastChild?.innerHTML === html) return; const d = document.createElement(cls === 'tap' ? 'button' : 'div'); d.className = 'plaque ' + cls; if (cls === 'tap') { d.dataset.do = does; d.dataset.v = v; } d.innerHTML = html; $('toasts').append(d); while ($('toasts').children.length > 3) [...$('toasts').children].find((x, i, l) => !x.matches('.endcard,.godcard') || i === l.length - 1).remove(); setTimeout(() => d.remove(), 5000); }
// What the player's own settings do when something happens. Runs in time away as well.
// What the hero learned in this zone. Every change in its odds to dodge an attack counts for whoever was in control then.
const ledger = { run: null, now: {}, was: {}, by: {}, lvl: 0 };
function study(next) {
  if (next && g.run && ledger.run !== g.run) Object.assign(ledger, { run: g.run, now: {}, was: {}, by: {}, lvl: g.hero.lvl });
  if (ledger.run) for (const k of new Set([...Object.keys(g.lessons), ...Object.keys(ledger.now)])) { const c = training(g, k); if (ledger.now[k] == null && next === 'first') { ledger.now[k] = ledger.was[k] = c; continue; } const was = ledger.now[k] ?? training({ lessons: {} }, k); if (c > was) { ledger.was[k] ??= was; ledger.by[k] = { ...ledger.by[k], [g.manual ? 'hand' : 'rules']: 1 }; } ledger.now[k] = c; }
}
function learned() { study(); const l = Object.keys(ledger.by).map(k => ({ name: k, from: ledger.was[k], to: ledger.now[k], by: Object.keys(ledger.by[k]) })); return { list: l.sort((a, b) => b.to - b.from - a.to + a.from), lvl: g.hero.lvl > ledger.lvl && ledger.lvl ? [ledger.lvl, g.hero.lvl] : null }; }
// The game's own list where it keeps one, or what this page noticed.
const taught = r => Array.isArray(r.learned) ? { list: r.learned.map(x => ({ ...x, by: [x.by] })), lvl: r.lvl?.[1] > r.lvl?.[0] ? r.lvl : null } : r.taught;
const learnRows = l => `<ul class="learned">${l.map(x => `<li>${icon('dodge')}<span>${esc(first(x.name))}<small>${x.by.map(b => b === 'hand' ? 'You taught it by hand' : 'Learned while the rules fought').join(', ')}</small></span><b>${x.from}% <i>to</i> ${x.to}%</b></li>`).join('')}</ul>`;
// The card at the end of a zone. It never stops the hero, and stays a little longer than a message.
function endCard(z, r) {
  if (hush) return; const x = taught(r), d = document.createElement('button'); d.className = 'plaque tap endcard'; d.dataset.do = 'report'; d.dataset.v = '';
  d.innerHTML = `<strong>${ZONES[z].name} ${r.lost ? 'lost' : r.passed ? 'passed' : 'cleared'}</strong><span>${clock(r.secs)}. ${grades(r).map(([n, l]) => `${n} ${l}`).join(', ')}</span>${r.harm ? `<span>${harmSay(r.harm)}</span>` : ''}${r.perfect ? `<span>${r.perfect} perfect dodge${r.perfect > 1 ? 's' : ''}</span>` : ''}${x.lvl ? `<span class="up">Level ${x.lvl[1]}, was ${x.lvl[0]}</span>` : ''}${x.list.length ? `<h4>Roll training</h4>${learnRows(x.list.slice(0, 3))}${x.list.length > 3 ? `<span>and ${x.list.length - 3} more</span>` : ''}<span>How well your rules get away from it.</span>` : ''}`;
  document.querySelector('.endcard')?.remove(); $('toasts').append(d); // Its time only runs while it can be seen, so it waits behind an open menu.
  let left = x.list.length ? 9 : 5; const seen = () => { const b = d.getBoundingClientRect(); return !document.hidden && d.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)); }, wait = setInterval(() => { if (!d.isConnected) clearInterval(wait); else if (seen() && !left--) { clearInterval(wait); d.remove(); } }, 1000);
}
function chores(e) {
  if (['cleared', 'passed', 'fall'].includes(e.k) && !busy) { const r = e.r || g.lastRun; if (r) { if (!Array.isArray(r.learned)) r.taught = learned(); if (e.k !== 'fall') endCard(e.zone ?? r.z, r); } }
  if (e.k === 'level' || e.k === 'quest') { grow(); if (mine.attrs.how !== 'me') growAttrs(); if (wears()) upgrade(); }
  if (e.k === 'loot') { if (!e.it.hid) sift(e.it); else if (e.it.rar <= mine.auto.reveal) reveal(e.it.id); } if (e.k === 'loot' && !inTown() && g.bag.includes(e.it)) upgrade(); if (e.k === 'loot') sortSoon(); if (e.k === 'sold') logSold(e.it, e.gold, e.why === 'full' ? 'Your bag was full' : 'Sold in town');
  if (e.k === 'cleared') plan(g);
  if (e.k === 'cleared' && e.chart) upgrade(); else if (e.k === 'cleared') upgrade(); if (e.k === 'floor') upgrade(); road.happened(e);
  if (e.k === 'goods' && newGoods(g, wanting()).length) suit();
  if (e.k === 'dead') { if (link.live) quit(); S.joinFallen(g, Date.now()); replay.dead(e.over, rest, busy); setTimeout(store); } if (e.k === 'town') arrive(e.manual); if (e.k === 'zone' && anywhere()) suit();
}
function happened(ev) {
  if (g.puzzle) { for (const e of ev) { if (speed < 4) Sound.play(Next.heard(g, e)); if (e.k === 'dodge') flash('dodge'); if (e.k === 'cast') flash(e.id); } return; } // a puzzle teaches and earns nothing
  for (const e of ev) {
    if (speed < 4) Sound.play(Next.heard(g, e));
    if (e.k === 'drop' && speed < 4) { const t = fell(g.run?.items, e); if (t > 1) Sound.play({ k: 'glory', t }); }
    if (e.k === 'loot' && shines(e.it) === 3) toast(`<strong>Extraordinary find</strong>. Only 1 in 1,000 is this good. <u>See it</u>`, 'tap', 'seefind', e.it.id);
    else forge.happened(e); if (e.k === 'loot' && e.it.rar > 1) toast(`<span class="r${e.it.word ? 'w' : e.it.rar}">Found ${aFind(e.it.rar, e.it.slot)}</span>`);
    replay.happened(e); odd1.happened(e); homely.happened(e); pacts.happened(e); trials.happened(e); charts.happened(e); if (e.k === 'dodge') flash('dodge'); if (e.k === 'cast') flash(e.id);
    if (e.k === 'level') toast(`Level ${e.lvl}. ${[mine.grow.how === 'me' && 'a talent point', mine.attrs.how === 'me' && 'attribute points'].filter(Boolean).join(' and ').replace(/^./, c => 'You have ' + c)}`);
    if (e.k === 'no' && e.id !== 'plain') toast(e.id === 'portal' ? e.why ? 'No way to town until this floor is clear' : 'The portal needs a moment' : e.far ? `Nobody within reach of ${SKILLS[e.id].name}` : `${SKILLS[e.id].name} is not ready`);
    if (e.k === 'hands') toast('Your weapon needs both hands, so nothing fits in the other');
    if (e.k === 'full') toast('Your bag is full, so there is no room for your offhand item');
    if (e.k === 'worn') toast('Your gear is worn down and works 20% worse. Repair it in town');
    if (e.k === 'open') { if (e.zone === 1 && !g.merc) toast('A mercenary offers to join you', 'tap', 'tohire'); toast(`${ZONES[e.zone].name} is open`); }
    if (e.k === 'fall') { if (g.manual) { if (!g.hard) setTimeout(fallen, 900); } else toast(`Defeated in ${placeOf(g.report)} by ${aFoe(g.report.src)}`, 'tap'); }
    if (e.k === 'zoneout' || e.k === 'zoneback') toast(watchToast(e, g.peril), 'tap', 'toturns');
    if (e.k === 'stuck') toast(`Gave up on ${placeOf(g.lastRun?.rift || g.lastRun?.trial ? g.lastRun : e)}: ${e.name ? `your rules could not beat ${aFoe(e.name)}` : 'it took too long'}`);
    if (e.k === 'allyfall') toast(`${MERC_TEXT[e.id][0]} has fallen. ${{ never: 'You can revive them in town', visit: 'They are revived at your next town visit', calm: 'Your hero goes to town once no enemies are around', now: 'Your hero goes to town now', custom: 'Your own rule decides about the trip to town' }[revival()]}`, 'tap', 'mercsheet');
    if (e.k === 'noroom') toast(`Your bag is full. Maud keeps <span class="r${e.it.word ? 'w' : e.it.rar}">${esc(e.it.name)}</span> for you`, 'tap', 'toleft');
    if (e.k === 'left' && (e.gone || e.have >= e.most * .8)) toast(e.gone ? `Maud can hold ${e.most} finds and had to let ${e.gone} go. Visit her in town` : `Maud holds ${e.have} of ${e.most} finds. Visit her in town`, 'tap', 'toleft');
    if (e.k === 'noaid') toast('Your mercenary does not need a flask, or you have none');
    if (e.k === 'holes') gems.gift(e);
    if (e.k === 'stone' && gems.notice(e)) Sound.play({ k: 'reveal', rar: 2 });
    if (e.k === 'free') toast(`${e.name} is dead. You earned a free reset of your points`);
    if (e.k === 'quest') toast(`${e.name} is dead. You earned ${e.n > 1 ? `${e.n} talent points` : 'a talent point'}`);
    if (e.k === 'shard' && S.resetBy(g) !== 'free') toast('Found a memory shard. It pays for one reset of your points');
    if (e.k === 'named') { const n = NAMED.find(x => x.name === e.name); toast(`<strong>${e.name}</strong> is here. ${n ? first(POWERS[n.power]) : ''}`); }
    if (e.k === 'perfect') perfect(e); if (e.k === 'onehit') escaped(e); if (e.k === 'taught') taughtNote(e);
    if (e.k === 'lore') toast(`<strong>${e.name}</strong>: ${e.facts.map(f => FACTS[f]?.[0].toLowerCase()).filter(Boolean).join(' and ')} learned`, 'tap', 'tolore', e.kind);
    if (e.k === 'mastery') toast(`<strong>${e.kind ? beastName(e.kind) : S.modLore(g, e.mod).name}, mastery ${e.level}</strong>: ${e.text || e.name}`, 'tap', 'tolore', e.kind || 'mod:' + e.mod);
    if (e.k === 'slip') toast('Your enemy slipped away. It is still in this zone');
    if (e.k === 'relic') toast(relicSays(e), 'tap', 'torelic');
    if (e.k === 'shrine') toast(`<strong>${SHRINE_TEXT[e.id][0]}</strong>. ${SHRINE_TEXT[e.id][1](SHRINES[e.id].n)}`);
    if (e.k === 'deed') toast(deedSays(e), 'tap', 'todeeds');
    if (e.k === 'renown') toast(renownSays(e), 'tap', 'torenown');
    if (e.k === 'chest') toast('Opened a chest');
    if (e.k === 'call') toast(g.run?.mons.some(m => m.kind === 'toll') ? 'The drowned come up with the water' : 'The Bellfounder drops her moulds'); if (e.k === 'antlers') toast('The antlers break, and the king falls. Stop him before he reaches his saddle'); if (e.k === 'hour') toast('The hour stands still. Enough damage breaks it'); if (e.k === 'shatter') toast('The hour breaks, and nothing falls'); if (e.k === 'plate') toast('Malgrave drops the plate');
    if (e.k === 'gambled') { Sound.play({ k: 'buy' }); toast(autoWager.said(e), 'tap', 'togamble'); }
    if (e.k === 'bought') { Sound.play({ k: 'buy' }); toast(shopper.said(e), 'tap', 'toshop'); }
    if (e.k === 'goods' && !g.town) { const n = matches(); if (n) toast(`New goods in town. ${n} match${n > 1 ? '' : 'es'} your filter`, 'tap', 'toshop'); }
    if (e.k === 'waypoint') toast(`Waypoint found: ${ZONES[e.zone].name}`);
    if (e.k === 'shut') toast(Content.PLACES.shut[e.why](ZONES[e.to]?.name));
    if (e.k === 'talk' && e.who === 'way') { tab = 'world'; item = 0; paint(true); }
    if (e.k === 'talk' && homely.enter(e.who)) { openPage('village'); paint(true); } if (e.k === 'talk' && altar.enter(e.who)) { openPage('altar'); paint(true); }
    if (e.k === 'talk' && FOLK[e.who]) { openPage(e.who); paint(true); }
    chores(e);
    if (party.room && e.k === 'loot' && !e.it.hid && g.bag.includes(e.it)) party.found(e.it);
    if (e.k === 'victory') crowned = { hand: !!e.manual, opens: e.opens || 0 };
    if (e.k === 'cleared' && crowned) { const { hand, opens } = crowned; crowned = null; won(hand, e.zone, opens); } // the report of the visit is ready by now
  }
}
function growAttrs(quiet) { const got = Object.entries(P.spendAttrs(g, mine.attrs, mine.goal.skill)); if (got.length && !quiet) toast(got.map(([k, n]) => `${attrName(k)} +${n}`).join(', ')); }
// Talent points that go in by themselves, if the player chose so.
// A build made by "Maximize a skill" also gets its attacks and rules, as long as the player has not changed the rules by hand. grow.sig: the rules it set last.
const bareRules = l => l.map(({ as, keep, ...r }) => JSON.stringify(r)), noFetch = l => l.filter(r => !fetches(r));
const planned = () => mine.grow.how === 'max' && !!Plans.PLANS[mine.grow.skill] && !g.puzzle && !g.heir;
function ownRules() { // whether the player wrote or changed any of the rules
  const w = mine.grow, now = bareRules(g.rules).join(); if (w.sig) return now !== w.sig && bareRules(noFetch(g.rules)).join() !== w.sig;
  const usual = [...S.startRules(g), ...(g.owed || []), S.reviveRule(), ...Object.values(Content.SUGGESTED)].map(r => bareRules([r])[0]); return !bareRules(g.rules).every(r => usual.includes(r));
}
function planFight(free = planned() && !ownRules()) {
  const w = mine.grow; if (!free) return; const h = Plans.planHits(g, w.skill); if (!h.some(k => k && S.skillDamage(g, k)?.hit)) return;
  const trips = g.rules.filter(r => r.a === 'town' && !fetches(r)); build().hits = h.slice(0, 3); g.rules = Plans.planRules(g, w.skill); for (const r of trips) if (g.rules.length < S.rulePlaces(g)) g.rules.push(r); else (g.owed ||= []).push(r); // town trips between fights stay
  w.sig = bareRules(g.rules).join(); open = -1; follow(); takeAim();
}
function grow(quiet) { const free = planned() && !ownRules(), got = P.spend(g, mine.grow); owedRules(g, S); planFight(free); if (got.length && !quiet) toast(`${got.length > 1 ? `${got.length} points` : 'A point'} went into ${[...new Set(got)].map(k => SKILLS[k].name).join(', ')}`); return got; }
// ---------- town, filters and gear ----------
const inTown = () => !!g.town, pool = () => [...Object.values(g.hero.gear).filter(Boolean), ...g.bag, ...g.stash.flatMap(t => t.items)];
// Whether gear can be changed right now, and whether that goes for items in the stash, are the game's rules.
const anywhere = () => S.canChange({ run: {} }), free = () => S.canChange(g), stock = () => S.stashNear(g) || !free() ? pool() : pool().filter(i => !tabOf(i)), reach = it => free() && (!it || !tabOf(it) || S.stashNear(g));
const callRule = it => G.verdict('loot', mine.loot, { ...G.about(g, it), helps: k => G.helps(g, whoAsks(), it, k) }), call = it => callRule(it)?.a; // what the loot filter says
const wearSay = it => it.hid || (it.sk && !S.suits(g, it)) ? null : G.verdict('equip', mine.equip, G.about(g, it))?.a;
const wanting = () => ({ loot: mine.loot, equip: mine.equip, skill: bySkill, goal: mine.auto.best?.on ? { how: mine.auto.best.how, skill: bySkill } : null }); // what the merchant's goods are checked against
const matches = () => (g.shop?.items || []).filter(i => call(i) === 'ask').length;
function sift(it) {
  crowded();
  const a = call(it); if (a === 'sell' && takerOf(it)) return 'give'; if (a === 'sell' && !it.lock && !it.cor && g.bag.includes(it) && !S.guarded(g, it)) { sellOne(it, 'Your loot filter sells it'); return a; }
  if (a === 'ask') { const l = it.hid ? [] : Object.keys(G.WHO).filter(k => G.helps(g, whoAsks(), it, k)).map(whoName); toast(`Your filter kept <span class="r${it.word ? 'w' : it.rar}">${it.name}</span>${l.length ? `, worn for ${l.length > 3 ? `${l.slice(0, 2).join(', ')} and ${l.length - 2} more` : l.join(', ')}` : ''}`); } return a;
}
// Shows what an unidentified item is. The filter may sell it at once.
function reveal(id) { const it = S.reveal(g, id); if (!it) return; Sound.play({ k: 'reveal', rar: it.rar }); const a = sift(it); if (a === 'sell') toast(`Your filter sold <span class="r${it.word ? 'w' : it.rar}">${it.name}</span>, ${rollSay(it)}`); else if (it.rar === 3 && a !== 'ask') toast(`<span class="r3">${it.name}</span>`); }
// Puts on what the equip filter says to wear, wherever gear can be changed at once.
let mercDue = false; // the mercenary waits until it is known what the hero needs
function upgrade(now) { if (!S.canChange(g)) return; if (party.busy) { redo = true; return; } if (mine.auto.merc?.on) mercDue = true; if (!mine.auto.wear && !mine.auto.best?.on) return; if (!now && !S.gearReady(g)) { redo = true; return; } if (mine.sets.some(r => G.fits('sets', r, setting()))) return; for (const it of [...g.bag]) if (it.hid && it.rar <= mine.auto.reveal) { S.reveal(g, it.id); sift(it); } if (mine.auto.best?.on) return heroUp(); for (const it of [...g.bag]) if (g.bag.includes(it) && wearSay(it) === 'keep') putOn(it.id); }
// Auto-equip upgrades: new gear goes on as soon as it helps the chosen goal. It takes the place of the Equip rules that wear things.
// What the player takes off again, or undoes, is remembered in `no` and stays off.
const FOR = { damage: 'damage', survive: 'survival', even: 'damage and survival together', find: 'magic find' }, by1 = v => `${v > 0 ? '+' : '−'}${fmt(Math.abs(v))}%`;
function heroUp() {
  takeAim(); const a = mine.auto.best, was = { ...g.hero.gear }; a.no = (a.no || []).filter(id => pool().some(i => i.id === id)); stuck = false; // forget items that are gone
  const gear = G.goalGear(g, bagRules().main, bySkill, stock().filter(i => !a.no.includes(i.id))), ids = Object.keys(SLOTS).filter(k => gear[k] && gear[k].id !== was[k]?.id); if (!ids.length) return;
  const [d, t, f] = [['dps', bySkill], ['tough'], ['find']].map(m => { const [x, y] = [was, gear].map(o => G.measure(g, o, ...m) + (m[0] === 'find' ? 100 : 0)); return 100 * (y / Math.max(x, .01) - 1); });
  if (!S.wearSet(g, Object.fromEntries(Object.keys(SLOTS).map(k => [k, gear[k]?.id || 0])))) { stuck = true; return; } const put = ids.map(slot => ({ it: gear[slot], slot, d, t, f }));
  if (!put.length) return; Sound.play({ k: 'equip' }); const u = put[0], n = put.length;
  wasGear = { gear: was, auto: put.map(u => u.it.id), text: n > 1 ? `Put on ${n} upgrades` : `Put on ${u.it.name}` };
  toast(`${n !== 1 ? `Put on ${n} upgrades` : `Put on <span class="r${u.it.word ? 'w' : u.it.rar}">${u.it.name}</span>, ${[Math.abs(u.d) >= .5 && `${by1(u.d)} damage`, Math.abs(u.t) >= .5 && `${by1(u.t)} toughness`, u.f >= .5 && `${by1(u.f)} magic find`].filter(Boolean).join(', ')}`}. <u>Undo</u>`, 'tap', 'undress');
}
// Everything owned except what the hero has a use for.
const leftOver = () => { const ok = i => !G.heroes(judged.own.out?.get(i.id)); return { ...g, bag: g.bag.filter(ok), stash: g.stash.map(t => ({ ...t, items: t.items.filter(ok) })) }; };
// One goal drives auto-equip, the arrows and bag sorting. A new goal goes to work at once.
function setGoal(k) { const b = bagRules(), a = mine.auto.best; if (b.main !== k) { b.also = [...new Set([b.main, ...b.also])].filter(x => x !== k); b.main = k; } if (a) { a.how = k; a.no = []; if (a.on) upgrade(true); } if (G.FIGHTS[k] && mine.goal.how !== k) { mine.goal.how = k; party.skill(mine.goal.own ? mine.goal.skill : ''); } }
// What auto-equip would change now, and why it does not when something is in the way.
const allJudged = () => known();
let better4 = { key: '' };
function bestNow() {
  const h = g.hero, no = mine.auto.best?.no || [], key = JSON.stringify([h.cls, h.lvl, h.attr, h.skills, Math.round(h.wear), bySkill, bagRules().main, no, Object.values(h.gear).map(i => [i?.id, i?.lock]), stock().map(i => [i.id, i.hid, i.lock, i.cor?.k])]); if (better4.key === key) return better4;
  const left = l => { const gear = G.goalGear(g, bagRules().main, bySkill, l); return gear !== h.gear ? Object.keys(SLOTS).filter(k => gear[k] && gear[k].id !== h.gear[k]?.id).map(k => gear[k].id) : []; }, all = left(stock()), l = no.length && all.length ? left(stock().filter(i => !no.includes(i.id))) : all;
  return better4 = { key, all: all.length, n: l.length, ids: l };
}
const goalShort = k => { const a = G.aimOf(k, bySkill); return a && !a.strict ? `${G.DRESS[a.how][0]}, ${DEALS()[a.el]}` : goalName(k); };
function goalBar() {
  const main = bagRules().main, a = mine.auto.best, on = !!a?.on, set = mine.sets.find(r => G.fits('sets', r, setting())), { all, n } = bestNow(), hid = g.bag.filter(i => i.hid).length, locks = Object.values(g.hero.gear).filter(i => i?.lock).length, many = `${n} better item${n === 1 ? '' : 's'}`;
  const say = on && set ? `Your gear set "${esc(set.name)}" fits this zone and decides what you wear here.` : on && n && !free() ? `${many} will go on at your next visit to town.` : on && n ? stuck ? `${many} can't go on, because your bag has no room for what comes off. Empty your bag first.` : `${many} will go on in a moment.` : n ? `${many} ready to wear. <button class="link" data-do="wearbest">Wear ${n === 1 ? 'it' : 'them'}</button>` : all ? `You took off or undid ${all} better item${all === 1 ? '' : 's'}, so ${all === 1 ? 'it stays' : 'they stay'} off. <button class="link" data-do="allowall">Use ${all === 1 ? 'it' : 'them'} again</button>` : 'You wear the best you own for this.';
  return `<div class="aimbar"><div><small>Optimizing</small><strong>${arrow(main, true)}${goalShort(main)}</strong></div><label for="aubest"><small>Auto-equip</small><b class="${on ? 'up' : 'down'}">${on ? 'On' : 'Off'}</b></label><input class="sw" type="checkbox" id="aubest" data-up="best" ${on ? 'checked' : ''}><p>${say}${locks ? ` ${locks} locked item${locks > 1 ? 's stay' : ' stays'} on.` : ''}${hid ? ` ${hid} item${hid > 1 ? 's are' : ' is'} not revealed yet.` : ''}</p></div>`;
}
let stuck = false; // the last change found no room in the bag
const heldBack = it => mine.auto.best?.on && mine.auto.best.no?.includes(it.id) ? '<p class="soft small">You took it off or undid it, so auto-equip leaves it off. <button class="link" data-do="allowall">Use it again</button></p>' : '';
function mercUp() {
  if (!g.merc) return; const r = S.optimizeMerc(leftOver(), mine.auto.merc.how); if (!r.changes.length || !S.wearMercSet(g, Object.fromEntries(r.changes.map(c => [c.slot, c.to?.id || 0])))) return;
  const name = MERC_TEXT[g.merc.id][0], one = r.changes.length === 1 && r.changes[0].to; mercWas = { id: g.merc.id, undo: r.undo, auto: true, text: one ? `Put on ${one.name}` : `Put on ${r.changes.length} upgrades` };
  toast(`${name}: ${one ? `put on <span class="r${one.word ? 'w' : one.rar}">${one.name}</span>` : `put on ${r.changes.length} upgrades`}. <u>Undo</u>`, 'tap', 'mercundo');
}
const crowded = () => { if (g.bag.length > S.bagSize(g) - 6) judge(); }; // a full bag gives up spare items first
const wears = () => g.upgrade = !!(mine.auto.best?.on || mine.auto.merc?.on); // with a full bag the game then keeps new gear that could be worn and sells the least valuable item instead
const autoBox = (k, who) => { const a = mine.auto[k] || {}; return `<div class="row autoup"><label for="au${k}"><strong>Auto-equip for your mercenary</strong><br><span class="soft">${a.on ? `New gear goes on as soon as it improves ${FOR[a.how] || goalName(a.how).replace(/^./, c => c.toLowerCase())}${k === 'best' && ['damage', 'even'].includes(a.how) ? ` with ${G.MEASURES.dps.pick[bySkill]}` : ''}.` : `Put new gear on ${who} as soon as it helps your goal.`}</span></label><input class="sw" type="checkbox" id="au${k}" data-up="${k}" ${a.on ? 'checked' : ''}></div>${a.on ? `<div class="chips">${Object.entries(k === 'best' ? G.DRESS : G.FIGHTS).map(([h, [n]]) => chip('uphow', `${k},${h}`, a.how === h, `${arrow(k === 'best' ? h : `m:${h}`, a.how === h, n)}${n}`)).join('')}</div><p class="soft small">Lock an item ${k === 'best' ? 'you wear' : 'they wear'} to keep it on.${k === 'best' ? ' Gear sets that fit a place still go first, and your Equip rules rest while this is on.' : ' Your hero chooses first.'}</p>` : ''}`; };
// Wears the gear set that fits the place, or else what the equip filter picks. A set the player just overruled by hand stays off.
let redo = false; // a rule wanted other gear while the last change was still too fresh
const setting = () => ({ zone: g.zone, peril: g.peril, mode: mode(g) }); // what a gear set can ask about
function suit(keep) {
  if (!S.gearReady(g) || party.busy) { redo ||= S.canChange(g) && !keep; return; } redo = false;
  const set = mine.sets.find(r => G.fits('sets', r, setting())), pick = set && !keep && chosen(set);
  if (pick && !pick.short.length && Object.values(pick.gear).every(reach) && Object.keys(SLOTS).some(k => pick.gear[k]?.id !== g.hero.gear[k]?.id) && dressIn(pick.gear)) toast(`Put on ${esc(set.name)}`);
  if (!set) upgrade();
}
function arrive(byHand) {
  if (due) wasGear = null;
  if (Object.keys(mine.later).length) { if (!S.wearSet(g, mine.later)) toast('Your bag is too full to change gear'); mine.later = {}; }
  suit(due); sortSoon(true);
  const bought = !byHand && errand(g, wanting()).length; if (bought) suit(); // after the bag is sorted, which frees places and brings gold
  if (!byHand && spin(g).length) { suit(); sortSoon(true); } // with what buying left over
  const n = matches(); if (!bought && (n || byHand)) toast(n ? `The merchant has ${n} item${n > 1 ? 's' : ''} your filter asked for` : 'In town. Nothing at the merchant matches your filter', 'shop');
}
const tabOf = it => g.stash.find(t => t.items.includes(it));
// Gear that waits for town, from the bag (kept by the game) and from the stash (kept here).
const waiting = id => Object.values(g.wait).includes(id) || Object.values(mine.later).includes(id);
function unwait(id) { for (const k in g.wait) if (g.wait[k] === id) S.unqueue(g, k); for (const k in mine.later) if (mine.later[k] === id) delete mine.later[k]; }
function putOn(id, slot) {
  const it = pool().find(i => i.id === id); if (!it) return false; slot ||= S.bestSlot(g, it); if (G.blocked(g, it, slot)) return false; delete mine.later[slot];
  const ok = S.wearSet(g, { [slot]: id }); if (ok) Sound.play({ k: 'equip' }); else toast('Your bag is full. Make room first'); return ok;
}
function putLater(id, slot) {
  const it = pool().find(i => i.id === id); slot ||= S.bestSlot(g, it); if (G.blocked(g, it, slot)) return; unwait(id);
  if (tabOf(it)) { S.unqueue(g, slot); mine.later[slot] = id; if (S.twoHanded(it)) { S.unqueue(g, 'offhand'); delete mine.later.offhand; } } else { delete mine.later[slot]; S.equip(g, id, slot); }
}
// Wears a whole outfit: at once where gear can be changed, otherwise at the next visit.
function dressIn(gear) {
  const ids = Object.fromEntries(Object.keys(SLOTS).map(k => [k, gear[k]?.id || 0]));
  // With pieces from the stash in it, the whole outfit waits here, so a new weapon and shield change together.
  if (Object.values(gear).some(i => i && tabOf(i) && !reach(i))) { g.wait = {}; mine.later = Object.fromEntries(Object.entries(ids).filter(([k, id]) => id !== (g.hero.gear[k]?.id || 0))); return true; }
  mine.later = {};
  const ok = S.wearSet(g, ids); if (ok) Sound.play({ k: 'equip' }); else toast('Your bag is full. Make room first'); return ok;
}
const picked = new Map(); // choosing a set takes a moment, so it is only done again when something changed
function chosen(set) {
  if (set.gear) { const all = pool(), gear = {}; for (const k in SLOTS) { const it = set.gear[k] ? all.find(i => i.key === set.gear[k]) || g.hero.gear[k] : null; if (it) gear[k] = it; } return { gear, short: [] }; }
  const key = JSON.stringify([set.best, set.min, g.hero.lvl, g.hero.skills, g.hero.attr, stock().map(i => i.id + (i.hid ? '?' : '')).sort()]);
  if (!picked.has(key)) { if (picked.size > 20) picked.clear(); picked.set(key, G.choose(g, set, stock())); } return picked.get(key);
}

function loop(t) {
  requestAnimationFrame(loop);
  const gap = Math.min(.25, (t - last) / 1000 || 0); last = t;
  if (busy) return; padStep(t); road.tell();
  if (!paused && !halt && !tutor.holds()) {
    if (g.manual || g.town) control();
    if (!g.town) due = Object.keys(g.wait).length + Object.keys(mine.later).length > 0;
    if (link.live) owed = link.part; // a room keeps the time for everyone
    else { owed += gap * TPS * (g.manual ? 1 : speed); for (; owed >= 1; owed--) S.step(g); }
    if (g.ev.length) { const ev = g.ev; g.ev = []; view.events(ev, g); happened(ev); }
  }
  if (g.puzzle) puz.frame();
  view.frame(g, Math.min(1, owed), gap); hud(); tutor.frame();
}

// ---------- the map ----------
// The game draws it. Here it gets its place: a corner of the view, and a large one on tap.
let mapped = 0;
const wanted = it => it.hid || it.asc || call(it) !== 'sell'; // what the loot filter sells anyway is not marked
function map() {
  const shown = !!g.run && !g.town; $('map').hidden = !shown; if (!shown || performance.now() - mapped < 120) return; mapped = performance.now();
  const large = box.open && $('bigmap'), n = large || $('map').firstElementChild, k = devicePixelRatio || 1, w = Math.round(n.clientWidth * k), h = Math.round(n.clientHeight * k); if (!w || !h) return;
  if (n.width !== w || n.height !== h) { n.width = w; n.height = h; } minimap(n, g, { big: !!large, show: wanted });
}
function mapBox() {
  ask(replay.title(g) || trials.title(g) || ZONES[g.zone].name, `<canvas id="bigmap"></canvas><p class="soft small">The map fills in as your hero explores. Items your loot filter sells are left out.</p>${mapKey()}<div class="btns"><button class="btn" data-do="toroute">Where the gates lead</button></div>`, { stop: false }); mapped = 0; map();
}
// Playing by hand, the hero stays in a cleared zone until the player moves on.
const onward = () => { const t = Road.on(g) ? g.road.go : { z: g.policy === 'route' ? S.nextOnRoute(g) : Math.min(g.zone + 1, g.unlocked, ZONES.length - 1), p: g.peril }; return t && !Road.same(t, { z: g.zone, p: g.peril }) && S.canReach(g, t.z) ? t : null; };
function cleared() { const n = $('onward'), on = g.manual && !!g.run?.over && !g.town && !party.room; n.hidden = !on; if (on && (trials.onward(g) || replay.onward(g))) { html(n, trials.onward(g) || replay.onward(g)); return; } if (on) { const z = onward(); html(n, `<strong>Zone cleared</strong><span>Take a gate${z ? ', or move on' : ''}</span>${z ? `<button class="btn go" data-do="travel" data-v="${z.z},${z.p}">To ${ZONES[z.z].name}${z.p === g.peril ? '' : `, Peril ${z.p}`}</button>` : ''}`); } }
// ---------- what a champion or unique enemy can do ----------
let foe = null, foeTill = 0;
function look(m, stay) { if (m && rankOf(m) && modsOf(m).length) { foe = m; foeTill = performance.now() + stay; } }
const foeLore = k => { if (!LORE || !S.beasts().includes(k)) return ''; const l = S.lore(g, k), f = ['weak', 'hit'].filter(x => l[x]); return f.map(x => `<p>${icon(FACTS[x][1])}<span>${FACTS[x][2](l[x], l)}</span></p>`).join('') + (l.next ? `<small>${Math.ceil(l.next.need)} more kills reveal: ${(FACTS[l.next.fact] || Content.LEVELS[l.next.fact])[0].toLowerCase()}</small>` : ''); };
function foeCard() {
  const n = $('foe'), on = foe && foe.hp > 0 && !g.town && !box.open && performance.now() < foeTill; n.hidden = !on; if (!on) { foe = null; return; }
  const r = rankOf(foe); html(n, `<b>${esc(foe.title || foe.name)}</b><small>${RANKS[r][0]}, level ${foe.lvl}</small>${foeLore(foe.kind)}<span class="ails"></span>${modsOf(foe).map(id => { const x = MODS[id] || {}; return `<p>${MOD_ICON[id] ? icon(MOD_ICON[id]) : ''}<span><strong>${x.name || first(id)}</strong> ${x.text || ''}</span></p>`; }).join('')}`); ails(n.querySelector('.ails'), foe); n.style.setProperty('--rank', RANKS[r][1]);
}
// ---------- the perfect dodge ----------
// A clean dodge by hand teaches the hero. What it learned shows for a moment beside the hero.
function perfect(e) {
  const n = $('perfect'), [x, y] = view.at(e.x, e.y), w = $('view').clientWidth; n.innerHTML = `<b>Perfect dodge</b><span>${esc(first(e.src))}: ${e.most ? 'fully practiced, <em>100%</em>' : `practiced <em>${e.now}%</em>, was ${e.was}%`}</span>${[e.back && `next dodge ${Math.round(e.back <= 1 ? e.back * 100 : e.back)}% sooner`, e.life && `+${Math.round(e.life)} life`, e.spirit && `+${Math.round(e.spirit)} spirit`, e.dmg && `+${e.dmg}% damage for ${Content.DODGE?.boost || 0} seconds`].filter(Boolean).map(t => `<span class="up">${first(t)}</span>`).join('')}`;
  n.style.left = Math.max(130, Math.min(w - 130, x)) + 'px'; n.style.top = Math.max(100, y - 96) + 'px'; n.hidden = false; n.classList.remove('go'); void n.offsetWidth; n.classList.add('go');
}
// The hero survived a hit that would have killed.
function escaped(e) {
  const n = $('escape'), [x, y] = view.at(e.x, e.y), w = $('view').clientWidth; n.innerHTML = `<b>${Content.STATUS.escape[0]}</b><span>${esc(first(aFoe(e.src)))} would have killed you</span><span class="up">Unhurt for ${ONEHIT.unhurt} second</span>`;
  n.style.left = Math.max(130, Math.min(w - 130, x)) + 'px'; n.style.top = Math.max(100, y - 96) + 'px'; n.hidden = false; n.classList.remove('go'); void n.offsetWidth; n.classList.add('go');
}
// A learned rule at work. A tap opens its switch.
function taughtNote(e) {
  if (hush) return; const n = $('taught'), [x, y] = view.at(e.x, e.y), w = $('view').clientWidth; n.dataset.v = e.kind; n.innerHTML = `${icon('learn')}<span><small>Learned from ${esc(beastName(e.kind))}</small><b>${NOTES[e.trick]}</b></span>`;
  n.style.left = Math.max(140, Math.min(w - 140, x)) + 'px'; n.style.top = y + 34 + 'px'; n.hidden = false; n.classList.remove('go'); void n.offsetWidth; n.classList.add('go'); clearTimeout(n.off); n.off = setTimeout(() => { n.hidden = true; }, 4200);
}
// ---------- over the fight ----------
const set = (n, t) => { if (n.textContent !== t) n.textContent = t; }, html = (n, t) => { if (n.was !== t) { n.was = t; n.innerHTML = t; } };
// The painted picture of a talent, in places with room for its 48 pixels.
const art = k => { const f = k === 'attack' ? Next.shoots(g) ? 'shoot' : g.hero.cls === 'gale' && 'cast' : SKILLS[k] && k; return f ? `<img class="pic" src="${picUrl('skill-' + f)}" width="48" height="48" alt="" data-art="${k}">` : icon(k); };
addEventListener('error', e => { const k = e.target.dataset?.art; if (k) e.target.outerHTML = icon(k); }, true); // a skill whose picture is not painted yet
const FACE = { reaver: 'hero', gale: 'mage', ...Next.FACES }, own = () => Object.keys(SKILLS).filter(k => SKILLS[k].hero === g.hero.cls && !SKILLS[k].passive && S.knowsSkill(g, k));
const small = (k, cls = '') => `<img class="sm ${cls}" src="${picUrl('small-' + SMALL[k])}" width="32" height="32" alt="">`;
const DRINK = { life: ['Drink a life flask', 'flask'], spirit: ['Drink a spirit flask', 'spiritflask'] };
// Seconds until the dodge or a skill can be used again. A perfect dodge shortens the wait, so this always asks the game.
const waitOf = k => Math.max(0, ((k === 'dodge' ? g.hero.rollCd : g.hero.cd?.[k]) || 0) - g.tick) / TPS;
// While the rules fight: the dodge and the skills the rules use, in the order of the rules.
function readyRow() {
  const h = g.hero, n = $('ready'), list = ['dodge', ...new Set(g.rules.map(r => r.a).filter(a => SKILLS[a] && !SKILLS[a].passive && S.knowsSkill(g, a)))].slice(0, 7), key = list.join();
  n.hidden = inTown(); if (n.key === key) return; n.key = key;
  n.innerHTML = list.map(k => { const name = k === 'dodge' ? 'Dodge' : SKILLS[k].name; return `<span class="spell1 niche" data-cast="${k}" ${k === 'dodge' ? 'title="Dodge"' : 'tabindex="0"'} role="img" aria-label="${name}">${art(k)}<b class="cdn"></b></span>`; }).join('');
}
// Lights an icon up for a moment when the hero uses it.
function flash(k) { const n = document.querySelector(`#ready:not([hidden]) [data-cast="${k}"]`); if (n) n.animate?.([{ filter: 'brightness(2.2)', transform: 'translateY(-5px)' }, { filter: 'none', transform: 'none' }], { duration: 420, easing: 'steps(6)' }); }
const button = (k, i, pos = '', cls = '') => `<button class="skill niche ${cls}" data-cast="${k}" style="${pos}" aria-label="${DRINK[k] ? DRINK[k][0] : k === 'dodge' ? 'Dodge' : k === 'attack' ? 'Attack' : k === 'portal' ? 'Portal to town' : SKILLS[k].name}">${DRINK[k] ? `<img src="art/icon-${DRINK[k][1]}.png" width="48" height="48" alt="">` + '<b class="have"></b>' : art(k)}${i ? `<kbd>${i}</kbd>` : ''}<b class="cdn"></b></button>`;
// The skills on the two mouse buttons, or on the two big thumb buttons.
const bound = side => { const k = mine.clicks[side]; return k === 'attack' || own().includes(k) ? k : side === 'l' ? 'attack' : own()[0] || 'attack'; };
const setBind = (side, k) => { const other = side === 'l' ? 'r' : 'l'; if (bound(other) === k) mine.clicks[other] = bound(side); mine.clicks[side] = k; }, skillName = k => k === 'attack' ? 'Plain attack' : SKILLS[k].name;
const again2 = f => { const y = box.querySelector('.in')?.scrollTop || 0; f(); box.querySelector('.in').scrollTop = y; }; // draws a window again without losing the place
const LEFT = () => touch ? 'Big button' : 'Left click', RIGHT = () => touch ? 'Second button' : 'Right click';
// The number keys, or the small thumb buttons. Every skill keeps one place, and a new one takes the first free place.
function keysNow() { const l = (mine.keys ||= []).map(k => own().includes(k) ? k : null).slice(0, 9); for (const k of own()) if (!l.includes(k)) { const i = l.indexOf(null); if (i >= 0) l[i] = k; else if (l.length < 9) l.push(k); } return l; }
function setKey(i, k) { const l = keysNow(); while (l.length <= i) l.push(null); const from = l.indexOf(k); if (from >= 0) l[from] = l[i]; l[i] = k; mine.keys = l; }
const walks = () => mine.clicks.walk !== false;
// Every key can be changed. The arrow keys always walk as well, and Shift always stands still.
const KEYS = { up: ['Walk up', 'KeyW'], left: ['Walk left', 'KeyA'], down: ['Walk down', 'KeyS'], right: ['Walk right', 'KeyD'], dodge: ['Dodge', 'Space'], life: ['Drink a life flask', 'KeyQ'], spirit: ['Drink a spirit flask', 'KeyE'], portal: ['Portal to town', 'KeyT'], aid: ['Flask for your mercenary', 'KeyF'], mode: ['You or your rules fight', 'KeyM'], mute: ['Sound on or off', 'KeyN'], ...Object.fromEntries(Array.from({ length: 9 }, (_, i) => ['s' + (i + 1), [`Skill place ${i + 1}`, 'Digit' + (i + 1)]])) };
const codeOf = a => mine.keymap?.[a] || KEYS[a][1], doesKey = code => Object.keys(KEYS).filter(a => codeOf(a) === code), clash = a => doesKey(codeOf(a)).filter(x => x !== a);
const keyName = code => ({ Space: 'Space', Minus: '-', Equal: '=', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'", Backquote: '`', BracketLeft: '[', BracketRight: ']', Backslash: '\\' })[code] || code.replace(/^(Key|Digit)/, '').replace('Numpad', 'Num ').replace('Arrow', ''), keyFor = a => keyName(codeOf(a));
let asking = null; // the action whose new key is being waited for
function keyRows() {
  const both = Object.keys(KEYS).filter(a => clash(a).length), walk = ['up', 'left', 'down', 'right'].map(keyFor).join(' ');
  return `${both.length ? `<p class="down" role="alert"><strong>${[...new Set(both.map(keyFor))].join(' and ')}</strong> does more than one thing. Change one of the marked keys.</p>` : ''}<p class="soft">Tap a key, then press the one you want. ${walk} and the arrow keys walk.</p>
  <div class="keyset">${Object.entries(KEYS).filter(([a]) => !/^s\d/.test(a) || +a[1] <= Math.max(6, keysNow().filter(Boolean).length)).map(([a, [n]]) => `<div class="${clash(a).length ? 'twice' : ''}"><span>${n}</span><button class="btn" data-do="rebind" data-v="${a}" aria-label="${n}, ${keyFor(a)}. Change">${asking === a ? 'Press a key' : keyFor(a)}</button></div>`).join('')}</div><div class="btns"><button class="btn" data-do="keysback" ${Object.keys(mine.keymap || {}).length ? '' : 'disabled'}>Back to the usual keys</button></div>`;
}
addEventListener('keydown', e => {
  if (!asking) return; e.preventDefault(); e.stopImmediatePropagation(); if (/^(Shift|Control|Alt|Meta|Enter|Tab)/.test(e.code)) return;
  if (e.code !== 'Escape') { mine.keymap = { ...mine.keymap, [asking]: e.code }; if (KEYS[asking][1] === e.code) delete mine.keymap[asking]; store(); } asking = null; again2(bindBox); $('skills').key = '';
}, true);
// ---------- controller ----------
// Reads the controller once a frame. With a menu or window open it moves the focus, otherwise it plays the hero through the same calls as the keyboard.
const pad = createPad({ map: () => mine?.padmap }), PADDED = { l: 'First skill', r: 'Second skill', still: 'Stand still', map: 'Open the map', menu: 'Open or close the menus' };
let viaPad = false, padWas = false, padHeld = null, padWalk = false, padNames = null, askPad = null, spot0 = null; // used last, touched in the frame before, the action of the skill held down, walking by stick, the names of its buttons, the action waiting for a new button, where the focus was
const padOf = a => ({ ...PAD, ...mine.padmap })[a], padName = i => ({ 'Left stick': 'LS', 'Right stick': 'RS' })[padNames?.[i]] || padNames?.[i] || '', padFor = a => padName(padOf(a)), padText = a => PADDED[a] || KEYS[a][0];
const hint = a => viaPad ? padFor(a) : a === 'l' ? 'Left' : a === 'r' ? 'Right' : keyFor(a);
function byPad(on) { if (viaPad === on) return; viaPad = on; root.classList.toggle('pad', on); $('skills').key = ''; if (on) { mouse = null; held = false; g.input.go = null; } else { letPad(); } }
function letPad() { if (padHeld) { padHeld = null; firing = null; } if (padWalk) { padWalk = false; g.input.vx = g.input.vy = 0; } if (stay && viaPad) plant(false); }
function padStep(t) {
  const p = pad.read(t); if (!p) { if (viaPad) byPad(false); return; } if (padNames !== p.names) { padNames = p.names; $('skills').key = ''; }
  if (!p.used && !padWas) return; padWas = p.used; if (p.used) byPad(true);
  if (askPad) { if (p.buttons.length) { const i = p.buttons[0]; mine.padmap = { ...mine.padmap, [askPad]: i }; if (PAD[askPad] === i) delete mine.padmap[askPad]; askPad = null; store(); again2(bindBox); } return; }
  const menu = box.open ? box : tab ? $('sheet') : null; if (menu) { letPad(); return padMenu(p, menu); }
  const hit = a => p.pressed.includes(a); if (hit('menu') && g.puzzle) { letPad(); modes(); return; } if (hit('menu')) { tab = 'hero'; if (g.manual) S.setManual(g, false); letPad(); paint(true); return; }
  if (hit('mode')) { document.querySelector(`[data-mode="${g.manual ? 0 : 1}"]`).click(); return; } if (hit('map') && !$('map').hidden) return mapBox();
  if (!g.manual && !g.town) return; const i = g.input;
  if (p.move) { i.vx = p.move.x; i.vy = p.move.y; padWalk = true; } else if (padWalk) { i.vx = i.vy = 0; padWalk = false; }
  if (hit('s1')) { const who = beside(g); if (who) { i.target = who; i.go = null; return; } } if (g.town) return;
  plant(p.held.includes('still')); for (const a of ['dodge', 'portal', 'life', 'spirit']) if (hit(a)) use(a); if (hit('aid')) i.aid = true;
  if (padHeld && !p.held.includes(padHeld)) { padHeld = null; firing = null; }
  const a = p.pressed.find(x => /^(l|r|s\d)$/.test(x)), k = a && (a === 'l' || a === 'r' ? bound(a) : keysNow()[a[1] - 1]);
  if (k || padHeld) { const to = aimHelp(g, p.aim); i.aim = to.aim; i.target = p.move ? 0 : to.target; } if (k) { use(k); firing = k; padHeld = a; }
}
function padMenu(p, menu) {
  const at = document.activeElement, inside = menu.contains(at) && at !== menu, body = box.open ? box.querySelector('.in') : $('body'), pressed = i => p.buttons.includes(i);
  if (p.scroll && body) body.scrollTop += p.scroll * 16;
  if (pressed(1) || p.pressed.includes('menu')) { if (!box.open) { tab = null; paint(true); } else if (box.dataset.shut) box.close(); return; }
  if (!box.open && (pressed(4) || pressed(5))) { const l = Object.keys(NAV), i = l.indexOf(groupOf(tab && pageId())), to = l[(i + (pressed(5) ? 1 : l.length - 1)) % l.length]; openPage(lastPage[to] && hasPage(lastPage[to]) ? lastPage[to] : Object.keys(MENU[to])[0]); paint(true); moveFocus($('body'), 'down'); return; }
  if (p.dir) {
    const side = { left: -1, right: 1 }[p.dir];
    if (side && inside && at.matches('select')) { const n = at.selectedIndex + side; if (at.options[n]) { at.selectedIndex = n; at.dispatchEvent(new Event('change', { bubbles: true })); } }
    else if (side && inside && at.type === 'range') { side > 0 ? at.stepUp() : at.stepDown(); at.dispatchEvent(new Event('input', { bubbles: true })); at.dispatchEvent(new Event('change', { bubbles: true })); }
    else { if (!inside) refocus(menu); if (inside || !spot0) moveFocus(menu, p.dir); }
  }
  if (pressed(0)) { if (inside) at.click(); else refocus(menu) || moveFocus(menu, 'down'); }
  const now = document.activeElement; if (menu.contains(now) && now !== menu) { const r = now.getBoundingClientRect(); spot0 = [r.x, r.y]; }
}
// A redrawn menu loses its focus. This puts it on whatever is closest to the old place.
function refocus(menu) { if (!spot0) return null; const far = n => { const r = n.getBoundingClientRect(); return Math.abs(r.x - spot0[0]) + Math.abs(r.y - spot0[1]); }, n = [...menu.querySelectorAll('button:not(:disabled),input:not(:disabled),select,summary')].filter(x => x.getClientRects().length).sort((a, b) => far(a) - far(b))[0]; n?.focus({ focusVisible: true, preventScroll: true }); return n; }
addEventListener('keydown', () => byPad(false), true); addEventListener('pointerdown', () => byPad(false), true); addEventListener('pointermove', e => { if (viaPad && Math.abs(e.movementX) + Math.abs(e.movementY) > 3) byPad(false); }, true);
function padRows() {
  if (!padNames) return '<h3>Controller</h3><p class="soft">Connect one and press any button on it.</p>';
  const l = Object.keys(PAD), twice = a => l.some(b => b !== a && padOf(b) === padOf(a)), both = [...new Set(l.filter(twice).map(padFor))];
  return `<h3>Controller</h3>${both.length ? `<p class="down" role="alert"><strong>${both.join(' and ')}</strong> does more than one thing. Change one of the marked buttons.</p>` : ''}<p class="soft">The left stick walks and the right stick aims. Without aiming, skills go to the nearest enemy. ${padFor('s1')} also talks to people and uses gates and waypoints beside you.</p>
  <div class="keyset">${l.map(a => `<div class="${twice(a) ? 'twice' : ''}"><span>${padText(a)}</span><button class="btn" data-do="repad" data-v="${a}" aria-label="${padText(a)}, ${padFor(a)}. Change">${askPad === a ? 'Press a button' : padFor(a)}</button></div>`).join('')}</div><div class="btns"><button class="btn" data-do="padback" ${Object.keys(mine.padmap || {}).length ? '' : 'disabled'}>Back to the usual buttons</button></div>`;
}
let slotAt = 'l';
function bindBox() {
  const keys = keysNow(), last = keys.findLastIndex(Boolean), slot = (id, name, k) => `<button data-do="slot" data-v="${id}" aria-pressed="${slotAt === id}"><span class="niche ${k ? '' : 'empty'} ${slotAt === id ? 'on' : ''}">${k ? art(k) : ''}</span>${name}</button>`, at = slotAt === 'l' ? bound('l') : slotAt === 'r' ? bound('r') : keys[slotAt], where = slotAt === 'l' ? LEFT() : slotAt === 'r' ? RIGHT() : touch ? `Small button ${+slotAt + 1}` : `Key ${keyFor('s' + (+slotAt + 1))}`;
  ask('Controls', `${touch ? '' : `<h3>Walk with</h3><div class="chips">${chip('walkby', 'mouse', walks(), 'Mouse')}${chip('walkby', 'keys', !walks(), ['up', 'left', 'down', 'right'].map(keyFor).join(' '))}</div><p class="soft">${walks() ? 'Click the ground, or hold the button, to walk there. Click an enemy to attack it.' : 'The keys walk. Both mouse buttons only use skills, toward the pointer.'}</p>`}
  <h3>Skills</h3><p class="soft">Tap a place, then the skill you want there.</p><div class="binds slotsof">${slot('l', LEFT(), bound('l'))}${slot('r', RIGHT(), bound('r'))}${Array.from({ length: Math.min(9, Math.max(6, last + 2)) }, (_, i) => slot(String(i), touch ? `Small ${i + 1}` : `Key ${keyFor('s' + (i + 1))}`, keys[i])).join('')}</div>
  <h3>${where}</h3><div class="binds">${[...(+slotAt >= 0 ? [] : ['attack']), ...own()].map(k => `<button data-do="bind" data-v="${slotAt},${k}" aria-pressed="${at === k}"><span class="niche ${at === k ? 'on' : ''}">${art(k)}</span>${skillName(k)}</button>`).join('')}</div>
  <h3>Stand still</h3><p>${touch ? 'Hold the shield button above the stick. Your hero stays in place, and the stick aims your skills.' : 'Hold <kbd>Shift</kbd>. Your hero stays in place and uses skills toward the pointer.'}</p>
  ${touch ? '' : `<h3>Keys</h3>${keyRows()}`}${padRows()}<div class="btns keep"><button class="btn go" data-do="close">Done</button></div>`);
}
// Thumb buttons sit on two arcs around the attack button.
function thumb() {
  const at = (a, r, size) => { a *= Math.PI / 180; return `--r:${Math.round(52 - Math.cos(a) * r - size / 2)}px;--b:${Math.round(64 + Math.sin(a) * r - size * .6)}px`; }, l = bound('l'), r = bound('r'), list = [...keysNow().filter(Boolean), 'attack'].filter(k => k !== l && k !== r).slice(0, 8), spots = [[96, 104], [92, 166], [115, 166], [138, 166], [161, 166], [94, 232], [110, 232], [126, 232]];
  return button(l, '', at(90, 0, 76), 'big') + (r === l ? '' : button(r, '', at(140, 104, 66), 'second')) + button('dodge', '', at(184, 98, 54)) + button('portal', '', '', 'gate') + button('life', '', '', 'sip one') + button('spirit', '', '', 'sip two') + list.map((k, i) => button(k, '', at(...spots[i], 54))).join('');
}
// A bar always has the same size. Strong lines stand at a quarter, half and three quarters, small ticks at a round amount that leaves them room.
const ROUND = [5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000];
function ticks(n, most) { const w = n.clientWidth || 200, step = ROUND.find(s => w * s / most >= 7) || most, v = step + '/' + most; if (n.ticks === v) return; n.ticks = v; n.style.setProperty('--seg', 100 * step / most + '%'); n.title = `Small lines: every ${step}`; }
// Where a rule of the hero looks at this bar. Marks closer than 4% are one mark.
function markers(kind) {
  const out = [], put = (at, text) => { if (at > 0 && at < 100) out.push({ at, text }); };
  if (kind === 'life') { put(g.flaskAt, `Drinks a life flask below ${g.flaskAt}%`); put(g.restAt, `Rests after a fight until ${g.restAt}%`); } if (kind === 'spirit' && vialPlaces()) put(g.vialAt, `Drinks a spirit flask below ${g.vialAt}%`);
  g.rules.forEach((r, i) => { for (const c of [r, ...(r.more || [])]) if ({ life: ['life', 'dry'], spirit: ['spirit'], merc: ['mlife'] }[kind].includes(c.c)) put(c.n, `Rule ${i + 1}, ${act(r.a)}: ${fight(c)}`); });
  out.sort((a, b) => a.at - b.at); const sets = []; for (const m of out) { const l = sets.at(-1); if (l && m.at - l.at < 4) l.text.push(m.text); else sets.push({ at: m.at, text: [m.text] }); } return sets;
}
function marks(n, kind) { let m = n.nextElementSibling; if (!m?.classList.contains('marks')) { m = document.createElement('div'); m.className = 'marks on-' + kind; n.after(m); } html(m, markers(kind).map(x => { const t = esc(x.text.join('. ')); return `<button data-do="mark" data-v="${t}" style="--at:${x.at}%" title="${t}" aria-label="${t}">${x.text.length > 1 ? `<b>${x.text.length}</b>` : ''}</button>`; }).join('')); }
function hud() {
  const h = g.hero, s = S.stats(g), run = g.run, life = $('bars').querySelector('.life'), sp = $('bars').querySelector('.spirit'), xp = $('bars').querySelector('.xp'), put = (n, v) => n.style.setProperty('--w', Math.max(0, Math.min(1, v)).toFixed(3));
  ticks(life, s.maxHp); ticks(sp, s.maxSp); if (g.tick % 10 === 0 || !life.ready) { life.ready = 1; marks(life, 'life'); marks(sp, 'spirit'); } life.classList.toggle('low', h.hp < s.maxHp * .3);
  put(life, h.hp / s.maxHp); set(life.lastChild, `${Math.ceil(Math.max(0, h.hp))} / ${s.maxHp}`); put(sp, h.sp / s.maxSp); set(sp.lastChild, `${Math.floor(h.sp)} / ${s.maxSp}`);
  put(xp, h.xp / S.xpNext(g)); html($('flasks'), flaskRow(h)); $('flasks').classList.toggle('corked', !!g.run?.pact?.ids.includes('dry')); { const l = g.town ? '' : replay.sunk(g); html($('sunk'), l); $('sunk').hidden = !l; }
  $('medal').style.setProperty('--xp', 100 * h.xp / S.xpNext(g) + '%'); { const left = $('xpleft'); if (left) { put(left.previousElementSibling, h.xp / S.xpNext(g)); set(left, xpLeft()); } } merc(); html($('medal'), `${icon(FACE[h.cls])}<b>${h.lvl}</b>${h.attrPts ? '<u></u>' : ''}`);
  const [name, sub] = $('place').firstElementChild.children, cast = h.act?.id === 'portal';
  set(name, g.town ? 'Town' : g.puzzle ? puz.title() : replay.title(g) || trials.title(g) || ZONES[g.zone].name); effects(); root.classList.toggle('puzzling', !!g.puzzle); root.classList.toggle('daily', g.puzzle?.day != null); $('puz').hidden = !g.puzzle; $('modes').classList.toggle('away', !['world', 'together'].includes(modeNow()));
  const z = ZONES[g.zone]; if (g.puzzle) { html(sub, puz.line()); html($('puz'), puz.strip()); } else html(sub, ((g.run?.rift || g.run?.trial) && !g.town ? '' : perilNow()) + charts.now(g) + pacts.now(g) + (cast ? `Opening a portal, ${Math.ceil((h.act.len - h.act.t) / TPS)}` : g.town ? (home ? 'Practice hero' : 'The fight is waiting') : g.called ? S.sealed(g) ? 'To town once this floor is clear' : 'Going to town' : !run ? 'Travelling' : h.dead ? 'Defeated' : `${tag(S.here(g))}${z.boss ? '' : `<span class="far">${run.left} left</span>`}${run.trial ? '' : replay.hunted(g) || (run.rift ? replay.floor(g) : road.gone())}`));
  const b = run?.mons.find(m => m.hp > 0 && m.wake && (Content.MONSTERS[m.kind].ai === 'boss' || m.aura)); $('boss').hidden = !b; if (b) { set($('boss').firstChild, b.name + (b.kind !== 'founder' ? '' : b.phase >= 10 ? ', vulnerable' : '') + (b.kind !== 'stag' ? '' : b.phase >= 10 ? ', antlers broken' : b.act?.k === 'hour' ? ', the hour stands still' : b.horns != null ? `, antlers ${Math.ceil(1000 * Math.max(0, b.horns) / b.max)}%` : '')); html($('boss').querySelector('.traits'), modsOf(b).map(id => { const x = MODS[id] || {}, t = esc(`${x.name || first(id)}. ${x.text || ''}`); return `<button data-do="mark" data-v="${t}" title="${t}">${MOD_ICON[id] ? icon(MOD_ICON[id]) : ''}${x.name || first(id)}</button>`; }).join('')); ails($('boss').querySelector('.ails'), b); put($('boss').querySelector('.bar'), b.hp / b.max); }
  root.classList.toggle('intown', inTown()); root.classList.toggle('manual', g.manual && !inTown()); root.classList.toggle('touch', touch); root.classList.toggle('open', !!tab); root.classList.toggle('wide', WIDE.includes(tab));
  const list = keysNow(), key = [g.manual, touch, list, bound('l'), bound('r'), Next.shoots(g)].join();
  if ($('skills').key !== key) { $('skills').key = key; $('skills').innerHTML = g.manual ? `<span class="pairs">${button(bound('l'), hint('l'))}${button(bound('r'), hint('r'))}<button class="ico" data-do="binds" aria-label="Change the skills on the mouse buttons">${icon('swap')}</button></span>` + list.map((k, i) => k ? button(k, hint('s' + (i + 1))) : '').join('') + button('dodge', hint('dodge')) + button('life', hint('life')) + button('spirit', hint('spirit')) + button('portal', hint('portal')) : ''; $('thumb').innerHTML = g.manual ? thumb() : ''; }
  if (g.manual) $('ready').hidden = true; else readyRow();
  if (g.manual || !inTown()) for (const n of document.querySelectorAll('.skill,.spell1')) { const k = n.dataset.cast, left = waitOf(k), full = left && (k === 'dodge' ? S.dodgeWait(g) : k === 'portal' ? TOWN.retry : S.skillFacts(g, k).cooldown); n.style.setProperty('--cd', full ? Math.min(100, 100 * left / full) + '%' : '0%'); set(n.querySelector(".cdn"), left ? left < 1 ? left.toFixed(1) : Math.ceil(left) : ''); if (DRINK[k]) { const c = k === 'life' ? h.flasks : h.vials || 0; set(n.querySelector('.have'), c); n.hidden = k === 'spirit' && !vialPlaces(); n.classList.toggle('poor', !c); } else n.classList.toggle('poor', !!SKILLS[k] && h.sp < S.cost(g, k)); Next.mark(n, g, k); }
  if (!g.manual && g.tick % 5 === 0) {
    const r = g.rules[h.rule], busy = run?.mons.some(m => m.wake && m.hp > 0);
    html($('running'), g.puzzle?.hold ? doing('rules', 'Ready', 'Set the rules, then start the fight') : cast || h.act?.id === 'portal' ? doing('portal', 'Portal to town', 'Your hero needs supplies') : h.dead ? doing('hurt', 'Defeated', 'Getting back up') : h.rest ? doing('life', 'Resting', `Until life is ${g.restAt}%`) : !busy ? doing('chase', 'Looking for the next pack', 'No rule needed right now') : h.lesson && h.trick ? doing('learn', `Learned from ${beastName(h.lesson)}`, NOTES[h.trick]) : r ? doing(r.a, act(r.a) + (S.BEST[r.a] && (SKILLS[h.act?.id] || h.act?.id === 'basic') ? `: ${act(h.act.id === 'basic' ? 'attack' : h.act.id)}` : ''), `Rule ${h.rule + 1}: ${plain(r)}`) : doing('attack', 'Plain attack', 'No rule fits right now'));
  }
  if (tab === 'rules' && g.tick % 5 === 0) live();
  $('build').hidden = mine.builds.length < 2; party.hud(); tune(); map(); foeCard(); cleared();
}
// Everything timed on the hero, and which enemies show theirs.
// The peril is always on the screen. A change stays marked for a while.
let perilWas = null, perilAt = 0, perilUp = 0;
function perilNow() {
  if (perilWas?.g !== g) { perilWas = { g, n: g.peril }; perilUp = 0; } else if (perilWas.n !== g.peril) { perilUp = Math.sign(g.peril - perilWas.n); perilWas.n = g.peril; perilAt = Date.now(); }
  if (perilUp && Date.now() - perilAt > 12e3) perilUp = 0;
  return `<button class="perilnow ${perilUp > 0 ? 'more' : perilUp < 0 ? 'less' : ''}" data-do="perilsay" title="What the peril changes">Peril ${g.peril}${perilUp ? `<i aria-label="${perilUp > 0 ? 'went up' : 'went down'}">${perilUp > 0 ? '▲' : '▼'}</i>` : ''}</button> `;
}
const tougher = n => { const { life, dmg } = Content.F.perilMight(n), more = x => Math.round(x * 100 - 100); return more(life) || more(dmg) ? `<p>At this peril all enemies also have ${more(life)}% more life and do ${more(dmg)}% more damage than their level says.</p>` : ''; };
function perilSay() {
  const n = g.peril, guest = party.guest(), top = S.perilOpen(g);
  ask(`Peril ${n}`, `<p>${n < FULL ? `Each peril goes on where the one before ended. The steps between zones get smaller, down to 1 level. At Peril ${FULL} all zones are level ${Content.PERIL.cap}.` : `From Peril ${FULL} every zone has the same level, and each peril adds 1 level.`} Stronger monsters hit harder, give more experience and drop higher level items, and ordinary ones drop items more often.</p>${tougher(n)}${n > 1 ? `<p>This peril takes ${tidy(Content.F.perilRes(n).el)} points from your fire, cold, storm and blight resistance, and ${tidy(Content.F.perilRes(n).phys)} from physical. Your mercenary loses the same. Resistance over the cap makes up for it.</p>` : ''}
  <ul class="counted">${ZONES.map((z, i) => `<li><b>${z.name}</b><span>${tag(zoneLvl(i))}</span></li>`).join('')}</ul><p class="soft">${guest ? 'The host of the room chooses the peril.' : `Your route rules change it by themselves. Beat ${lastBoss} at Peril ${top} to open the next one.`}</p><div class="btns"><button class="btn go" data-do="toperil">See it on the Route page</button><button class="btn" data-do="close">Close</button></div>`, { stop: false });
}
// A newer version is online: said once, with a button. Nothing loads until the player taps it.
const newer = fresher(v => { if (v) freshBar(); });
function freshBar(busy1) {
  let n = $('newer'); if (!n) { n = document.createElement('div'); n.id = 'newer'; n.setAttribute('role', 'status'); document.body.append(n); }
  n.innerHTML = busy1 === 'no' ? '<p><strong>That did not work</strong><span>Check your connection and try again. Your hero is saved.</span></p><button class="btn go" data-do="freshen">Try again</button><button class="btn" data-do="freshlater">Later</button>' : busy1 ? '<p><strong>Getting the new version</strong><span>Your hero is saved.</span></p>' : `<p><strong>A new version is ready</strong><span>${party.room ? party.guest() ? 'Reloading leaves the room.' : 'Reloading closes your room.' : 'Your hero is saved first.'}</span></p><button class="btn go" data-do="freshen">Reload</button><button class="btn" data-do="freshlater">Later</button>`;
}
let aimAtId = 0; const aimed = () => { aimAtId = (g.manual && g.input.target) || g.hero.act?.tgt || aimAtId; return g.run?.mons.find(m => m.id === aimAtId && m.hp > 0) || null; };
function effects() { freshTip(); const seat = innerWidth < 760 ? $('deck') : $('bars'), bar = $('ails'); if (bar.parentNode !== seat) seat === $('deck') ? seat.prepend(bar) : seat.append(bar); // a phone has room for it only above the skills
  ails($('ails'), g.town ? null : g.hero, innerWidth < 760 ? 7 : 9); Fx.setMarks({ game: g, mode: mine.marks || 'main', target: aimed() }); if (box.open && box.dataset.kind === 'effects') html(box.querySelector('.in'), effectList()); }
function effectList() {
  const l = g.town ? [] : Fx.effectsOf(g, g.hero), part = (n, x) => x.length ? `<h3>${n}</h3>${x.map(e => { const t = Fx.textOf(g, e); return `<div class="art">${Fx.clockOf(e, icon)}<div><strong>${t.name}</strong>${e.n > 1 ? ` ×${e.n}` : ''}<p class="soft">${[t.text, Fx.sourceOf(e)].filter(Boolean).join('<br>')}</p></div></div>`; }).join('')}` : '';
  return l.length ? part('Helping you', l.filter(e => e.good && !Fx.resting(e))) + part('Harming you', l.filter(e => !e.good && !Fx.resting(e))) + part('Recharging', l.filter(Fx.resting)) : '<p class="soft">Nothing is active on your hero right now.</p>';
}
// Flasks: life on the left, spirit on the right. The next one fills up from the bottom.
const vialPlaces = () => g.vials || 0;
const lit = { life: null, spirit: null, at: { life: 0, spirit: 0 } }; // how many there were, and when the last one became ready
function flaskRow(h) {
  const now = performance.now(), row = (kind, name, have, places) => {
    if (lit[kind] != null && have > lit[kind]) lit.at[kind] = now; lit[kind] = have; if (!places) return ''; const f = Math.round(100 * (h.refill?.[kind] || 0)), flash = now - lit.at[kind] < 900;
    return `<span class="fl ${kind}">${Array.from({ length: places }, (_, i) => `<i class="${i < have ? 'full' : i === have ? 'next' : ''} ${flash && i === have - 1 ? 'ready' : ''}" ${i === have ? `style="--f:${f}%"` : ''}>${icon(name)}${i === have ? icon(name) : ''}</i>`).join('')}${have < places ? `<b>${f}%</b>` : ''}</span>`;
  }, v = vialPlaces();
  return row('life', 'at-flask', h.flasks, S.places(g)) + row('spirit', 'at-vial', h.vials || 0, v) + `<span class="hide">${counted(h.flasks, 'life flask')}${v ? `, ${counted(h.vials || 0, 'spirit flask')}` : ''}</span>`;
}
function flaskBox() {
  const h = g.hero, most = S.beltSize(g), v = vialPlaces(), pc = k => `${Math.round(100 * (h.refill?.[k] || 0))}%`, line = (k, n, have, places) => `<div class="row"><div><strong>${n}</strong><br><span class="soft">${!places ? 'No places for these' : have >= places ? 'All full' : `${have} of ${places}, the next is ${pc(k)} full`}</span></div></div>`;
  ask('Flasks', `<p>Your hero carries ${most} flasks. Choose how many hold life and how many hold spirit.</p><div class="split" role="group" aria-label="Spirit flasks">${Array.from({ length: most + 1 }, (_, n) => `<button data-do="vials" data-v="${n}" aria-pressed="${v === n}" ${S.canChange(g) || v === n ? '' : 'disabled'} aria-label="${most - n} life, ${n} spirit"><b class="lf">${most - n}</b><b class="sf">${n}</b></button>`).join('')}</div>
  <p class="soft small splitkey"><b class="lf">Life</b> on top, <b class="sf">spirit</b> below${S.canChange(g) ? '' : '. The split changes in town'}</p>${line('life', 'Life flasks', h.flasks, most - v)}${line('spirit', 'Spirit flasks', h.vials || 0, v)}<p class="soft">Flasks refill slowly by themselves, and faster with every enemy you kill. Champions and unique enemies give a whole one. Your hero drinks them by itself, at the levels set on the Rules page.${touch ? '' : ` When you fight, <kbd>${hint('life')}</kbd> drinks life and <kbd>${hint('spirit')}</kbd> drinks spirit.`}</p><div class="btns keep"><button class="btn go" data-do="close">Done</button></div>`, { stop: false });
}
function merc() {
  const m = g.merc, al = g.run?.ally, box = $('merc'); box.hidden = !m; if (!m) return; const [name] = MERC_TEXT[m.id], short = name.replace('Old ', '').split(' ')[0];
  if (box.was !== m.id) { box.was = m.id; box.innerHTML = `<button class="niche" data-do="mercsheet" aria-label="Open ${name}">${icon(G.COMPANY[m.id].icon)}</button><div><b></b><div class="bar life"><i></i></div><span class="ails"></span></div><button class="mini-a" data-do="aid" aria-label="Give ${name} a flask">${icon('flasks')}</button>`; }
  const [, b, f] = box.children; const lb = b.querySelector('.bar'); ticks(lb, al ? al.max : S.mercStats(g).max); marks(lb, 'merc'); const life = m.down ? 0 : al ? al.hp / al.max : 1; lb.style.setProperty('--w', life.toFixed(3)); if (!m.down) ails(b.querySelector('.ails'), al, 4); else b.querySelector('.ails').sign = null; set(b.firstChild, m.down ? `${short} has fallen` : short); box.classList.toggle('fell', !!m.down); if (m.down) html(b.querySelector('.ails'), `<small>${inTown() ? 'Revive' : { calm: 'After this fight', now: 'Going to town', custom: 'By your rule', visit: 'Next town visit', never: 'Revive in town' }[revival()]}, ${S.revivePrice(g)} gold</small>`); box.classList.toggle('low', life < .35); f.disabled = m.down || !al || !g.hero.flasks || life > .98 || al.heal > 0;
}
const tag = lvl => { const t = G.threat(lvl, g.hero.lvl); return `<span class="lvl" style="color:${t.col}" title="${t.t}">${t.up ? `<i class="${t.up < 0 ? 'dn' : ''}">${'<b></b>'.repeat(Math.abs(t.up))}</i>` : ''}Level ${lvl}</span>`; };
const doing = (i, a, b) => `<span class="niche">${icon(i)}</span><span><strong style="color:var(--bone)">${a}</strong><span>${b}</span></span>`;

// ---------- menus ----------
const WIDE = ['gear', 'talents', 'bag', 'town', 'mate'], TITLES = { party: 'Play together', chat: 'Chat', mate: 'Teammate' }, NAV = { hero: 'Hero', gear: 'Gear', merc: 'Merc', rules: 'Rules', world: 'Route', town: 'Town', book: 'Compendium' };
// The menus: seven groups, each with its pages in a row on top. A group opens on the page used last.
const replay = replayScreens({ portrait: k => portrait(k, true), get g() { return g; }, icon: k => icon(k), chip: (...a) => chip(...a), toast: (...a) => toast(...a), ask: (...a) => ask(...a), tag: n => tag(n), clock: s => clock(s), nicheOf: (...a) => nicheOf(...a), esc: t => esc(t), face: k => FACE[k], close: () => box.close(), swap: k => { const first = opening && g.hero.cls; quit(); swapHero(k); if (first) delete rest[first]; tab = null; store(); },
  reveal: it => { Sound.play({ k: 'reveal', rar: it.rar }); upgrade(); }, openItem: v => { openPage('bag'); item = v; }, farm: (z, p) => { S.leaveRift(g); road.farm([z], p); road.go(); } });
const road = roadPage({ get g() { return g; }, get open() { return open; }, set open(v) { open = v; }, get undos() { return undo.length; }, bin: i => binOf(i), icon: k => icon(k), chip: (...a) => chip(...a), tag: n => tag(n), esc: t => esc(t), toast: (...a) => toast(...a), clock: s => clock(s), theme: z => THEME[z.theme], levelsAt: p => levelsAt(p), perilFacts: () => perilFacts(), goal: z => GOALS ? `<button class="goal" data-do="zonegoal" data-v="${z}">${icon(goalOf(z).way === 'full' ? 'attack' : 'move')}<span>${goalSay(z)}</span><i>Change</i></button>` : '', bar: () => setBar('route'), careful: () => replay.careful(), detour: () => mini('detour', 'Paces to walk for a chest or shrine', g.detour, g.detour || 'None'),
  guest: () => party.guest(), seen: () => tab === 'world' && leg === 'world', inRoom: () => !!party.room, routes1: () => party.routes(), onStop: z => party.onStop(z), picks: () => mine.picks, levels: () => party.levels, routes: () => shelf('route').all, routeAt: () => shelf('route').at, use: id => { const was = open; useSet('route', id); open = tab === 'world' ? -1 : was; }, change: (fn, quiet) => change(fn, quiet, 'route'), mark: () => mark('route'), see: i => { paint(true); document.querySelector(`[data-rule="${i}"]`)?.scrollIntoView({ block: 'start' }); } });
const pacts = pactScreens({ get g() { return g; }, icon: k => icon(k), toast: (...a) => toast(...a), tag: n => tag(n), again: () => S.travel(g, g.zone) });
const points = pointScreens({ get g() { return g; }, get mine() { return mine; }, get skill() { return skill; }, icon: k => icon(k), chip: (...a) => chip(...a), art: k => art(k), nodeFacts: k => nodeFacts(k), aimFacts: k => aimFacts(k), toast: (...a) => toast(...a), nums: v => nums(v), grow: () => grow(), fight: () => planFight(), growAttrs: () => growAttrs(), unpick: () => { skill = null; } });
const { attrBox, growBox, pointBox, skillTree, strip, ropes, attrName } = points;
const charts = chartScreens({ get g() { return g; }, icon: k => icon(k), chip: (...a) => chip(...a), toast: (...a) => toast(...a), tag: n => tag(n), theme: z => THEME[ZONES[z].theme], shut: () => { tab = null; } });
const odd1 = oddScreens({ get g() { return g; }, icon: k => icon(k), esc: t => esc(t), chip: (...a) => chip(...a), toast: (...a) => toast(...a), nicheOf: (...a) => nicheOf(...a), traits: (...a) => traits(...a), clock: s => clock(s), room: () => S.bagSize(g), ask: (...a) => ask(...a), close: () => { if (box.open) box.close(); }, boxed: q => box.open && !!box.querySelector(q), busy: () => box.open || busy, bought: () => { Sound.play({ k: 'buy' }); if (wears()) upgrade(true); store(); } });
const lent = { niche: (...a) => nicheOf(...a), piece: it => pieceOf(it), real: () => home || g, name: () => name1(), store: () => store(), hands: () => help(), get g() { return g; }, version: VERSION, icon: k => icon(k), face: k => FACE[k], esc: t => esc(t), toast: (...a) => toast(...a), ask: (...a) => ask(...a), under: t => box.querySelector('.in').insertAdjacentHTML('beforeend', t), close: () => { if (box.open) box.close(); }, busy: () => box.open, room: () => party.room, repaint: () => { if (leg === 'puzzles') paint(true); }, show: id => { if (id) openPage(id); else tab = null; paint(true); },
  // The hero steps aside as for practice, and practice ends here.
  enter(n, plan) { store(); if (!home) home = g; g = n; settle(); this.use(plan); undo = []; },
  swap(n) { n.ui = g.ui; g = n; $('bars').querySelector('.life').ready = 0; }, attacks: () => ({ hits: [...hits()], keep: [...keeps()] }),
  use(plan) { if (plan.hits) build().hits = [...plan.hits]; if (plan.keep) build().keep = [...plan.keep]; undo.push(['rules', JSON.stringify(g.rules)]); g.rules = plan.rules; for (const k of ['flaskAt', 'vialAt', 'restAt']) g[k] = plan[k]; open = -1; if (!plan.hits) { build().hits = [null, null, null]; fillHits(); } },
  leave(sec, page = 'puzzles') { g = home; home = null; settle(); openPage(page); catchUp(sec); store(); } }, puz = pair(puzzleScreens(lent), dailyScreens(lent), () => g.puzzle?.day != null);
function lentBook(k, cls, fn) { const was = book; book = k; lending = true; if (cls !== g.hero.cls) G.forHero(cls); try { return fn(); } finally { book = was; lending = false; if (cls !== g.hero.cls) G.forHero(g.hero.cls); } }
const shared = shareScreens({ get g() { return g; }, get mine() { return mine; }, icon: k => icon(k), face: k => FACE[k], esc: t => esc(t), toast: (...a) => toast(...a), ask: (...a) => ask(...a), close: () => { if (box.open) box.close(); }, room: () => party.room, title: r => title(r), saying: r => saying(r), goalSay: o => wishSay(o), get most() { return MOST; }, now: () => ({ name: build().name, hits: [...hits()], keep: [...keeps()] }), builds: () => mine.builds, full: k => shelf(k).all.length >= MOST, done: () => { store(); paint(true); },
  scroll: v => { if (v == null) return box.open ? scrolled().scrollTop : 0; scrolled().scrollTop = v; },
  // The words of a rule depend on the page it stands on, and on the class. Both are lent for a moment.
  asBook: (...a) => lentBook(...a),
  add(b) { const id = newId(), n = { id, name: b.name, hits: b.hits || [...hits()], keep: b.keep || [...keeps()], pick: { ...build().pick } }; for (const [k, d] of Object.entries(b.sets)) { const at = newId(); shelf(k).all.push({ id: at, name: b.name, d: k === 'route' ? { ...holds(k), ...storedRoad({ ...holds(k), ...d }) } : d }); n.pick[k] = at; }
    if (b.points) { if (!mine.ownPoints) { mine.ownPoints = true; for (const o of mine.builds) o.points = S.pointsNow(g); } n.points = b.points; } mine.builds.push(n); useBuild(id, true); fillHits(); },
  enter(n, b) { store(); home = g; g = n; g.ui = fresh(G.MAIN[b.cls]); g.ui.bag = freshBag(false); if (b.loot.length) g.ui.loot = structuredClone(b.loot); if (b.equip.length) g.ui.equip = structuredClone(b.equip); settle(); build().hits = [...b.hits]; build().keep = [...b.keep]; fillHits(); follow(); tab = null; },
  leave(sec) { g = home; home = null; settle(); tab = 'rules'; book = 'builds'; catchUp(sec); store(); paint(true); } });
// One ruleset by itself, as a code or to a teammate.
const handed = rulesetScreens({ get g() { return g; }, get most() { return MOST; }, icon: k => icon(k), face: k => FACE[k], esc: t => esc(t), toast: (...a) => toast(...a), ask: (...a) => ask(...a), close: () => { if (box.open) box.close(); }, title: r => title(r), saying: r => saying(r), said: r => road.said(r), goalSay: o => wishSay(o), waits: r => shared.waits(r), asBook: (...a) => lentBook(...a), hits: () => { fillHits(); return [...hits()]; }, skill: () => { takeAim(); return bySkill; }, skillName: () => bySkill === 'basic' ? 'your plain attack' : DEALS()[bySkill],
  now: k => ({ name: inUse(k).name, d: holds(k) }), full: k => shelf(k).all.length >= MOST, away: () => !!home, mates: () => party.room?.state === 'open' && link.sendSet ? party.room.people : [], send: (who, text) => link.sendSet(who, text), done: () => paint(true), open: k => { openPage(k === 'route' ? 'world' : k); paint(true); },
  add(k, name, d, use) { const s = shelf(k), names = s.all.map(x => x.name), id = newId(); let own = name; for (let i = 2; names.includes(own); i++) own = `${name} ${i}`; s.all.push({ id, name: own, d: k === 'route' ? storedRoad(d) : d }); if (use) useSet(k, id); store(); return own; } });
// The tutorial for new heroes. It opens pages and points at their switches; only "Set it up for me" changes anything.
const tutor = tutorScreens({ get g() { return g; }, get mine() { return mine; }, icon: k => icon(k), away: () => !!(home || g.puzzle || g.hero.dead), room: () => !!party.room, guest: () => !!party.guest(), boxed: () => box.open, page: () => tab && pageId(), zone: z => ZONES[z].name, goal: () => FOR[mine.auto.best.how] || goalName(mine.auto.best.how).toLowerCase(),
  known: () => Object.keys(g.hero.skills).filter(k => g.hero.skills[k]).map(k => SKILLS[k].name), ahead: () => P.ahead(g, mine.grow, 8).filter(p => p.lvl === g.hero.lvl).length, open: k => { openPage(k); trail = []; paint(true); }, shut: () => { tab = null; trail = []; }, close: () => { if (box.open) box.close(); },
  setUp() { if (mine.grow.how === 'me') DO.growhow('even'); grow(true); if (mine.attrs.how === 'me') DO.attrhow('even'); growAttrs(true); const a = mine.auto.best ||= { how: bagRules().main, no: [] }; a.on = true; a.no = []; a.how = bagRules().main; upgrade(true); wears(); } });
// Ask an AI. put() adds a ruleset beside the present one and switches to it, and gives back the one that was in use.
const advisor = adviceScreens({ get g() { return g; }, get mine() { return mine; }, version: VERSION, icon: k => icon(k), esc: t => esc(t), toast: (...a) => toast(...a), ask: (...a) => ask(...a), close: () => { if (box.open) box.close(); }, title: r => title(r), saying: r => first(saying(r)), hits: () => { fillHits(); return [...hits()]; }, full: k => shelf(k).all.length >= MOST, get most() { return MOST; }, name: k => esc(inUse(k).name), done: () => { store(); paint(true); }, open: () => { openPage('advice'); paint(true); },
  asBook(k, fn) { const was = book; book = k; try { return fn(); } finally { book = was; } },
  put(k, d) { const id = newId(), s = shelf(k), was = s.at, names = s.all.map(x => x.name); let name = 'AI advice'; for (let i = 2; names.includes(name); i++) name = `AI advice ${i}`; s.all.push({ id, name, d: k === 'route' ? { ...holds(k), ...d } : d }); useSet(k, id); return { id, was }; }, route: r => road.said(r), routes: () => shelf('route').all.map(x => x.id),
  back(k, { id, was }) { if (shelf(k).at !== id || !byId(shelf(k).all, was)) return false; useSet(k, was); return true; }, using: (k, { id, was }) => shelf(k).at === id && !!byId(shelf(k).all, was) });
// The heroes that wait beside the one in play, as [{ cls, lvl }]. Reading a packed hero takes a moment, so each is read once.
const seenRest = new Map(), waiters = () => { const h = (home || g).hard ? 'hard:' : ''; return Object.keys(HERO_TEXT).filter(k => typeof rest[h + k] === 'string' && k !== (home || g).hero.cls).map(k => { const t = rest[h + k]; if (seenRest.get(k)?.t !== t) seenRest.set(k, { t, lvl: JSON.parse(t).hero.lvl }); return { cls: k, lvl: seenRest.get(k).lvl }; }); };
const homely = villageScreens({ get g() { return g; }, icon: k => icon(k), chip: (...a) => chip(...a), toast: (...a) => toast(...a), esc: t => esc(t), nicheOf: (...a) => nicheOf(...a), get worse() { return WORSE; }, inTown: () => inTown(), gate: () => townGate(), worn: it => Object.values(g.hero.gear).includes(it), sound: k => Sound.play({ k }), fresh: () => { judged.own.sig = ''; }, get real() { return home || g; }, waiting: () => waiters(), face: k => FACE[k], done: () => store() });
const forge = forgeScreens({ get g() { return g; }, icon: k => icon(k), esc: t => esc(t), chip: (...a) => chip(...a), ask: (...a) => ask(...a), close: () => box.close(), toast: (...a) => toast(...a), nicheOf: (...a) => nicheOf(...a), pic: it => pic(it), worn: it => Object.values(g.hero.gear).includes(it), saved: it => !!spoken(it), gate: () => townGate(), sound: k => Sound.play({ k }), fresh: () => { judged.own.sig = ''; }, done: () => store(), top: () => { paint(true); $('body')?.querySelector('.corhere')?.scrollIntoView({ block: 'start' }); } });
const altar = altarScreens({ get g() { return g; }, icon: k => icon(k), esc: t => esc(t), ask: (...a) => ask(...a), close: () => box.close(), toast: (...a) => toast(...a), nicheOf: (...a) => nicheOf(...a), traits: (...a) => traits(...a), gems: it => gems.row(it), worn: it => Object.values(g.hero.gear).includes(it), saved: it => !!spoken(it), gate: () => townGate(), sound: (k, rar) => Sound.play({ k, rar }), fresh: () => { judged.own.sig = ''; }, done: () => store(), top: () => { paint(true); $('body')?.querySelector('.corhere')?.scrollIntoView({ block: 'start' }); } });
const trials = trialScreens({ get g() { return g; }, icon: k => icon(k), toast: (...a) => toast(...a), ask: (...a) => ask(...a), clock: s => clock(s), begun: () => { tab = null; } });
const kinfolk = familyScreens({ get g() { return g; }, get real() { return home || g; }, icon: k => icon(k), chip: (...a) => chip(...a), toast: (...a) => toast(...a), ask: (...a) => ask(...a), esc: t => esc(t), nicheOf: (...a) => nicheOf(...a), traits: it => traits(it), face: k => FACE[k], waiting: () => waiters(), gate: () => townGate(), room: () => !!party?.room, text: () => backupText(), backup: () => saveFile(), retire: o => retire(o), restore: t => restore(t), kept: k => Handover.keptFor(home || g, k), close: () => box.close(), reveal: it => { Sound.play({ k: 'reveal', rar: it.rar }); upgrade(); }, openItem: v => { openPage(g.bag.some(i => i.id === v) ? 'bag' : 'gear'); item = v; } });
const MENU = { hero: { hero: 'Stats', talents: 'Talents', trials: 'Trials', renown: 'Renown', family: 'Family', progress: 'Progress' }, gear: { gear: 'Worn', bag: 'Bag', gems: 'Gems', sets: 'Sets' }, merc: { merc: 'Stats', mercgear: 'Gear', mercarts: 'Skills', revive: 'Revive', hire: 'Hire' }, rules: { rules: 'Fight', loot: 'Loot', equip: 'Equip', builds: 'Builds', auto: 'Auto', advice: 'Ask an AI' }, world: { world: 'Route', zones: 'Zones', report: 'Last visit', rift: 'Rift', jobs: 'Bounties', pacts: 'Pacts', nemesis: 'Nemesis', odd: 'Surprises', maps: 'Maps', puzzles: 'Puzzles', daily: 'Daily', training: 'Roll training' }, town: { merchant: 'Shop', gamble: 'Gamble', sockets: 'Sockets', stash: 'Stash', lost: 'Lost loot', village: 'Village', altar: 'Altar', forge: 'Forge' }, book: { book: 'Compendium' } };
// Pages that open from another place: the Modes window, or as a part of a page of their group.
const AWAY = ['trials', 'rift', 'maps', 'puzzles', 'daily'], FAMILY = { report: ['Last visit', 'report', 'training'], pacts: ['Dangers', 'pacts', 'nemesis', 'odd'], merchant: ['Shop', 'merchant', 'gamble', 'lost'] }, PARTNAME = { merchant: 'Buy and sell' }, headOf = id => Object.keys(FAMILY).find(k => FAMILY[k].includes(id)) || id;
const HEADS = { hero: 'Hero', talents: 'Talents', trials: 'Trials', family: 'Hero family', progress: 'Progress', merc: 'Mercenary', mercgear: 'Mercenary gear', mercarts: 'Mercenary skills', revive: 'Revival', hire: 'Hire', gear: 'Gear', bag: 'Bag', gems: 'Gems and runes', sets: 'Gear sets', rules: 'Fight rules', loot: 'Loot filter', equip: 'Equip filter', builds: 'Builds', auto: 'Automatic', advice: 'Ask an AI', world: 'Route', zones: 'Zones', report: 'Last visit', rift: 'The Rift', jobs: 'Bounties', pacts: 'Peril pacts', maps: 'Zone maps', nemesis: 'Nemesis', odd: 'Rare surprises', puzzles: 'Puzzles', daily: 'Daily dungeon', training: 'Roll training', village: 'The village', altar: 'The Broken Altar', forge: 'The forge', book: 'Compendium' };
let leg = 'world', band = 'merc', lastPage = {}, trail = []; // the open page of the Route and the Mercenary group, the last page of each group, and the way back
const groupOf = id => Object.keys(MENU).find(k => id in MENU[k]);
const pageId = () => tab === 'merc' ? band : tab === 'bag' ? (gems.shown ? 'gems' : 'bag') : tab === 'rules' ? book : tab === 'world' ? leg : tab === 'town' ? shop : tab;
const hasPage = id => g?.puzzle?.day != null ? !puz.daily.live && ['rules', 'talents', 'daily'].includes(id) : id === 'daily' ? puz.daily.on : g?.puzzle ? id === 'rules' || id === 'puzzles' : id === 'puzzles' ? puz.on : !odd1.has(id) || !replay.has(id) || !pacts.has(id) || !trials.has(id) || !charts.has(id) || !altar.has(id) || !forge.has(id) ? false : id === 'advice' ? ADVICE.on && !home : id === 'village' ? S.villageOn() : id === 'renown' ? renownOpen(g) : id === 'progress' ? PROGRESS.on : id === 'family' ? kinfolk.open() : id === 'revive' ? !!S.setRevival : id === 'gamble' ? GAMBLES : id === 'gems' || id === 'sockets' ? !!S.STONES && (id === 'gems' || gems.trades) : id !== 'book' || !!LORE;
function openPage(id) {
  open = -1; item = 0; const k = groupOf(id); tab = k || id;
  if (id === 'talents' || id === 'trials' || id === 'renown' || id === 'family' || id === 'progress') tab = id; else if (k === 'merc') band = id; else if (id === 'bag' || id === 'gems') { tab = 'bag'; gems.DO.pouch(id === 'gems' ? '1' : ''); } else if (id === 'sets') { tab = 'rules'; book = 'sets'; }
  else if (k === 'rules') book = id; else if (k === 'world') leg = id; else if (k === 'town') shop = id; if (g.manual) S.setManual(g, false);
}
// Where the player is, so that Back can return there: the page, what is open on it, and how far it was scrolled.
const spotNow = () => { const id = pageId(), undo = [open, item, skill, place, loreOpen], y = $('body')?.scrollTop || 0, b = book1.mark(); return { id, y, name: HEADS[id] || MENU[groupOf(id)]?.[id] || TITLES[id], go: () => { openPage(id); [open, item, skill, place, loreOpen] = undo; b(); paint(true); $('body').scrollTop = y; } }; };
const pct = (a, b) => b ? Math.round(100 * (a / b - 1)) : 0;
function compare(it, slot = S.bestSlot(g, it)) { const gear = { ...g.hero.gear, [slot]: it }; if (S.twoHanded(it)) delete gear.offhand; const a = S.power(g), b = S.power(g, gear), da = G.measure(g, g.hero.gear, 'dps', bySkill), db = G.measure(g, gear, 'dps', bySkill); return { slot, d: da > .01 ? pct(db, da) : Content.RANGED && db > .01 ? 100 : 0, more: db - da, t: pct(b.tough, a.tough), v: pct(S.derive(g, gear).speed, S.stats(g).speed) }; }
const better = (it, k = 'own') => !it.hid && !Object.values(g.hero.gear).includes(it) && !!whoOf(it, k)?.includes(bagRules().main); // the best you own for your current goal, and not worn yet
const helpful = it => !it.hid && G.about(g, it).better(); // for a teammate's things, which are not yours to compare with everything
const typeOf = it => it.slot === 'weapon' ? BASES.weapon[it.b][5] : Content.offhandKind(it);
// Painted icons are 48 pixels wide and only shown at that size. Smaller places use the plain icons.
const PIC = { blade: 'sword', pole: 'spear', wand: 'staff', offhand: 'shield', body: 'coat', hands: 'gloves', feet: 'boots' };
const pic = it => `<img class="pic" src="${picUrl('icon-' + (PIC[typeOf(it)] || typeOf(it)) + (it.slot === 'weapon' && BASES.weapon[it.b][7] ? '-' + BASES.weapon[it.b][7] : ''))}" width="48" height="48" alt="">${scar(it)}${glint(it)}`;
// How strong an item can be is its level. The roll says how close its traits came to the best that level allows.
const rollSay = (it, hint = '') => `Lv ${it.il}${it.rar ? `, roll ${it.gr}%` : ''}${hint}`;
// The two corner labels. Common items have no rolls, and an unrevealed one doesn't tell its roll.
const LABELED = /data-item|"(tostash|stashed|matepick|toworn|mercgear|dysee)"/, corners = it => { const r = it.hid || !it.rar ? '' : `r${it.gr}%`; return `<span class="ilv${`i${it.il}${r}`.length > 7 ? ' tight' : ''}"><b>i${it.il}</b>${r ? `<b>${r}</b>` : ''}</span>`; };
const cornersSay = it => `, item level ${it.il}${it.hid || !it.rar ? '' : `, roll ${it.gr}%`}`;
const nicheOf = (it, attrs, on, mark = '') => `<button class="niche r${it.word ? 'w' : it.rar} ${it.rar === 0 && it.holes ? 'sock' : ''} ${on ? 'on' : ''}" ${attrs} aria-label="${it.hid ? Content.unnamed(it) : it.name}${LABELED.test(attrs) ? cornersSay(it) : ''}${glintSays(it)}">${it.hid ? '<span class="mark">?</span>' + glint(it) + crest(it) : pic(it)}<span class="pips">${'<i></i>'.repeat(it.rar + 1)}</span>${LABELED.test(attrs) ? corners(it) : ''}${mark}${attrs.includes('data-item') ? party.marks(it) : ''}${gems.marks(it)}${it.rar === 3 && !it.hid && attrs.includes('data-item') && twins(it).length ? '<span class="twin">' + (/ware/.test(attrs) ? 'Owned' : 'Copy') + '</span>' : ''}</button>`;
// What this kind of weapon gives by itself, before any trait it rolled.
const lampSay = it => { const n = Content.lampBase(it), sp = Math.round(n * (1 + (it.hid ? 0 : S.given(it).spow || 0) / 100)); return `${sp} spell power${sp > n ? ` <small class="rng">(${n} base)</small>` : ''}, added to that of your weapon`; };
const inborn = it => { const b = Content.baseOf(it), n = Content.spellBase(it), sp = Math.round(n * (1 + (it.hid ? 0 : S.given(it).spow || 0) / 100)), l = Object.entries({ ...Content.WEAPONS?.[b[5]] }).filter(([k, v]) => v && STATS[k]).map(([k, v]) => STATS[k](v)); return `<br>${sp} spell power${sp > n ? ` <small class="rng">(${n} base)</small>` : ''}${l.length ? `<br>Built in: ${l.join(', ')}` : ''}`; };
// Every weapon class has its own speed and reach. The rules tell them once they have them.
const armsOf = it => it?.slot === 'weapon' && !it.hid && S.weaponFacts?.(it) || null, sized = v => v === 100 ? 'usual size' : `${Math.abs(v - 100)}% ${v > 100 ? 'larger' : 'smaller'}`;
const BOLT_SAY = { fire: 'fireballs', cold: 'ice splinters', storm: 'lightning bolts', blight: 'clots of blight' };
const armsLine = f => `<strong>${f.cls}</strong>, ${fmt(f.aps)} attacks a second${f.bolt ? `, fires ${BOLT_SAY[f.bolt]} up to ${fmt(f.reach)} paces for ${Math.round(BOLT * 100)}% of spell power and no spirit` : f.reach ? `, reaches ${fmt(f.reach)} paces` : ''}${f.area ? f.area === 100 ? '' : `, hits ${sized(f.area)}` : ''}`;
const areaSay = a => a ? `${fmt(a.far)} paces${a.round ? ', all around' : a.wide ? `, ${a.wide}° wide` : ''}` : '';
// The worn weapon and the picked one: class, speed and reach, and what that does to the main skill.
// How well a weapon uses each attribute, as a letter. A tap tells what the letter gives this hero.
const gradesOf = (it, tap = true) => { const l = it?.slot === 'weapon' && !it.hid && S.scaling?.(g, it) || []; return l.length ? `<div class="grades">${l.map(x => { const t = `<span>${ATTRS[x.attr][0]}</span><b class="gr${x.grade}">${x.grade}</b>`; return tap ? `<button data-do="grades" data-v="${it.id}" aria-label="${ATTRS[x.attr][0]} ${x.grade}. What it gives">${t}</button>` : `<span class="gr0">${t}</span>`; }).join('')}</div>` : ''; };
function gradeBox(id) {
  const it = [...pool(), ...(g.shop?.items || []), ...Object.values(g.mercs[g.merc?.id]?.gear || {})].find(i => i?.id === id); if (!it) return; const plus = v => `${v > 0 ? '+' : ''}${tidy(v)}`;
  ask(`How ${it.name} scales`, `<p class="soft">A higher attribute makes this weapon better. S gives the most for each point, then A, B, C, D and E.</p>${S.scaling(g, it).map(x => `<div class="grades big"><span class="gr0"><span>${ATTRS[x.attr][0]} ${S.stats(g).attr[x.attr]}</span><b class="gr${x.grade}">${x.grade}</b></span></div><ul class="chg gains"><li><span>${plus(x.dmg)}% damage</span></li><li><span>${plus(x.crit)}% critical chance</span></li></ul>`).join('')}<p class="soft small">This is what your points give with this weapon right now.</p>`);
}
// A staff's own bonus. It belongs to the staff and takes no place of a modifier.
// What a piece of class gear adds to a skill. It belongs to the base and takes no place of a modifier.
const kitLine = (it, old) => { const a = !it.hid && kitSays(it), b = old && !old.hid && kitSays(old); return a || b && b.id !== a?.id ? `<h4 class="sub">Class bonus</h4><ul class="traits own">${a ? `<li data-tip="${a.id}"><span>${a.text}</span><em>${b && b.id === a.id && b.n !== a.n ? `<span class="${a.n > b.n ? 'up' : 'down'}">${a.n > b.n ? '+' : ''}${a.n - b.n}</span>` : ''}</em><span class="rolls"><span class="roll far"><small>1</small><i><u style="width:${(a.n - 1) * 50}%"></u></i><small>3</small></span></span></li>` : ''}${b && b.id !== a?.id ? `<li class="lost"><span class="down">Lose ${b.text}</span></li>` : ''}</ul>` : ''; };
const ownLine = (it, old) => { const l = S.ownRoll?.(it) || [], was = old?.own || {}, gone = Object.keys(was).filter(k => was[k] && !l.some(x => x.k === k)); return l.length || gone.length ? `<h4 class="sub">Built-in bonus</h4><ul class="traits own">${l.map(x => `<li${x.hi > x.lo ? '' : ' style="display:block"'}><span>${STATS[x.k](x.v)}</span><em>${old && x.hi > x.lo ? shifted({ k: x.k, v: x.v }, { st: was }) || '' : ''}</em>${x.hi > x.lo ? `<span class="rolls"><span class="roll far"><small>${x.lo}</small><i><u style="width:${x.hi > x.lo ? 100 * (x.v - x.lo) / (x.hi - x.lo) : 100}%"></u></i><small>${x.hi}</small><b>${x.hi > x.lo ? `${Math.round(100 * (x.v - x.lo) / (x.hi - x.lo))}%` : ''}</b></span></span>` : ''}</li>`).join('')}${gone.map(k => `<li class="lost"><span class="down">${loss(k, was[k])}</span></li>`).join('')}</ul>` : ''; };
function armsTable(old, it) {
  const a = armsOf(old), b = armsOf(it); if (!a || !b) return ''; const id = SKILLS[bySkill] ? bySkill : null, k0 = id && S.skillFacts(g, id), k1 = id && k0.weapon && !Next.stops(g, id, it) && !Next.wrong(g, id) && S.skillFacts({ ...g, d: null, hero: { ...g.hero, gear: { ...g.hero.gear, weapon: it } } }, id);
  const row = (n, x, y, f = v => v, less) => x == null || y == null ? '' : `<span>${n}</span><span>${f(x)}</span><span class="${f(x) === f(y) ? '' : typeof x !== 'number' ? '' : y > x !== !!less ? 'up' : 'down'}">${f(x) === f(y) ? 'same' : f(y)}</span>`;
  return `<section class="why"><h4 class="sub">Weapon class</h4><div class="ba armsba"><span></span><b>Now</b><b>With it</b>${row('Class', a.cls, b.cls)}${S.scaling ? row('Scales with', ...[old, it].map(w => S.scaling(g, w).map(x => `${ATTRS[x.attr][0]} ${x.grade}`).join(', ') || 'nothing')) : ''}${row('Attacks a second', a.aps, b.aps, fmt)}${row('Reach in paces', a.reach, b.reach, fmt)}${row('Size of hits', a.area, b.area, sized)}${k1 && k0.weapon.speed ? row(`${SKILLS[id].name} takes`, k0.cast, k1.cast, secs, true) : ''}${k1 && k0.weapon.area && k0.area ? row(`${SKILLS[id].name} reaches`, k0.area.far, k1.area.far, fmt) + (k0.area.wide ? row(`${SKILLS[id].name} width`, k0.area.wide, k1.area.wide, v => `${v}°`) : '') : ''}</div>${Next.stopNote(g, id, it)}</section>`;
}
const needLine = it => { const n = Object.entries(S.needsAttr(it) || {}).map(([k, v]) => [`${v} ${ATTRS[k][0]}`]), r = S.needsRenown(it), why = S.canWear(g, it), off = Object.entries(g.hero.gear).some(([k, x]) => x === it && S.idleGear(g)?.has(k)); if (r) n.push([`${r} Renown`]); return n.length ? `<br><span class="${why && !it.hid ? 'down' : ''}">Needs ${n.join(' and ')}</span>${off ? '<br><span class="down">It gives nothing until you meet this again</span>' : ''}` : ''; };
// The range of a number and how far it got in it, quieter than the number itself. An unrevealed item keeps its rolls to itself.
const inSpan = (a, b, part) => a === b ? '' : ` <small class="rng">(${a} to ${b}, <b>${Math.round(part * 100)}%</b>)</small>`, far = h => inSpan(h.least ?? h.lo, h.best ?? h.hi, h.part ?? (h.v - h.lo) / (h.hi - h.lo || 1));
// The number of the bare base, before the item's own percent, with what it could have rolled. Weapons have a fixed one. Left out where it would only repeat the line above.
const bareLine = (it, m) => { if (it.hid || !m) return ''; const to = l => l.map(v => Math.round(v)).join(' to '), [lo] = m.from, [hi] = m.to, rolls = it.slot !== 'weapon' && hi > lo; return to(m.base) === to(m.v) && (!rolls || !it.rar) ? '' : `<br>${to(m.base)} base ${it.slot === 'weapon' ? 'damage' : 'armor'}${rolls ? inSpan(lo, hi, (m.base[0] - lo) / (hi - lo)) : ''}`; };
const baseLine = (it, bare = true) => { const b = Content.rawBase(it), m = S.mainOf(it), arms = it.slot === 'weapon', to = l => l.map(v => Math.round(v)).join(' to '), roll = !m || it.hid || m.part === 1 && to(m.lo) === to(m.hi) ? '' : ` <small class="rng long">(roll <b>${Math.round(m.part * 100)}%</b>)</small>`; return arms ? `${to(it.hid ? [b[2], b[3]] : m.v)} damage${roll}${bare ? bareLine(it, m) : ''}${armsOf(it) ? '' : `, ${b[4]} attacks a second`}${S.twoHanded(it) ? ', two hands' : ''}${armsOf(it) ? `<br>${armsLine(armsOf(it))}` : ''}${needLine(it)}${inborn(it)}` : b[4] === 'lamp' ? `${lampSay(it)}${needLine(it)}` : b[2] ? `${it.hid ? b[2] : m.v[0]} armor${roll}${b[3] ? `, ${b[3]}% block` : ''}${bare ? bareLine(it, m) : ''}${b[5] ? `<br>Built in: ${STATS.wel(b[5])}` : ''}${needLine(it)}` : needLine(it).replace('<br>', ''); };
// Where the armor or damage lies between the worst and the best of this base in this tier and rarity, for the full view.
const baseSay = it => { const m = !it.hid && S.mainOf(it), to = l => l.map(v => Math.round(v)).join(' to '), arms = it.slot === 'weapon'; return m ? `<p class="soft small">${to(m.lo) === to(m.hi) ? '' : `Possible for this base, tier and rarity: ${to(m.lo)} ${arms ? 'up to' : 'to'} ${to(m.hi)}.`}</p>` : ''; };
// The head of an item's box, laid out as Oki wants it: picture, name, roll, base and its tier, then level, armor or damage.
const kindSay = it => { const t = Content.tierOf(it); return `${esc(Content.staffEl(it) ? Content.baseName(it).replace(t ? t + ' ' : '', '') : Content.rootName(it))}${t ? ` (${t})` : ''}`; };
const nameSay = it => { const t = Content.tierOf(it); return esc(t && it.rar < 2 && !it.word ? it.name.replace(t + ' ', '') : it.name); };
// Hovering an item's head or one of its modifiers tells what it could have rolled. On touch a tap on a tier or the picture opens the same list, and so does holding.
// Items of teammates and shops can share their numbers, so each item shown gets one of its own. A teammate's items arrive anew all the time: one with the same content keeps its number, so an open tooltip stays.
const tierIds = new WeakMap(), tierSame = new Map(), tierRefs = new Map(); let tierCount = 0;
const tierId = it => {
  let n = tierIds.get(it);
  if (!n) {
    const same = JSON.stringify([it.name, it.slot, it.b, it.il, it.rar, it.hid, it.word, it.st, it.ti, it.sk]); n = tierSame.get(same);
    if (!n) { tierSame.set(same, n = ++tierCount); if (n % 200 === 0) for (const [k, i] of tierSame) if (i !== n && !tierRefs.get(i)?.deref()) { tierSame.delete(k); tierRefs.delete(i); } }
    tierIds.set(it, n);
  }
  if (tierRefs.get(n)?.deref() !== it) tierRefs.set(n, new WeakRef(it)); return n;
};
const tiersOf = n => { const it = tierRefs.get(+n)?.deref(); return it && !it.hid ? tierTable(it, nameSay(it)) : ''; };
// The one modifier under the mouse: 'item number:modifier'.
const affixOn = v => { const [n, k] = v.split(':'), it = tierRefs.get(+n)?.deref(); return it && !it.hid && it.st[k] != null ? affixTip(it, k, STATS[k](it.st[k])) : ''; };
// Attack and casting speed steps with an item in its place. The tooltip and the button carry the place and the item.
const paceOf = (slot, it, old) => it ? paceLine(g, slot, it, old, `${slot}:${tierId(it)}`) : '', paceOn = v => { const [kind, slot, n] = v.split(':'), it = tierRefs.get(+n)?.deref(); return it && !it.hid ? paceTip(g, slot, it, kind) : ''; };
const tipOf = (it, l) => l.title ? `affix:${tierId(it)}:${l.k}` : `tiers:${tierId(it)}`;
const tierTag = (it, l) => l.title ? `<button class="tier t${Math.min(l.tier, 4)}" data-do="affix" data-v="${tierId(it)}:${l.k}" data-tip="${tipOf(it, l)}" aria-label="${l.title}, tier ${l.tier} of ${l.of}. About this modifier">T${l.tier}</button> ` : '';
const cardOf = (it, name = true) => { const c = `r${it.word ? 'w' : it.rar}`; return `<div class="who2 card" data-tip="tiers:${tierId(it)}"><button class="niche ${c}" data-do="tiers" data-v="${tierId(it)}" data-tip="tiers:${tierId(it)}" aria-label="What this item can roll">${pic(it)}</button><div>${name ? `<strong class="${c}">${nameSay(it)}</strong>` : ''}${it.rar || it.word ? `<span>Roll ${it.gr}%</span>` : ''}<span class="soft">${kindSay(it)}</span></div></div><p class="soft small">Lvl ${it.il}${it.sk ? `, <span class="${S.suits(g, it) ? '' : 'down'}">only for a ${kitSays(it).who}</span>` : ''}${baseLine(it) ? `<br>${baseLine(it)}` : ''}</p>${scoreRow(it)}`; };
// Every trait with its roll. The short view has a bar from the lowest to the highest roll, the full view the exact numbers.
// A modifier can have two sides, such as more damage on a slower weapon. The other side hangs on the same line, and more of it can be worse.
const WORSE = ['slow'], halves = l => [l, ...(l.with || [])];
const shifted = (h, old) => { const d = h.v - (old.st[h.k] || 0); return d ? `<span class="${d > 0 !== WORSE.includes(h.k) ? 'up' : 'down'}">${d > 0 ? '+' : ''}${fmt(d)}</span>` : ''; };
const mainSay = x => x.main?.can ? ` ${x.main.k === 'ownd' ? 'The damage' : 'The armor'} counts by the final number, from the worst this item could have to the best${x.main.own ? ', with its own percent in it' : ''}. It adds ${x.main.adds.toFixed(0)} of ${x.main.can.toFixed(0)}.` : '';
function traits(it, old) {
  const x = S.rolls(it), keys = Object.keys(old?.st || {}).filter(k => !(k in it.st));
  return `${kitLine(it, old)}${ownLine(it, old)}${it.rar ? `<p class="rollq"><strong>Roll quality ${it.gr}%</strong> <span class="soft">How well it rolled for item level ${it.il}. A higher level can still be stronger.</span></p><div class="score"><b>${it.gr}%</b><div>${x.base ? '<i class="base" style="flex:50">unique</i>' : ''}${[...(x.main ? [x.main] : []), ...x.lines].filter(l => l.can).map(l => `<i style="flex:${l.can}"><u style="width:${100 * l.adds / l.can}%"></u></i>`).join('')}${`<i class="none" style="flex:${x.can}"></i>`.repeat(x.open)}</div><button class="link" data-do="deep" aria-expanded="${deep}">${deep ? 'Less' : 'How it scores'}</button></div>` : ''}
  ${deep ? scoreSays(it) : ''}${deep && it.rar ? `<p class="soft small">${x.base ? `A unique starts at 50. Its rolls add up to 50 more.${mainSay(x)}` : `A ${RARITY[it.rar].toLowerCase()} item has ${it.rar === 1 ? 'two' : 'six'} trait places worth ${fmt(x.can)} each. A trait fills its place by how close it is to the best roll at item level ${it.il}.${x.open ? ` ${x.open} ${x.open > 1 ? 'are' : 'is'} empty here.` : ''}${mainSay(x)}`}</p>` : ''}
  ${Fx.specialBox(it)}<ul class="traits">${x.lines.map(l => { const both = halves(l); return `<li class="${both.length > 1 ? 'both' : ''}" data-tip="${tipOf(it, l)}"><span>${tierTag(it, l)}${both.map(h => STATS[h.k](h.v)).join(', ')}</span><em>${old ? both.map(h => shifted(h, old)).filter(Boolean).join(' ') : ''}</em><span class="rolls">${both.map(h => `<span class="roll far"><small>${h.least}</small><i><u style="width:${100 * h.part}%"></u></i><small>${h.best}</small><b>${h.best === h.least ? '' : `${Math.round(100 * h.part)}%`}</b></span>`).join('')}</span>${deep ? `<small class="soft more">${l.of ? `${l.title}, tier ${l.tier} of ${l.of}, which rolls ${l.lo} to ${l.hi}. ` : ''}${l.inMain ? `Counts in the ${it.slot === 'weapon' ? 'damage' : 'armor'} of the item` : l.can ? `Adds ${l.adds.toFixed(0)} of ${l.can.toFixed(0)} points` : 'Always this value, so it adds nothing to the score'}</small>` : ''}</li>`; }).join('')}
  ${keys.map(k => `<li class="lost"><span class="${WORSE.includes(k) ? 'up' : 'down'}">${loss(k, old.st[k], WORSE.includes(k) ? 'No longer' : 'Lose')}</span></li>`).join('')}</ul>${corLine(it, old)}`;
}
// One item to look at, with nothing to press but its own details.
const pieceOf = it => `${cardOf(it)}${traits(it)}${gems.row(it)}`;
const bar = (n, v, amount = '') => `<span>${n}</span><div class="${v < 0 ? 'neg' : ''}"><i style="--v:${Math.min(50, Math.abs(v))}%"></i></div><span class="${v > 0 ? 'up' : v < 0 ? 'down' : 'soft'}">${v > 0 ? '+' : ''}${v}%${amount}</span>`;
const FILTERS = { all: 'All', up: 'Better', weapon: 'Weapons', armour: 'Armor', small: 'Jewelry' };
const fits = it => ({ all: true, up: better(it), weapon: it.slot === 'weapon', armour: ['helm', 'body', 'hands', 'belt', 'feet', 'offhand'].includes(it.slot), small: ['ring', 'amulet', 'charm'].includes(it.slot) })[filter];
const chip = (d, v, on, t) => `<button data-do="${d}" data-v="${v}" aria-pressed="${on}">${t}</button>`;
const mini = (k, label, v, text) => `<div class="mini"><span>${label}</span><button class="btn" data-do="lim" data-v="${k},-1" aria-label="Less">−</button><b>${text}</b><button class="btn" data-do="lim" data-v="${k},1" aria-label="More">+</button></div>`;
const grade = v => v >= .85 ? 'A' : v >= .65 ? 'B' : v >= .4 ? 'C' : 'D';
function grades(r) { const s = S.stats(g); return [['Speed', r.lost ? 'D' : grade(r.kills / Math.max(1, r.secs) / .55)], ['Dodging', r.faced ? grade(r.dodged / r.faced + .15) : 'A'], ['Safety', r.lost ? 'D' : grade(1.1 - r.taken / s.maxHp / 8)], ['Profit', grade((r.gold + r.worth - (r.cost || 0)) / Math.max(1, r.secs) / 1.6)]]; }
const THEME = { heath: ['#8a5a3c', '#3f2c24', 'heath'], wood: ['#5d7c4c', '#1f3a33', 'ranged'], crypt: ['#5b8a8f', '#26414d', 'flasks'], bone: ['#b9ae8e', '#5a523f', 'tough'], cloister: ['#b0573f', '#4a2527', 'brand'], tower: ['#767cad', '#33365a', 'bell'], harbour: ['#6f8f86', '#2b3f42', 'flasks'], foundry: ['#d9803f', '#4a2a20', 'brand'], stair: ['#a9c3d6', '#3b5068', 'mod-frost'], tarn: ['#6fa3b8', '#1f3a4c', 'mod-frost'], court: ['#8f9fd0', '#2c3358', 'mod-frost'], throne: ['#7088c8', '#1c2348', 'mod-frost'] };
const at = id => S.skillLevel(g, id) || 1;

// Who runs what in town. Talking to one of them opens their part of the town screen.
const FOLK = { gamble: ['Pim Marrow', 'bagc', 'Sells sealed crates', 'I never look inside. That way we are both surprised.'], sockets: ['Odo Pell', 'merchant', 'Trader, and handy with a drill', 'One more hole will not hurt it. Trust me.'], merchant: ['Odo Pell', 'merchant', 'Trader', 'Fresh from the road. Mind the blood, it wipes off.'], stash: ['Sister Wenna', 'stash', 'Keeper of the stash', 'What you leave with me stays here, whoever comes asking.'], hire: ['Captain Brack', 'shieldmaid', 'Finds mercenaries', 'Good fighters, fair pay. Bring them back if you can.'], lost: ['Maud the Gleaner', 'bagc', 'Picks up lost loot', 'You drop it, I carry it. Carrying costs.'] };
// Whether the hero is in town, with the way there and back, and the person whose page this is.
function townGate() { const here = inTown(); return `<div class="gate"><p>${here ? `<strong>Your hero is in town.</strong> ${g.gold} gold` : `<strong>Your hero is in the field.</strong> You can look, but not trade. ${S.sealed(g) ? 'In the Rift the way to town opens once the floor is clear.' : 'Enemies recover some life while you are away.'}`}</p><button class="btn go" data-do="${here ? 'back' : 'gotown'}">${here ? 'Back to the fight' : g.called ? 'On the way. Cancel' : 'Go to town'}</button></div>${party.room ? `<details class="back"><summary>Coming back: ${mine.back === 'mates' ? 'beside teammates' : 'through my portal'}</summary>${party.back()}</details>` : ''}`; }
function folkBox(k) { const [folk, face, job, line] = FOLK[k]; return `<div class="folk"><span class="niche">${icon(face)}</span><div><h3>${folk}</h3><p class="soft">${job}</p><q>${line}</q></div></div>`; }
function hirePage() {
  const here = inTown(), fee = S.changePrice(g), free = !g.merc;
  return `${free ? '' : townGate()}${folkBox('hire')}<p class="soft">${S.canHire(g) ? `One mercenary fights beside you. ${free ? 'The first joins for free.' : 'Changing costs gold, and each keeps the gear you gave them.'}` : `They will join once ${ZONES[0].name} is clear.`}</p>${Object.entries(MERC_TEXT).map(([k, [n, job, about]]) => { const on = g.merc?.id === k, c = G.COMPANY[k]; return `<article class="hire ${on ? 'on' : ''}"><span class="niche">${icon(c.icon)}</span><div><h3>${n}</h3><p class="soft">${job}</p></div><div class="lv"><small>Level</small><b>${g.hero.lvl}</b></div><p class="gift">${about}</p><div class="pow">${['Holds enemies', 'Damage', 'Support'].map((t, i) => `<span>${t}</span><i>${'<u></u>'.repeat(c.rate[i])}${'<b></b>'.repeat(5 - c.rate[i])}</i>`).join('')}</div><p class="soft auras">${MERCS[k].auras.map((l, i) => light(l) + (i ? `, from level ${HIRE.second}` : '')).join('<br>')}</p><button class="btn ${on ? '' : 'go'}" data-do="hire" data-v="${k}" ${!on && S.canHire(g) && (free || (here && g.gold >= fee)) ? '' : 'disabled'}>${on ? 'With you now' : free ? 'Hire for free' : `Hire for ${fee}`}</button></article>`; }).join('')}`;
}
const xpLeft = () => `${Math.max(1, Math.ceil(S.xpNext(g) - g.hero.xp)).toLocaleString('en')} experience to ${renownOpen(g) ? `Renown ${renownOf(g).rank + 1}` : `level ${g.hero.lvl + 1}`}`;
const renown = renownScreen({ get g() { return g; }, icon: k => icon(k), chip: (...a) => chip(...a), left: () => xpLeft() });
// What the player can still improve, as [name, how far, page, part from 0 to 1].
function upgradeList() {
  const h = g.hero, kinds = S.beasts(), done = kinds.filter(k => S.knows(g, k, 'edge')).length, pages = UNIQUES.map(u => codexPage(g, u[6])), open = pages.filter(p => p.level).length, v = S.villageOn() ? S.buildings() : [], built = v.reduce((n, k) => n + S.levelOf(g, k), 0), mineT = Object.keys(TRIALS).filter(k => TRIALS[k].cls === h.cls), won = mineT.filter(k => h.trials?.[k]).length, spent = Object.values(h.skills).reduce((a, b) => a + b, 0), roll = Object.values(h.gear).filter(i => i?.rar), avg = roll.length ? Math.round(roll.reduce((n, i) => n + (i.gr || 0), 0) / roll.length) : 0, lv = Object.values(h.gear).filter(Boolean);
  return [['Level', `Level ${h.lvl} of ${HERO.maxLevel}`, 'hero', h.lvl / HERO.maxLevel], ['Talents', `${counted(spent, 'point')} spent${h.skillPts ? `, ${h.skillPts} waiting` : ''}`, 'talents', null], ['Gear', lv.length ? `Item level ${Math.round(lv.reduce((n, i) => n + i.il, 0) / lv.length)} and ${avg}% roll on average` : 'Nothing worn', 'gear', null],
    ['Renown', `Rank ${renownOf(g).rank}`, 'renown', null], ['Relic codex', `${open} of ${UNIQUES.length} uniques discovered`, 'book', open / UNIQUES.length], ['Enemy mastery', `Damage bonus against ${done} of ${kinds.length} kinds`, 'book', done / kinds.length], ['Class trials', `${won} of ${mineT.length} won`, 'trials', won / mineT.length],
    ['Village', `${built} of ${v.length * 3} building levels`, 'village', v.length ? built / v.length / 3 : null], ['Peril', `Peril ${S.perilOpen(g)} is open`, 'world', null], ['Rift', g.rift?.deep ? `Deepest floor ${g.rift.deep}` : 'Not entered yet', 'rift', null], ['Family', `${g.family?.folk?.length || 0} ancestors`, 'family', null]];
}
const deeds1 = progressScreen({ get g() { return g; }, icon: k => icon(k), chip: (...a) => chip(...a), nicheOf: (...a) => nicheOf(...a), traits: it => traits(it), ask: (...a) => ask(...a), esc: t => esc(t), tag: l => tag(l), has: id => hasPage(id), upgrades: () => upgradeList(), goal: () => { const key = bagRules().main; return { key, el: bySkill, name: goalShort(key), get who() { return key.startsWith('e:') ? whoAsks() : null; } }; } });
const PAGE = {
  progress: () => deeds1.page(),
  family: () => kinfolk.page(),
  renown: () => renown.page(),
  merc: () => ({ merc: mercPage, mercgear: mercGear, mercarts: mercArts, revive: revivePage, hire: hirePage })[band](), party: () => party.page(), chat: () => party.chatPage(), mate: () => matePage(),
  hero() {
    const h = g.hero, s = S.stats(g), p = S.power(g);
    const top = h.lvl >= HERO.maxLevel;
    return `<div class="rank"><div class="lv"><small>Level</small><b>${h.lvl}</b></div><div><h3>${HERO_TEXT[h.cls].name}</h3>${top ? `<span class="soft">Highest level${renownOpen(g) ? `, <button class="link" data-do="page" data-v="renown">Renown ${renownOf(g).rank}</button>` : ''}</span>` : `<div class="bar xp"><i></i></div><span class="soft" id="xpleft">${xpLeft()}</span>`}</div>${h.attrPts || h.skillPts ? `<div class="free">${h.attrPts ? `<button class="btn" data-do="toattrs"><b>${h.attrPts}</b> attribute point${h.attrPts > 1 ? 's' : ''}</button>` : ''}${h.skillPts ? `<button class="btn" data-tab="talents"><b>${h.skillPts}</b> skill point${h.skillPts > 1 ? 's' : ''}</button>` : ''}</div>` : ''}</div><div class="nums"><div><b>${fmt(S.skillDamage(g, primary())?.dps ?? p.dps)}</b>damage a second with ${DEALS()[primary()]}</div><div><b>${s.maxHp}</b>life</div><div><b>${Math.round(s.def)}</b>armor</div></div>${scoreLine(p)}
    ${attackBox()}<p class="soft">${HERO_TEXT[h.cls].trait(HEROES[h.cls])}</p><div class="btns"><button class="btn" data-do="heroes">Change hero</button></div>
    <div class="head" id="attrs"><h3>Attributes</h3><span class="${h.attrPts ? 'up' : 'soft'}">${h.attrPts} to spend</span></div>
    ${attrBox()}
    ${Object.entries(ATTRS).map(([k, [n, d]]) => `<div class="row ${S.attrFacts ? 'attr' : ''}"><div><strong>${n} ${s.attr[k]}</strong>${S.attrFacts ? attrLines(k) : `<br><span class="soft small">${d}</span>`}</div><button class="btn" data-do="attr" data-v="${k},1" ${h.attrPts ? '' : 'disabled'} aria-label="Add one ${n}">+1</button><button class="btn" data-do="attr" data-v="${k},5" ${h.attrPts > 4 ? '' : 'disabled'} aria-label="Add five ${n}">+5</button></div>`).join('')}
    <h3>Resistances</h3>${resTable()}${critTable(s)}${hitBox(s)}${dodgeBox(s)}${aceBox(s)}${ONEHIT.on ? escapeBox() : ''}
    <h3>In a fight</h3><p>${S.critParts ? '' : `${s.crit.toFixed(0)}% critical chance, `}${s.spellp ? `+${Math.round(s.spellp)}% spell damage, +${s.cast}% casting speed, ` : ''}${s.speed.toFixed(1)} paces a second, gear ${Math.round(h.wear)}% worn.</p><p class="soft small" style="margin-top:6px">The strong lines on the bars stand at 25%, 50% and 75%. The arrows show where one of your rules acts. Tap one to read it.</p>${lifeCounts(g)}`;
  },
  book: () => book1.page(),
  bag() {
    if (gems.shown) return gems.page(); if (bagView !== 'items') return bagTabs() + { sort: sortPage, sold: soldPage, stowed: stowedPage, shared: sharedPage }[bagView]();
    const list = [...g.bag].filter(i => fits(i) && whoFits(i)).sort((a, b) => b.hid - a.hid || better(b) - better(a) || b.rar - a.rar), hid = g.bag.filter(i => i.hid).length, charms = Object.entries(g.hero.gear).filter(([, i]) => i?.slot === 'charm');
    return `${bagTabs()}<div class="head"><span class="soft">${g.bag.length + charms.length} of ${S.BAG}, ${g.gold} gold</span><button class="link" data-do="tostash1">Open stash</button></div>${emptyBar()}
    <div class="chips">${Object.entries(FILTERS).map(([k, n]) => chip('filter', k, filter === k, n)).join('')}</div>${whoBar(g.bag)}${legend('bag')}
    <div class="grid bagged">${list.map(it => cell(nicheOf(it, `data-do="item" data-item data-v="${it.id}"`, item === it.id, waiting(it.id) ? '<span class="flag">Next</span>' : it.lock ? '<span class="flag kept">Locked</span>' : party.askFlag(it)), it)).join('')}${whoPick.size ? '' : charms.filter(([, i]) => fits(i)).map(([k, i]) => `<div class="cell">${nicheOf(i, `data-do="toworn" data-v="${k}"`, 0, '<span class="flag kept">Worn</span>')}<span class="who">Locked</span></div>`).join('')}${filter === 'all' && !whoPick.size ? '<span class="niche empty"></span>'.repeat(Math.max(0, S.bagSize(g) - list.length)) : ''}</div>${list.length || (filter === 'all' && !whoPick.size) ? '' : '<p class="soft">Nothing here matches. Try All.</p>'}
    <div class="btns">${free() ? '' : '<p class="soft small" style="width:100%">Gear changes in town. Anything you choose now is put on at your next visit, or before the next zone.</p>'}${hid ? `<button class="btn go" data-do="revealall">Reveal ${hid}</button>` : ''}<button class="btn" data-do="best">Wear the best</button></div>
    ${unveil()}<details><summary>Uniques found, ${Object.keys(g.uniques).length} of ${UNIQUES.length}</summary>${UNIQUES.map(u => `<div class="row"><span class="${g.uniques[u[6]] ? 'r3' : 'soft'}">${g.uniques[u[6]] ? u[0] : 'Not found yet'}</span><span class="soft">${g.uniques[u[6]] ? `best roll ${g.uniques[u[6]]}%` : SLOTS[u[1]]}</span></div>`).join('')}</details>`;
  },
  gear() {
    const kind = place.replace(/\d/, ''), now = g.hero.gear[place], hot = {}, m = byWhat(), both = S.twoHanded(g.hero.gear.weapon), shut = both && kind === 'offhand', rows = shut ? [] : rivals(); for (const i of pool()) if (!i.hid && !Object.values(g.hero.gear).includes(i)) for (const k of whoOf(i) || []) (hot[i.slot] ||= new Set()).add(k);
    if (both) delete hot.offhand;
    return `${goalBar()}<div class="slots">${Object.entries(SLOTS).map(([k, n]) => { const it = g.hero.gear[k], t = k.replace(/\d/, ''); return `<div class="cell ${both && k === 'offhand' ? 'shut' : ''}"><button class="niche ${it ? 'r' + it.rar : 'empty'} ${k === place ? 'on' : ''}" data-do="place" data-v="${k}" aria-pressed="${k === place}" aria-label="${n}, ${it ? it.name + glintSays(it) : both && k === 'offhand' ? 'closed by your two-handed weapon' : 'empty'}${hot[t] ? ', you own something better' : ''}">${it ? (ink ? pic(it) : icon(typeOf(it)) + glint(it)) : small(k)}</button><span class="who">${both && k === 'offhand' ? 'Two-handed' : hot[t] ? arrows([...hot[t]].filter(x => x !== 'later' && x !== 'hand'), 1) : ''}</span></div>`; }).join('')}</div>
    ${over.on ? over.page() : `${legend('gear')}<section class="opt"><div class="seek"><label for="main">Optimize for</label><select id="main">${aimList(mine.aim)}</select></div><p class="soft small">${DEALS()[mine.aim] ? 'Stays on this skill, whatever your primary attack is.' : 'Follows your primary attack when you change it on the Rules page.'}</p>${aimFacts(bySkill)}<div class="three four">${Object.entries(G.DRESS).map(([k, [n, i]]) => `<button class="btn" data-do="dress" data-v="${k}" aria-pressed="${bagRules().main === k}">${arrow(k, true, n)}${n}</button>`).join('')}</div>${wasGear ? `<p class="done"><span>${wasGear.text}</span><button class="link" data-do="undress">Undo</button></p>` : ''}<p class="soft small" style="margin-top:8px">A goal you pick here also drives auto-equip, the arrows and bag sorting. Lock an item to keep it on. Gear sets that fit a place go first, and your Equip rules rest while auto-equip is on.</p><div class="btns"><button class="btn" data-do="wearbest">Compare with what you wear</button></div></section>
    <div class="head"><h3>${SLOTS[place]}</h3><span class="soft">${shut ? 'Closed' : `${rows.length} to compare`}</span></div>
    <div class="seek"><label class="soft" for="by">Sort by</label><select id="by"><option value="goal" ${by === 'goal' ? 'selected' : ''}>Your goal: ${goalShort(bagRules().main)}</option><option value="grade" ${by === 'grade' ? 'selected' : ''}>Roll quality</option><optgroup label="Damage a second">${Object.entries(G.MEASURES.dps.pick).map(([k, n]) => `<option value="dps:${k}" ${by === 'dps:' + k ? 'selected' : ''}>${n}</option>`).join('')}</optgroup><optgroup label="Your hero">${['life', 'tough', 'def', 'res', 'move'].map(k => `<option value="${k}" ${by === k ? 'selected' : ''}>${G.MEASURES[k].t}</option>`).join('')}</optgroup><optgroup label="A trait on the item">${Object.entries(G.TRAITS).map(([k, n]) => `<option value="t:${k}" ${by === 't:' + k ? 'selected' : ''}>${first(n.replace(/^% /, '').replace(/^to /, ''))}</option>`).join('')}</optgroup></select></div>
    <p class="soft small key">${m.key === 'grade' ? `The number is the ${m.t}. It does not say which item is stronger.` : `Large number: the change from what you wear. Under it: ${m.t}.`} Lv is the item level.</p>
    <div class="items">${now ? itemRow(now, m, true) : `<button class="nothing ${item ? '' : 'on'}" data-do="look" data-v="0">${small(place)}<span>${shut ? 'Your weapon needs both hands' : 'Nothing worn here'}</span></button>`}${rows.map(it => itemRow(it, m)).join('')}</div>${rows.length ? '' : `<p class="soft" style="margin-top:12px">${shut ? 'A one-handed weapon opens this place again. Your shields are in your bag and stash, and bag sorting keeps the best one for each goal.' : 'Nothing else in your bag or stash fits here.'}</p>`}`}`;
  },
  talents() {
    const h = g.hero, trees = Object.entries(TREES[h.cls]), cur = TREES[h.cls][tree] ? tree : trees[0][0], by = S.resetBy(g);
    const show = trees.map(([t]) => skillTree(t, innerWidth < 1180 && t !== cur)).join('');
    return `${g.puzzle ? puz.daily.talents() : ''}<div class="head"><p class="soft">${points.planning ? '<strong>Planning.</strong> Tap talents in the order you want them. Tap one again to raise it.' : 'Rows open at the level on the left. Lines show what you need first. Square ones are always on.'}</p><span class="${h.skillPts ? 'up' : 'soft'}" style="flex:none">${h.skillPts} to spend</span></div>
    ${points.planning || g.puzzle ? '' : growBox()}<div class="chips treepick">${trees.map(([t]) => chip('tree', t, cur === t, t)).join('')}</div><div class="trees">${show}</div>
    ${g.puzzle ? '' : `<h3>Start the build again</h3><p class="soft">Gives back every attribute and talent point. ${by === 'free' ? '' : ' Zone leaders sometimes drop a memory shard that pays for it.'}</p><div class="btns"><button class="btn" data-do="resetask" ${by ? '' : 'disabled'}>${{ free: 'Reset for free', shard: `Reset for 1 of ${g.shards} memory shards`, level: 'Reset by giving up a level' }[by] || 'Opens at level 3'}</button></div>`}`;
  },
  rules() {
    fillHits(); if (book === 'builds') return buildPage(); if (book === 'auto') return autoPage(); if (book === 'advice') { if (!hasPage('advice')) { book = 'rules'; return PAGE.rules(); } return advisor.page(); }
    if (book === 'rules') shared.refit(); const list = books(), slots = book === 'rules' ? S.rulePlaces(g) : 12, full = list.length >= slots, intro = { rules: 'Your hero reads from the top and does the first rule that fits. Tap one to change it. Drag it by the hand to change its place, or to send it to another ruleset.', loot: 'Every find and everything the merchant sells is checked from the top. Anything no rule catches is kept. New heroes start with a rule that sells common and magic finds unless they beat what you wear.', equip: `Decides which finds your hero puts on${anywhere() ? '' : ' in town'}. The first rule that fits wins.`, sets: `Put on ${anywhere() ? 'when you enter a place that fits' : 'in town when the place you are going to fits'}. The first set that fits wins.` }[book];
    return `${g.puzzle ? puz.bar() : setBar(book)}${book === 'rules' ? hitBar() : ''}<p class="soft">${g.puzzle ? 'Your hero reads from the top and does the first rule that fits. A change starts the fight over.' : intro}</p>${book === 'rules' && !g.puzzle ? lessonList() : ''}${book === 'loot' ? beatTip() : ''}
    <div id="list">${list.map((r, i) => `<article class="rule ${book === 'rules' && r.as != null ? 'by a' + r.as : ''} ${missing(r).length ? 'part' : ''} ${book === 'rules' && SKILLS[r.a] && !S.knowsSkill(g, r.a) ? 'dim' : ''} ${book === 'rules' && Next.wrong(g, r.a) ? 'unfitr' : ''}" data-rule="${i}"><div class="sum"><button class="grab" data-grab="${i}" aria-label="Rule ${i + 1}. Drag, or press the up and down arrows, to move it"><b>${i + 1}</b>${icon('drag')}<i>Drag</i></button><span class="niche" ${book === 'rules' && r.a ? `data-tip="${r.a}"` : ''}>${icon(deedIcon(r))}</span><button class="say" data-do="open" data-v="${i}" aria-expanded="${open === i}"><strong>${title(r)}</strong><span>${missing(r).length === 1 && missing(r)[0] === 'what to do' || !missing(r).length ? first(saying(r)) : groups(r).flat().some(c => c.c) ? first(saying(r)) : ''}</span>${book === 'rules' ? (topSay(r) ? `<small class="bestnow">Now: ${topSay(r)}</small>` : '') + shared.waits(r) + Next.note(g, r.a) : ''}${count(r, i)}</button>${binOf(i)}</div>${open === i ? editor(r, i) : ''}</article>`).join('')}</div>
    <div class="head"><span class="soft">${list.length} of ${slots}${g.puzzle ? ' rules' : book === 'rules' && slots < MAX_RULES ? ` rules. Next one at level ${(slots - 2) * 2}` : ''}</span></div>
    <div class="btns"><button class="btn go" data-do="${book === 'rules' ? 'recipes' : 'fresh'}" ${full ? 'disabled' : ''}>Add a ${book === 'sets' ? 'set' : 'rule'}</button>${book === 'sets' ? `<button class="btn" data-do="keepworn" ${full ? 'disabled' : ''}>Save what I wear</button>` : ''}<button class="btn" data-do="undo" ${undo.length ? '' : 'disabled'}>Undo</button>${g.puzzle?.day != null ? '' : g.puzzle ? '<button class="btn" data-do="pzstart">Back to the starting rules</button>' : book === 'rules' && S.classRules ? '<button class="btn" data-do="restore">Restore class default</button>' : ''}</div>
    ${book === 'rules' ? `<h3>Always on</h3><label for="flask">Drink a flask below <b id="fv">${g.flaskAt}%</b> <b class="in-life">life</b></label><input type="range" class="in-life" id="flask" data-set="flaskAt" min="10" max="90" step="5" value="${g.flaskAt}"><label for="vial">Drink a spirit flask below <b id="vv">${g.vialAt ?? 25}%</b> <b class="in-spirit">spirit</b></label><input type="range" class="in-spirit" id="vial" data-set="vialAt" min="0" max="90" step="5" value="${g.vialAt ?? 25}">
    ${g.puzzle && g.puzzle.day == null ? '' : `<label for="rest">Between fights, rest until <b id="rv">${g.restAt}%</b> <b class="in-life">life</b></label><input type="range" class="in-life" id="rest" data-set="restAt" min="0" max="95" step="5" value="${g.restAt}">`}` : ''}
    ${book === 'loot' ? gems.loot() : ''}${book === 'loot' || book === 'equip' ? `<h3>By itself</h3>${autos()}` : ''}`;
  },
  town() {
    if (shop === 'village') return homely.page(); if (shop === 'altar') return altar.page(); if (shop === 'forge') return forge.page();
    const here = inTown(), h = g.hero, p = S.flaskPrice(g), fix = S.repairPrice(g), t = g.stash[tabAt] || g.stash[0];
    const gate = townGate(), chips = folkBox(shop);
    if (shop === 'sockets') return `${gate}${chips}${gems.vendor(here)}`; if (shop === 'gamble') return `${gate}${chips}${wager.page()}`;
    if (shop === 'lost') S.sawLost(g); if (shop === 'lost') return `${gate}${chips}${party.gleaner()}`;
    if (shop === 'merchant') {
      const list = [...S.goods(g)].sort((a, b) => party.self(b) - party.self(a) || better(b, 'ware') - better(a, 'ware') || (call(b) === 'ask') - (call(a) === 'ask') || b.rar - a.rar), n = list.filter(i => call(i) === 'ask').length, gains = i => party.self(i) || better(i, 'ware'), up = list.filter(gains).length;
      return `${gate}${chips}${emptyBar()}<div class="head"><h3 style="margin-top:4px">For sale</h3><span class="${up ? 'up' : 'soft'}">${up ? `${up} better for you` : 'Nothing better today'}</span></div><p class="soft small">Compared by your current goal: ${goalShort(bagRules().main)}. ${n ? `A gold edge marks ${n} your loot filter wants.` : 'None match your loot filter.'}</p>${whoBar(list, 'ware')}${legend('shop')}<div class="goods">${list.filter(i => whoFits(i, 'ware')).map(it => `<div class="${gains(it) ? 'gain' : ''}">${nicheOf(it, `data-do="ware" data-item data-v="${it.id}"`, item === it.id, `${party.self(it) ? `<span class="flag">+${party.self(it)}%</span>` : ''}${call(it) === 'ask' ? '<span class="star"></span>' : ''}`)}<span class="${g.gold >= S.askingPrice(it) ? '' : 'down'}">${S.askingPrice(it)}</span>${whoMark(it, 'ware')}</div>`).join('')}</div><p class="soft small" style="margin-top:8px">New goods in about ${counted(Math.max(1, Math.ceil((g.shop.until - g.tick) / TPS / 60)), 'minute')} of play.</p>${autos()}
      <h3>Supplies</h3>${[['life', 'Life flasks', h.flasks, S.places(g)], ['spirit', 'Spirit flasks', h.vials || 0, vialPlaces()]].filter(x => x[3]).map(([k, n, have, places]) => `<div class="row"><div><strong>${n}</strong><br><span class="soft">${have} of ${places}, ${p} gold each</span></div><button class="btn" data-do="buy" data-v="${k}" ${here && have < places && g.gold >= p ? '' : 'disabled'}>Buy one</button></div>`).join('')}<div class="btns"><button class="btn" data-do="flasks">Choose life or spirit flasks</button></div>${wager.repair() || `<div class="row"><div><strong>Repair</strong><br><span class="soft">Gear is ${Math.round(h.wear)}% worn</span></div><button class="btn" data-do="mend" ${here && fix && g.gold ? '' : 'disabled'}>${Math.min(fix, g.gold)} gold</button></div>`}`;
    }
    uniqTab(); const want = find.trim().toLowerCase(), hit = it => whoFits(it) && (!want || (it.hid ? Content.unnamed(it).toLowerCase() : [it.name, Content.slotOf(it), kindOf(it), ...(it.sk ? [kitSays(it).text, kitSays(it).who] : []), ...Object.entries(it.st).map(([k, v]) => STATS[k](v))].join(' ').toLowerCase()).includes(want));
    const by = { best: (a, b) => b.rar - a.rar || b.gr - a.gr, score: (a, b) => b.gr - a.gr, type: (a, b) => a.slot.localeCompare(b.slot) || b.rar - a.rar, level: (a, b) => b.il - a.il }[sort], tile = (it, d) => cell(nicheOf(it, `data-do="${d}" data-v="${it.id}"`, item === it.id), it);
    const box1 = want || whoPick.size ? g.stash.map(x => [x, x.items.filter(hit)]).filter(([, l]) => l.length).map(([x, l]) => `<p class="soft"><strong>${x.name}</strong></p><div class="grid">${l.sort(by).map(i => tile(i, 'stashed')).join('')}</div>`).join('') || '<p class="soft">Nothing in your stash matches.</p>' : `<div class="grid">${[...t.items].sort(by).map(i => tile(i, 'stashed')).join('')}</div>${t.items.length ? '' : '<p class="soft">This tab is empty. Move something in from your bag.</p>'}`;
    return `${near() && !here ? '<p class="soft">For now you can store and take out items anywhere.</p>' : gate}${chips}<div class="seek"><label class="hide" for="find">Search the stash and bag</label><input id="find" type="search" placeholder="Search name, type or trait" value="${find.replace(/"/g, '&quot;')}" autocomplete="off"><label class="hide" for="sort">Sort by</label><select id="sort">${Object.entries({ best: 'Best first', score: 'Score', type: 'Type', level: 'Item level' }).map(([k, n]) => `<option value="${k}" ${sort === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>${whoBar([...g.bag, ...g.stash.flatMap(x => x.items)])}
    <div class="tabs">${g.stash.map((x, i) => `<button data-do="stab" data-v="${i}" aria-pressed="${tabAt === i && !want && !whoPick.size}">${esc(x.name)}<small>${x.uniq ? `${new Set(x.items.map(i => i.u)).size} / ${UNIQUES.length}` : `${x.items.length} / ${STASH.size}`}</small></button>`).join('')}${plainTabs().length < STASH.tabs ? '<button data-do="newtab" aria-label="Add a tab">+</button>' : ''}</div>
    ${t.uniq && !want && !whoPick.size ? uniqPage() : `<div class="pair"><section><div class="head"><h3>${want || whoPick.size ? 'Found in the stash' : esc(t.name)}</h3>${want || whoPick.size ? '' : `<span class="soft">${t.items.length} of ${STASH.size} <button class="link" data-do="nametab">Rename</button></span>`}</div><div id="stashed">${box1}</div></section>
    <section><div class="head"><h3>Bag</h3><span class="soft">${g.bag.length} of ${S.bagSize(g)}</span></div><div class="grid" id="bagged">${g.bag.filter(hit).sort(by).map(i => tile(i, 'tostash')).join('')}</div></section></div>
    <div class="btns"><button class="btn go" data-do="emptybag">Empty bag</button><button class="btn" data-do="tosort">Bag sorting</button></div>`}${gems.count() ? `<div class="row"><div><strong>Gems and runes</strong><br><span class="soft">${gems.count()} in your pouch, which takes no room</span></div><button class="btn" data-do="pouch" data-v="1">Open</button></div>` : ''}<div class="row"><label for="quick"><strong>Quick move</strong><br><span class="soft">A tap moves an item straight to the other side</span></label><input class="sw" type="checkbox" id="quick" data-quick ${quick ? 'checked' : ''}></div>`;
  },
  trials: () => trials.page(),
  world() {
    if (leg === 'zones') return zonesPage(); if (leg === 'puzzles') return puz.page(); if (leg === 'daily') return puz.daily.page(); const own = (leg === 'odd' ? odd1.page() : replay.page(leg)) ?? pacts.page(leg) ?? charts.page(leg); if (own != null) return own; if (leg === 'report') return reportPage(); if (leg === 'training') return trainingPage();
    return road.page();
  },
};
// The other pages of the Route group.
const zonesPage = () => {
    const h0 = g.hero.lvl; return `${road.zones()}
    <h3>What the colors mean</h3><div class="key2">${G.THREAT.map(t => { const l = Math.max(1, h0 + (t.up > 1 ? 7 : t.up < -1 ? -7 : t.up * 4)); return `${tag(l)}<span class="soft">${t.up > 0 && g.hero.lvl >= HERO.maxLevel ? `Full experience${t.up > 1 ? ', very dangerous' : ''}` : t.xp}</span>`; }).join('')}</div>
    <div class="btns"><button class="btn" data-do="duel" ${g.unlocked >= LAST ? '' : 'disabled'}>${g.unlocked >= LAST ? 'Fight the Sluicekeeper by hand' : 'Fight the Sluicekeeper: not reached yet'}</button></div>`;
};
const reportPage = () => { const r = g.lastRun; return `${r ? visit(r) : '<p class="soft">Clear a zone and its report shows here.</p>'}${r?.lost && hasPage('advice') ? '<div class="btns"><button class="btn" data-do="aiopen">Ask an AI why</button></div>' : ''}
    <h3>Named enemies</h3>${NAMED.map(n => { const [met, won] = g.met[n.id] || [0, 0]; return `<div class="row"><div><strong>${met ? n.name : 'Someone unknown'}</strong><br><span class="soft">${ZONES[n.zone].name}. ${met ? `${n.tale} ${first(POWERS[n.power])}.` : 'Here on some visits only'}</span></div><span class="soft">${met ? `Beaten ${won} of ${met}` : ''}</span></div>`; }).join('')}`; };
const trainingPage = () => `<p class="soft">How well your heroes know each strong attack, from 0 to 100%. Without training the rules notice ${Math.round(100 * Content.DODGE.least)}% of them in time, with full training ${Math.round(100 * Content.DODGE.most)}%. A hero that has noticed one walks out if the rule for hazards is on and there is time, and rolls otherwise. All your heroes share it. It is not your dodge chance, which is on the Hero page. Being defeated by it teaches the most, then a perfect dodge by hand. A perfect dodge by your rules teaches a quarter of that, a plain hit a fifth, and getting clear in time a tenth. The first half comes quickly, the last part takes long.</p>${Object.keys(g.lessons).map(k => `<div class="row"><span>${first(k)}</span><span><b>${training(g, k)}%</b><br><span class="soft small">notices ${Math.round(100 * S.noticeChance(g, k))}% in time</span>${S.aceChance ? `<br><span class="soft small">${acePct(k)}% perfect rolls</span>` : ''}</span></div>`).join('') || '<p class="soft">Nothing learned yet.</p>'}
    <h3>Record</h3><p>${counted(g.kills, 'kill')}, ${counted(g.champs, 'champion')}, ${counted(g.deaths, 'defeat')}, bosses beaten ${g.bossKills} time${g.bossKills === 1 ? '' : 's'}.</p>`;
// Every switch that lets the game act for the player, in one place. Each one is also on its own page.
const autoPage = () => `<p class="soft">Everything your hero can do without asking you. Each switch is also on the page it belongs to.</p>
    <h3>Points</h3>${pointBox('attrs', 'Auto-spend attribute points', mine.attrs, 'by the goal on the Stats page', 0)}${pointBox('grow', 'Auto-spend skill points', mine.grow, 'by the goal on the Talents page', 0)}
    <h3>Gear</h3>${goalBar()}${g.merc ? autoBox('merc', 'your mercenary') : ''}${autos()}
    ${S.setRevival ? `<h3>Mercenary</h3><div class="row"><div><strong>When the mercenary falls</strong><br><span class="soft">${revival() === 'custom' ? 'Your own rule' : REVIVE[revival()]}</span></div><button class="btn" data-do="page" data-v="revive">Change</button></div>` : ''}`;
// ---------- selling many items at once ----------
// Sells whole kinds. Nothing goes before the player has seen it.
const SOLD = { 3: 'Unique', word: 'Rune word', 2: 'Rare', 1: 'Magic', sock: 'Socketed', 0: 'Common', cor: 'Corrupted', asc: 'God-Chosen, blessed or reforged' }, soldAs = it => it.asc ? 'asc' : it.cor ? 'cor' : it.word ? 'word' : it.rar === 0 && it.holes ? 'sock' : String(it.rar);
let selling = null;
const spoken = it => waiting(it.id) || S.queued(g, it.id) || justBought(g, it) || (it.key && [mine.sets, ...shelf('sets').all.map(x => x.d?.list || [])].flat().some(x => x.gear && Object.values(x.gear).includes(it.key))) || !!party.askFlag(it);
function sellBox() { selling = { ids: new Set(g.bag.filter(i => !i.hid && !spoken(i)).map(i => i.id)), off: new Set(g.bag.filter(i => S.guarded(g, i)).map(i => i.id)), kinds: new Set(['0', '1']) }; drawSell(); }
// ---------- who would wear an item ----------
// Worked out in the background, a few milliseconds at a time, and only again when gear, skills or rulesets change. Until then the last answer stands.
const whoAsks = () => { takeAim(); const equip = shelf('equip').all.map(x => ({ id: x.id, list: x.id === shelf('equip').at ? mine.equip : x.d?.list || [] })); return { attacks: [bySkill], equip, goals: [...new Set([...wantsAll(), ...equip.map(x => 'e:' + x.id)])].sort(), sets: [mine.sets, ...shelf('sets').all.filter(x => x.id !== shelf('sets').at).map(x => x.d?.list || [])].flat() }; };
const judged = { own: { sig: '', out: null }, ware: { sig: '', out: null }, n: 0 }, whoPick = new Set();
const wares = () => [...S.goods(g), ...(g.lost || []).map(l => l.it)];
function judge(k = 'own') {
  const j = judged[k], more = k === 'ware' ? wares() : [], thing = i => i ? `${i.id}${i.hid ? 'h' : ''}${i.lock ? 'l' : ''}${i.cor ? 'c' : ''}${(i.set || []).join('')}` : '', sig = JSON.stringify([g.hero.cls, g.hero.lvl, g.hero.attr, g.hero.skills, Object.values(g.hero.gear).map(thing), g.bag.map(thing), g.stash.map(t => t.items.map(thing)), more.map(thing), Object.entries(g.mercs || {}).map(([id, m]) => [id, Object.values(m.gear).map(thing)]), whoAsks()]);
  if (j.sig === sig) return j.out; if (j.g !== g) j.out = j.ids = j.done = null; j.sig = sig; j.g = g; const { steps, out } = G.judges(g, whoAsks(), more), own = g, ids = new Set([...pool(), ...more].filter(i => !i.hid).map(i => i.id));
  const go = () => { if (j.sig !== sig || g !== own) { if (g !== own) j.sig = ''; return; } const t = performance.now(); while (steps.length && performance.now() - t < 6) steps.shift()(); if (steps.length) return setTimeout(go, 12); j.out = out; j.ids = ids; j.done = sig; judged.n++; if (k === 'own') { g.spares = g.bag.filter(isSpare).map(i => i.id); if (box.open && emptying && box.querySelector('.sells') && !emptying.plan) emptyBox(); sortNow(); } };
  setTimeout(go, 0); return j.out;
}
// Each goal has one arrow, in a color and with a letter of its own, wherever it shows up. Filled for the current goal, outlined for the others.
const HUES = { dps: ['#ff5f4e', 'D'], tough: ['#45d06f', 'S'], both: ['#f3ead2', 'B'], find: ['#1fcbea', 'F'], life: ['#8fe3a0', 'L'], res: ['#8b9fc4', 'R'], move: ['#c9b48a', 'V'], gold: ['#c99a3c', 'G'], m: ['#a3b4c2', 'M'], e: ['#b8a4b4', 'E'] };
const hueOf = k => HUES[k[1] === ':' ? k[0] : (a => a.k in G.RESIST ? 'res' : a.k)(G.aimOf(k, bySkill))] || HUES.e;
const arrow = (k, full = k === bagRules().main, name = whoName(k)) => { const [c, l] = hueOf(k); return `<svg class="arrow ${full ? 'full' : ''}" viewBox="0 0 22 24" style="--c:${c}" role="img" aria-label="${name}"><title>${full ? `Best for ${name}, your current goal` : `Best for ${name}`}</title><path d="M11 1.5 20.5 11H17V22.5H5V11H1.5Z"/><text x="11" y="19">${l}</text></svg>`; };
const whoName = k => k === 'set' ? 'Gear sets' : k === 'hand' ? 'Builds with an offhand item' : k === 'later' ? 'Later' : k === 'spare' ? 'Spare' : k.startsWith('e:') ? `Equip rules${shelf('equip').all.length > 1 ? `: ${esc(shelf('equip').all.find(x => 'e:' + x.id === k)?.name || '')}` : ''}` : goalName(k);
const ORDER = () => [...wantsAll(), ...shelf('equip').all.map(x => 'e:' + x.id).filter(k => !wantsAll().includes(k)), 'set', 'hand', 'later'];
// The keys of one item: null while it is being worked out, or for an item nobody has revealed.
const whoOf = (it, k = 'own') => { const m = judge(k); return it.hid || !m ? null : m.get(it.id) || []; };
const whoIcon = k => k === 'hand' ? `<i title="The best offhand item for a one-handed weapon">${icon('defence')}</i>` : k === 'set' || k === 'later' ? `<i title="${k === 'set' ? 'Used by a gear set' : 'Better once you can wear it'}">${icon(k === 'set' ? 'sets' : 'level')}</i>` : arrow(k);
// Up to three arrows, then how many more. All goals of the mercenary share one.
function arrows(l, most = 3) { const seen = new Set(), s = ORDER().filter(x => l.includes(x)).filter(x => { const k = x.startsWith('m:') ? 'm' : x; return !seen.has(k) && seen.add(k); }), m = l.filter(x => x.startsWith('m:')); return s.slice(0, most).map(x => x.startsWith('m:') ? arrow(x, false, `Mercenary: ${m.map(k => G.WHO[k].split(': ')[1]).join(', ')}`) : whoIcon(x)).join('') + (s.length > most ? `<b title="${s.slice(most).map(whoName).join(', ')}">+${s.length - most}</b>` : ''); }
function whoMark(it, k = 'own') {
  if (it.hid) return '<span class="who" title="Reveal it to see who would wear it">Reveal</span>'; const l = whoOf(it, k); if (!l) return '<span class="who">…</span>';
  return `<span class="who">${l.length ? arrows(l, 2) : k !== 'ware' && isSpare(it) ? 'Spare' : ''}</span>`;
}
const whoLine = (it, k = 'own') => { const on = Object.values(g.hero.gear).includes(it); if (it.hid) return '<p class="whoby soft">Reveal it to see who would wear it.</p>'; const l = whoOf(it, k); if (!l) return '<p class="whoby soft">Checking who would wear it…</p>';
  const all = ORDER().filter(x => l.includes(x)), h = all.filter(x => !x.startsWith('m:') && x !== 'later'), tint = x => x === 'set' || x === 'hand' ? whoName(x) : `<span class="goal1">${arrow(x)}${whoName(x)}</span>`, m = all.filter(x => x.startsWith('m:')).map(x => G.WHO[x].split(': ')[1]), later = l.includes('later') && !h.length;
  return h.length || m.length || later ? `<p class="whoby">${h.length ? `<span><b>${on ? 'Best you own for' : 'You would wear it for'}</b> ${h.map(tint).join(' ')}</span>` : ''}${m.length ? `<span class="goal1">${arrow('m:damage', false)}<b>Mercenary</b> ${m.join(', ')}</span>` : ''}${later ? '<span><b>Later</b> Better than what you wear once you can wear it</span>' : ''}</p>` : `<p class="whoby soft">${on ? 'You own something better for each of your goals.' : 'None of your goals would wear it. You own something as good or better.'}</p>`; };
const whoFits = (it, k = 'own') => { if (!whoPick.size) return true; const l = whoOf(it, k); return !!l && (whoPick.has('spare') && isSpare(it) || l.some(x => whoPick.has(x))); };
let whoOpen = false;
function whoBar(items, k = 'own') {
  judge(k); const n = x => items.filter(i => { const l = whoOf(i, k); return l && (x === 'spare' ? isSpare(i) : l.includes(x)); }).length, keys = [...ORDER(), ...(k === 'own' ? ['spare'] : [])].map(x => [x, n(x)]).filter(([x, c]) => c || whoPick.has(x)), hits = items.filter(i => whoFits(i, k)).length, hid = items.filter(i => i.hid).length;
  return `<div class="whobar"><button class="btn" data-do="whoopen" aria-expanded="${whoOpen}">${whoPick.size ? `Worn for: ${[...whoPick].map(whoName).join(', ')}` : 'Filter by who would wear it'}</button>${whoPick.size ? `<span class="up">${hits} match${hits === 1 ? '' : 'es'}</span><button class="link" data-do="whonone">Clear</button>` : ''}
  ${whoOpen ? `<div class="chips" role="group" aria-label="Would be worn for">${keys.map(([x, c]) => `<button data-do="whopick" data-v="${x}" aria-pressed="${whoPick.has(x)}">${x === 'spare' ? '' : whoIcon(x)}${whoName(x)}<small class="n">${c}</small></button>`).join('') || `<span class="soft">${judged[k].out ? 'Nothing here would be worn.' : 'Checking…'}</span>`}</div><p class="soft small">Pick one or more. Only the best item for each place counts, out of everything you own${k === 'ware' ? ' and what is for sale' : ''}.${hid ? ` ${hid} unrevealed ${hid > 1 ? 'items are' : 'item is'} left out.` : ''}</p>` : ''}</div>`;
}
// ---------- the bag sorts itself ----------
// The current goal's best gear stays in the bag or is worn, the best for the other goals goes to the stash, the rest is sold. Goals are keys of G.aimOf, `m:`
// goals of a mercenary, and `e:` Equip rulesets. when: found (each find), full, or left (that many places are free).
const OTHERS = ['damage', 'survive', 'even', 'find', 'm:damage', 'm:survive', 'm:even'], freshBag = on => ({ v: 2, on, when: 'left', left: 5, town: true, main: 'damage', also: [], lean: 1, tab: 0 });
// Heroes from before started with every goal on. Who never changed that list keeps only the current goal and the one of their mercenary.
function leaner() {
  const b = mine.bag; if (!b || b.lean) return; b.lean = 1; const all = [b.main, ...b.also]; if (!OTHERS.every(k => all.includes(k)) || all.some(k => !OTHERS.includes(k))) return;
  const m = g.merc && mine.auto.merc?.on && mine.auto.merc.how, k = `m:${m}`; b.also = m && OTHERS.includes(k) ? [k] : []; b.v = 1; // the list is shown once more, since more gets sold now
}
const bagRules = () => mine.bag ||= freshBag(false), near = () => inTown() || S.stashNear(g), wantsAll = () => [bagRules().main, ...bagRules().also];
const STRICT = { life: 'life', tough: 'toughness', find: 'magic find', res: 'lowest resistance', ...G.RESIST, move: 'movement speed', gold: 'gold found' };
function goalName(k) {
  if (G.WHO[k] && k !== 'damage' && k !== 'even') return G.WHO[k]; if (k.startsWith('e:')) return whoName(k); const a = G.aimOf(k, bySkill), skill = G.MEASURES.dps.pick[a.el] || SKILLS[a.el]?.name;
  return a.strict ? a.k === 'dps' ? `Most damage with ${skill}` : `Most ${STRICT[a.k]}` : `${G.DRESS[a.how][0]} with ${skill}`;
}
// All goals that can be picked, in groups. The current goal is always one of the hero's own.
const goalList = own => { const other = Object.keys(G.MEASURES.dps.pick).filter(k => k !== bySkill); return Object.entries({ 'Keeps at least 60% of the rest': ['damage', 'survive', 'even', 'find', ...other.map(k => `damage:${k}`)], 'Strict: the absolute most': [`!dps:${bySkill}`, ...Object.keys(STRICT).map(k => `!${k}`), ...other.map(k => `!dps:${k}`)], ...(own ? {} : { Mercenary: ['m:damage', 'm:survive', 'm:even'], 'Equip rulesets': shelf('equip').all.map(x => `e:${x.id}`) }) }); };
const goalOptions = (on, own, skip = []) => goalList(own).map(([t, l]) => { const left = l.filter(k => !skip.includes(k)); return left.length ? `<optgroup label="${t}">${left.map(k => `<option value="${k}" ${k === on ? 'selected' : ''}>${goalName(k)}</option>`).join('')}</optgroup>` : ''; }).join('');
// Items that sorting itself stored carry the hero they were stored for in `auto`, so they are judged again later. What the player stored by hand never is.
const stored = () => plainTabs().flatMap(t => t.items).filter(i => i.auto === g.hero.cls);
// "Always keep" protects the best items of each kind that its rule matches, as many as can be worn, by the current goal and then by level and roll.
function always(it, r) {
  const slot = it.slot, places = Object.keys(SLOTS).filter(k => k.replace(/\d/, '') === slot), a = G.aimOf(bagRules().main, bySkill), worth = i => a && !G.blocked(g, i, places[0]) ? G.about(g, i, places[0]).after(a.k, a.el) : 0;
  const l = [...g.bag, ...plainTabs().flatMap(t => t.items)].filter(i => !i.hid && i.slot === slot && callRule(i) === r).map(i => [i, worth(i)]).sort((x, y) => Math.abs(y[1] - x[1]) > .01 ? y[1] - x[1] : y[0].il - x[0].il || y[0].gr - x[0].gr || x[0].id - y[0].id);
  return l.slice(0, r.top || places.length).some(([i]) => i === it);
}
// A loot rule in words, whatever page is open.
const lootSay = r => { const was = book; book = 'loot'; try { return saying(r).replace(/<br>/g, ' '); } finally { book = was; } };
// The goals that really need an item. Equip rules only count while they put things on, so not beside auto-equip. A side goal only counts when the item does clearly more for it than what is worn.
const CLEAR = 1.05;
function usesOf(it) {
  const rests = mine.auto.best?.on || !mine.auto.wear, { main } = bagRules();
  return (judged.own.out?.get(it.id) || []).filter(k => {
    if (k.startsWith('e:')) return !rests || wantsAll().includes(k); if (k === main || k.startsWith('m:')) return true; const a = G.aimOf(k, bySkill); if (!a || G.blocked(g, it)) return true;
    const base = a.k === 'find' || a.k === 'gold' ? 100 : 0, now = base + G.measure(g, g.hero.gear, a.k, a.el), then = base + G.about(g, it).after(a.k, a.el); return then >= Math.max(now * CLEAR, now + (a.k in G.RESIST || a.k === 'res' ? 3 : 0));
  });
}
// How many items in the bag and the stash a goal keeps, and how many of them no other goal needs.
function keptFor(k) { const l = [...g.bag, ...stored()].filter(i => !i.hid).map(usesOf).filter(u => u.includes(k)); return { n: l.length, only: l.filter(u => u.length === 1).length }; }
const keptSay = k => { if (!known()) return 'Checking…'; const { n, only } = keptFor(k); return n ? `Keeps ${many2(n, 'item')}${only && n > only ? `, ${only} only for this` : ''}` : 'Keeps nothing right now'; };
// What an item is the best for, in words: "Best helm for Survival", or one of two or three where that many can be worn.
function bestSay(it, keys) {
  const n = Object.keys(SLOTS).filter(k => k.replace(/\d/, '') === it.slot).length, what = Content.slotOf(it).toLowerCase().replace('armour', 'armor'), goals = keys.filter(k => !['later', 'set', 'hand'].includes(k)).sort((a, b) => ORDER().indexOf(a) - ORDER().indexOf(b)).map(whoName);
  return goals.length ? `${n > 1 ? `One of the ${n === 2 ? 'two' : 'three'} best ${{ ring: 'rings', charm: 'charms' }[it.slot] || what}` : `Best ${what}`} for ${goals.slice(0, 2).join(', ')}${goals.length > 2 ? ` and ${goals.length - 2} more` : ''}` : keys.includes('set') ? 'Used by a gear set' : keys.includes('hand') ? 'Best shield for a one-handed weapon' : 'Better once you can wear it';
}
// ---------- great finds ----------
// The guard in sim.js keeps great finds from being sold. Beyond the most that may be kept, the weakest are sorted like any other item.
// Only finds with no other reason to stay count: not worn, locked, stored by hand, or used by a goal or a gear set.
const GUARDS = [['Off', ''], ['Top 5%', '1 in 20'], ['Top 1%', '1 in 100'], ['Top 0.1%', '1 in 1,000']];
const greatSay = it => `${['', 'Great', 'Superb', 'Extraordinary'][S.prized(it)]} find, top ${[0, 5, 1, .1][S.prized(it)]}% for its level`;
let spill = { key: '', out: new Set() }; const pushed = new WeakSet();
const worthKeeping = it => it.il + 15 * S.prized(it); // each star is worth 15 levels, so old finds make room for new ones
function excess() {
  const { from, most } = S.guardOf(g), key = [g.tick, g.bag.length, ...g.stash.map(t => t.items.length), pool().filter(i => i.lock).length, from, most, judged.n].join(); if (spill.key === key && spill.g === g) return spill.out; if (!from) return (spill = { key, g, out: new Set() }).out;
  const all = [...g.bag, ...stored()]; if (all.map(peek).includes(undefined)) return new Set(); // nothing is too much until all are judged
  spill = { key, g, out: new Set() }; const l = all.filter(i => S.prized(i) >= from && !i.lock && !i.stay && !i.word && !i.cor && !spoken(i) && !usesOf(i).length).sort((a, b) => worthKeeping(b) - worthKeeping(a) || b.gr - a.gr || a.id - b.id).slice(most);
  for (const i of l) pushed.add(i); return spill.out = new Set(l);
}
function guardBox() {
  const { from, most } = S.guardOf(g); return `<section class="opt guards"><h4>Keep great finds</h4><div class="chips">${GUARDS.map(([t], i) => chip('guard', i, from === i, t)).join('')}</div><p class="soft small">${from ? `The best ${GUARDS[from][1]} finds of their level, for any class and build, go to your stash instead of being sold or given away.` : 'Great finds are sorted like any other item.'}</p>${from ? `<h4>At most</h4><div class="chips">${S.GUARD.sizes.map(n => chip('guardmost', n, most === n, n)).join('')}</div><p class="soft small">With more than ${most}, the weakest are sorted like any other item. What you wear, lock or use for a goal doesn't count.</p>` : ''}</section>`;
}
// Where one item goes, and why. Null while it is not known yet. A great find that would be sold is stored.
function fateOf(it, best) { const f = fateBy(it, best); return f?.to === 'sell' && S.guarded(g, it) ? { to: 'stash', why: greatSay(it) } : f; }
function fateBy(it, best) {
  if (it.hid) return { to: 'keep', why: 'Not revealed yet' }; if (it.lock) return { to: 'keep', why: 'Locked' }; if (spoken(it)) return { to: 'keep', why: waiting(it.id) ? 'About to be worn' : 'In a saved gear set or asked for' }; if (it.stay) return { to: 'keep', why: 'You took it back or bought it' };
  if (best?.has(it)) return { to: 'uniq', why: `Best roll of this unique, ${rollOf(it)}%` };
  // "Better than what you wear" alone doesn't fill the stash: the goals below compare it with everything else you own.
  const rule = callRule(it), j = judged.own; if (!it.word && !it.cor && rule?.a === 'sell' && !S.guarded(g, it)) return { to: 'sell', why: 'Your loot filter sells it' };
  if (!j.ids?.has(it.id)) return null; const l = usesOf(it), { main } = bagRules(); if (l.includes(main)) return { to: 'keep', why: bestSay(it, [main]), keys: [main] };
  if (more1.has(it)) return { to: 'stash', why: 'An additional copy your rules for uniques keep' }; if (rule?.a === 'hold' && !l.length) return { to: 'stash', why: `Your rule keeps it until you sell it: ${lootSay(rule)}` };
  const extra = it.rar === 3 && rule?.a !== 'hold' && twins(it).some(o => ahead(o, it)); if (l.length && !extra) return { to: 'stash', why: bestSay(it, l), keys: l };
  if (rule?.a === 'always' && it.rar === 3 && names(rule, ['owned', 'beat', 'beats'])) return { to: 'stash', why: `Your rule always keeps it: ${lootSay(rule)}` }; if (extra && rule?.a !== 'always') return { to: 'sell', why: 'You own a better copy' };
  if (rule?.a === 'always' && always(it, rule)) return { to: 'stash', why: `Your rule always keeps it: ${lootSay(rule)}` };
  // What a teammate sent stays as long as the reason for it does.
  if (it.sent && !extra) { const why = party.useful(it); if (why) return { to: 'keep', why: `${esc(it.from)} sent it: ${why}` }; }
  return it.cor ? { to: 'stash', why: 'Corrupted items are never sold by themselves' } : it.asc ? { to: 'stash', why: 'Reforged, blessed and God-Chosen items are never sold by themselves' } : it.word ? { to: 'stash', why: 'Rune word items are never sold' } : { to: 'sell', why: `Not as good for ${goalName(main)}${bagRules().also.length ? ' or your other goals' : ''}` };
}
const known = () => { judge(); return !!judged.own.out && judged.own.done === judged.own.sig; };
// Everything in the bag with where it goes, and the weaker uniques that a better one pushes out of the stash.
let more1 = new Set(); // the extra copies of the plan being made
function sortPlan() { const u = planUniques(), best = new Set(u.put); more1 = extras(best); const all = allStash ? plainTabs().flatMap(t => t.items).filter(i => !i.lock && !i.hid && i.rar < 3) : stored();
  return handOver([...[...g.bag, ...u.out].map(it => ({ it, ...(fateOf(it, best) || { to: 'keep', why: 'Not checked yet' }) })), ...all.filter(i => !best.has(i)).map(it => ({ it, from: 'stash', ...fateOf(it, best) })).filter(x => x.to === 'sell')]); }
let allStash = false; // while the player looks at a check of the whole stash
let fated = { key: '' };
function fates() { const key = JSON.stringify([judged.own.done, bagRules().main, !!mine.auto.best?.on, mine.loot, S.guardOf(g), g.stash.find(t => t.uniq)?.keep, g.bag.map(i => [i.id, i.stay, i.no?.length]), !!mine.bag?.share && party.sharing]); if (fated.key !== key || fated.g !== g) fated = { key, g, all: judged.own.out ? new Map(sortPlan().map(x => [x.it.id, x])) : new Map() }; return fated.all; }
const seenNew = () => bagRules().v === 2; // heroes from before the repeated check see its list once before anything is sold
const isSpare = it => g.bag.includes(it) && !it.lock && !spoken(it) && fates().get(it.id)?.to === 'sell';
// Both lists keep the last 50, newest first. A sold item is kept whole, so it can come back.
const MEMORY = 50, stamp = () => Math.round(g.tick / TPS);
function logSold(it, gold, why, by = 0) { if (pushed.has(it) && why !== 'You sold it') why += `. You keep ${S.guardOf(g).most} greater finds`; mine.gone = [{ it, gold, why, at: stamp(), by }, ...(mine.gone || [])].slice(0, MEMORY); }
function sellOne(it, why, by) { const was = g.gold; S.sell(g, it.id); if (g.bag.includes(it)) return false; logSold(it, g.gold - was, why, by); return true; }
function putAway(it, first = bagRules().tab, auto = false) {
  const tabs = [...g.stash.keys()].filter(t => !g.stash[t].uniq).sort((a, b) => (b === first) - (a === first) || a - b), t = g.stash[tabs.find(t => g.stash[t].items.length < STASH.size)], i = g.bag.indexOf(it); if (!t || i < 0 || !near()) return false;
  g.bag.splice(i, 1); t.items.push(it); if (auto) it.auto = g.hero.cls; else delete it.auto; for (const k in g.wait) if (g.wait[k] === it.id) delete g.wait[k]; return true;
}
function takeOut(id) { const t = g.stash.find(t => t.items.some(i => i.id === id)); if (!t || !near() || g.bag.length >= S.bagSize(g)) return false; const it = t.items.splice(t.items.findIndex(i => i.id === id), 1)[0]; it.stay = 1; delete it.auto; g.bag.push(it); return true; }
const logStowed = (it, why, keys) => { mine.stowed = [{ id: it.id, name: it.name, gr: it.gr, why, keys, at: stamp() }, ...(mine.stowed || []).filter(x => x.id !== it.id)].slice(0, MEMORY); };
const scrolled = () => [box, ...box.querySelectorAll('*')].find(n => n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(n).overflowY)) || box;
let batch = 0, wantSort = false, noRoom = '';
// Carries the plan out. Whatever finds no place in the stash stays in the bag and is never sold.
function sortBag(plan, off = new Set()) {
  const by = ++batch, skip = x => off.has(x.it.id), done = { sold: 0, gold: 0, kept: 0, left: 0 }; if (plan.some(x => x.to === 'uniq' && !skip(x))) { const f = fileUniques([], off); for (const it of f.put) logStowed(it, `Best roll of this unique, ${rollOf(it)}%`); done.kept += f.put.length; }
  for (const x of plan) { if (skip(x)) continue; if (x.from) { const t = near() && plainTabs().find(t => t.items.includes(x.it)), at = t ? t.items.indexOf(x.it) : -1; if (at < 0 || x.to !== 'sell' || x.it.lock || spoken(x.it)) continue; t.items.splice(at, 1); g.bag.push(x.it); if (sellOne(x.it, `${x.why}. It was in your stash`, by)) { done.sold++; done.gold += mine.gone[0].gold; } else { g.bag.splice(g.bag.indexOf(x.it), 1); t.items.splice(at, 0, x.it); } continue; }
    if (!g.bag.includes(x.it)) continue; if (x.to === 'stash') { if (putAway(x.it, bagRules().tab, true)) { logStowed(x.it, x.why, x.keys); done.kept++; } else done.left++; } else if (x.to === 'sell' && !x.it.lock && !spoken(x.it) && sellOne(x.it, x.why, by)) { done.sold++; done.gold += mine.gone[0].gold; } }
  if (done.sold || done.kept) { if (!g.bag.some(i => i.id === item)) item = 0; Sound.play({ k: 'buy' }); store(); } return done;
}
const sorted = d => [d.sold && `Sold ${many2(d.sold, 'item')} for ${d.gold} gold`, d.kept && `${d.sold ? 's' : 'S'}tored ${d.kept}`].filter(Boolean).join(', ');
const fullSay = n => `Your stash is full. ${many2(n, 'item')} stayed in your bag`;
// Runs by itself once the marks are up to date, never while a window or a trade is open.
function sortSoon(come) { const b = bagRules(), left = S.bagSize(g) - g.bag.length; if (b.on && (come ? b.town : b.when === 'found' || left <= (b.when === 'full' ? 0 : b.left))) { wantSort = true; if (known()) sortNow(); } }
function sortNow() {
  if (!wantSort) return; if (box.open || party.busy) return; wantSort = false;
  if (!seenNew()) { if (!askedNew || g.bag.length >= S.bagSize(g)) { askedNew = true; toast('Bag sorting now checks every item again and keeps only what a goal uses. <u>See the list first</u>', 'tap', 'emptybag'); } return; }
  const d = sortBag(sortPlan()), full = d.left ? `${d.left}` : '';
  if (full && noRoom !== full) toast(fullSay(d.left), 'tap', 'tostash1'); noRoom = full; if ((d.sold || d.kept) && (bagRules().when !== 'found' || d.sold + d.kept > 1)) toast(`${sorted(d)}. <u>See them</u>`, 'tap', d.sold ? 'tosold' : 'tostowed');
}
let askedNew = false, checked = '';
// What sorting stored is judged again whenever something changed: better gear, another goal or filter, a new level, a town visit.
function recheck() {
  if (!g || !mine.bag?.on || !seenNew() || box.open || party.busy || home || !known()) return; const key = `${judged.own.done}|${!!mine.auto.best?.on}|${JSON.stringify([mine.loot, S.guardOf(g)])}`; if (key === checked) return; checked = key;
  const plan = sortPlan().filter(x => x.from); if (!plan.length) return; const d = sortBag(plan); if (d.sold) toast(`Sold ${many2(d.sold, 'item')} from your stash that no goal uses any more, for ${d.gold} gold. <u>See them</u>`, 'tap', 'tosold');
}
setInterval(recheck, 5000);
// Items nobody here needs can go to teammates by themselves. Off until the player switches it on. What came from a teammate is never passed on.
const shareBox = () => { const b = bagRules(); return `<section class="opt"><h4>Spare items</h4><div class="row"><label for="bgshare"><strong>Give spare items to teammates</strong><br><span class="soft">What neither you nor your mercenary needs goes to the teammate it helps most, before it would be sold</span></label><input class="sw" type="checkbox" id="bgshare" data-bag="share" ${b.share ? 'checked' : ''}></div><div class="row"><label for="bgtake"><strong>Take what teammates send</strong><br><span class="soft">Only what is better for you or what your loot filter asks for</span></label><input class="sw" type="checkbox" id="bgtake" data-bag="take" ${b.take === false ? '' : 'checked'}></div><p class="soft small">Locked, worn, unrevealed and rune word items stay, and so does what a gear set uses, what you bought and what you stored yourself.</p>${tab === 'bag' && bagView === 'shared' ? '' : '<div class="btns"><button class="btn" data-do="toshared">Given and received</button></div>'}</section>`; };
function takerOf(it) {
  if (!mine.bag?.share || !party.sharing || it.hid || it.lock || it.word || it.cor || it.asc || it.stay || it.from || spoken(it) || S.guarded(g, it)) return null;
  const how = g.merc && mine.auto.merc?.on && mine.auto.merc.how; if (how && G.helps(g, whoAsks(), it, 'm:' + how)) return null; return party.taker(it);
}
// Turns "sell" into "give" where a teammate has a use for it. A few items wait here while that teammate has no room.
const WAITING = 5;
function handOver(plan) {
  if (!mine.bag?.share || !party.sharing) return plan; let n = 0;
  return plan.flatMap(x => { const t = x.to === 'sell' && takerOf(x.it); if (!t) return [x]; if (!t.full) return [{ ...x, to: 'give', who: t.who, name: t.name, why: `For ${esc(t.name)}: ${t.why}`, say: t.why }]; if (x.from) return []; return ++n <= WAITING ? [{ ...x, to: 'keep', why: `Waits for room in ${esc(t.name)}'s bag: ${t.why}` }] : [x]; });
}
function shareNow() {
  if (!g || !mine.bag?.share || !party.sharing || party.busy || home || box.open || !known()) return; let n = 0;
  for (const x of sortPlan()) { if (x.to !== 'give' || x.from && !near()) continue; if (party.send(x.it, { who: x.who, why: x.say }) && ++n >= 3) break; }
}
setInterval(shareNow, 2000);
const logShared = (it, got, name, why, auto) => { mine.shared = [{ it: { ...it }, got: !!got, name, why, auto: !!auto, at: stamp() }, ...(mine.shared || [])].slice(0, MEMORY); store(); };
function sharedPage() {
  const l = mine.shared || []; return `${shareBox()}${l.length ? `<h3>Given and received</h3><ul class="log">${l.map(x => logRow(x.it, `${x.got ? 'From' : 'To'} ${esc(x.name)}${x.why ? `: ${x.why}` : ''}`, `${rollSay(x.it)}, ${ago(x.at)}`, `<span class="${x.got ? 'up' : 'soft'}">${x.got ? 'Received' : 'Given'}</span>`)).join('')}</ul>` : '<p class="soft">Nothing given or received yet.</p>'}`;
}
// ---------- its pages: the bag, how it sorts, and what it did ----------
let bagView = 'items', emptying = null;
const VIEWS = { items: 'Items', sort: 'Sorting', sold: 'Recently sold', stowed: 'Recently stashed', shared: 'Given and received' }, WHEN = { found: 'Each find', full: 'Bag is full', left: 'Few places left' };
const bagTabs = () => `<div class="tabs bagtabs">${Object.entries(VIEWS).map(([k, t]) => `<button data-do="bagview" data-v="${k}" aria-pressed="${bagView === k}">${t}</button>`).join('')}</div>`;
const runsWhen = () => { const b = bagRules(); return `${{ found: 'as soon as you find something', full: 'when your bag is full', left: `when ${many2(b.left, 'place')} ${b.left > 1 ? 'are' : 'is'} left` }[b.when]}${b.town ? ' and on every town visit' : ''}`; };
function emptyBar() {
  const ready = known(), l = ready ? [...fates().values()] : [], n = k => l.filter(x => x.to === k).length, sell = n('sell'), stow = n('stash') + n('uniq'), give = n('give'), b = bagRules();
  return `<div class="sellbar"><button class="btn go" data-do="emptybag">Empty bag</button><button class="btn" data-do="sellbox" data-v="kind">Sell by kind</button><p class="soft small">${ready ? sell + stow + give ? `${[sell && `${sell} to sell`, give && `${give} for teammates`, stow && `${stow} to store`].filter(Boolean).join(', ')}. You see the list first.` : 'Nothing to sell or store right now.' : 'Checking your bag…'} ${b.on ? seenNew() ? `It also sorts itself ${runsWhen()}.` : 'Sorting by itself waits until you have seen this list once.' : ''}</p></div>`;
}
function sortPage() {
  const b = bagRules(), keep = uniqTab().keep, dressing = mine.auto.best?.on; return `${goalBar()}<section class="opt"><h3 class="goal1">${arrow(b.main)}Your current goal</h3><label class="hide" for="bgmain">Current goal</label><select id="bgmain" data-bag="main">${goalOptions(b.main, true)}</select><p class="soft small">${keptSay(b.main)}${dressing ? ' besides what you wear' : ''}.</p><p class="soft small">Its best gear stays in your bag${dressing ? ' and is put on at once' : ''}. A strict goal takes the absolute most of one thing, even if you lose a lot of the rest.</p><p class="soft small">Damage goes by ${DEALS()[mine.aim] ? DEALS()[bySkill] : `your primary attack, ${DEALS()[bySkill]}`}. <button class="link" data-do="toaim">Change</button></p>
  <h3>Also collect for</h3>${b.also.length ? `<ul class="goals">${b.also.map((k, i) => `<li><span class="goal1">${arrow(k)}<span>${goalName(k)}<small class="soft">${keptSay(k)}</small></span></span><button class="link" data-do="bgdrop" data-v="${i}" aria-label="Remove ${goalName(k)}">Remove</button></li>`).join('')}</ul>` : '<p class="soft">Nothing yet. Add a goal if you want to collect gear for another build.</p>'}${known() ? (l => l.length ? `<p class="soft small">Also kept: ${l.join(', ')}.</p>` : '')([['set', 'for gear sets'], ['hand', 'shields for a one-handed weapon'], ['later', 'for when you can wear them'], ...shelf('equip').all.filter(x => !wantsAll().includes('e:' + x.id)).map(x => ['e:' + x.id, `for ${whoName('e:' + x.id)}`])].map(([k, t]) => [keptFor(k).n, t]).filter(([n]) => n).map(([n, t]) => `${n} ${t}`)) : ''}<label class="hide" for="bgadd">Add a goal</label><select id="bgadd" data-bag="add"><option value="">Add a goal</option>${goalOptions('', false, wantsAll())}</select><p class="soft small">Their best gear goes to your stash, and is sold again once you own something better. Everything else is sold.</p></section>
  <section class="opt"><div class="row"><label for="bgon"><strong>Sort by itself</strong><br><span class="soft">${b.on ? `Runs ${runsWhen()}` : 'Off. You see what it would do before it starts.'}</span></label><input class="sw" type="checkbox" id="bgon" data-bag="on" ${b.on ? 'checked' : ''}></div>
  ${b.on ? `<h4>When</h4><div class="chips">${Object.entries(WHEN).map(([k, t]) => chip('bgwhen', k, b.when === k, t)).join('')}</div>${b.when === 'left' ? `<div class="seek"><label for="bgleft">Places left</label><input class="field" id="bgleft" type="number" inputmode="numeric" min="1" max="${S.bagSize(g) - 5}" value="${b.left}" data-bag="left"></div>` : ''}<div class="row"><label for="bgtown"><strong>On every town visit too</strong></label><input class="sw" type="checkbox" id="bgtown" data-bag="town" ${b.town ? 'checked' : ''}></div>` : ''}
  ${plainTabs().length > 1 ? `<div class="seek"><label for="bgtab">Stash tab to fill first</label><select id="bgtab" data-bag="tab">${g.stash.map((t, i) => t.uniq ? '' : `<option value="${i}" ${b.tab === i ? 'selected' : ''}>${esc(t.name)}, ${t.items.length} of ${STASH.size}</option>`).join('')}</select></div>` : ''}
  <div class="row"><div><strong>Uniques</strong><br><span class="soft">The best ${keep.n > 1 ? `${keep.n} rolls` : 'roll'} of each ${keep.n > 1 ? 'go' : 'goes'} to a stash of their own</span></div><button class="btn" data-do="touniq">Change</button></div></section>${guardBox()}${shareBox()}
  <h3>What goes first</h3><p class="soft">Worn, locked and unrevealed items, saved gear sets and what you take back or buy stay where they are. Then your loot filter sells what it is told to sell, except great finds. Of the rest, only the best for a goal (at least 5% better than what you wear, for the goals you also collect for), a gear set or your Equip rules is kept, great finds are stored, and everything else is sold. A loot rule set to “Always keep the best” protects the best items of each kind it matches, as many as you choose. One set to “Keep until I sell it” protects everything it matches.</p><p class="soft">Equip rules only keep things while they are switched on and auto-equip is off. What sorting stored is checked again when you find better gear, change a goal or your filter, or gain a level. What you put in the stash yourself is left alone. Rune word items are never sold.</p><div class="btns"><button class="btn go" data-do="emptybag">Empty bag</button><button class="btn" data-do="toloot">Loot filter</button><button class="btn" data-do="checkstash">Check my whole stash</button></div>`;
}
const logRow = (it, why, extra, btn) => `<li><span class="niche r${it.word ? 'w' : it.rar}">${pic(it)}</span><span><strong class="r${it.word ? 'w' : it.rar}">${esc(it.name)}</strong><span class="soft">${why}</span><span class="soft">${extra}</span></span>${btn}</li>`;
const ago = at => { const m = Math.floor((stamp() - at) / 60); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : `${Math.floor(m / 60)} h ago`; };
function soldPage() {
  const l = mine.gone || [], last = l.filter(x => x.by && x.by === l[0]?.by), sum = last.reduce((n, x) => n + x.gold, 0), full = g.bag.length >= S.bagSize(g); return l.length ? `<p class="soft">The last ${MEMORY} items, for the price they sold for. What you buy back stays in your bag until you sell it yourself.</p>${last.length > 1 ? `<div class="btns"><button class="btn" data-do="buybackall" ${g.gold >= sum && g.bag.length + last.length <= S.bagSize(g) ? '' : 'disabled'}>Buy back the last ${last.length} for ${sum} gold</button></div>` : ''}<ul class="log">${l.map((x, i) => logRow(x.it, x.why, `${rollSay(x.it)}, ${ago(x.at)}`, `<button class="btn" data-do="buyback" data-v="${i}" ${g.gold >= x.gold && !full ? '' : 'disabled'}>${x.gold} gold</button>`)).join('')}</ul>${full ? '<p class="down">Your bag is full.</p>' : ''}` : '<p class="soft">Nothing sold yet. What you or your rules sell shows up here, and you can buy it back.</p>';
}
const inStash = x => g.stash.flatMap(t => t.items).find(i => i.id === x.id && i.name === x.name && i.gr === x.gr);
function stowedPage() {
  const l = (mine.stowed || []).map(x => [x, inStash(x)]).filter(([, it]) => it), full = g.bag.length >= S.bagSize(g); return l.length ? `<p class="soft">What you take back stays in your bag until you store it yourself.</p><ul class="log">${l.map(([x, it]) => logRow(it, `${x.keys ? `<span class="who">${arrows(x.keys)}</span>` : ''}${x.why}`, `${rollSay(it)}, ${esc(tabOf(it).name)}, ${ago(x.at)}`, `<button class="btn" data-do="takeback" data-v="${it.id}" ${near() && !full ? '' : 'disabled'}>Take back</button>`)).join('')}</ul>${full ? '<p class="down">Your bag is full.</p>' : ''}<div class="btns"><button class="btn" data-do="tostash1">Open the stash</button></div>` : '<p class="soft">Nothing stored yet. What sorting puts in your stash shows up here.</p>';
}
// Buys back for the same gold, while gold, room and the stones that were in it are there. Its stones leave the pouch again.
function buyBack(list) {
  let n = 0; for (const x of list) {
    const need = {}; if (!x.it.word) for (const s of x.it.set || []) need[s] = (need[s] || 0) + 1; const no = g.gold < x.gold ? 'You do not have enough gold' : g.bag.length >= S.bagSize(g) ? 'Your bag is full' : Object.entries(need).some(([s, k]) => (g.stones[s] || 0) < k) ? 'You have already used the stones from it' : ''; if (no) { toast(no); break; }
    g.gold -= x.gold; for (const s in need) g.stones[s] -= need[s]; x.it.stay = 1; g.bag.push(x.it); mine.gone = mine.gone.filter(y => y !== x); n++;
  }
  if (n) { store(); toast(`${many2(n, 'item')} back in your bag`); }
}
// The list before anything happens. `turn` also switches it on.
function emptyBox(turn = emptying?.turn, all = emptying?.all) {
  const fresh = !emptying || !box.open || !box.querySelector('.sells'), at = fresh ? 0 : scrolled().scrollTop; if (fresh) emptying = { turn, all, off: new Set() }; allStash = false;
  if (!known()) { emptying.plan = null; return ask('Empty bag', '<div class="sells"><p class="soft">Checking who would wear what…</p></div>', { stop: false }); }
  allStash = !!emptying.all; const { off } = emptying, plan = emptying.plan ||= sortPlan(), part = (t, ks, say) => { const l = plan.filter(x => ks.includes(x.to)); return l.length ? `<h3>${t}<span class="soft"> ${l.length}</span></h3><p class="soft small">${say}</p><ul>${l.map(x => { const { it } = x, out = off.has(it.id), c = `r${it.word ? 'w' : it.rar}`, fixed = x.to === 'keep'; return `<li class="${out ? 'out' : ''}"><button class="pickit" role="checkbox" aria-checked="${!out}" data-do="emptypick" data-v="${it.id}" ${fixed ? 'disabled' : ''}>${fixed ? '<i></i>' : '<i class="tickbox"></i>'}<span class="niche ${it.hid ? 'r' + it.rar : c}">${it.hid ? '<span class="mark">?</span>' + glint(it) : pic(it)}</span><span><strong class="${c}">${it.hid ? Content.unnamed(it) : esc(it.name)}</strong>${x.keys ? `<span class="who">${arrows(x.keys)}</span>` : ''}<span class="soft">${x.why}${x.from ? '. In your stash' : ''}${x.to === 'sell' ? `, ${S.price(it)} gold` : ''}</span></span></button></li>`; }).join('')}</ul>` : ''; };
  const go = plan.filter(x => x.to !== 'keep' && !off.has(x.it.id)), sell = go.filter(x => x.to === 'sell'), give = go.filter(x => x.to === 'give').length, stow = go.length - sell.length - give, gold = sell.reduce((n, x) => n + S.price(x.it), 0), room = plainTabs().reduce((n, t) => n + STASH.size - t.items.length, 0), over = go.filter(x => x.to === 'stash').length - room;
  allStash = false; ask(turn ? 'What sorting would do now' : emptying.all ? 'Check bag and stash' : 'Empty bag', `<div class="sells">${part('Sell', ['sell'], `${emptying.all ? 'Your bag and your whole stash, judged for this hero only. Untick what another hero needs. ' : ''}No goal uses these, or your loot filter sells them. You can buy back the last ${MEMORY}.`)}${part('Give to teammates', ['give'], 'Nobody here needs these. Untick what you want to keep.')}${part('Store', ['uniq', 'stash'], 'Goes to your stash.')}${part('Stay in your bag', ['keep'], `For your current goal, ${goalName(bagRules().main)}, or left alone.`)}${plan.length ? '' : `<p>${emptying.all ? 'Nothing to sell.' : 'Your bag is empty.'}</p>`}</div>${over > 0 ? `<p class="down">Your stash has room for ${room}. ${many2(over, 'item')} will stay in your bag.</p>` : ''}
  <div class="btns keep"><button class="btn go" data-do="emptygo" ${go.length || turn ? '' : 'disabled'}>${turn ? go.length ? 'Turn on and do this now' : 'Turn on' : go.length ? [sell.length && `Sell ${sell.length} for ${gold} gold`, give && `${sell.length ? 'g' : 'G'}ive ${give}`, stow && `${sell.length || give ? 's' : 'S'}tore ${stow}`].filter(Boolean).join(', ') : 'Nothing to do'}</button><button class="btn" data-do="close">${turn ? 'Leave it off' : 'Cancel'}</button></div>`, { stop: false }); scrolled().scrollTop = at;
}
// ---------- the stash for uniques ----------
// A tab of its own, with a place for each unique. It keeps the best rolls, as many of each as the player wants. What is chosen for it lies
// in the tab, because the heroes share one stash: { n, min, own: { id: { n, min, by, need: [{ k, op, n }] } } }.
const plainTabs = () => g.stash.filter(t => !t.uniq);
function uniqTab() {
  let t = g.stash.find(t => t.uniq); if (!t) g.stash.push(t = { name: 'Uniques', uniq: 1, items: [] }); t.keep ||= { n: 1, min: 0, own: {} };
  for (const it of t.items.filter(i => i.rar !== 3)) { const to = plainTabs().find(x => x.items.length < STASH.size)?.items || (g.bag.length < S.bagSize(g) ? g.bag : null); if (to) { t.items.splice(t.items.indexOf(it), 1); to.push(it); } } // a change of gear can leave other things here
  return t;
}
const uniqOf = id => UNIQUES.find(u => u[6] === id), planOf = u => { const { keep } = uniqTab(); return { n: keep.n, min: keep.min, by: keep.by || 'q', need: [], ...keep.own[u] }; };
// Every line with its lowest and highest roll, at any item level.
const spanOf = u => Object.fromEntries(Object.keys(u[4]).filter(k => STATS[k]).map(k => { const l = Array.from({ length: Content.uniqueMake(u, 999) + 1 }, (_, m) => Content.uniqueStats(u, m, S.zoneLevel(0, S.perilOpen(g)) + 4)[k]); return [k, [Math.min(...l.map(x => x[0])), Math.max(...l.map(x => x[1]))]]; }));
const bare = t => String(t).replace(/<[^>]*>/g, ''), rollOf = it => { const u = uniqOf(it.u); return u && Object.values(u[4]).some(([a, b]) => b > a) ? Math.max(0, Math.min(100, Math.round(it.gr * 2 - 100))) : 100; };
const meets = (it, { k, op, n }) => { const v = it.st[k] || 0; return { '>': v > n, '<': v < n, '=': v === n, '>=': v >= n, '<=': v <= n, '!=': v !== n }[op]; };
const passes = (it, p) => rollOf(it) >= p.min && p.need.every(c => meets(it, c));
const ranked = p => (a, b) => (p.by === 'il' ? b.il - a.il : p.by === 'q' || p.by === 'each' ? 0 : (b.st[p.by] || 0) - (a.st[p.by] || 0)) || rollOf(b) - rollOf(a) || b.il - a.il;
const fileable = it => it.rar === 3 && uniqOf(it.u) && !it.hid && !it.lock && !spoken(it), strays = () => plainTabs().flatMap(t => t.items).filter(fileable);
// Extra copies for the normal stash: { on, n, any, need: [{ k, op, n }] }. A condition is the roll quality, the item level or a trait, as in the loot filter.
const extraOf = () => uniqTab().keep.more ||= { on: false, n: 2, any: false, need: [] }, EXTRA = { roll: 'Roll quality %', il: 'Item level', ...Object.fromEntries(Object.entries(G.TRAITS).map(([k, t]) => [k, first(t.replace(/^% /, '').replace(/^to /, ''))])) };
const extraFits = it => { const m = extraOf(), ok = c => meets(c.k === 'roll' ? { st: { roll: rollOf(it) } } : c.k === 'il' ? { st: { il: it.il } } : it, c); return !m.need.length || (m.any ? m.need.some(ok) : m.need.every(ok)); };
// The best of the further copies, as many as allowed. Copies in the unique stash do not count, locked ones do.
function extras(best) {
  const m = extraOf(), out = new Set(); if (!m.on) return out; const l = [...g.bag, ...plainTabs().flatMap(t => t.items)].filter(i => i.rar === 3 && uniqOf(i.u) && !i.hid && !best.has(i) && !spoken(i));
  for (const u of new Set(l.map(i => i.u))) { const p = planOf(u); for (const i of l.filter(i => i.u === u && (i.lock || extraFits(i))).sort((a, b) => !!b.lock - !!a.lock || ranked(p)(a, b) || a.id - b.id).slice(0, m.n)) out.add(i); }
  return out;
}
function extraBox() {
  const m = extraOf(); return `<div class="row"><label for="uxon"><strong>Hold additional copies in the normal stash</strong><br><span class="soft">${m.on ? `Up to ${m.n} more of each unique, the best first` : 'Off: further copies are sold, unless a loot rule always keeps them or you lock them'}</span></label><input class="sw" type="checkbox" id="uxon" data-ux="on" ${m.on ? 'checked' : ''}></div>
  ${m.on ? `<div class="need one"><label for="uxn">Additional copies of each</label><input id="uxn" class="field" type="number" inputmode="numeric" min="1" max="${STASH.size}" value="${m.n}" data-ux="n"></div><h4>Only copies with</h4>${m.need.length > 1 ? `<div class="chips">${chip('uxany', '', !m.any, 'All of these')}${chip('uxany', '1', m.any, 'Any of these')}</div>` : ''}${m.need.map((c, i) => `<div class="need"><label class="hide" for="uxk${i}">What</label><select id="uxk${i}" data-ux="k,${i}">${Object.entries(EXTRA).map(([k, t]) => `<option value="${k}" ${k === c.k ? 'selected' : ''}>${t}</option>`).join('')}</select><label class="hide" for="uxo${i}">Comparison</label><select id="uxo${i}" data-ux="op,${i}">${Object.entries(G.SIGNS).map(([o, x]) => `<option value="${o}" ${o === c.op ? 'selected' : ''}>${x}</option>`).join('')}</select><label class="hide" for="uxv${i}">Value</label><input id="uxv${i}" class="field" type="number" inputmode="numeric" min="0" max="999" value="${c.n}" data-ux="v,${i}"><button class="btn" data-do="uxdrop" data-v="${i}">Remove</button></div>`).join('')}<button class="add" data-do="uxadd">${m.need.length ? 'condition' : 'condition, such as a roll quality or a trait'}</button>` : ''}`;
}
function extraSet(what, v) { const m = extraOf(), [k, i] = what.split(','), n = Math.round(+v) || 0; if (k === 'on') m.on = !!v; else if (k === 'n') m.n = Math.max(1, Math.min(STASH.size, n || 1)); else if (k === 'v') m.need[i].n = Math.max(0, Math.min(999, n)); else m.need[i][k] = v; store(); paint(true); }
// The copies worth a place. "Best of each roll" takes the best one overall, then the highest of every line, as long as there are places.
function choose(l, p, u, n) {
  const all = [...l].sort(ranked(p)); if (p.by !== 'each' || n < 2 || all.length <= n) return all.slice(0, n); const got = new Set(all.slice(0, 1)), lines = Object.entries(spanOf(uniqOf(u))).filter(([, [a, b]]) => b > a).map(([k]) => k);
  for (const k of lines) { if (got.size >= n) break; const top = Math.max(...all.map(i => i.st[k] || 0)); if (![...got].some(i => (i.st[k] || 0) === top)) got.add(all.find(i => (i.st[k] || 0) === top)); }
  for (const i of all) { if (got.size >= n) break; got.add(i); } return [...got];
}
// Which copies come in and which weaker ones go out, to the bag. Locked copies in it stay.
function planUniques(more = [], off = new Set()) {
  const t = uniqTab(), src = [...g.bag.filter(i => fileable(i) && !i.stay), ...more].filter(i => !off.has(i.id)), put = [], out = [], on = strict() ? Object.values(g.hero.gear).filter(i => i?.rar === 3) : [];
  for (const u of new Set([...t.items, ...src].map(i => i.u))) {
    const p = planOf(u), have = t.items.filter(i => i.u === u), held = have.filter(i => i.lock), best = choose([...have, ...src.filter(i => i.u === u && on.filter(w => w.u === u && ahead(w, i)).length < p.n)].filter(i => !i.lock && passes(i, p)), p, u, Math.max(0, p.n - held.length)), keep = new Set([...held, ...best]);
    put.push(...[...keep].filter(i => !have.includes(i))); out.push(...have.filter(i => !keep.has(i)));
  }
  return { put, out };
}
// Carries it out. What finds no room in the bag stays in the stash, so nothing is ever lost.
function fileUniques(more, off) {
  const t = uniqTab(), { put, out } = planUniques(more, off), gone = []; let stuck = 0;
  for (const it of put) { const from = g.bag.includes(it) ? g.bag : tabOf(it).items; from.splice(from.indexOf(it), 1); t.items.push(it); }
  for (const it of out) if (g.bag.length < S.bagSize(g)) { t.items.splice(t.items.indexOf(it), 1); g.bag.push(it); gone.push(it); } else stuck++;
  if (put.length || gone.length) { item = 0; store(); } return { put, out: gone, stuck };
}
const filed = ({ put, out, stuck }) => { const one = put.length === 1 && put[0]; return `${one ? `Stored <span class="r3">${esc(one.name)}</span>, ${rollOf(one)}% roll` : put.length ? `Stored ${counted(put.length, 'unique')}` : ''}${out.length ? `${put.length ? '. ' : ''}${many2(out.length, 'weaker one')} moved to your bag` : ''}${stuck ? `${put.length || out.length ? '. ' : ''}Your bag is full, so ${many2(stuck, 'extra copy').replace('copys', 'copies')} stayed in the stash` : ''}`; };
const uniqOpts = [[0, 'Any'], [25, '25%'], [50, '50%'], [75, '75%'], [90, '90%']];
function uniqPage() {
  const t = uniqTab(), { keep } = t, here = near(), inBag = g.bag.filter(fileable).length, away = strays().length, kinds = new Set(t.items.map(i => i.u)).size;
  return `<div class="head"><h3>Uniques</h3><span class="soft">${kinds} of ${UNIQUES.length} stored</span></div><p class="soft">Keeps the best roll of each unique you find. A better one takes the place of the weakest, which goes back to your bag. Worn and locked items and saved gear sets are left alone.</p>
  <div class="uniqs">${UNIQUES.map(u => { const p = planOf(u[6]), l = t.items.filter(i => i.u === u[6]).sort(ranked(p)), it = l[0], own = keep.own[u[6]]; return it ? `<button class="uniq" data-do="uniq" data-v="${u[6]}"><span class="niche r3">${pic(it)}${l.length > 1 ? `<span class="flag">${l.length}</span>` : ''}</span><strong class="r3">${esc(u[0])}</strong><span class="soft">${rollOf(it)}% roll${own ? ', own rules' : ''}</span></button>` : `<button class="uniq none" data-do="uniq" data-v="${u[6]}"><span class="niche empty">${icon(typeOf({ slot: u[1], b: u[2], rar: 3 }))}</span><strong>${g.uniques[u[6]] ? esc(u[0]) : SLOTS[u[1]]}</strong><span class="soft">${g.uniques[u[6]] ? 'Not stored' : 'Not found yet'}${own ? ', own rules' : ''}</span></button>`; }).join('')}</div>
  <section class="opt stow" id="uniqs"><h3>What to keep</h3><p class="soft">${bagRules().on ? `They come here ${runsWhen()}, with the rest of your bag.` : 'They come here when you empty your bag, or by themselves once your bag sorts itself.'} <button class="link" data-do="tosort">Bag sorting</button></p>
  <h4>Copies of each</h4><div class="chips">${[1, 2, 3, 4, 5].map(n => chip('uqn', n, keep.n === n, n)).join('')}</div><h4>Which copies stay</h4><div class="chips">${chip('uqhow', 'q', keep.by !== 'each', 'Best overall')}${chip('uqhow', 'each', keep.by === 'each', 'Best of each roll')}</div>${keep.by === 'each' ? `<p class="soft small">${keep.n > 1 ? 'Keeps the best copy overall, then the one with the highest of each line that can vary.' : 'Needs two or more copies. With one, the best overall stays.'}</p>` : ''}<h4>Lowest roll quality</h4><div class="chips">${uniqOpts.map(([n, t]) => chip('uqmin', n, keep.min === n, t)).join('')}</div><p class="soft small">100% means every line rolled its highest. Tap a unique to give it rules of its own, such as only the highest skill bonus. High level items can roll above the usual range.</p>${extraBox()}
  <div class="btns"><button class="btn go" data-do="uqfile" ${here && inBag ? '' : 'disabled'}>${inBag ? `Check ${many2(inBag, 'unique')} in your bag` : 'No uniques in your bag'}</button>${away ? `<button class="btn" data-do="uqmove" ${here ? '' : 'disabled'}>Move ${away} from your other tabs</button>` : ''}</div>${here ? '' : '<p class="soft small">Your hero has to be in town for this.</p>'}</section>`;
}
let uniqOn = '';
function uniqBox(id = uniqOn) {
  const at = box.open && box.querySelector('.uqbox') && uniqOn === id ? scrolled().scrollTop : 0, t = uniqTab(), u = uniqOf(id), known = !!g.uniques[id], own = t.keep.own[id], p = planOf(id), l = t.items.filter(i => i.u === id).sort(ranked(p)), span = Object.entries(spanOf(u)), can = span.filter(([, [a, b]]) => b > a), here = near(), say = ([k]) => { const [a, b] = u[4][k]; return bare(STATS[k](a === b ? b : `${a} to ${b}`)); }; uniqOn = id;
  ask(known ? esc(u[0]) : first(aFind(3, u[1])), `<div class="uqbox">${l.length ? `<ul class="copies">${l.map(it => `<li><span class="niche r3">${pic(it)}</span><div><strong class="r3">${rollOf(it)}% roll</strong> <span class="soft">item level ${it.il}${it.lock ? ', locked' : ''}</span><br>${Object.entries(it.st).filter(([k]) => STATS[k]).map(([k, v]) => STATS[k](v)).join('<br>')}<div class="btns"><button class="btn" data-do="uqtake" data-v="${it.id}" ${here ? '' : 'disabled'}>Take out</button><button class="btn" data-do="uqlock" data-v="${it.id}">${it.lock ? 'Unlock' : 'Lock'}</button></div></div></li>`).join('')}</ul>` : `<p class="soft">${known ? 'You have found it, but no copy is stored here.' : 'You have not found this one yet.'}</p>`}
  <button class="link" data-do="uqbook" data-v="${id}">Open in the Compendium</button>
  ${known ? `<h3>Rules for this unique</h3><h4>Copies</h4><div class="chips">${chip('uqown', 'n,', own?.n == null, `As the others (${t.keep.n})`)}${[1, 2, 3, 4, 5].map(n => chip('uqown', `n,${n}`, own?.n === n, n)).join('')}</div>
  <h4>Lowest roll quality</h4><div class="chips">${chip('uqown', 'min,', own?.min == null, `As the others (${t.keep.min ? `${t.keep.min}%` : 'any'})`)}${uniqOpts.map(([n, x]) => chip('uqown', `min,${n}`, own?.min === n, x)).join('')}</div>
  <h4><label for="uqby">Best means</label></h4><div class="seek1"><select id="uqby" data-uq="by"><option value="q">Best roll overall</option>${can.length > 1 ? `<option value="each" ${p.by === 'each' ? 'selected' : ''}>Best of each roll, with two or more copies</option>` : ''}<option value="il" ${p.by === 'il' ? 'selected' : ''}>Highest item level</option>${can.map(x => `<option value="${x[0]}" ${p.by === x[0] ? 'selected' : ''}>Most: ${say(x)}</option>`).join('')}</select></div>
  ${can.length ? `<h4>Only keep it with</h4>${p.need.map((c, i) => { const [a, b] = spanOf(u)[c.k]; return `<div class="need"><label class="hide" for="uqk${i}">Line</label><select id="uqk${i}" data-uq="k,${i}">${can.map(x => `<option value="${x[0]}" ${x[0] === c.k ? 'selected' : ''}>${say(x)}</option>`).join('')}</select><label class="hide" for="uqo${i}">Comparison</label><select id="uqo${i}" data-uq="op,${i}">${Object.entries(G.SIGNS).map(([o, x]) => `<option value="${o}" ${o === c.op ? 'selected' : ''}>${x}</option>`).join('')}</select><label class="hide" for="uqv${i}">Value</label><input id="uqv${i}" class="field" type="number" inputmode="numeric" min="${a}" max="${b}" value="${c.n}" data-uq="n,${i}"><button class="btn" data-do="uqdrop" data-v="${i}">Remove</button></div>`; }).join('')}<button class="add" data-do="uqadd">${p.need.length ? 'and' : 'roll'}</button>` : '<p class="soft small">Its lines always roll the same.</p>'}` : ''}
  <div class="btns keep"><button class="btn go" data-do="close">Done</button></div></div>`, { stop: false }); scrolled().scrollTop = at;
}
// Every other copy of a unique or a finished rune word: worn by the hero or a mercenary, in the bag, in any stash tab.
const twins = it => { const same = i => i && i !== it && i.id !== it.id && !i.hid && (it.word ? i.word === it.word : i.rar === 3 && i.u === it.u); return [...Object.values(g.hero.gear), ...Object.values(g.mercs || {}).flatMap(m => Object.values(m.gear || {})), ...g.bag, ...g.stash.flatMap(t => t.items)].filter(same); };
// Better by what "Best means" says for this unique. Of two equal copies the one found first counts as better.
const ahead = (a, b) => ((a.word ? b.gr - a.gr : ranked({ ...planOf(a.u), by: planOf(a.u).by === 'each' ? 'q' : planOf(a.u).by })(a, b)) || a.id - b.id) < 0;
G.COPIES.of = it => { if (!g || it.hid) return { known: false, all: 0, less: 0 }; const l = twins(it); return { known: true, all: l.length, less: l.filter(o => ahead(it, o)).length }; };
const ownSay = it => { if (it.hid || !(it.rar === 3 || it.word)) return ''; const { all, less } = G.COPIES.of(it); return all ? `<p class="${less === all ? 'up' : 'soft'}">You own ${all === 1 ? 'another copy' : `${all} other copies`}. This one is ${less === all ? 'better' : less ? `better than ${less}` : 'not better'}.</p>` : ''; };
const names = (r, l) => [r, ...(r.more || [])].some(c => l.includes(c.c)), strict = () => mine.loot.some(r => names(r, ['beat', 'beats', 'owned'])), anyUnique = () => mine.loot.filter(r => r.a && r.a !== 'sell' && r.c === 'rarity' && r.el === '3' && !r.not && !names(r, ['beat', 'beats', 'owned']) && !(r.more || []).length);
// For players whose rules are from before: one tap adds the condition to the rule that keeps every unique.
const beatTip = () => strict() || !anyUnique().length ? '' : `<section class="opt"><h4>Suggested</h4><p>Your filter keeps every unique, also worse copies of one you own.</p><div class="btns"><button class="btn go" data-do="onlybeat">Keep only better copies</button></div></section>`;
// A rule of one unique. What is the same as for the others is not kept.
function uniqRule(f) { const { own } = uniqTab().keep, o = own[uniqOn] ||= {}; f(o); for (const k in o) if (o[k] == null || k === 'by' && o[k] === (uniqTab().keep.by || 'q') || Array.isArray(o[k]) && !o[k].length) delete o[k]; if (!Object.keys(o).length) delete own[uniqOn]; store(); uniqBox(); paint(true); }
// ---------- what the marks mean ----------
// Open at first. Once folded, it stays folded on that screen.
const keyRow = (mark, text) => `<li><span>${mark}</span><span>${text}</span></li>`, dots = n => `<span class="niche r${n} dotkey"><span class="pips">${'<i></i>'.repeat(n + 1)}</span></span>`;
const fold = (id, rows, title = 'What the marks mean') => `<details class="legend" data-legend="${id}" ${mine.folded?.[id] ? '' : 'open'}><summary>${title}</summary><ul>${rows}</ul></details>`;
function legend(id) {
  const merc = wantsAll().filter(k => k.startsWith('m:')), l = [...wantsAll().filter(k => !merc.includes(k)), ...merc.slice(0, 1)], goal = k => k.startsWith('m:') ? 'Mercenary' : goalName(k), shop = id === 'shop';
  return fold(id, `<li class="all">${id === 'gear' ? 'An arrow under a place: you own something better for that goal than what you wear.' : shop ? 'An arrow: better for that goal than everything you own.' : 'An arrow: the best you own for that goal.'}</li>${l.map((k, i) => keyRow(arrow(k), i ? goal(k) : `${goal(k)}, your current goal`)).join('')}${id === 'gear' ? '' : keyRow(icon('defence'), 'Best shield for a one-handed weapon') + keyRow(icon('sets'), 'Used by a gear set') + keyRow(icon('level'), 'Better once you can wear it')}${shop ? keyRow('<span class="edge"></span>', 'Your loot filter wants it') : id === 'bag' ? keyRow('<b class="soft">Spare</b>', 'No goal needs it') + keyRow('<b>Copy</b>', 'You own this unique more than once') + keyRow('<b>Locked</b>', 'Never sold or replaced') + keyRow('<span class="hole1"></span>', 'A socket for a gem or rune') : ''}${id === 'gear' ? '' : keyRow('<b>i83</b>', 'Item level') + keyRow('<b>r96%</b>', 'How well its traits rolled, out of 100%')}${glintHow() === 'off' ? '' : keyRow(glintKey(1), 'Great find: the best 1 in 20 for some build') + keyRow(glintKey(2), 'The best 1 in 100') + keyRow(glintKey(3), 'The best 1 in 1,000')}${id === 'gear' ? '' : RARITY.map((n, i) => keyRow(dots(i), n)).join('') + (shop ? '' : keyRow('<span class="niche rw dotkey"></span>', 'Rune word'))}`);
}
const spotKey = (c, round) => `<i class="spot ${round ? 'round' : ''}" style="--c:${c}"></i>`;
const mapKey = () => fold('map', [['#fff6e2', 'You'], ['#a9d6b8', 'Your mercenary'], ['#dc4f48', 'Enemy'], ['#86c6ff', 'Champion'], ['#ffd75e', 'Enemy with an aura'], ['#ff7a5c', 'Named unique'], ...(g.nemesis?.now ? [['#ff3a5c', 'Your nemesis']] : []), ['#e8a13c', 'Chest'], ['#c9a7ff', 'Shrine'], ...(odd1.mark ? [['#ff9be6', 'A rare surprise']] : []), ['#ffbe54', 'Waypoint, or an open way out']].map(([c, t]) => keyRow(spotKey(c), t)).join('') + keyRow(icon('ring'), 'A find, in the color of its rarity'));
const fxKey = () => fold('fx', `<li class="all">The dark part grows like a clock hand as the time runs out. A faded icon is waiting to be ready again. Hold or hover an icon for its name.</li>${Object.keys(STATES).map(k => { const [i, c] = Fx.lookOf({ id: k, icon: k }); return keyRow(`<span style="color:${c}">${icon(i)}</span>`, ailText(k)[0]); }).join('')}`, 'What the status icons mean');
document.addEventListener('toggle', e => { const k = e.target.dataset?.legend; if (k && mine) { mine.folded ||= {}; if (e.target.open) delete mine.folded[k]; else mine.folded[k] = 1; } }, true);
const cell = (html, it, k) => `<div class="cell">${html}${whoMark(it, k)}</div>`;
const forSale = () => g.bag.filter(i => selling.ids.has(i.id) && selling.kinds.has(soldAs(i)));
function drawSell() {
  const at = box.open && box.querySelector('.sells') ? scrolled().scrollTop : 0, on = document.activeElement?.closest?.('#box [data-do]'), back = on && `[data-do="${on.dataset.do}"]${on.dataset.v ? `[data-v="${on.dataset.v}"]` : ''}`, list = forSale(), go = list.filter(i => !i.lock && !selling.off.has(i.id)), gold = go.reduce((n, i) => n + S.price(i), 0);
  const has = k => g.bag.some(i => selling.ids.has(i.id) && soldAs(i) === k), row = it => { const k = soldAs(it), good = ['3', 'word', '2', 'cor', 'asc'].includes(k), out = it.lock || selling.off.has(it.id);
    return `<li class="${out ? 'out' : ''} ${good ? 'good' : ''}"><button class="pickit" role="checkbox" aria-checked="${!out}" data-do="sellpick" data-v="${it.id}" ${it.lock ? 'disabled' : ''}><i class="tickbox"></i><span class="niche r${it.word ? 'w' : it.rar}">${pic(it)}</span><span><strong class="r${it.word ? 'w' : it.rar}">${esc(it.name)}</strong><span class="soft">${[rollSay(it), it.holes ? many2(it.holes, 'socket') : '', `${S.price(it)} gold`].filter(Boolean).join(', ')}</span>${it.word ? '<span class="down">The runes in it are lost</span>' : it.set?.length ? '<span class="soft">Its stones go back to your pouch</span>' : ''}</span></button><button class="link" data-do="selllock" data-v="${it.id}" aria-label="${it.lock ? 'Unlock' : 'Lock'} ${esc(it.name)}">${it.lock ? 'Unlock' : 'Lock'}</button></li>`; };
  ask('Sell by kind', `<p class="soft">Pick the kinds to sell. Locked items, unrevealed items and saved gear sets are left out.</p>
  <div class="chips">${Object.entries(SOLD).filter(([k]) => has(k)).reverse().map(([k, n]) => chip('sellkind', k, selling.kinds.has(k), n)).join('')}</div>
  <div class="sells">${Object.entries(SOLD).map(([k, n]) => { const l = list.filter(i => soldAs(i) === k).sort((a, b) => b.gr - a.gr); return l.length ? `<h3>${n}<span class="soft"> ${l.length}</span></h3><ul>${l.map(row).join('')}</ul>` : ''; }).join('') || `<p><strong>Nothing of these kinds in your bag.</strong></p>`}</div>
  <div class="btns keep"><button class="btn go" data-do="sellgo" ${go.length ? '' : 'disabled'}>${go.length ? `Sell ${go.length} item${go.length > 1 ? 's' : ''} for ${gold} gold` : 'Nothing picked'}</button><button class="btn" data-do="close">Keep them</button></div>`, { stop: false });
  scrolled().scrollTop = at; if (back) box.querySelector(back)?.focus({ preventScroll: true });
}
const many2 = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
function sellThem() {
  const by = ++batch, was = g.gold, n = forSale().filter(i => !i.lock && !selling.off.has(i.id)).filter(i => sellOne(i, 'You sold it', by)).length;
  box.close(); item = 0; store(); toast(`Sold ${many2(n, 'item')} for ${g.gold - was} gold. <u>Undo</u>`, 'tap', 'buybackall'); $('toasts').lastChild?.classList.add('own'); paint(true);
}
// ---------- the gear tab: everything that fits one place ----------
// Shows what one of the optimize buttons would change, before anything moves.
let dressed = null;
const wearing = (gear, look) => { const own = g; g = G.measured(g, gear); try { return look(); } finally { g = own; } };
function dressBox(how) {
  const c = { gear: G.goalGear(g, how, bySkill, stock()) }, now = g.hero.gear, swap = Object.keys(SLOTS).filter(k => c.gear[k]?.id !== now[k]?.id), name = G.DRESS[how][0]; dressed = { gear: c.gear, name }; const id = bySkill === 'basic' ? 'attack' : bySkill, was = factsOf(id), then = wearing(c.gear, () => factsOf(id)), line = (n, a, b, f, less) => a == null || b == null || f(a) === f(b) ? '' : `<span>${n}</span><span>${f(a)}</span><span class="${(b > a) !== !!less ? 'up' : 'down'}">${f(b)}</span>`;
  const facts = was.d ? [line('Damage a hit', was.d.hit, then.d.hit, fmt), line(was.spell ? 'Cast time' : 'Attack time', was.f.cast, then.f.cast, secs, true), line('Cost', was.f.cost, then.f.cost, v => `${fmt(v)} spirit`, true), line('Critical hits', was.crit?.[0], then.crit?.[0], v => `${fmt(v)}%`), line('Critical damage', was.crit?.[1], then.crit?.[1], v => `${fmt(100 + v)}%`), line('Gets through to enemies', was.d.land * 100, then.d.land * 100, v => `${Math.round(v)}%`)].join('') : '';
  const rows = [...new Set([bySkill, ...hits().filter(k => k && g.hero.skills[k])])].map(el => ({ k: 'dps', el })).concat([{ k: 'tough' }, { k: 'life' }, { k: 'res' }, { k: 'find' }]), from = swap.filter(k => c.gear[k] && g.stash.some(t => t.items.includes(c.gear[k]))).length;
  ask(`${name} gear`, `<p class="soft">${{ damage: `The most ${G.MEASURES.dps.pick[bySkill]} damage, keeping at least 60% of your toughness.`, survive: `The most toughness, keeping at least 60% of your ${G.MEASURES.dps.pick[bySkill]} damage.`, even: `The best mix of ${G.MEASURES.dps.pick[bySkill]} damage and toughness.`, find: `The most magic find, keeping at least 60% of your ${G.MEASURES.dps.pick[bySkill]} damage and of your toughness.` }[how]}</p>
  ${swap.length ? `<div class="ba" style="margin-top:12px"><span></span><b>Now</b><b>After</b>${rows.map(m => { const a = G.measure(g, now, m.k, m.el), b = G.measure(g, c.gear, m.k, m.el), f = G.MEASURES[m.k].show; return `<span>${first(G.naming(m))}</span><span>${f(a)}</span><span class="${b > a + .01 ? 'up' : b < a - .01 ? 'down' : ''}">${f(b)}${gainCell(m, a, b)}</span>`; }).join('')}</div>${facts ? `<h3>${was.name}</h3><div class="ba"><span></span><b>Now</b><b>After</b>${facts}</div>` : ''}
  <h3>${swap.length} change${swap.length > 1 ? 's' : ''}${from ? `, ${from} from the stash` : ''}</h3><ul class="swaps">${swap.map(k => { const a = now[k], b = c.gear[k]; return `<li>${b ? `<span class="niche r${b.word ? 'w' : b.rar}">${icon(typeOf(b))}</span>` : `<span class="niche empty">${small(k)}</span>`}<span><strong class="${b ? `r${b.word ? 'w' : b.rar}` : 'soft'}">${b ? b.name : 'Nothing'}</strong><br><span class="soft">${a ? `instead of ${a.name}` : 'nothing there before'}</span></span></li>`; }).join('')}</ul>
  <div class="btns keep"><button class="btn go" data-do="dressup">${free() ? 'Wear it' : 'Wear in town'}</button><button class="btn" data-do="close">Keep my gear</button></div>` : '<p style="margin-top:12px"><strong>You already wear the best you own for this.</strong></p><div class="btns"><button class="btn" data-do="close">Close</button></div>'}`, { stop: false });
}
const fmt = v => { const r = Math.round(v * 10) / 10; return Math.abs(r) < 10 && r % 1 ? r.toFixed(1) : String(Math.round(v)); };
// What the list is sorted by: its words, and its number for an item in the chosen place.
const goalSort = () => { const [k, el] = bagRules().main.split(':'); return { damage: `dps:${el || bySkill}`, survive: 'tough', even: `dps:${el || bySkill}`, find: 't:find' }[k] || `dps:${bySkill}`; };
function byWhat() {
  const key = by === 'goal' ? goalSort() : by, [k, el] = key.split(':');
  if (k === 'grade') return { key, t: 'roll quality, which says how well an item rolled for its own level', of: it => it.gr };
  if (by === 'goal' && bagRules().main.startsWith('even')) return { key, t: `your ${G.naming({ k, el })} with it on. Toughness counts as much for the order`, of: it => G.about(g, it, place).after(k, el), rank: it => { const x = G.about(g, it, place); return x.after(k, el) * x.after('tough'); } };
  if (k === 't') return { t: `${G.TRAITS[el].replace(/^% /, '').replace(/^to /, '')} on the item`, key, of: it => it.st[el] || 0 };
  return { key, t: `your ${G.naming({ k, el })} with it on`, of: it => G.about(g, it, place).after(k, el) };
}
const rivals = () => { const kind = place.replace(/\d/, ''), m = byWhat(), v = new Map(); return pool().filter(i => i.slot === kind && !Object.values(g.hero.gear).includes(i)).map(i => { v.set(i, i.hid ? -1e9 : (m.rank || m.of)(i)); return i; }).sort((a, b) => v.get(b) - v.get(a) || b.gr - a.gr); };
const whereIs = it => { const t = g.stash.find(t => t.items.includes(it)); return t ? `In the stash, ${esc(t.name)}` : 'In your bag'; };
// How the damage of one skill changes: the share first, then the amount in brackets. The amount is always damage a second.
const signed = v => `${v > 0 ? '+' : '−'}${fmt(Math.abs(v))}`;
const gain = (a, b, unit = '') => { const d = b - a; return Math.abs(d) < .05 ? '' : a > .01 ? `${Math.abs(100 * d / a) < .05 ? '' : `${signed(100 * d / a)}% `}(${signed(d)}${unit})` : `(${signed(d)}${unit})`; };
const gainSay = (a, b, what) => { const t = gain(a, b, ' a second'); return t && `<span class="${b > a ? 'up' : 'down'}">${t} ${what}</span>`; };
const skillGain = x => gainSay(G.measure(g, g.hero.gear, 'dps', bySkill), x.after('dps', bySkill), `${G.MEASURES.dps.pick[bySkill]}`);
// The reasons behind a change in a skill's damage: a short line, and the full sum with now and after.
const CAUSE = { ownd: ['Damage of the weapon'], acc: ['Hit rating'], skills: ['Skill level bonus', v => `+${fmt(v)}`], weapon: ['Weapon damage', fmt], more: ['Total damage', v => `+${fmt(v)}%`], dmgp: ['Damage bonus', v => `${fmt(v)}%`], spellp: ['Spell damage', v => `${fmt(v)}%`], spow: ['Spell power', fmt], ...Object.fromEntries(['fire', 'cold', 'storm', 'blight', 'phys'].flatMap(e => { const n = e === 'phys' ? 'Physical' : ELEMENTS[e], pc = v => `${fmt(v)}%`; return [['p' + e, [`Increased ${n.toLowerCase()} damage`, pc]], ['t' + e, [`Total ${n.toLowerCase()} damage`, pc]], ['n' + e, [`${n} resistance lowered`, pc]], ['i' + e, [`${n} resistance ignored`, pc]]]; })), fire: ['Added fire damage', fmt], cold: ['Added cold damage', fmt], storm: ['Added storm damage', fmt], crit: ['Critical chance', v => `${fmt(v)}%`], critd: ['Critical damage', v => `${fmt(100 + v)}%`], hit: ['Hit rating', fmt], sunder: ['Enemy armor lowered', fmt], rend: ['Enemy armor ignored', v => `${fmt(v)}%`], ias: ['Attack speed', v => `${fmt(v)} a second`], cast: ['Casting speed', v => `+${fmt(v)}%`], other: ['Other item effects'] };
const share = (d, w) => w.now.dps > .01 ? `${signed(100 * d / w.now.dps)}%` : signed(d), tone = d => d > 0 ? 'up' : 'down';
const whyOf = gear => { const w = G.why(g, gear, bySkill); return w && Math.abs(w.then.dps - w.now.dps) >= .05 ? w : null; };
const whyLine = gear => { const w = whyOf(gear); return w?.parts.length ? `<span class="because">because of ${w.parts.slice(0, 3).map(p => `<b class="${tone(p.d)}">${CAUSE[p.k][0].toLowerCase()} ${share(p.d, w)}</b>`).join(', ')}</span>` : ''; };
function whyTable(gear) {
  const w = whyOf(gear), name = G.MEASURES.dps.pick[bySkill]; if (!w) return ''; const spell = w.spell, near = (a, b) => Math.abs(a - b) < .005;
  const line = (t, k, f, less) => `<span>${t}</span><span>${f(w.now[k])}</span><span class="${near(w.now[k], w.then[k]) ? '' : w.then[k] > w.now[k] !== !!less ? 'up' : 'down'}">${near(w.now[k], w.then[k]) ? 'same' : f(w.then[k])}</span>`, pc = v => `${fmt(v)}%`;
  return `<section class="why"><h4 class="sub">Why ${name} changes</h4><div class="ba"><span></span><b>Now</b><b>With it</b>${line(spell ? 'Damage per cast' : 'Damage per attack', 'cast', fmt)}${line(spell ? 'One cast every' : 'One attack every', 'every', secs, true)}${line('Critical chance', 'crit', pc)}${line('Critical damage', 'critd', pc)}${spell ? '' : line('Gets through to enemies', 'land', pc)}${line('<strong>Damage a second</strong>', 'dps', fmt)}</div>
  <h4>What causes it</h4><ul class="causes">${w.parts.map(p => `<li><span>${CAUSE[p.k][0]}</span><span class="soft">${CAUSE[p.k][1] ? `${CAUSE[p.k][1](p.a)} to ${CAUSE[p.k][1](p.b)}` : ''}</span><b class="${tone(p.d)}">${share(p.d, w)}</b></li>`).join('')}<li class="sum"><span>Together</span><span></span><b class="${tone(w.then.dps - w.now.dps)}">${share(w.then.dps - w.now.dps, w)}</b></li></ul>
  ${w.idle.length ? `<p class="soft small">${name} is ${spell ? 'a spell' : 'a weapon attack'}, so ${w.idle.map(k => CAUSE[k][0].toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' and $1')} on these items ${w.idle.length > 1 ? 'do' : 'does'} nothing for it.</p>` : ''}</section>`;
}
const gainCell = (m, a, b) => { const t = m.k === 'dps' && gain(a, b); return t ? `<small>${t}</small>` : ''; };
const shift = (d, unit, what) => Math.abs(d) < .5 ? '' : `<span class="${d > 0 ? 'up' : 'down'}">${d > 0 ? '+' : '−'}${fmt(Math.abs(d))}${unit} ${what}</span>`;
function itemRow(it, m, on) {
  const why = on ? '' : G.blocked(g, it, place), x = !it.hid && !on && G.about(g, it, place), v = it.hid ? 0 : m.of(it), old = g.hero.gear[place], d = on || it.hid ? 0 : v - (old ? m.of(old) : m.key === 'grade' || m.key[1] === ':' ? 0 : G.measure(g, g.hero.gear, ...m.key.split(':'))), quality = m.key === 'grade';
  const moves = x ? [skillGain(x), shift(x.after('life') - G.measure(g, g.hero.gear, 'life'), '', 'life')].filter(Boolean).join(' ') || 'Same damage and life' : '', next = waiting(it.id), inPit = pit.includes(it.id);
  return `<article class="item ${on ? 'now' : ''} ${why ? 'no' : ''} ${item === it.id || (on && !item) ? 'open' : ''}"><button class="look" data-do="look" data-v="${it.id}" aria-pressed="${item === it.id || (on && !item)}"><span class="niche r${it.word ? 'w' : it.rar}">${it.hid ? '<span class="mark">?</span>' + glint(it) : pic(it)}<span class="pips">${'<i></i>'.repeat(it.rar + 1)}</span></span><span class="tell"><strong class="r${it.word ? 'w' : it.rar}">${it.hid ? Content.unnamed(it) : it.name}</strong>${it.hid ? '' : `<span class="soft">${rollSay(it)}</span>`}${moves ? `<span class="moves">${moves}</span>` : ''}${why ? `<span class="down">${why}</span>` : ''}${whoMark(it)}<span class="${on || next ? 'up' : 'soft'}">${on ? 'You wear this' : next ? 'Goes on at your next visit to town' : whereIs(it)}</span></span>${it.hid ? '<span></span>' : `<span class="val">${on || quality ? `<b>${fmt(v)}${quality ? '%' : ''}</b>` : `<b class="${d > .04 ? 'up' : d < -.04 ? 'down' : 'soft'}">${d > .04 ? '+' : d < -.04 ? '−' : ''}${fmt(Math.abs(d))}</b><span class="soft">${fmt(v)}</span>`}</span>`}</button>${it.hid || on ? '<span></span>' : `<button class="tick" data-do="pit" data-v="${it.id}" aria-pressed="${inPit}" aria-label="${inPit ? 'Take out of' : 'Add to'} the comparison: ${it.name}"></button>`}</article>`;
}
// Two or three items next to each other. What you wear is the first column unless three others are picked.
function versus() {
  const old = g.hero.gear[place], list = pit.map(id => pool().find(i => i.id === id)).filter(Boolean), cols = [...(list.length < 3 && old ? [old] : []), ...list], x = cols.map(i => i === old ? null : G.about(g, i, place));
  const row = (t, vals, show = fmt) => { const top = Math.max(...vals), same = vals.every(v => Math.abs(v - top) < .01); return `<h4>${t}</h4>${vals.map((v, i) => `<span class="${!same && top - v < .01 ? 'up' : ''}">${show(v, i)}</span>`).join('')}`; }, all = (k, el) => cols.map((c, i) => x[i] ? x[i].after(k, el) : G.measure(g, g.hero.gear, k, el));
  const keys = [...new Set(cols.flatMap(c => Object.keys(withGift(c))))];
  ask(`Compare ${SLOTS[place.replace(/\d/, '')].toLowerCase()}`, `<div class="versus" style="--n:${cols.length}">${cols.map(c => `<div><span class="niche r${c.word ? 'w' : c.rar}">${pic(c)}<span class="pips">${'<i></i>'.repeat(c.rar + 1)}</span></span><strong class="r${c.word ? 'w' : c.rar}">${c.name}</strong></div>`).join('')}
  ${row('Item level', cols.map(c => c.il), v => v)}<h4>Roll quality</h4>${cols.map(c => `<span>${c.rar ? c.gr + '%' : '–'}</span>`).join('')}${row(`${first(G.naming({ k: 'dps', el: bySkill }))}`, all('dps', bySkill), (v, i) => fmt(v) + (x[i] ? gainCell({ k: 'dps' }, G.measure(g, g.hero.gear, 'dps', bySkill), v) : ''))}${row('Life', all('life'))}${row('Toughness', all('tough'))}${row('Lowest resistance', all('res'), v => fmt(v) + '%')}${keys.map(k => row(first(G.TRAITS[k]?.replace(/^% /, '').replace(/^to /, '') || STATS[k](0).replace(/^\+?0%? |^Adds 0 |^0% (chance to |of )?/, '')) + ' on the item', cols.map(c => withGift(c)[k] || 0), v => v ? fmt(v) : '–')).join('')}
  <h4></h4>${cols.map(c => c === old ? '<span class="soft">Worn now</span>' : G.blocked(g, c, place) ? `<span class="down">${G.blocked(g, c, place)}</span>` : `<button class="btn go" data-do="wearpit" data-v="${c.id}">${reach(c) ? 'Wear' : 'Wear in town'}</button>`).join('')}</div><p class="soft small" style="margin-top:12px">The best in each line is green.</p>`, { stop: false });
}
const placeOf = r => trials.place(r) || replay.placeOf(r);
const visit = r => `<p><strong>${placeOf(r)}</strong>, ${r.lost ? `lost to ${g.report?.src ? aFoe(g.report.src) : 'the pack'}` : 'cleared'} in ${clock(r.secs)}, ${r.hand ? 'by hand' : 'by your rules'}</p><div class="grades run">${grades(r).map(([n, l]) => `<div><b class="${l}">${l}</b>${n}</div>`).join('')}</div>
  <div class="nums"><div><b>${r.kills}</b>kills</div><div><b>${r.dodged}/${r.faced}</b>attacks avoided</div><div><b>${r.gold + r.worth - (r.cost || 0)}</b>gold after costs</div></div><p class="soft">${r.dealt} damage dealt, ${r.taken} taken, ${r.harm ? flaskSay(r.harm) : `${r.flasks} flask${r.flasks === 1 ? '' : 's'}`} used, ${r.items} item${r.items === 1 ? '' : 's'} found.</p>${pacts.visit(r)}${r.lost && g.report ? g.report.tips.map(t => `<p style="margin-top:6px">${t}</p>`).join('') : ''}${taught(r) ? `<h4 class="sub">What your hero learned</h4>${taught(r).lvl ? `<p>Level ${taught(r).lvl[1]}, was ${taught(r).lvl[0]}</p>` : ''}${taught(r).list.length ? learnRows(taught(r).list) : '<p class="soft">No attack got easier to dodge this time.</p>'}` : ''}${visitCounts(r.harm)}`;
// What the hero does in a zone: clear it or only pass through, and what is worth a detour.
const GOALS = !!S.setGoal, goalOf = z => ({ way: 'full', ...g.goals?.[z] }), goalSay = z => wishSay(goalOf(z)), wishSay = o => { const l = [o.elites && o.way !== 'full' && 'hunt elites', o.shrines && 'look for shrines'].filter(Boolean); return `${o.way === 'full' ? 'Full clear' : 'Advance only'}${l.length ? `, ${l.join(', ')}` : ''}`; };
function goalBox(z) {
  const o = goalOf(z), known = S.eliteKnown(g, z), full = o.way === 'full', way = (k, n, about, i) => `<button data-do="goalway" data-v="${z},${k}" aria-pressed="${o.way === k}">${icon(i)}<span>${n}<br><span class="soft small">${about}</span></span></button>`, also = (k, n, about, off) => `<div class="row ${off ? 'off' : ''}"><label for="go-${k}"><strong>${n}</strong><br><span class="soft">${about}</span></label><input class="sw" type="checkbox" id="go-${k}" data-goal="${z},${k}" ${o[k] && !off || (k === 'elites' && full) ? 'checked' : ''} ${off || (k === 'elites' && full) ? 'disabled' : ''}></div>`;
  ask(ZONES[z].name, `<p class="soft">Your hero follows this when the rules fight and you play alone.</p><h3>What to do here</h3><div class="pick one">${way('full', 'Full clear', 'Fight every pack before moving on', 'attack')}${way('advance', 'Advance only', 'Walk to the way on and fight only what wakes up. If the next zone is still closed, your hero clears this one instead', 'move')}</div>
  <h3>On the way</h3>${also('elites', 'Hunt elites', full ? 'A full clear finds them anyway' : known ? 'Search until one is beaten, and go after every other one in sight' : 'Locked until your hero has met one here', !full && !known)}${also('shrines', 'Look for shrines', 'Search until one is used. Without any, your hero moves on after seeing the whole map')}<div class="btns keep"><button class="btn go" data-do="close">Done</button></div>`, { stop: false });
}
// ---------- one builder for fights, loot, equipping and gear sets ----------
const esc = t => t.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
// What enemies have taught the hero. These rules take no slot and each has its own switch.
const lessonDid = o => { if (!o) return 'Not used yet'; const n = (k, one, many) => o[k] ? `${num(o[k])} ${o[k] > 1 ? many : one}` : ''; return first([n('stop', 'attack broken off', 'attacks broken off'), n('gap', 'fan sidestepped', 'fans sidestepped'), n('lee', 'time downstream', 'times downstream'), n('roll', 'roll to a better side', 'rolls to a better side'), o.weak ? `weakness used ${num(o.weak)} ${o.weak > 1 ? 'times' : 'time'}, for about ${Math.round(100 * (o.more || 0) / o.weak)}% more damage` : ''].filter(Boolean).join(', ')); };
function lessonList() {
  const l = S.learnedRules(g), need = Content.LORE.steps.teach, on = l.filter(x => x.on).length, row = x => { const m = Content.MONSTERS[x.kind]; return `<div class="row"><label for="ls-${x.kind}"><strong>${m.name}</strong><br><span class="soft">${x.text}${m.weak ? `. Weak to ${elName(m.weak).toLowerCase()}` : ''}</span><br><span class="soft small">${lessonDid(x.used)}</span></label><input class="sw" type="checkbox" id="ls-${x.kind}" data-lesson="${x.kind}" ${x.on ? 'checked' : ''}></div>`; };
  return `<details class="fine" data-keep="lessons" ${lessonsOpen ? 'open' : ''}><summary>Learned rules: ${l.length ? `${on} of ${l.length} on` : 'none yet'}</summary><p class="soft small">Enemies teach these at ${need} mastery points, and the Sluicekeeper after your first fight with him to the end. They take no rule slot and go before your own rules. Only running away, going to town and reviving your mercenary go first.</p>${l.length ? '<h4 class="sub">Against all of them</h4><p class="soft small">Your hero uses a skill of the type they are weak to, when that does clearly more damage than the attack your rules would use.</p>' : ''}${Object.entries(SAYS).map(([k, [name, text]]) => { const own = l.filter(x => lessonGroup(x.kind) === k); return own.length ? `<h4 class="sub">${name}</h4><p class="soft small">${text}</p>${own.map(row).join('')}` : ''; }).join('')}</details>`;
}
let lessonsOpen = false;
document.addEventListener('toggle', e => { if (e.target.dataset?.keep === 'lessons') lessonsOpen = e.target.open; }, true);
let lending = false; const bookNow = () => !lending && tab === 'world' && leg === 'world' && !g.puzzle ? 'route' : book; // the list of rules on the open page
const books = (k = bookNow()) => k === 'rules' ? g.rules : k === 'route' ? g.road?.rules || [] : mine[k] || [], listIn = (k, d) => k === 'route' ? d.road : d.list;
const putList = (k, l) => { if (k === 'rules') { g.rules = l; follow(); } else if (k === 'route') { if (g.road) g.road.rules = Road.tidyRules(l, true); Road.changed(g); } else mine[k] = l; };
// ---------- three attacks, saved rulesets and builds ----------
// A rule can name one of three attacks instead of a skill: r.as is 0, 1 or 2, and r.a always holds the skill it stands for now.
// Each page keeps up to five rulesets in mine.shelves. The one in use lives in its usual place (g.rules, mine.loot, ...) and is put away when another is picked, so changes save by themselves.
// A build remembers one ruleset for each page and its three attacks.
const HIT = ['Primary attack', 'Secondary attack', 'Alternate attack'], PAGES = { rules: 'Fight', loot: 'Loot', equip: 'Equip', sets: 'Gear sets', route: 'Route' }, MOST = 5;
const twin = x => JSON.parse(JSON.stringify(x)), newId = () => Math.random().toString(36).slice(2, 9), byId = (l, id) => l.find(x => x.id === id);
const build = () => byId(mine.builds, mine.build), hits = () => build().hits, shelf = k => mine.shelves[k], inUse = k => byId(shelf(k).all, shelf(k).at);
const holds = k => twin(k === 'rules' ? { list: g.rules, flaskAt: g.flaskAt, vialAt: g.vialAt, restAt: g.restAt } : k === 'route' ? { road: g.road?.rules || Road.usual(), watch: watchSettings(g), detour: g.detour, goals: g.goals || {} } : { list: mine[k] });
function putOut(k, d) {
  d = twin(d); if (k === 'rules') { g.rules = d.list; if (g.heir) Handover.growInto(g); g.flaskAt = d.flaskAt; g.vialAt = d.vialAt; g.restAt = d.restAt; g.hero.rule = -1; follow(); }
  else if (k === 'route') { d = storedRoad(d); if (d.watch) setWatch(g, d.watch); if (d.detour != null) g.detour = d.detour; if (GOALS && d.goals) for (const z in ZONES) S.setGoal(g, +z, d.goals[z] || { way: 'full' }); road.start(d.road); } else mine[k] = d.list;
}
// The level of the monsters in a zone at a peril, and the choice of the peril with those levels beside it.
const lastBoss = Content.MONSTERS[ZONES.at(-1).mons[0]].name.replace(/^The /, 'the '), FULL = Content.PERIL.full, zoneLvl = (z, n = g.peril) => S.zoneLevel?.(z, n) ?? ZONES[z].lvl;
const levelsAt = p => { const l = ZONES.map((_, i) => zoneLvl(i, p)), lo = Math.min(...l), hi = Math.max(...l); return lo === hi ? `${tag(lo)} everywhere` : `${tag(lo)} to ${tag(hi).replace('Level ', '<span class="hide">Level </span>')}`; };
const perilFacts = () => `<p class="soft small">A higher peril raises the level of every monster. The number of items stays the same, but they have higher levels, and more of them are rare or unique. Each peril also takes ${tidy(Content.F.perilRes(2).el)} points from your elemental resistances and ${tidy(Content.F.perilRes(2).phys)} from physical${FULL ? `, up to Peril ${FULL}, and far less from there on` : ''}. Resistance over the cap makes up for it. There is no last peril. Beat ${lastBoss} at Peril ${S.perilOpen(g)} to open the next one.</p>`;
// Where the hero likes to stand for each of the three attacks. A rule with its own distances goes before it.
const KEEP = { any: ['Any', 'Attacks as soon as the target is in reach'], max: ['Maximum', 'Stays as far away as the skill reaches, and backs off when there is room'], min: ['Minimum', 'Walks up close before attacking'] };
const keeps = (b = build()) => b.keep ||= ['any', 'any', 'any'], rangeSay = k => { const n = S.skillRange?.(g, k); return n ? `${act(k)} reaches ${paces(+(+n).toFixed(1))}.` : `${act(k)} needs no target, so the distance does not matter for it.`; };
// The skill the gear is measured by: the primary attack, whatever it is right now, until the player picks one skill in "Optimize for" (mine.aim).
// The wish that shop marks, attribute points and teammates go by keeps to the primary attack in the same way (mine.goal.own).
// The three attacks on the Stats page. Opening one shows how its damage a second comes about.
let whyHit = -1;
function attackBox() {
  return `<h3>Your attacks</h3><ul class="myhits">${HIT.map((t, i) => { const id = hits()[i], d = id && S.skillDamage(g, plainly(id)), f = id && S.skillFacts(g, plainly(id)), on = whyHit === i;
    return `<li class="by a${i}"><button data-do="${id ? 'whyhit' : 'hit'}" data-v="${i}" ${id ? `aria-expanded="${on}"` : ''}><span class="niche ${id ? '' : 'empty'}">${id ? art(id) : ''}</span><span>${badge3(i)}<strong>${id ? act(id) : 'Nothing chosen'}</strong><small>${!id ? 'Tap to choose a skill' : `${d ? `${fmt(d.hit)} ${f.el || factsOf(id).spell ? 'a cast' : 'a hit'}, ` : ''}${secs(f.cast)} each${f.cooldown ? `, ready every ${secs(f.cooldown)}` : ''}`}</small></span>${d ? `<span class="val"><b>${fmt(d.dps)}</b>a second</span>` : '<span></span>'}</button>${on && id ? whyDamage(id, i) : ''}</li>`; }).join('')}</ul>`;
}
function whyDamage(id, i) {
  const x = factsOf(id), { d, s, f } = x; if (!d) return `<div class="whyhit"><p>This skill does no damage by itself.</p><div class="btns"><button class="btn" data-do="hit" data-v="${i}">Change this attack</button></div></div>`;
  const parts = S.skillParts(g, x.id), rate = d.dps / (d.hit * d.land || 1), more = s.kindle || s.gash || s.cull || s.more, crowd = HEROES[g.hero.cls].crowd, calm = HEROES[g.hero.cls].calm, power = 100 + s.spellp + (s['p' + x.el] || 0), name = { skill: x.k ? `${x.name}, ${many2(x.own, 'point')} spent` : 'The attack with bare hands', percent: 'Percent and speed bonuses from gear' };
  const rows = parts ? Object.entries(PARTS).filter(([k]) => Math.abs(parts.dps[k]) >= .5) : [], if1 = (t, say) => `<li><b>${t}</b><span>${say}</span></li>`;
  return `<div class="whyhit"><h4 class="sub">Where ${fmt(d.dps)} a second comes from</h4>${rows.length ? `<div class="mix">${rows.map(([k, [, c]]) => parts.dps[k] > 0 ? `<i style="flex:${parts.dps[k]};background:${c}"></i>` : '').join('')}</div><ul class="chg">${rows.map(([k, [n, c]], j) => `<li><span><i class="dot" style="background:${c}"></i>${name[k] || n}</span><b>${j ? signed(parts.dps[k]) : fmt(parts.dps[k])}</b></li>`).join('')}<li class="sum1"><span>Together</span><b>${fmt(d.dps)}</b></li></ul>` : ''}
  <h4 class="sub">The same as a sum</h4><p class="sumup"><span><b>${fmt(d.hit)}</b>average ${x.spell ? 'spell hit' : 'hit'}</span><i>×</i><span><b>${rate < 10 ? rate.toFixed(2) : fmt(rate)}</b>a second</span>${d.land < 1 ? `<i>×</i><span><b>${Math.round(d.land * 100)}%</b>gets through</span>` : ''}<i>=</i><span><b>${fmt(d.dps)}</b>a second</span></p>${more ? '<p class="soft small">The hits a second include what your burning, bleeding and other damage effects add on average.</p>' : ''}
  <h4 class="sub">What is counted</h4><ul class="counted">${x.crit ? if1('Critical hits', `Counted: ${fmt(x.crit[0])}% of hits do ${fmt(100 + x.crit[1])}% damage.`) : ''}${f.cooldown > f.cast ? if1('Cooldown', `Counted: one use every ${secs(f.cooldown)}.`) : ''}${calm && x.spell && s.calm ? if1(`+${fmt(s.calm)}% while no enemy is within ${calm.reach} paces`, `Counted. With an enemy that close it is ${fmt(d.dps * power / (power + s.calm))} a second.`) : ''}${crowd && !x.spell ? if1(`+${crowd.dmg}% for each enemy in reach`, `Counted for one enemy. Up to ${crowd.most} add to it.`) : ''}${d.over ? if1('Damage over time', `Not counted: ${fmt(d.over)} more after a hit.`) : ''}${x.area ? if1('Several enemies at once', 'Not counted. This is the damage to one enemy.') : ''}${if1('Resistances and weaknesses', 'Not counted, because they differ for every enemy. What your gear lowers or ignores of them is counted against a usual enemy.')}</ul>
  <div class="btns"><button class="btn" data-do="hit" data-v="${i}">Change this attack</button><button class="btn" data-do="toaim">Optimize gear for it</button></div></div>`;
}
const DEALS = () => G.MEASURES.dps.pick, primary = () => hits().map(k => k === 'attack' ? 'basic' : k).find(k => DEALS()[k]) || (g.hero.skills[G.MAIN[g.hero.cls]] ? G.MAIN[g.hero.cls] : 'basic');
function takeAim() { bySkill = DEALS()[mine.aim] ? mine.aim : primary(); const w = mine.goal; w.own ??= w.skill !== G.MAIN[g.hero.cls]; if (!w.own && w.skill !== primary()) party.skill(''); }
function reAim() { const was = bySkill; takeAim(); if (bySkill === was) return; dressed = null; if (mine.auto.best?.on) { mine.auto.best.no = []; upgrade(true); } }
const aimList = on => `<option value="" ${DEALS()[on] ? '' : 'selected'}>Primary attack (${DEALS()[primary()]})</option><optgroup label="One skill">${Object.entries(DEALS()).map(([k, n]) => `<option value="${k}" ${on === k ? 'selected' : ''}>${n}</option>`).join('')}</optgroup>`;
function follow() { for (const r of g.rules) if (r.as != null) { if (hits()[r.as]) r.a = hits()[r.as]; const k = r.min || r.max ? 'any' : keeps()[r.as]; if (k === 'any') delete r.keep; else r.keep = k; } else delete r.keep; }
function useSet(k, id) { const s = shelf(k); build().pick[k] = id; if (s.at === id) return; inUse(k).d = holds(k); s.at = id; putOut(k, inUse(k).d); undo = undo.filter(u => u[0] !== k); open = -1; }
function useBuild(id, yes) {
  const b = byId(mine.builds, id); if (!b || id === mine.build) return; const price = moved(b);
  if (price && price !== 'free' && !yes) return ask(`Switch to ${esc(b.name)}?`, `<p>${price === 'no' ? 'You cannot reset your points now, so they stay as they are. Everything else changes.' : `Moving your skill and attribute points costs ${price === 'level' ? 'one level' : 'one shard'}.`}</p><div class="btns"><button class="btn go" data-do="surebuild" data-v="${id}">Switch</button><button class="btn" data-do="close">Stay</button></div>`, { stop: false });
  if (mine.ownPoints) { build().points = S.pointsNow(g); if (b.points && price !== 'no') { S.usePoints(g, b.points, true); skill = null; } }
  const gear = differs(b).some(x => x.k === 'sets'); mine.build = id; for (const k in PAGES) useSet(k, b.pick[k]); follow(); reAim(); if (gear && free()) suit(); $('skills').key = ''; Sound.play({ k: 'equip' }); toast(`<strong>${esc(b.name)}</strong> is on${price && price !== 'no' ? ', with its own points' : ''}${gear && !S.canChange(g) ? '. Gear changes at your next town visit' : ''}`); store(); }
// What would change if another build took over.
const moved = b => mine.ownPoints && b.points ? S.pointsCost(g, b.points) : null;
const hitName = k => k ? act(k) : 'not chosen';
const differs = b => [...Object.keys(PAGES).filter(k => b.pick[k] !== shelf(k).at).map(k => ({ k, n: PAGES[k], was: inUse(k).name, now: byId(shelf(k).all, b.pick[k]).name })), ...HIT.map((n, i) => ({ n, was: hitName(hits()[i]), now: hitName(b.hits[i]) })).filter(x => x.was !== x.now), ...HIT.map((n, i) => ({ n: `${n}, distance`, was: KEEP[keeps()[i]][0], now: KEEP[keeps(b)[i]][0] })).filter(x => x.was !== x.now), ...(moved(b) ? [{ n: 'Skill and attribute points', was: '', now: moved(b) === 'no' ? 'stay' : 'moved' }] : [])];
function shelves() {
  mine.shelves ||= {}; for (const x of mine.shelves.route?.all || []) if (x.d && !x.d.road) x.d = storedRoad(x.d); // routes stored before there were rules
  for (const k in PAGES) mine.shelves[k] ||= (id => ({ at: id, all: [{ id, name: 'Main' }] }))(newId());
  if (!mine.builds?.length) { const id = newId(); mine.builds = [{ id, name: 'Main build', hits: [null, null, null], pick: Object.fromEntries(Object.keys(PAGES).map(k => [k, shelf(k).at])) }]; mine.build = id; } fillHits();
}
// An attack nobody chose yet takes the next damaging skill the rules use, the everyday one first. Those rules then follow it.
function fillHits() {
  const h = hits(); if (h.every(Boolean)) return takeAim(); const l = [...g.rules].sort((a, b) => (b.c === 'always') - (a.c === 'always')).map(r => r.a).filter((k, i, all) => SKILLS[k] && !SKILLS[k].passive && g.hero.skills[k] && all.indexOf(k) === i && !h.includes(k) && S.skillDamage(g, k)?.hit);
  for (let i = 0; i < 3; i++) if (!h[i] && l.length) { h[i] = l.shift(); for (const r of g.rules) if (r.as == null && r.a === h[i]) r.as = i; }
  takeAim();
}
const loose = () => g.rules.filter(r => r.as == null && r.a !== 'attack' && hits().includes(r.a));
function hitBar() { const n = loose().length; return `<div class="hits">${HIT.map((t, i) => `<button data-do="hit" data-v="${i}" class="by a${i}"><span class="niche ${hits()[i] ? '' : 'empty'}">${hits()[i] ? art(hits()[i]) : ''}</span><span>${badge3(i, true)}${hits()[i] ? act(hits()[i]) : 'Choose'}${hits()[i] && keeps()[i] !== 'any' ? `<em>${keeps()[i] === 'max' ? 'Maximum' : 'Minimum'} distance</em>` : ''}</span>${hits()[i] ? Next.note(g, hits()[i]) + brief(hits()[i]) : ''}</button>`).join('')}</div>${n ? `<p class="soft small">${n} rule${n > 1 ? 's name' : ' names'} one of these skills directly. <button class="link" data-do="tie">Make ${n > 1 ? 'them' : 'it'} follow the attack</button></p>` : ''}`; }
function setBar(k) {
  const s = shelf(k), other = mine.builds.filter(b => b.id !== mine.build && b.pick[k] === s.at).map(b => esc(b.name));
  return `<div class="sets"><div class="chips" role="group" aria-label="Rulesets for ${PAGES[k]}">${s.all.map(x => chip('ruleset', `${k},${x.id}`, x.id === s.at, esc(x.name))).join('')}${s.all.length < MOST ? `<button data-do="addset" data-v="${k}" aria-label="Copy this ruleset into a new one">+ Copy</button>` : ''}</div><p class="soft small">${s.all.length} of ${MOST} rulesets. Changes save by themselves.${other.length ? ` ${other.join(' and ')} use${other.length > 1 ? '' : 's'} this one too.` : ''} <button class="link" data-do="nameset2" data-v="${k}">Rename</button>${s.all.length > 1 ? ` <button class="link" data-do="cutset" data-v="${k}">Delete</button>` : ''}${handed.links(k)}</p>${handed.waiting(k)}</div>`;
}
const diffList = b => { const l = differs(b); return l.length ? `<ul class="chg">${l.map(x => `<li><span>${x.n}</span><span class="soft">${esc(x.was)}</span><b class="up">${esc(x.now)}</b></li>`).join('')}</ul>${l.some(x => x.k === 'sets') && !free() ? '<p class="soft small">Gear changes at your next town visit.</p>' : ''}` : '<p class="soft">Same as what you use now.</p>'; };
function buildPage() {
  const b = build(), n = mine.builds.length;
  return `${shared.trying ? shared.page() : ''}<p class="soft">A build picks one ruleset from every page and your three attacks, so one tap changes everything.</p>
  <article class="build on"><div class="head"><h3>${esc(b.name)}</h3><span class="up">In use</span></div>${hitBar()}
  ${Object.entries(PAGES).map(([k, t]) => `<div class="row"><label for="p-${k}"><strong>${t}</strong></label><select id="p-${k}" data-pickset="${k}">${shelf(k).all.map(x => `<option value="${x.id}" ${x.id === shelf(k).at ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>`).join('')}
  <div class="btns"><button class="btn" data-do="namebuild">Rename</button>${n > 1 ? '<button class="btn" data-do="cutbuild">Delete</button>' : ''}</div></article>
  ${mine.builds.filter(x => x !== b).map(x => `<article class="build"><div class="head"><h3>${esc(x.name)}</h3><button class="btn go" data-do="usebuild" data-v="${x.id}">Switch</button></div>${diffList(x)}</article>`).join('')}
  <div class="row"><label for="ownp"><strong>Own points for each build</strong><br><span class="soft">Switching also moves your skill and attribute points. Moving them is free for now</span></label><input class="sw" type="checkbox" id="ownp" data-ownp ${mine.ownPoints ? 'checked' : ''}></div>
  <div class="head"><span class="soft">${n} of ${MOST} builds</span></div><div class="btns"><button class="btn go" data-do="newbuild" ${n < MOST ? '' : 'disabled'}>New build</button></div>${shared.trying ? '' : shared.page()}`;
}
function buildBox() { ask('Switch build', `${mine.builds.map(b => `<article class="build ${b.id === mine.build ? 'on' : ''}"><div class="head"><h3>${esc(b.name)}</h3>${b.id === mine.build ? '<span class="up">In use</span>' : `<button class="btn go" data-do="quickbuild" data-v="${b.id}">Switch</button>`}</div>${b.id === mine.build ? '' : diffList(b)}</article>`).join('')}<div class="btns keep"><button class="btn" data-do="tobuilds">Change builds</button></div>`, { stop: false }); }
// What a rule still misses.
const missing = r => [groups(r).flat().some(c => !c.c) && 'when it applies', book !== 'sets' && !r.a && 'what to do'].filter(Boolean);
// What a rule for the highest damage would use now, before any enemy's resistances.
const topSay = (r, n = 1) => { const l = S.BEST[r.a] ? S.bestOf(g, r.a).slice(0, n).map(k => act(k === 'basic' ? 'attack' : k)) : []; return l.length > 1 ? `${l.slice(0, -1).join(', ')}, then ${l.at(-1)}` : l[0] || ''; };
const deedIcon = r => book !== 'sets' && !r.a ? 'ask' : book === 'rules' ? r.a : book === 'sets' ? (r.gear ? 'sets' : G.MEASURES[r.best.k].icon) : { keep: 'keep', always: 'keep', hold: 'stash', ask: 'ask', sell: 'sell', never: 'never' }[r.a];
const title = r => bookNow() === 'route' ? road.title(r) : book !== 'sets' && !r.a ? 'New rule' : book === 'rules' ? `${r.as != null ? badge3(r.as) : ''}${fetches(r) ? '<span class="mtag">Mercenary</span>' : ''}${act(r.a)}${r.a === 'roll' ? `, ${ROLL_WAY[rollWay(r)][0].toLowerCase()}` : ''}${aims(r) ? `, ${TARGETS[r.t]}` : ''}${reachSay(r)}${r.a === 'back' && r.step ? ` ${paces(r.step)}` : ''}${r.known ? ', explored parts only' : ''}${r.a === 'avoid' ? shunSay(r) + waySay(r) : ''}` : book === 'sets' ? esc(r.name) : `${G.DEED[book][r.a]}${r.a === 'always' && r.top > 1 ? ` ${r.top}` : ''}`;
// What a loot rule keeps, and until when, in full. It names the goals, so "best" is never a guess.
function stays(r) {
  if (book !== 'loot' || !r.a) return ''; const on = !!mine.bag?.on, goals = [...new Set(wantsAll())].map(goalName), off = 'Bag sorting is off, so for now it stays until you sell it.';
  const best = `Your best for ${goals.slice(0, 3).join(', ')}${goals.length > 3 ? ` and ${goals.length - 3} more` : ''}`, how = r.top ? `The best ${r.top > 1 ? `${r.top} ` : ''}of each kind` : 'The best of each kind, as many as you can wear,';
  const say = { keep: `${best} stays. ${on ? 'Once you own something better for every goal, bag sorting sells it.' : off}`, ask: `${best} stays, and you get a message when one drops. ${on ? 'Once you own something better for every goal, bag sorting sells it.' : off} The merchant also marks matching goods, and may buy them if you let the game buy for you.`,
    always: `${how} always stay${r.top === 1 ? 's' : ''}, even when no goal needs ${r.top === 1 ? 'it' : 'them'}. ${on ? 'A weaker one is sold once you own enough better ones.' : off}`, hold: `Every match stays until you sell it yourself, however many there are. ${on ? 'Bag sorting puts them in the stash, which can fill up.' : ''}`, sell: 'Sold as soon as it is picked up and revealed, unless it is locked or in a gear set.' }[r.a];
  return `${r.a === 'always' ? `<div class="seek"><label for="ruletop">How many of each kind</label><select id="ruletop" data-top="${books().indexOf(r)}"><option value="0">As many as I can wear</option>${Array.from({ length: 10 }, (_, k) => `<option value="${k + 1}" ${r.top === k + 1 ? 'selected' : ''}>${k + 1}</option>`).join('')}</select></div>` : ''}<p class="soft small stays">${say}${r.a !== 'hold' && S.guardOf(g).from ? ' Great finds with a star stay too, up to the limit you set under Bag, Sorting.' : ''}</p>`;
}
const measureTile = (d, v, m, on) => `<button class="cond" data-do="${d}" data-v="${v}">${icon(G.MEASURES[m.k].icon)}<span>${on}</span></button>`;
// How much of what you carry a rule catches, so its effect is plain before you rely on it.
function count(r, i) {
  const m = missing(r); if (m.length) return `<span class="todo">Unfinished: choose ${m.join(' and ')}</span>`;
  if (book === 'sets') { const c = chosen(r), n = Object.values(c.gear).filter(it => g.bag.includes(it)).length, away = Object.values(c.gear).filter(it => g.stash.some(t => t.items.includes(it))).length, now = G.fits('sets', r, setting()); return `<span class="${c.short.length ? 'down' : now ? 'up' : ''}">${c.short.length ? 'Not enough gear for its limits' : `${now ? 'Fits this zone. ' : ''}Takes ${n} bag place${n === 1 ? '' : 's'}${away ? `, ${away} in the stash` : ''}`}</span>`; }
  if (book === 'rules') return '';
  const n = g.bag.filter(it => !(it.hid && book === 'equip') && G.verdict(book, mine[book], G.about(g, it)) === r).length; return `<span class="${n ? 'up' : ''}">Catches ${n} in your bag now</span>`;
}
// How far away the target may be, how far to step back, and whether to stay in explored parts.
const RUNS = ['back', 'flee', 'chase', 'gather'], strikes = r => r.a === 'attack' || !!S.BEST[r.a] || r.as != null || (SKILLS[r.a] && !noTarget(r.a)), paces = n => `${n} pace${n > 1 ? 's' : ''}`;
const reachSay = r => !strikes(r) && r.a !== 'chase' ? '' : r.min && r.max ? `, ${r.min} to ${paces(r.max)} away` : r.min ? `, at least ${paces(r.min)} away` : r.max ? `, within ${paces(r.max)}` : '';
function reachOf(r, i) {
  if (!OPS) return ''; const line = (k, n, v) => `<div class="row"><span>${n}</span><span class="num"><button class="btn" data-do="reach" data-v="${i},${k},-1" aria-label="${n}, less">−</button><b>${v}</b><button class="btn" data-do="reach" data-v="${i},${k},1" aria-label="${n}, more">+</button></span></div>`;
  return `${strikes(r) || r.a === 'chase' ? `<h4>Distance to the target</h4>${r.as != null && S.skillRange ? `<p class="soft small">${r.min || r.max ? `This rule uses its own distances, not the one of your ${HIT[r.as].toLowerCase()}.` : `${HIT[r.as]}: ${KEEP[keeps()[r.as]][0].toLowerCase()} distance. Set one here to use it instead.`}</p>` : ''}${line('min', 'At least', r.min ? paces(r.min) : 'Any')}${line('max', 'At most', r.max ? paces(r.max) : 'Any')}` : ''}${r.a === 'back' ? `<h4>How far</h4>${line('step', 'Step back', r.step ? paces(r.step) : 'Until clear')}` : ''}${RUNS.includes(r.a) || strikes(r) ? `<div class="row"><label for="kn${i}"><strong>${strikes(r) ? 'Only targets in explored parts' : 'Stay in explored parts'}</strong><br><span class="soft">${strikes(r) || r.a === 'chase' ? 'Leaves enemies in the unknown alone' : 'Never runs into the unknown'}</span></label><input class="sw" type="checkbox" id="kn${i}" data-known="${i}" ${r.known ? 'checked' : ''}></div>` : ''}`;
}
// The dangers a rule keeps away from. Each kind has its own switch, and a rule only stores those that are off.
const shuns = (r, id) => !(r.skip || []).includes(id), shunSay = r => { const l = hazardList(), n = l.filter(o => shuns(r, o.id)).length; return n === l.length ? '' : n ? `, ${n} of ${l.length} kinds` : ', all kinds off'; };
const WAYS = { both: ['Walk or dodge', 'Walks out when there is time and dodges when there is not'], ...ROLL_USE }, waySay = r => `${r.way ? `, ${WAYS[r.way][0].toLowerCase()}` : ''}${r.size != null && r.way !== 'walk' ? r.size ? `, dodges hits of ${r.size}% life or more` : ', dodges any hit' : ''}`;
const wayBox = (r, i) => `<h4>How to get out</h4><div class="pick one">${Object.entries(WAYS).map(([k, [n, d]]) => `<button data-do="shunway" data-v="${i},${k}" aria-pressed="${(r.way || 'both') === k}"><span>${n}<br><span class="soft small">${d}</span></span></button>`).join('')}</div>${r.way === 'walk' ? '' : `<h4>Dodge only hits that cost</h4><div class="chips">${Content.DODGE.sizes.map(n => chip('shunsize', `${i},${n}`, (r.size ?? Content.DODGE.size) === n, n ? `${n}% of life` : 'Any')).join('')}</div><p class="soft small">A dodge breaks off your attack, which a small hit may not be worth. The hit is counted after armor and resistances.</p>`}`;
function shunBox(r, i) {
  if (r.a !== 'avoid') return ''; const l = hazardList();
  return `<p class="soft small">Your hero leaves marked ground and does not walk into it. This works at once, wherever the rule stands in the list, and during attacks. How often your hero sees an attack coming in time improves with practice.</p>${wayBox(r, i)}<details class="fine" data-keep="shun" ${shunOpen ? 'open' : ''}><summary>Choose what to avoid (${l.filter(o => shuns(r, o.id)).length} of ${l.length})</summary><div class="btns"><button class="btn" data-do="shunall" data-v="${i},1">All on</button><button class="btn" data-do="shunall" data-v="${i},0">All off</button></div>${Object.entries(HAZARD_GROUPS).map(([k, n]) => { const own = l.filter(o => o.group === k); return own.length ? `<h4>${n}</h4>${own.map(o => `<div class="row"><label for="sh${i}${o.id}"><strong>${o.name}</strong>${o.from && k !== 'boss' ? `<br><span class="soft">${o.from}</span>` : ''}</label><input class="sw" type="checkbox" id="sh${i}${o.id}" data-shun="${i},${o.id}" ${shuns(r, o.id) ? 'checked' : ''}></div>`).join('')}` : ''; }).join('')}</details>`;
}
function editor(r, i) {
  const gs = groups(r), n = gs.flat().length, more = n < MAX_JOINED, lone = n === 1 && ['', 'always', 'any', 'choose'].includes(r.c), last = books().length - 1;
  const deed = book === 'sets' ? setEditor(r, i) : `<h4>Then</h4>${book === 'rules' ? `<button class="cond ${r.a ? '' : 'todo'} ${r.as != null ? 'by a' + r.as : ''}" data-do="action" data-v="${i}">${icon(r.a || 'ask')}<span>${r.as != null ? badge3(r.as) : ''}${r.a ? act(r.a) : 'Choose what to do'}</span></button>${S.BEST[r.a] ? `<p class="soft small">${topSay(r) ? `With your gear now: ${topSay(r, 3)}. An enemy's resistances can change the order.` : `You know no ${{ best1: 'single target', bestn: 'AoE' }[r.a] || 'attack'} skill that works with your weapon yet, so the next rule is used.`} Damage is counted for one enemy.</p>` : ''}${r.a === 'roll' ? `<h4>Which way</h4><div class="pick one">${Object.entries(ROLL_WAY).map(([k, [n, d]]) => `<button data-do="rollway" data-v="${i},${k}" aria-pressed="${rollWay(r) === k}"><span>${n}<br><span class="soft small">${d}</span></span></button>`).join('')}</div><p class="soft small">Shares one wait of ${S.dodgeWait(g)} seconds with every other dodge. While that runs, the next rule that fits is used.</p>` : ''}${!aims(r) ? '' : `<h4>Aim at</h4><button class="cond" data-do="aim" data-v="${i}">${icon(r.t)}<span>${first(TARGETS[r.t])}</span></button>`}${shunBox(r, i)}${reachOf(r, i)}${cutBox(r, i)}${fetches(r) ? `<div class="btns"><button class="btn" data-do="page" data-v="revive">Simple choice for the mercenary</button></div>` : ''}` : `<div class="chips">${Object.entries(G.DEED[book]).map(([k, t]) => chip('deed', `${i},${k}`, r.a === k, t)).join('')}</div>${stays(r)}`}`;
  return `<div class="edit"><div class="flow"><h4>${book === 'loot' ? 'If the item' : book === 'equip' ? 'If wearing it means' : 'When'}</h4>${gs.map((x, a) => `${a ? '<div class="or"><span>or</span></div>' : ''}<div class="group">${x.map((c, b) => `${b ? '<div class="and">and</div>' : ''}<button class="cond ${c.c ? '' : 'todo'} ${inkOf(c.c)}" data-do="cond" data-v="${i},${a},${b}">${iconOf(c.c)}<span>${kinMark(c.c, true)}${c.c ? first(tint(phrase(c))) : 'Choose a condition'}</span><q></q></button>`).join('')}${more && !lone ? `<button class="add" data-do="cond" data-v="${i},${a},${x.length}">and</button>` : ''}</div>`).join('')}
  ${more && !lone ? `<button class="add" data-do="cond" data-v="${i},${gs.length},0">or when</button>` : more ? '' : `<p class="soft small" style="padding:8px 4px 0">A rule holds up to ${MAX_JOINED} conditions.</p>`}
  </div>${book === 'sets' ? deed : `<div class="flow then">${deed}</div>`}<div class="tools"><button class="btn" data-do="move" data-v="${i},-1" ${i ? '' : 'disabled'}>Up</button><button class="btn" data-do="move" data-v="${i},1" ${i < last ? '' : 'disabled'}>Down</button><button class="btn" data-do="copy" data-v="${i}" ${last + 1 < (book === 'rules' ? S.rulePlaces(g) : 12) ? '' : 'disabled'}>Copy</button><button class="btn" data-do="drop" data-v="${i}">Remove</button>${PAGES[book] && !g.puzzle ? `<button class="btn" data-do="sendrule" data-v="${i}">To another ruleset</button>` : ''}</div></div>`;
}
function setEditor(r, i) {
  const c = chosen(r), now = g.hero.gear, seen = new Set(), rows = [...(r.best ? [r.best] : []), ...(r.min || []), { k: 'life' }, { k: 'dps', el: main() }, { k: 'find' }, { k: 'res' }].filter(m => { const k = m.k + (m.el || ''); return !seen.has(k) && seen.add(k); }).slice(0, 5), swap = Object.keys(SLOTS).filter(k => c.gear[k]?.id !== now[k]?.id), ready = free() && Object.values(c.gear).every(reach);
  return `${r.gear ? '<p class="soft" style="margin-top:12px">A fixed set: always the pieces you wore when you saved it.</p>' : `<h4>Wear the gear with the most</h4>${measureTile('goal', i, r.best, first(G.naming(r.best)))}
  <h4>While keeping at least</h4><div class="group">${r.min.map((m, k) => measureTile('least', `${i},${k}`, m, `${G.MEASURES[m.k].show(m.n)} ${G.naming(m)}`)).join('')}${r.min.length < 4 ? `<button class="add" data-do="least" data-v="${i},${r.min.length}">limit</button>` : ''}</div>`}
  <h4>What this gives you</h4>${c.short.length ? `<p class="down">${c.short.map(m => `No gear you own reaches ${G.MEASURES[m.k].show(m.n)} ${G.naming(m)}. The closest gets ${G.MEASURES[m.k].show(m.got)}.`).join(' ')} Your hero keeps the current gear until this can be met.</p>` : ''}
  <div class="ba"><span></span><b>Now</b><b>With it</b>${rows.map(m => { const a = G.measure(g, now, m.k, m.el), b = G.measure(g, c.gear, m.k, m.el), f = G.MEASURES[m.k].show; return `<span>${first(G.naming(m))}</span><span>${f(a)}</span><span class="${b > a + .01 ? 'up' : b < a - .01 ? 'down' : ''}">${f(b)}${gainCell(m, a, b)}</span>`; }).join('')}</div>
  <p class="soft small">${swap.length ? `Changes ${swap.length} piece${swap.length > 1 ? 's' : ''}` : 'You are already wearing it'}</p><div class="worn small7">${swap.map(k => c.gear[k] ? nicheOf(c.gear[k], `data-do="peek" data-v="${c.gear[k].id}"`) : `<span class="niche empty" title="${SLOTS[k]} comes off">${icon(k.replace(/\d/, ''))}</span>`).join('')}</div>
  <div class="btns"><button class="btn go" data-do="wearset" data-v="${i}" ${ready && swap.length && !c.short.length ? '' : 'disabled'}>${ready ? 'Wear it' : 'Wear it in town'}</button><button class="btn" data-do="nameset" data-v="${i}">Rename</button></div>`;
}
const unveil = () => `<div class="row unveil"><div><strong>Reveal finds for me</strong><br><span class="soft">Rarer finds wait for you to open them</span></div><div class="chips">${[[0, 'Never'], [2, 'Rares'], [3, 'Uniques too']].map(([k, t]) => chip('unveil', k, mine.auto.reveal === k, t)).join('')}</div></div>`;
const autos = () => `${unveil()}${shopper.panel()}<div class="row"><label for="awear"><strong>Follow my Equip rules</strong><br><span class="soft">${mine.auto.best?.on ? 'Resting, because auto-equip is on. ' : ''}Whatever your equip filter says to wear, ${anywhere() ? 'as soon as you find it' : 'in town and between zones'}, unless a gear set fits</span></label><input class="sw" type="checkbox" id="awear" data-auto="wear" ${mine.auto.wear ? 'checked' : ''}></div><div class="row"><div><strong>Bag sorting</strong><br><span class="soft">${bagRules().on ? `Sells and stores ${runsWhen()}` : 'Off. Sells and stores items by your goals'}</span></div><button class="btn" data-do="tosort">Change</button></div>`;
const light = id => `${LIGHT_TEXT[id][0]}: ${LIGHT_TEXT[id][1](LIGHTS[id]).replace(/^./, c => c.toLowerCase())}`;
// What happens when the mercenary falls. Trips for it are rules like any other, so this page only reads the rules in use and can't disagree with them.
const REVIVE = { calm: 'When no enemies are around', now: 'Right away', visit: 'Next town visit', never: 'Never' }, conds = r => [r, ...(r.more || [])], fetches = r => r.a === 'town' && conds(r).some(c => c.c === 'mdown' && !c.not);
const calmRule = () => S.reviveRule?.() || { c: 'mdown', n: 0, a: 'town', t: 'near', more: [{ j: 'and', c: 'alone', n: 1, op: '<' }] };
const sameRule = (a, b) => { const plain = r => JSON.stringify(conds(r).map((c, i) => [i && (c.j || 'and'), c.c, c.c === 'mdown' ? 0 : c.n, c.op || '', c.r || 0, c.el || '', !!c.not])); return plain(a) === plain(b); };
function revival() {
  const l = g.rules.filter(fetches); if (!l.length) return g.revival?.on === false ? 'never' : 'visit';
  return l.length > 1 ? 'custom' : sameRule(l[0], calmRule()) ? 'calm' : conds(l[0]).length === 1 ? 'now' : 'custom';
}
// The choice is the rule itself: this page and the Fight rules show the same one, so a change here is a change there.
const REVIVESAY = { now: 'Goes to town at once, even in the middle of a fight.', calm: 'Finishes the fight first, then goes to town.', visit: 'Keeps fighting. They are revived when something else leads to town.', never: 'Never pays for it. You can revive them yourself in town.' };
// What happens when damage breaks off a portal or a slow cast. It is part of the rule, so every rule that can be broken off has it.
const cutOf = r => ({ ...S.CUT, ...r.cut }), breaks = r => !!S.CUT && !!r.a && !!S.canBreak?.(r, g), RESTS = [0, 3, 5, 10, 15, 20, 30, 45, 60, 90, 120, 'calm'], times = n => n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`;
const restSay = n => n === 'calm' ? 'until no enemies are around' : `for ${n} seconds`;
const cutSay = r => { const { again, rest, life } = cutOf(r); return `${again >= 9 ? 'Keep trying' : again ? `Try again ${times(again)}` : 'Do not try again'}${again >= 9 ? '' : rest ? `${again ? ', then' : ', but'} skip this rule ${restSay(rest)}` : ''}.${life ? ` Below <b class="in-life">${life}% life</b>, skip it at once${rest ? again >= 9 ? ` ${restSay(rest)}` : '' : ''}.` : ''}`; };
function cutBox(r, i) {
  if (!breaks(r)) return ''; const c = cutOf(r), num = (k, n, more, v) => `<div class="row"><span>${n}<br><span class="soft small">${more}</span></span><span class="num"><button class="btn" data-do="cutnum" data-v="${i},${k},-1" aria-label="${n}, less">−</button><b>${v}</b><button class="btn" data-do="cutnum" data-v="${i},${k},1" aria-label="${n}, more">+</button></span></div>`;
  return `<h4>If interrupted</h4><p class="soft">${cutSay(r)}</p><div class="chips" role="group" aria-label="Suggested">${Suggest.CUTS.map(([n, x], k) => chip('cutset3', `${i},${k}`, ['again', 'rest', 'life'].every(q => c[q] === x[q]), n)).join('')}${chip('cutset3', `${i},-1`, !r.cut, 'Default')}</div>
  <details class="fine" data-keep="cut" ${cutOpen ? 'open' : ''}><summary>Set it exactly</summary>${num('again', 'Try again', 'Straight after it was broken off', c.again >= 9 ? 'Always' : c.again ? `${c.again}×` : 'No')}${num('rest', 'Then skip this rule', 'The next rule that fits is used', c.rest === 'calm' ? 'Until safe' : c.rest ? `${c.rest} s` : 'No')}${num('life', 'Give up below this life', 'Stops trying when broken off this low', c.life ? `${c.life}%` : 'Off')}</details>`;
}
let cutOpen = false, shunOpen = false;
document.addEventListener('toggle', e => { if (e.target.dataset?.keep === 'cut') cutOpen = e.target.open; if (e.target.dataset?.keep === 'shun') shunOpen = e.target.open; }, true);
function revivePage() {
  const v = revival(), at = g.rules.findIndex(fetches), r = g.rules[at], keep = g.revival?.keep || 0, name = g.merc ? MERC_TEXT[g.merc.id][0] : 'your mercenary', sh = shelf('rules'), used = sh.all.find(x => x.id === sh.at)?.name;
  return `<p class="soft">When ${name} falls, when should your hero go to town and pay for the revival?</p><div class="pick one">${['now', 'calm', 'visit', 'never'].map(k => `<button data-do="revival" data-v="${k}" aria-pressed="${v === k}"><span>${REVIVE[k]}<br><span class="soft small">${REVIVESAY[k]}</span></span></button>`).join('')}${v === 'custom' ? `<button data-do="reviverule" data-v="${at}" aria-pressed="true"><span>Custom<br><span class="soft small">Your own conditions decide: ${saying(r)}. Tap to open the rule.</span></span></button>` : ''}</div>
  ${at < 0 ? '' : cutBox(r, at)}
  ${at < 0 ? `<p class="soft">This needs no rule. </p>` : `<div class="row"><div><strong>This is rule ${at + 1} of your Fight rules</strong><br><span class="soft">${used ? `In the ruleset you use now, ${esc(used)}. ` : ''}Add conditions or move it there.</span></div><button class="btn" data-do="reviverule" data-v="${at}">Open the rule</button></div>`}
  ${v === 'never' ? '' : `<h3>Cost</h3>${g.merc ? `<p class="soft">Reviving ${name} costs ${S.revivePrice(g)} gold now, and rises with your level.</p>` : ''}${mini('keep', 'Gold to keep', keep, keep)}<p class="soft small">Your hero only pays when at least this much is left.</p>`}`;
}
const noMerc = () => `<h3>No mercenary yet</h3><p class="soft">${S.canHire(g) ? 'Three people offer to travel with you. The first joins for free.' : `Someone will offer to join once ${ZONES[0].name} is clear.`}</p><div class="btns"><button class="btn go" data-do="tohire">Meet them</button></div>`;
const mercTop = () => { const [name, job, about] = MERC_TEXT[g.merc.id]; return `<div class="rank"><div class="lv"><small>Level</small><b>${g.hero.lvl}</b></div><div><h3>${name}</h3><p class="soft">${job}. Always the same level as your hero.</p></div><p class="gift">${about}</p></div>`; };
function mercPage() {
  const m = g.merc; if (!m) return noMerc();
  const st = S.mercStats(g), al = g.run?.ally, price = S.revivePrice(g), fact = (n, v) => `<div class="row"><span>${n}</span><b>${v}</b></div>`;
  return `${mercTop()}
  <div class="nums"><div><b>${(st.dmg / st.every).toFixed(0)}</b>damage a second</div><div><b>${st.max}</b>life</div><div><b>${Math.round(st.cut)}%</b>less physical damage taken</div></div>
  <div class="btns">${m.down ? `<button class="btn go" data-do="revive" ${inTown() && g.gold >= price ? '' : 'disabled'}>${inTown() ? `Revive for ${price}` : `Revive in town for ${price}`}</button>` : `<button class="btn go" data-do="aid" ${al && g.hero.flasks && al.hp < al.max * .98 ? '' : 'disabled'}>${icon('flasks')}Give a flask</button>`}<button class="btn" data-do="tohire">Compare mercenaries</button></div>
  <h3>In detail</h3>${fact('Damage of a hit', Math.round(st.dmg))}${fact('Attacks a second', fmt(1 / st.every))}${fact('Critical chance', `${fmt(st.crit)}%`)}${fact('Critical damage', `+${Math.round(st.critd)}%`)}${fact('All resistances', `${Math.round(st.res)}%`)}${st.block ? fact('Block chance', `${Math.round(st.block)}%`) : ''}${st.leech ? fact('Life from hits', `${fmt(st.leech)}%`) : ''}${st.regen ? fact('Life regained', `${fmt(st.regen)} a second`) : ''}`;
}
function mercGear() {
  if (!g.merc) return noMerc(); const m = g.merc, name = MERC_TEXT[m.id][0], own = g.mercs[m.id];
  return `<p class="soft">${S.canChange(g) ? `Tap a place to choose what ${name} wears.` : 'Gear changes in town. You can compare it here.'}</p><div class="worn">${HIRE.slots.map(k => own.gear[k] ? nicheOf(own.gear[k], `data-do="mercgear" data-v="${k}"`) : `<button class="niche empty" data-do="mercgear" data-v="${k}" aria-label="${SLOTS[k]}, empty">${small(k)}</button>`).join('')}</div>
  <section class="opt"><h3>Optimize gear</h3><div class="three">${Object.entries(G.FIGHTS).map(([k, [n, i]]) => `<button class="btn" data-do="mercbest" data-v="${k}">${icon(i)}${n}</button>`).join('')}</div>${mercWas?.id === m.id ? `<p class="done"><span>${mercWas.text}</span><button class="link" data-do="mercundo">Undo</button></p>` : ''}${autoBox('merc', 'your mercenary')}</section><h3>Overall</h3>${over.page(m.id)}`;
}
// What each mercenary does by itself, told from the numbers the rules use.
const ARTS = {
  hesper: k => [['roar', 'Loud challenge', `Every ${k.taunt.every} seconds, enemies within ${fmt(k.taunt.reach)} paces turn from you to Hesper for ${k.taunt.sec} seconds.${k.clears ? ' It also ends one harmful status on your hero.' : ''}`], ['tough', 'Church door', `Takes ${k.sturdy}% less damage before armor counts, and enemies prefer Hesper as a target.`]],
  ilse: k => [['needle', 'Marking arrow', `Every arrow marks its target for ${k.tag} seconds. Marked enemies take ${HIRE.tag}% more damage from you.`], ['st-blight', 'Venom arrow', `Every ${['', '', 'second', 'third', 'fourth', 'fifth'][k.venom] || k.venom + 'th'} arrow also poisons.`]],
  corvin: k => [['mod-burning', 'Burning oil', `Each throw hits every enemy within ${fmt(k.blast)} paces of the target. ${Math.round(k.kindles * 100)}% chance to set each one aflame.`]] };
function mercArts() {
  if (!g.merc) return noMerc(); const id = g.merc.id, k = MERCS[id], own = g.mercs[id];
  return `${mercTop()}<h3>Skills</h3><p class="soft">Used without any help from you.</p>${ARTS[id](k).map(([i, n, t]) => `<div class="art"><span class="niche">${icon(i)}</span><div><strong>${n}</strong><p class="soft">${t}</p></div></div>`).join('')}
  <h3>Aura</h3><p class="soft">Choose one. It works while you stand near each other.</p><div class="pick one">${k.auras.map((l, i) => { const shut = i && g.hero.lvl < HIRE.second; return `<button data-do="light" data-v="${l}" aria-pressed="${own.aura === l}" ${shut ? 'disabled' : ''}><span>${LIGHT_TEXT[l][0]}<br><span class="soft">${shut ? `Opens at level ${HIRE.second}. ` : ''}${LIGHT_TEXT[l][1](LIGHTS[l])}</span></span></button>`; }).join('')}</div>`;
}
// The mercenary's gear: one place at a time, or all of it by one of the optimize buttons.
let mercWas = null, mercSet = null;
const MERCHOW = { damage: 'damage', survive: 'survival', even: 'balanced' }, POWER = [['dps', 'Damage a second'], ['tough', 'Toughness'], ['life', 'Life']];
const mercShift = (a, b) => POWER.map(([k, n]) => k === 'dps' ? gainSay(a.dps, b.dps, 'damage') : shift(b[k] - a[k], '', n.toLowerCase())).filter(Boolean).join(' ') || '<span class="soft">No change in damage or life</span>';
let mercPick = 0;
function mercSlot(k, pick = 0) {
  const id = g.merc.id, name = MERC_TEXT[id][0], gear = g.mercs[id].gear, now = S.mercPower(g, id, gear), free = S.canChange(g), kind = k.replace(/\d/, ''); mercPick = pick;
  const list = [...g.bag, ...(S.stashNear(g) ? g.stash.flatMap(t => t.items) : [])].filter(i => !i.hid && i.slot === kind && S.mercFits(id, i)).map(it => ({ it, p: S.mercPower(g, id, { ...gear, [k]: it }) })).sort((a, b) => b.p.dps * b.p.tough - a.p.dps * a.p.tough), got = list.find(x => x.it.id === pick), old = gear[k];
  const row = (v, i, sub) => `<button data-do="mercpick" data-v="${k},${v}" aria-pressed="${v === mercPick}">${i ? `<span class="niche r${i.word ? 'w' : i.rar}">${icon(typeOf(i))}</span>` : small(k)}<span class="${i ? 'r' + i.rar : 'soft'}">${i ? i.name : 'Nothing worn here'}<br><span class="soft small">${sub}</span></span></button>`;
  const btns = !free ? '<p class="soft">Gear changes in town.</p>' : got ? `<button class="btn go" data-do="mercgive" data-v="${k},${pick}">Give it to ${name}</button>` : old ? `<button class="btn" data-do="mercgive" data-v="${k},0">Take off</button>` : '';
  ask(`${SLOTS[k]} for ${name}`, `<div class="hold">${duel(k, old, got?.it, got ? mercShift(now, got.p) : '', btns, '', id)}</div><div class="pick one">${row(0, old, old ? 'Worn now' : '')}${list.map(({ it, p }) => row(it.id, it, mercShift(now, p))).join('')}</div>${list.length ? '' : `<p class="soft">You own nothing else that ${name} can wear here.</p>`}`, { stop: false });
}
function mercBest(how) {
  const name = MERC_TEXT[g.merc.id][0], r = mercSet = S.optimizeMerc((judge(), leftOver()), MERCHOW[how]), n = r.changes.length; r.name = G.DRESS[how][0];
  ask(`${r.name} gear for ${name}`, n ? `<div class="ba"><span></span><b>Now</b><b>After</b>${POWER.map(([k, t]) => `<span>${t}</span><span>${fmt(r.before[k])}</span><span class="${r.after[k] > r.before[k] + .01 ? 'up' : r.after[k] < r.before[k] - .01 ? 'down' : ''}">${fmt(r.after[k])}${gainCell({ k }, r.before[k], r.after[k])}</span>`).join('')}</div>
  <h3>${n} change${n > 1 ? 's' : ''}</h3><ul class="swaps">${r.changes.map(({ slot, from, to }) => `<li><span class="niche ${to ? `r${to.word ? 'w' : to.rar}` : 'empty'}">${to ? icon(typeOf(to)) : small(slot)}</span><span><strong class="${to ? `r${to.word ? 'w' : to.rar}` : 'soft'}">${to ? to.name : 'Nothing'}</strong><br><span class="soft">${from ? `instead of ${from.name}` : 'nothing there before'}</span></span></li>`).join('')}</ul>
  <div class="btns keep"><button class="btn go" data-do="mercwear" ${S.canChange(g) ? '' : 'disabled'}>${S.canChange(g) ? 'Wear it' : 'Only in town'}</button><button class="btn" data-do="close">Keep it as it is</button></div>` : `<p><strong>${name} already wears the best you can spare for this.</strong></p><p class="soft">Items you wear, locked items and items waiting for your hero are left alone.</p><div class="btns"><button class="btn" data-do="close">Close</button></div>`, { stop: false });
}
// Shows which rule is running and which conditions are true at this moment.
function live() {
  for (const n of document.querySelectorAll('.rule')) {
    const i = +n.dataset.rule; n.classList.toggle('now', book === 'rules' && !g.manual && g.hero.rule === i && !!g.run?.mons.some(m => m.wake && m.hp > 0));
    if (i === open && books()[i] && (book === 'rules' || !n.told)) { n.told = 1; const r = books()[i], c = book === 'rules' ? S.checkRule?.(g, r) : null, mineBag = book === 'loot' ? g.bag : g.bag.filter(x => !x.hid), all = book === 'loot' || book === 'equip' ? mineBag.map(x => G.each(book, r, G.about(g, x))) : null, at = book === 'sets' ? G.each('sets', r, setting()) : c; [...n.querySelectorAll('.cond[data-do=cond]')].forEach((q, k) => { const n = all?.filter(x => x[k]).length; q.classList.toggle('yes', all ? n > 0 : !!at?.[k]); set(q.lastChild, all ? `${n} of ${all.length}` : !at ? '' : at[k] ? 'True now' : 'Not now'); }); }
  }
}
const hold = it => `<button class="btn" data-do="lock" data-v="${it.id}" aria-pressed="${!!it.lock}">${it.lock ? 'Unlock' : 'Lock'}</button>`; // a locked item is never sold, and the optimize buttons leave it alone
function card(it, { w, ware, kept, peek, slot } = {}) {
  const close = peek ? '' : '<button class="ico x" data-do="unpick" aria-label="Close item"></button>', here = inTown(), stash = tab === 'town' && shop === 'stash';
  const move = stash ? `<button class="btn go" data-do="${kept ? 'take' : 'put'}" data-v="${it.id}" ${near() ? '' : 'disabled'}>${kept ? 'Move to bag' : `Move to ${esc(g.stash[g.stash[tabAt]?.uniq ? 0 : tabAt].name)}`}</button>` : '';
  if (it.hid) return `${close}<p class="name r${it.word ? 'w' : it.rar}">${Content.unnamed(it)}</p><p class="soft">${Content.slotOf(it)}, item level ${it.il}</p>${appraisal(it, esc)}${whoLine(it)}<div class="btns">${move || `<button class="btn go" data-do="reveal" data-v="${it.id}">Reveal it</button>`}</div>`;
  const head = `${close}${cardOf(it)}${appraisal(it, esc)}${gradesOf(it)}`, lore = it.lore ? `<p class="soft"><i>${it.lore}</i></p>` : '';
  if (w || peek) return `${head}${w ? whoLine(it) : ''}${traits(it)}${w ? paceOf(w, it) : ''}${gems.row(it)}${lore}${w ? `<div class="btns"><button class="btn" data-do="off" data-v="${w}">${free() ? 'Take off' : g.wait[w] === 0 ? 'Keep it on' : 'Take off in town'}</button>${hold(it)}</div>` : ''}`;
  const why = G.blocked(g, it, slot), c = compare(it, slot), old = g.hero.gear[c.slot], says = { keep: 'Your equip filter would wear this', ask: 'Your equip filter would ask you about this' }[wearSay(it)], next = waiting(it.id);
  return `${head}${whoLine(it, ware ? 'ware' : 'own')}${heldBack(it)}${party.askRow(it)}<div class="diff">${bar('Damage', c.d, Math.abs(c.more) < .05 ? '' : ` (${signed(c.more)})`)}${bar('Toughness', c.t)}${c.v ? bar('Speed', c.v) : ''}</div><p class="soft small">Damage is for ${G.MEASURES.dps.pick[bySkill]}, per second.</p>${whyLine(G.about(g, it, c.slot).gear)}${says ? `<p class="up">${says}</p>` : ''}${ownSay(it)}${party.says(it, ware ? false : g.bag.includes(it) || 'give')}
  <div class="btns">${move ? move + party.giveBtn(it) : (ware ? `<button class="btn go" data-do="buyit" data-v="${it.id}" ${here && g.gold >= S.askingPrice(it) && g.bag.length < S.bagSize(g) ? '' : 'disabled'}>${here ? (g.gold < S.askingPrice(it) ? `Costs ${S.askingPrice(it)}, you have ${g.gold}` : `Buy for ${S.askingPrice(it)}`) : `${S.askingPrice(it)} gold, in town only`}</button>` : `<button class="btn go" data-do="wear" data-v="${it.id}" ${why ? 'disabled' : ''}>${why || (reach(it) ? 'Wear' : next ? 'Do not wear in town' : 'Wear in town')}</button>${tab === 'gear' ? '' : `<button class="btn" data-do="rivals" data-v="${it.id}">Compare</button>`}${g.bag.includes(it) ? `<button class="btn" data-do="sell" data-v="${it.id}" ${it.lock ? 'disabled' : ''}>Sell for ${S.price(it)}</button>` : ''}${hold(it)}${party.giveBtn(it)}`)}</div>
  ${armsTable(old, it)}${whyTable(G.about(g, it, c.slot).gear)}<p class="soft small" style="margin-top:12px">${old ? `Compared with ${old.name}${baseLine(old, false) ? ` (${baseLine(old, false)})` : ''}` : 'You wear nothing there now'}</p>${traits(it, old || { st: {} })}${paceOf(c.slot, it, old)}${gems.row(it)}${lore}`;
}
// Resistances: the total first, then where it comes from and what the peril takes. Points over the cap are told, since they make up for higher perils.
const KINDS = { phys: ['Physical', 'defence', '#d8d3c5'], fire: ['Fire', 'brand', '#ff9a4d'], cold: ['Cold', 'mod-frost', '#9fdcf2'], storm: ['Storm', 'bolt', '#cdb8ff'], blight: ['Blight', 'witch', '#a9d65c'] };
function resTable() {
  const r = S.resists(g), rows = Object.entries(KINDS), low = S.stats(g).low, spare = rows.map(([k, [n]]) => [n, Math.round(r[k].spare)]).filter(x => x[1] > 0), els = rows.slice(1).map(([k, [n]]) => [n, r[k].cap]), usual = Content.F.resistCap, raised = els.filter(x => x[1] > usual);
  return `<table class="rt"><thead><tr><th></th><th>Total</th><th>Natural</th><th>Skills</th><th>Gear</th>${low.el ? `<th>${g.run?.pact?.ids.includes('raw') ? 'Peril, pact' : 'Peril'}</th>` : ''}</tr></thead><tbody>${rows.map(([k, [n, , c]]) => `<tr style="--c:${c}"><th>${n}</th><td><b>${Math.round(r[k].all)}%</b><i style="--v:${Math.max(0, Math.min(100, 100 * r[k].all / r[k].cap))}%"></i></td>${['natural', 'skills', 'gear'].map(p => `<td class="${r[k][p] ? '' : 'none'}">${Math.round(r[k][p])}</td>`).join('')}${low.el ? `<td class="down">−${tidy(r[k].low)}</td>` : ''}</tr>`).join('')}</tbody></table>
  <p class="soft small">You can have at most ${usual}% resistance to each element${raised.length ? ` (${raised.map(([n, v]) => `${v}% to ${n.toLowerCase()}`).join(', ')} with your gear)` : ''} and ${r.phys.cap}% to physical damage. Physical is the share of a blow that armor keeps out. A block comes first and keeps out the whole physical blow.</p>${Content.MOVING ? `<p class="soft small">While you walk, ${Content.MOVING.avoid}% of arrows miss you, but your armor counts ${Content.MOVING.armour}% less against blows. Spells are not affected.</p>` : ''}${low.el ? `<p class="soft small">${S.resPeril(g) === g.peril ? `Peril ${g.peril}` : 'This floor of the rift'}${g.run?.pact?.ids.includes('raw') ? ' and your pact take' : ' takes'} ${counted(low.el, 'point', 'points', tidy(low.el))} from each elemental resistance and ${tidy(low.phys)} from physical, but never pushes one below 0%.</p>` : ''}${spare.length ? `<p class="small">Points above the limit: ${spare.map(([n, v]) => `${n.toLowerCase()} ${v}`).join(', ')}. They make up for what higher perils take.</p>` : ''}`;
}
function resShift(slot, it) {
  const gear = { ...g.hero.gear, [slot]: it }; if (S.twoHanded(it)) delete gear.offhand; const a = S.resists(g), b = S.resists(g, gear);
  return `<div class="rs">${Object.entries(KINDS).map(([k, [n, , c]]) => { const d = Math.round(b[k].all) - Math.round(a[k].all); return `<span style="--c:${c}"><small>${n}</small><b>${Math.round(b[k].all)}%</b>${d ? `<em class="${d > 0 ? 'up' : 'down'}">${d > 0 ? '+' : '−'}${Math.abs(d)}</em>` : ''}</span>`; }).join('')}</div>`;
}
// Two items side by side: what is worn on the left, the one picked on the right. The hero and the mercenary use the same view. `who`: the mercenary, whose card says what an effect does for it.
function duel(slot, old, it, sums, btns, more = '', who = null) {
  const none = SLOTS[slot].toLowerCase(), order = Object.keys(STATS), lines = (a, b) => S.rolls(a).lines.sort((x, y) => order.indexOf(x.k) - order.indexOf(y.k)).map(l => { const both = halves(l), fresh = b && !(l.k in b.st); return `<li class="${fresh ? 'up' : ''}" data-tip="${tipOf(a, l)}">${both.map((h, i) => `${i ? '' : tierTag(a, l)}${forMerc(STATS[h.k](h.v), who && MERC_TEXT[who][0].replace('Old ', '').split(' ')[0])}${b && !fresh ? ` ${shifted(h, b).replace(/span/g, 'em')}` : ''}${far(h)}`).join('<br>')}</li>`; }).join('');
  const side = (a, tag, b) => `<div><p class="tagline">${tag}</p>${a ? `${a.hid ? `<div class="who2"><span class="niche r${a.rar}"><span class="mark">?</span>${glint(a)}</span><strong class="r${a.rar}">${Content.unnamed(a)}</strong></div>` : cardOf(a)}${a.hid ? `<p class="soft small">Reveal it to see what it does.</p>${appraisal(a, esc, true)}` : `${appraisal(a, esc, true)}${gradesOf(a)}${Fx.specialBox(a, who)}${ownLine(a, b)}<ul>${lines(a, b)}${b ? Object.keys(b.st).filter(k => !(k in a.st)).map(k => `<li class="${WORSE.includes(k) ? 'up' : 'down'}">${loss(k, b.st[k], WORSE.includes(k) ? 'No longer' : 'Lose')}</li>`).join('') : ''}</ul>${who ? '' : paceOf(slot, a, b ? old : null)}${corShort(a)}${gems.row(a)}`}` : `<div class="who2"><span class="niche empty">${small(slot)}</span><strong class="soft">Empty</strong></div><p class="soft small">No ${none} worn yet.</p>`}</div>`;
  return `${sums ? `<p class="sums">${sums}</p>` : ''}<div class="duel ${it ? '' : 'one'}">${side(old, 'Worn now')}${it ? side(it, 'Picked', it.hid ? null : old || { st: {} }) : ''}</div>${it || old ? '' : '<p class="soft">Tap an item in the list to see it here.</p>'}${more}<div class="btns">${btns}</div>`;
}
function duelHero() {
  const old = g.hero.gear[place], it = pool().find(i => i.id === item && i !== old), queued = g.wait[place] ?? mine.later[place]; if (!it) return duel(place, old, null, '', old ? `<button class="btn" data-do="off" data-v="${place}">${free() ? 'Take off' : g.wait[place] === 0 ? 'Keep it on' : 'Take off in town'}</button>${hold(old)}${party.giveBtn(old)}<button class="btn" data-do="full" data-v="${old.id}">Details</button>` : '', `<h4 class="sub">Your resistances</h4>${resTable()}`);
  if (it.hid) return duel(place, old, it, '', `<button class="btn go" data-do="reveal" data-v="${it.id}">Reveal it</button>`);
  const why = G.blocked(g, it, place), x = G.about(g, it, place), life = x.after('life') - G.measure(g, g.hero.gear, 'life'), tough = x.change('tough'), next = waiting(it.id);
  return duel(place, old, it, [skillGain(x), shift(tough, '%', 'toughness'), shift(life, '', 'life')].filter(Boolean).join(' ') + whyLine(x.gear) || 'Same damage, toughness and life',
    `<button class="btn go" data-do="wear" data-v="${it.id}" ${why ? 'disabled' : ''}>${why || (reach(it) ? 'Wear' : next ? 'Do not wear in town' : 'Wear in town')}</button>${g.bag.includes(it) ? `<button class="btn" data-do="sell" data-v="${it.id}" ${it.lock ? 'disabled' : ''}>Sell for ${S.price(it)}</button>` : ''}${hold(it)}${party.giveBtn(it)}<button class="btn" data-do="full" data-v="${it.id}">Details</button>`, `${armsTable(old, it)}${whyTable(x.gear)}<h4 class="sub">Resistances with it</h4>${resShift(place, it)}`);
}
// Everything about one item, with how far each roll could go.
function full(id) { const it = pool().find(i => i.id === id); if (it) ask(nameSay(it), `<span class="fullof" data-id="${id}" hidden></span>${cardOf(it, false)}${baseSay(it)}<div class="btns"><button class="btn" data-do="tiers" data-v="${tierId(it)}">What it can roll</button></div>${appraisal(it, esc)}${gradesOf(it, false)}${traits(it, it === g.hero.gear[place] ? null : g.hero.gear[place] || { st: {} })}${paceOf(place, it, g.hero.gear[place])}${gems.row(it)}${it.lore ? `<p class="soft"><i>${it.lore}</i></p>` : ''}`, { stop: false }); }
// The window with one item, drawn again after its scores are known or its details open.
const again = () => { const b = document.getElementById('box'), n = b?.open && b.querySelector('.fullof'), y = n && b.querySelector('.in')?.scrollTop; if (n) { full(+n.dataset.id); const e = b.querySelector('.in'); if (e) e.scrollTop = y; } };
// ---------- what a skill does ----------
let seenSkill = null; const num = v => v == null ? '–' : fmt(v), secs = v => `${+v.toFixed(2)} s`;
const lacks = id => { const k = SKILLS[id], h = g.hero; return [h.lvl < k.req ? `level ${k.req}` : '', ...k.needs.filter(n => !h.skills[n]).map(n => SKILLS[n].name)].filter(Boolean); };
function nodeFacts(id) {
  const f = S.skillFacts(g, id), d = f.passive ? null : S.skillDamage(g, id), shut = g.hero.lvl < f.req;
  return `<small>${shut ? `<b class="lvl">Level ${f.req}</b>` : ''}${f.passive ? 'Always on' : `${d ? `${Math.round(d.hit)} damage<br>` : ''}${secs(f.cast)}, ${f.cost} spirit`}${Next.note(g, id)}</small>${f.weapon ? `<span class="arm" title="Follows your weapon">${icon('attack')}</span>` : ''}`;
}
const PARTS = { skill: ['Skill points', '#74d3b8'], links: ['Synergies', '#4c9d8a'], hero: ['Attributes and passives', '#d9a05b'], plus: ['Extra skill levels from gear', '#86b6ff'], flat: ['Flat damage from gear', '#b9a6ff'], percent: ['Percent damage from gear', '#e07f77'] };
const step2 = (name, a, b, show = num, bad = false) => b == null ? '' : a == null ? `<li><span>${name}</span><b>${show(b)}</b></li>` : (([x, y]) => x === y ? '' : `<li><span>${name}</span><span class="soft">${x}</span><b class="${(b > a) !== bad ? 'up' : 'down'}">${y}</b></li>`)(both(a, b, show));
// Two numbers that round to the same text get a decimal, so a small gain still shows.
const both = (a, b, show) => show(a) !== show(b) ? [show(a), show(b)] : [a, b].map(v => v.toFixed(1));
const steps = c => step2('Damage a hit', ...c.hit) + step2('Damage a second', ...c.dps) + step2('Spirit cost', ...c.cost, num, true) + step2('Cast time', ...c.cast, secs, true) + c.other.map(o => step2(first(WHAT[o.what] || o.what), o.now, o.after)).join('');
// ---------- one summary of a skill, the same everywhere ----------
// Everything is for the hero as it is now: worn gear, active effects, and the monsters of the zone. A line without a value is left out.
const plainly = id => id === 'attack' ? 'basic' : id;
function factsOf(id) {
  id = plainly(id); const k = SKILLS[id], f = S.skillFacts(g, id), s = S.stats(g), d = f.passive ? null : S.skillDamage(g, id), own = g.hero.skills[id] || 0, spell = !!d && (k ? !!k.v(1).hit : g.hero.cls === 'gale' && !Next.shoots(g)), area = f.area, el = f.el || 'phys';
  const chance = (state, v, more = '') => v > 0 ? [[state, `${tidy(Math.min(100, v))}% ${more || ailText(state)[0].toLowerCase()}`, STATES[state]?.secs]] : [];
  return { id, k, f, d, s, own, spell, area, el, name: k ? k.name : 'Plain attack', lvl: k ? S.skillLevel(g, id) : 0,
    crit: d && !k?.pulse || d ? [spell ? s.scrit : s.crit, spell ? s.scritd : s.critd] : null,
    does: !d ? [] : [...(spell ? [] : chance('cripple', s.cripple + (f.cripple || 0), 'to cripple')), ...chance('fire', s.kindle, 'to set aflame'), ...chance('bleed', s.gash, 'to cause bleeding'), ...chance('cold', s.chillp, 'to chill'), ...(s.stunp > 0 && !spell ? [['stun', `${tidy(s.stunp)}% to stun`]] : [])] };
}
const typed = x => `<span class="el-${x.el}">${ELEMENTS[x.el].toLowerCase()}</span>`;
// The short version, for the three attacks on the Rules page.
function brief(id) {
  const x = factsOf(id), { f, d } = x; return `<span class="brief">${d ? `<span><b>${fmt(d.dps)}</b> a second</span><span><b>${fmt(d.hit)}</b> ${typed(x)}</span>` : ''}<span><b>${secs(f.cast)}</b>${x.spell || !d ? ' cast' : ' attack'}</span>${f.cooldown ? `<span><b>${secs(f.cooldown)}</b> wait</span>` : ''}${f.cost ? `<span><b>${fmt(f.cost)}</b> spirit</span>` : ''}${x.does.length || d?.over ? `<span class="does">${[...(d?.over ? [[x.el === 'fire' ? 'fire' : 'blight', '']] : []), ...x.does].map(([k, t]) => `<i title="${t}">${icon(Fx.lookOf({ id: k })[0])}</i>`).join('')}</span>` : ''}</span>`;
}
// The full version, for tooltips and the page of an attack.
function skillTip(id, head = true, fold = false) {
  const x = factsOf(id), { f, d, s, k } = x, li = (n, v, more = '') => `<li><span>${n}</span><b>${v}</b>${more ? `<small>${more}</small>` : ''}</li>`, parts = d && k && x.own ? S.skillParts(g, x.id) : null, syn = k ? S.synergies(g, x.id).filter(y => y.now) : [], hand = k ? S.skillText(g, x.id, x.lvl || 1) : 'Costs nothing and is always ready.', gear = d ? Object.values(g.hero.gear).filter(Boolean).flatMap(it => S.special?.(it) || []) : [];
  const from = parts ? Object.entries(PARTS).filter(([w]) => Math.abs(parts.hit[w]) >= .5).map(([w, [n]]) => `${n.toLowerCase()} ${num(Math.round(parts.hit[w]))}`) : [];
  return `${head ? `<header>${art(id)}<div><strong>${x.name}</strong><small>${!k ? 'Always known' : f.passive ? `${x.lvl ? `Level ${x.lvl}` : 'Not learned'}, always on` : x.lvl ? `Level ${x.lvl}` : 'Not learned, shown at level 1'}</small></div></header>` : ''}<p>${hand}</p>${d && x.spell && k ? '<p class="soft small">Damage in this text is before your attributes, gear and synergies. The numbers below include them.</p>' : ''}${Next.needs(g, x.id)}${turned(x.id)}
  ${f.passive ? '' : `<ul class="tipfacts">${d ? li('Damage a hit', `${fmt(d.hit)} ${typed(x)}`, 'Average, critical hits counted') + li('Damage a second', fmt(d.dps), [x.area && 'To each enemy it hits', d.land < 1 && [d.chance < .995 && `${Math.round(d.chance * 100)}% of hits land here. Hit rating and a higher level weapon raise it`, d.through < 1 && `Enemy armor here lets ${Math.round(d.through * 100)}% through`].filter(Boolean).join('. ')].filter(Boolean).join('. ')) : ''}${d?.over ? li('Then over time', fmt(d.over), `${ailText(x.el)[0]}, ${STATES[x.el]?.secs} seconds`) : ''}${li(x.spell || !d ? 'Cast time' : 'Attack time', secs(f.cast), f.weapon?.speed ? 'Set by your weapon' : '')}${f.cooldown ? li('Cooldown', secs(f.cooldown)) : ''}${f.cost ? li('Cost', `${fmt(f.cost)} spirit`) : ''}${x.area ? li('Area', areaSay(x.area), f.weapon?.area ? 'Set by your weapon' : '') : ''}${f.range && !x.area?.round && k?.aim !== 'self' ? li('Range', `${fmt(f.range)} paces`) : ''}${x.crit ? li('Critical hits', `${fmt(x.crit[0])}%`, `${fmt(100 + x.crit[1])}% damage`) : ''}</ul>`}
  ${x.does.length ? `<h5>Can cause</h5><ul class="tipdoes">${x.does.map(([w, t, sec]) => `<li>${icon(Fx.lookOf({ id: w })[0])}<span>${t}${sec ? `, for ${fmt(sec)} s` : ''}</span></li>`).join('')}</ul>` : ''}
  ${fold && (from.length || syn.length || gear.length) ? '<details><summary>Where its damage comes from</summary>' : ''}${from.length ? `<h5>Damage comes from</h5><p>${first(from.join(', '))}</p>` : ''}${syn.length ? `<h5>Synergies</h5><p>${syn.map(y => `${SKILLS[y.from].name} +${fmt(y.now)}%`).join(', ')}</p>` : ''}${gear.length ? `<h5>Effects of your gear</h5><p>${gear.map(y => `<strong>${y.name}.</strong> ${y.text}`).join('<br>')}</p>` : ''}${fold && (from.length || syn.length || gear.length) ? '</details>' : ''}`;
}
// Printed under every "Optimize for": the same facts, two beside each other.
const aimFacts = k => `<section class="hitfacts aimfacts">${skillTip(k === 'basic' ? 'attack' : k, true, true)}</section>`;
// The tooltip: hovering with the mouse, keyboard focus, or a long press. It sits beside what it explains and never takes a click.
const tip = document.createElement('div'); tip.id = 'tip'; tip.popover = 'manual'; tip.setAttribute('role', 'tooltip'); document.body.append(tip);
let tipOn = null, tipWait = 0, held2 = false;
const tipId = n => { const t = n?.closest?.('[data-tip],[data-cast],[data-art],button,.sum'); if (!t || t.closest('#tip')) return null; const id = t.dataset.tip || t.dataset.cast || t.dataset.art || t.querySelector('[data-tip]')?.dataset.tip || t.querySelector('[data-art]')?.dataset.art; return id === 'attack' || SKILLS[id] || id?.startsWith('sunk:') || id?.startsWith('tiers:') || id?.startsWith('affix:') || id?.startsWith('pace:') ? [t, id] : null; };
function showTip([n, id]) {
  if (tutor.holds()) return;
  const draw = () => id.startsWith('sunk:') ? replay.sunkTip(id.slice(5)) : id.startsWith('tiers:') ? tiersOf(id.slice(6)) : id.startsWith('affix:') ? affixOn(id.slice(6)) : id.startsWith('pace:') ? paceOn(id.slice(5)) : skillTip(id); tip.dataset.of = id; tip.classList.toggle('tiers', id.startsWith('tiers:')); tip.classList.toggle('affix', id.startsWith('affix:') || id.startsWith('pace:')); tip.innerHTML = tab === 'mate' && n.closest('#sheet') && party.person(mate) ? as(party.person(mate), draw) : draw(); tipOn = n; tip.at = performance.now(); if (!tip.matches(':popover-open')) tip.showPopover(); n.setAttribute('aria-describedby', 'tip');
  tip.style.maxHeight = ''; tip.classList.remove('wide', 'lean', 'dense', 'cut'); if (tip.offsetHeight > innerHeight * .55 && innerWidth > 1000) tip.classList.add('wide'); if (id.startsWith('tiers:')) for (const c of ['dense', 'lean']) if (tip.offsetHeight > innerHeight - 16) tip.classList.add(c); const a = n.getBoundingClientRect(), w = tip.offsetWidth, gap = 10, W = innerWidth, H = innerHeight, keep = (v, most) => Math.max(8, Math.min(v, most - 8));
  const up = a.top - gap - 8, down = H - a.bottom - gap - 8; let h = tip.offsetHeight, x = keep(a.left + a.width / 2 - w / 2, W - w), y;
  if (/^(tiers|affix):/.test(id) && a.left - gap - w >= 8) { x = a.left - gap - w; y = keep(a.top + a.height / 2 - h / 2, H - h); } else if (h <= up) y = a.top - gap - h; else if (h <= down) y = a.bottom + gap; else if (a.left - gap - w >= 8) { x = a.left - gap - w; y = keep(a.top + a.height / 2 - h / 2, H - h); } else if (a.right + gap + w <= W - 8) { x = a.right + gap; y = keep(a.top + a.height / 2 - h / 2, H - h); } else { tip.classList.add('lean'); h = tip.offsetHeight; const m = Math.max(up, down); if (h <= m) y = up > down ? a.top - gap - h : a.bottom + gap; else tip.style.maxHeight = m + 'px'; if (h > m) y = up > down ? 8 : a.bottom + gap; }
  if (h > H - 16) tip.style.maxHeight = Math.min(H - 16, parseFloat(tip.style.maxHeight) || H) + 'px'; tip.classList.toggle('cut', tip.scrollHeight > tip.clientHeight + 2); tip.style.left = x + 'px'; tip.style.top = y + 'px';
}
function hideTip() { clearTimeout(tipWait); if (!tipOn) return; tipOn.removeAttribute('aria-describedby'); tipOn = null; if (tip.matches(':popover-open')) tip.hidePopover(); }
// A repaint puts new elements in place. The tooltip stays when the mouse still rests on the same thing.
let mouseAt = null; document.addEventListener('pointermove', e => { mouseAt = e.pointerType === 'mouse' ? [e.clientX, e.clientY] : null; });
const freshTip = () => { if (!tipOn) return; if (!tipOn.isConnected || !tipOn.getClientRects().length) { const t = mouseAt && tipId(document.elementFromPoint(...mouseAt)), same = t?.[1] === tip.dataset.of; hideTip(); if (same) showTip(t); } else if (performance.now() - tip.at > 700) { const t = tipId(tipOn); if (t) showTip(t); } };
document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const t = tipId(e.target); if (t?.[0] === tipOn && tipOn) return; if (tipOn && !tipOn.isConnected && t?.[1] === tip.dataset.of) return showTip(t); hideTip(); if (t) tipWait = setTimeout(() => showTip(t), 280); });
document.addEventListener('focusin', e => { if (!e.target.matches?.(':focus-visible') || touch) return; const t = tipId(e.target); hideTip(); if (t) showTip(t); }); document.addEventListener('focusout', hideTip);
// A finger: hold for half a second. The tap that would follow is swallowed. While playing by hand a held skill keeps firing, so there it waits for a quiet moment.
let from2 = null; document.addEventListener('pointerdown', e => { hideTip(); held2 = false; if (e.pointerType === 'mouse') return; const t = tipId(e.target); if (!t || e.target.closest('.grab') || (g.manual && t[0].matches('.skill') && g.run?.mons.some(m => m.wake && m.hp > 0))) return; from2 = [e.clientX, e.clientY]; tipWait = setTimeout(() => { held2 = true; showTip(t); }, 480); }, true);
document.addEventListener('pointermove', e => { if (from2 && Math.hypot(e.clientX - from2[0], e.clientY - from2[1]) > 10) { from2 = null; if (!held2) clearTimeout(tipWait); } }); for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, () => { from2 = null; if (!held2) clearTimeout(tipWait); }, true);
document.addEventListener('click', e => { if (held2) { held2 = false; e.preventDefault(); e.stopPropagation(); } else if (!e.target.closest('.skill')) hideTip(); }, true); document.addEventListener('scroll', e => { if (e.target.contains?.(tipOn) && performance.now() - paintedAt > 80) hideTip(); }, true);
document.addEventListener('contextmenu', e => { if (held2 || (touch && tipId(e.target))) e.preventDefault(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && tipOn && !box.open) { hideTip(); e.stopImmediatePropagation(); } }, true);
// Whether the weapon in hand sets a skill's speed or size, and what comes out.
function follows(f) {
  if (f.passive || !S.weaponFacts || f.armed === false) return ''; const w = f.weapon, a = armsOf(g.hero.gear.weapon), what = [w?.speed && 'speed', w?.area && 'reach'].filter(Boolean).join(' and '); if (!w) return f.area ? `<p class="soft">Reaches ${areaSay(f.area)}. Your weapon does not change its speed or reach.</p>` : '<p class="soft">Your weapon does not change its speed or reach.</p>';
  return `<div class="omen arms">${icon('attack')}<p><strong>Follows your weapon: ${what}</strong><br>${[w.speed && `takes ${secs(f.cast)}`, f.area && `reaches ${areaSay(f.area)}`].filter(Boolean).join(', ').replace(/^./, c => c.toUpperCase())}${a ? ` with your ${a.cls.toLowerCase()}` : ' with bare hands'}</p></div>`;
}
// What a worn unique makes of this skill.
const turned = id => { const t = S.turnOf(g, id); return !t || t.form ? trials.turned(id) : t ? `<div class="omen arms">${icon('rarity')}<p><strong class="r3">Changed by ${t.item}</strong><br>${t.text}</p></div>` : ''; };
function skillCard(id, l, more, plain) {
  const f = S.skillFacts(g, id), d = f.passive ? null : S.skillDamage(g, id), parts = d && l ? S.skillParts(g, id) : null, syn = S.synergies(g, id), next = l < MAX_SKILL && !plain ? S.pointChange(g, id) : [], [me, ...rest] = next, known = rest.filter(x => x.known && steps(x)), later = rest.filter(x => !x.known);
  const fact = (now, pair, label, show = num, bad = false) => { const [a, b] = pair && l ? pair : [now, now], [x, y] = a == null || b == null ? [show(now)] : both(a, b, show), moves = y != null && x !== y; return `<div><b>${moves ? x : show(now)}${moves ? ` <em class="${(b > a) !== bad ? 'up' : 'down'}">${y}</em>` : ''}</b>${label}</div>`; };
  return `${f.passive ? '' : `<div class="facts">${d ? fact(d.hit, me?.hit, 'damage a hit') + fact(d.dps, me?.dps, 'a second') : ''}${fact(f.cost, me?.cost, 'spirit', num, true)}${fact(f.cast, me?.cast, 'to cast', secs, true)}${f.cooldown ? `<div><b>${secs(f.cooldown)}</b>between uses</div>` : ''}</div>${d?.over ? `<p class="soft">One hit also does ${num(d.over)} damage over time.</p>` : ''}${me && l ? '<p class="soft small">The colored number is after one more point.</p>' : ''}`}
  <p>${S.skillText(g, id, l + more || 1)}</p>${Next.needs(g, id)}${turned(id)}
  ${follows(f)}
  ${me ? `${l ? `<h4 class="sub">With one more point</h4><p class="soft">${S.skillText(g, id, l + more + 1)}</p>${me.other.length ? `<ul class="chg">${me.other.map(o => step2(first(WHAT[o.what] || o.what), o.now, o.after)).join('')}</ul>` : ''}` : ''}${known.map(x => `<p class="also"><strong>${SKILLS[x.id].name}</strong> gains too</p><ul class="chg">${steps(x)}</ul>`).join('')}${later.length ? `<p class="soft small">Would also strengthen ${later.map(x => SKILLS[x.id].name).join(', ')}, which you have not learned.</p>` : ''}` : ''}
  ${syn.length ? `<h4 class="sub">Made stronger by</h4><ul class="chg">${syn.map(x => `<li><span>${SKILLS[x.from].name}<br><small class="soft">+${x.each}% ${x.what.map(w => w === 'damage' ? 'damage' : (WHAT[w] || w).replace(' %', '')).join(' and ')} for each point</small></span><b class="${x.now ? 'up' : 'soft'}">+${fmt(x.now)}%</b></li>`).join('')}</ul>` : ''}
  ${parts ? `<h4 class="sub">Where a hit of ${Math.round(parts.hit.all)} comes from</h4><div class="mix">${Object.entries(PARTS).map(([k, [, c]]) => parts.hit[k] > 0 ? `<i style="flex:${parts.hit[k]};background:${c}"></i>` : '').join('')}</div><ul class="chg">${Object.entries(PARTS).map(([k, [n, c]]) => Math.abs(parts.hit[k]) >= .05 ? `<li><span><i class="dot" style="background:${c}"></i>${n}</span><b>${num(parts.hit[k])}</b></li>` : '').join('')}</ul>` : ''}`;
}
const WHAT = { dmg: 'damage %', def: 'armor %', heal: 'healing', sec: 'seconds it lasts', stun: 'seconds of stun', slow: 'slowing %', res: 'resistance %', weak: 'less damage from enemies %', chance: 'chance %', bleed: 'bleeding %', stacks: 'doses of poison', each: 'bonus for each %', most: 'most that count', crit: 'critical chance %', kill: 'life for each kill', flask: 'flask healing %', less: 'less damage taken %', below: 'works below life %', n: 'number', wet: 'soaking', push: 'paces pushed back', move: 'movement speed %', regen: 'spirit recovery %', far: 'paces', soak: 'damage absorbed', cast: 'casting speed %', calm: 'bonus while nobody is close %', ...Next.WORDS };
// ---------- looking at a teammate ----------
// The same screens as the player's own, drawn for the teammate's hero and without anything to press that would change it.
let mate = 0, mateView = 'hero', matePick = '', mateFit = false; const MATE = { hero: 'Hero', gear: 'Gear', skills: 'Skills', bag: 'Bag' };
let double = { key: '' };
function as(p, draw) {
  const key = `${p.who}|${p.rev}|${g.zone}`; if (double.key !== key) double = { key, g: { ...g, hero: { ...p.hero, wear: 0 }, d: null, ev: [], merc: null, wait: {}, stash: [], bag: p.bag || [], lessons: {}, with: [] } };
  const own = g; g = double.g; try { return draw(); } finally { g = own; }
}
function matePage() {
  const p = party.person(mate), all = '<button class="btn" data-tab="party">All players</button>'; if (!p) return `<p class="soft">This player is no longer in the room.</p><div class="btns">${all}</div>`;
  const h = p.hero, tell = p.gone ? '<span class="down">reconnecting</span>' : p.dead ? '<span class="down">fallen</span>' : p.town ? 'in town' : 'in the fight';
  const head = `<div class="matehead">${party.badge(mate)}<div><strong>Level ${p.lvl} ${HERO_TEXT[p.cls].name}</strong><br><span class="soft">Wants ${party.goalOf(p)}, ${tell}</span></div></div><div class="chips four">${Object.entries(MATE).map(([k, n]) => chip('mateview', k, mateView === k, n)).join('')}</div>`;
  const tail = `<div class="btns mateend"><button class="btn" data-do="trade" data-v="${mate}" ${p.gone ? 'disabled' : ''}>Trade</button>${all}<button class="btn" data-do="mute" data-v="${mate}">${party.muted(mate) ? 'Unmute' : 'Mute'}</button></div>`;
  return head + { hero: mateHero, gear: mateGear, skills: mateSkills, bag: mateBag }[mateView](p, h) + tail;
}
// The rough number for comparing gear. It is not the damage of any skill, so it is never called damage a second.
const scoreLine = w => `<p class="soft small"><strong>Attack score ${fmt(w.dps)}</strong><br>A rough number for comparing gear. It is not the damage of one skill.</p>`;
const mateHero = (p, h) => as(p, () => { const s = S.stats(g), w = S.power(g), by = SKILLS[p.goal.skill]?.hero === h.cls ? p.goal.skill : 'basic'; return `<div class="nums"><div><b>${fmt(S.skillDamage(g, by)?.dps || 0)}</b>damage a second with ${by === 'basic' ? 'Plain attack' : SKILLS[by].name}</div><div><b>${s.maxHp}</b>life</div><div><b>${Math.round(s.def)}</b>armor</div></div>${scoreLine(w)}<p class="soft">${HERO_TEXT[h.cls].trait(HEROES[h.cls])}</p><h3>Attributes</h3>${Object.entries(ATTRS).map(([k, [n, d]]) => `<div class="row plain"><div><strong>${n}</strong><br><span class="soft small">${d}</span></div><b class="big">${s.attr[k]}</b></div>`).join('')}<h3>Resistances</h3>${resTable()}${critTable(s)}`; });
const mateGear = (p, h) => `<div class="slots">${Object.entries(SLOTS).map(([k, n]) => { const it = h.gear[k], shut = k === 'offhand' && !it && S.twoHanded(h.gear.weapon); return `<div class="cell ${shut ? 'shut' : ''}"><button class="niche ${it ? 'r' + (it.word ? 'w' : it.rar) : 'empty'} ${matePick === k ? 'on' : ''}" ${it ? `data-do="matepick" data-v="${k}"` : 'disabled'} aria-label="${n}, ${it ? esc(it.name) + glintSays(it) : shut ? 'closed by a two-handed weapon' : 'empty'}">${it ? (ink ? pic(it) : icon(typeOf(it)) + glint(it)) + gems.marks(it) : small(k)}</button>${shut ? '<span class="who">Two-handed</span>' : ''}</div>`; }).join('')}</div><div class="wornlist">${Object.entries(SLOTS).filter(([k]) => h.gear[k]).map(([k, n]) => { const it = h.gear[k]; return `<button class="nothing ${matePick === k ? 'on' : ''}" data-do="matepick" data-v="${k}"><span class="niche r${it.word ? 'w' : it.rar}">${pic(it)}</span><span><strong class="r${it.word ? 'w' : it.rar}">${esc(it.name)}</strong><br><span class="soft">${n}, ${rollSay(it)}</span></span></button>`; }).join('') || '<p class="soft">Nothing worn yet.</p>'}</div>`;
const mateSkills = (p, h) => as(p, () => { const trees = Object.keys(TREES[h.cls]), cur = trees.includes(tree) ? tree : trees[0]; return `<div class="chips treepick">${trees.map(t => chip('matetree', t, cur === t, t)).join('')}</div><div class="trees look">${trees.map(t => skillTree(t, t !== cur, 'matepick', matePick)).join('')}</div>`; });
function mateBag(p) {
  if (!p.bag) return `<p class="soft">Waiting for ${esc(p.name)}'s bag.</p>`; const up = p.bag.filter(helpful), list = [...(mateFit ? up : p.bag)].sort((a, b) => b.hid - a.hid || helpful(b) - helpful(a) || b.rar - a.rar), said = p.asked || {};
  return `<div class="head"><span class="soft">${p.bag.length} item${p.bag.length === 1 ? '' : 's'}</span><span class="${up.length ? 'up' : 'soft'}">${up.length ? `${up.length} better for you` : 'Nothing better for you'}</span></div><div class="chips">${chip('matefit', '', !mateFit, 'All')}${chip('matefit', '1', mateFit, 'Better for you')}</div><div class="grid">${list.map(it => nicheOf(it, `data-do="matepick" data-v="${it.id}"`, matePick === String(it.id), it.lock ? '<span class="flag kept">Locked</span>' : said[it.id] ? `<span class="flag ${said[it.id] === 'no' ? 'kept' : ''}">${said[it.id] === 'no' ? 'Said no' : 'Asked'}</span>` : better(it) ? '<span class="better"></span>' : '')).join('')}</div>${list.length ? '' : `<p class="soft">${mateFit ? 'Nothing here is better for you.' : 'This bag is empty.'}</p>`}`;
}
// What is picked on a teammate's screen. Items are compared with what the player wears, since that is why one looks.
function mateFoot() {
  const p = party.person(mate); if (!p || !matePick) return ''; const x = '<button class="ico x" data-do="matepick" data-v="" aria-label="Close"></button>';
  if (mateView === 'skills') { const k = SKILLS[matePick]; if (!k || k.hero !== p.cls) return ''; return as(p, () => { const l = g.hero.skills[matePick] || 0, more = S.skillPlus(g, matePick); return `${x}<div class="skhead"><span class="niche">${art(matePick)}</span><div><p class="name">${k.name}</p><p class="soft">${l ? `Level ${l}${more ? ` and ${more} from gear,` : ''} of ${MAX_SKILL}` : 'Not learned'}${k.passive ? ', always on' : ''}</p></div></div>${skillCard(matePick, l, more, true)}`; }); }
  const bag = mateView === 'bag', it = bag ? p.bag?.find(i => String(i.id) === matePick) : mateView === 'gear' && p.hero.gear[matePick]; if (!it) return '';
  if (it.hid) return `${x}<p class="name r${it.word ? 'w' : it.rar}">${Content.unnamed(it)}</p><p class="soft">${Content.slotOf(it)}. ${esc(p.name)} has to reveal it first.</p>`;
  const no = G.blocked(g, it), c = no ? null : compare(it), old = c && g.hero.gear[c.slot];
  return `${x}${cardOf(it)}${appraisal(it, esc)}${gradesOf(it, false)}${bag ? `<div class="btns">${party.askFor(p, it)}</div>` : ''}
  ${no ? `<p class="soft">You can't wear this yet: ${no.replace(/^./, a => a.toLowerCase())}.</p>` : `<h4 class="sub">If you wore it</h4><div class="diff">${bar('Damage', c.d, Math.abs(c.more) < .05 ? '' : ` (${signed(c.more)})`)}${bar('Toughness', c.t)}${c.v ? bar('Speed', c.v) : ''}</div>${whyLine(G.about(g, it, c.slot).gear)}<p class="soft small">${old ? `Compared with your ${esc(old.name)}` : 'You wear nothing there now'}</p>`}${traits(it, no ? null : old || { st: {} })}${gems.row(it)}`;
}
function foot() {
  if (tab === 'chat') return party.chatFoot(); if (tab === 'mate') return mateFoot();
  if (tab === 'gear') {
    return over.on ? '' : duelHero() + (pit.length ? `<div class="pit"><p><strong>${pit.length} picked</strong><br><span class="soft small">${pit.length < 3 ? 'Pick up to three' : 'That is the most'}</span></p><button class="btn go" data-do="versus" ${pit.length > 1 || g.hero.gear[place] ? '' : 'disabled'}>Compare</button><button class="btn" data-do="unpit">Clear</button></div>` : '');
  }
  if (tab === 'bag' && gems.shown) return gems.foot();
  if (tab === 'bag' || (tab === 'town' && !['lost', 'sockets', 'village'].includes(shop))) {
    const ware = tab === 'town' && shop === 'merchant' && S.goods(g).find(x => x.id === item), kept = tab === 'town' && g.stash.findIndex(t => t.items.some(x => x.id === item)), it = ware || (kept >= 0 && tab === 'town' ? g.stash[kept].items.find(x => x.id === item) : g.bag.find(x => x.id === item)); if (!it) return '';
    return card(it, { ware, kept: tab === 'town' && kept >= 0 });
  }
  if (tab === 'talents' && points.planning) {
    const list = P.ahead(g, { how: 'plan', plan: mine.grow.plan }, 99);
    return `<p><strong>${list.length ? `${list.length} point${list.length > 1 ? 's' : ''} planned, done at level ${list.at(-1).lvl}` : 'Nothing planned yet'}</strong></p>${strip(list)}<div class="btns"><button class="btn go" data-do="planned">Done</button><button class="btn" data-do="unplant" ${list.length ? '' : 'disabled'}>Undo last</button><button class="btn" data-do="replan" ${list.length ? '' : 'disabled'}>Clear</button></div>`;
  }
  if (tab === 'talents' && skill && SKILLS[skill].hero === g.hero.cls) {
    const h = g.hero, k = SKILLS[skill], l = h.skills[skill] || 0, more = S.skillPlus(g, skill), can = S.canLearn(g, skill), miss = lacks(skill);
    return `<button class="ico x" data-do="unpick" aria-label="Close talent"></button><div class="skhead"><span class="niche">${art(skill)}</span><div><p class="name">${k.name}</p><p class="soft">${l ? `Level ${l}${more ? ` and ${more} from gear,` : ''} of ${MAX_SKILL}` : more ? `Not learned, level ${more} from gear` : 'Not learned'}${k.passive ? ', always on' : ''}</p></div></div>${skillCard(skill, l, more)}
    <div class="btns"><button class="btn go" data-do="learn" data-v="${skill}" ${can ? '' : 'disabled'}>${miss.length ? `Needs ${miss.join(' and ')}` : l >= MAX_SKILL ? 'Mastered' : !h.skillPts ? 'No points to spend' : can ? (l ? 'Add a point' : 'Learn') : 'Next point at a higher level'}</button>${l && !k.passive ? `<button class="btn" data-do="bindto" data-v="l,${skill}" ${bound('l') === skill ? 'disabled' : ''}>${LEFT()}</button><button class="btn" data-do="bindto" data-v="r,${skill}" ${bound('r') === skill ? 'disabled' : ''}>${RIGHT()}</button>` : ''}</div>`;
  }
  return '';
}
const PURSE = ['hero', 'gear', 'merc', 'town'], coins = n => n < 1e6 ? Math.floor(n).toLocaleString('en-US') : `${(Math.floor(n / 1e4) / 100).toFixed(2)}M`;
const purse = group => PURSE.includes(group) && !g.puzzle ? `<span class="purse" title="${Math.floor(g.gold).toLocaleString('en-US')} gold">${icon('gold')}<b>${coins(g.gold)}</b><i class="away">gold</i></span>` : '';
// Gold changes with every kill, so only its number is written, not the page.
function purseNow() { const n = $('sheet').querySelector('.purse b'); if (n && n.textContent !== coins(g.gold)) { n.textContent = coins(g.gold); n.parentNode.title = `${Math.floor(g.gold).toLocaleString('en-US')} gold`; } }
let paintedAt = 0; // a repaint puts the scroll place back, which must not count as the player scrolling
function paint(force) {
  purseNow();
  if (g.puzzle && tab && !hasPage(pageId())) { if (puz.daily.live) tab = null; else if (tab === 'rules') book = 'rules'; else tab = null; } // a puzzle has its rules and the list, nothing else
  const h = g.hero, fresh = g.bag.filter(i => i.hid).length + party.asks, fame = renownOpen(g) && renownOf(g).how === 'me' ? freeRenown(g) : 0, marks = { hero: h.attrPts, talents: h.skillPts, renown: fame, family: kinfolk.todo, bag: fresh, merchant: matches(), lost: party.count(), village: homely.ready, gems: 0 }, badge = { hero: h.attrPts + h.skillPts + fame + kinfolk.todo, gear: fresh, town: matches() + party.count() + homely.ready, merc: g.merc?.down || (!g.merc && S.canHire(g)) ? '!' : 0 }, pid = tab && pageId(), group = groupOf(pid);
  if (group && !AWAY.includes(pid)) lastPage[group] = pid;
  const q = [glintHow(), rankings, odd1.key, renown.key, tab === 'progress' && deeds1.key, tab === 'family' && kinfolk.key, trials.key, replay.key, homely.key, altar.key, forge.key, pacts.key, charts.key, puz.key, JSON.stringify(g.watch), judged.n, bagView, tab === 'bag' && bagView !== 'items' ? JSON.stringify([mine.bag, mine.gone?.length, mine.stowed?.length, mine.shared?.[0]?.at, mine.shared?.length]) : '', [...whoPick].join(), whoOpen, party.key, gems.key, tab === 'town' && wager.key, tab, leg, trail.length, mate, mateView, matePick, mateFit, JSON.stringify(g.revival), tab === 'world' && leg === 'world' && road.key, book1.key, over.key, loreOpen, points.planning, JSON.stringify([mine.grow, mine.attrs, mine.clicks]), wasGear?.text, mercWas?.text, band, g.run?.ally && Math.round(g.run.ally.hp / g.run.ally.max * 50), place, by, bySkill, pit, book, shop, deep, tabAt, sort, quick, inTown(), g.called, g.shop?.until, g.shop?.items.length, shop === 'merchant' && g.shop && Math.ceil((g.shop.until - g.tick) / TPS / 60), !!home, g.detour, Object.keys(g.uniques).length, g.merc?.id, g.merc?.down, g.merc && JSON.stringify(g.mercs[g.merc.id]), h.cls, g.stash.map(t => t.items.length + t.name), JSON.stringify([mine.loot, mine.equip, mine.sets, mine.auto, mine.later, g.wait]), h.flasks, open, item, skill, tree, filter, h.lvl, h.attrPts, h.skillPts, g.zone, g.unlocked, g.policy, mode(g), g.route, g.peril, g.runs, g.deaths, undo.length, g.bag.map(i => i.id + '' + i.hid + !!i.lock), Object.values(h.gear).map(i => !!i?.lock), JSON.stringify(g.rules), Object.values(h.gear).map(i => i?.id), tab === 'bag' || tab === 'town' ? g.gold : 0, innerWidth > 1179].join('|');
  if (!force && (q === sig || moving.busy || document.activeElement?.type === 'range' || (document.activeElement?.dataset?.road && document.activeElement.type !== 'checkbox') || (document.activeElement?.type === 'number' && document.activeElement.dataset.buyer) || ['find', 'finder', 'bkfind', 'pname', 'pcode', 'say'].includes(document.activeElement?.id))) return; sig = q;
  html($('nav'), Object.entries(g.puzzle?.day != null ? puz.daily.live ? {} : { hero: 'Talents', rules: 'Rules', world: 'Daily' } : g.puzzle ? { rules: 'Rules', world: 'Puzzles' } : NAV).map(([k, n]) => `<button data-tab="${k}" aria-expanded="${group === k}">${icon(k === 'gear' ? 'body' : k === 'merc' ? G.COMPANY[g.merc?.id || 'hesper'].icon : k)}${n}${badge[k] ? `<u>${badge[k]}</u>` : ''}</button>`).join(''));
  const sh = $('sheet'); sh.hidden = !tab; root.classList.toggle('open', !!tab); root.classList.toggle('wide', WIDE.includes(tab)); if (!tab) { sh.dataset.tab = ''; return; }
  const same = sh.dataset.page === pid, y = same ? $('body')?.scrollTop : 0, shows = [mateView, matePick, open, item, skill, place].join(), low = same && sh.dataset.foot === shows ? $('foot')?.scrollTop : 0, f = document.activeElement?.dataset, key = f?.do && sh.contains(document.activeElement) ? `[data-do="${f.do}"][data-v="${f.v}"]` : f?.grab ? `[data-grab="${f.grab}"]` : '';
  sh.dataset.tab = tab; sh.dataset.page = pid; sh.dataset.foot = shows; const pages = group ? Object.entries(MENU[group]).filter(([k]) => hasPage(k) && !AWAY.includes(k) && headOf(k) === k).map(([k, n]) => [k, FAMILY[k]?.[0] || n]) : [], parts = group && FAMILY[headOf(pid)] ? FAMILY[headOf(pid)].slice(1).filter(hasPage) : [], name = HEADS[pid] || (group ? MENU[group][pid] : TITLES[tab]), from = trail.at(-1);
  sh.innerHTML = `<header>${from ? `<button class="back" data-do="goback" aria-label="Back to ${from.name}">${icon('back')}<span>${from.name}</span></button>` : ''}<h2>${name}</h2>${purse(group)}<button class="ico" data-do="find" aria-label="Find anything" title="Find anything (/)">${icon('lens')}</button><button class="ico x" data-do="shut" aria-label="Close ${name}"></button></header>${pages.length > 1 ? `<div class="pages" role="group" aria-label="${NAV[group]}">${pages.map(([k, n]) => `<button data-do="page" data-v="${k}" aria-pressed="${headOf(pid) === k}">${n}${marks[k] ? `<u>${marks[k]}</u>` : ''}</button>`).join('')}</div>` : ''}${parts.length > 1 ? `<div class="chips parts" role="group" aria-label="${FAMILY[headOf(pid)][0]}">${parts.map(k => chip('page', k, k === pid, PARTNAME[k] || HEADS[k] || MENU[group][k])).join('')}</div>` : ''}<div id="body">${PAGE[tab]()}</div><div id="foot">${foot()}</div>`;
  $('body').scrollTop = y || 0; $('foot').scrollTop = low || 0; paintedAt = performance.now(); if (key) sh.querySelector(key)?.focus({ preventScroll: true });
  if (tab === 'mate' && mateView === 'skills' && party.person(mate)) as(party.person(mate), ropes); if (tab === 'talents') { ropes(); if (skill && skill !== seenSkill) sh.querySelector(`[data-do=skill][data-v="${skill}"]`)?.scrollIntoView({ block: 'center' }); seenSkill = skill; } if (tab === 'rules') live();
}
new ResizeObserver(() => { if (g && (tab === 'talents' || tab === 'mate' && mateView === 'skills')) paint(true); }).observe(document.documentElement);

// ---------- windows ----------
function ask(title, body, { stop = true, shut = true } = {}) { paused = stop && !party?.room; box.innerHTML = `${shut ? '<button class="ico x" data-do="close" aria-label="Close"></button>' : ''}<h1 id="boxh">${title}</h1><div class="in">${body}</div>`; box.dataset.shut = shut ? 1 : ''; delete box.dataset.kind; if (!box.open) box.showModal(); }
box.addEventListener('close', () => { if (box.open) return; asking = askPad = null; spot0 = null; paused = false; opening = false; owed = 0; box.innerHTML = ''; party.closed(); if (g.manual && g.hero.dead) S.setManual(g, false); paint(true); if (unread) unreadBox(); });
box.addEventListener('click', e => { if (e.target === box && box.dataset.shut) { const r = box.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) box.close(); } });
const fallen = (r = g.lastRun) => { ask('You fell', `${visit(r)}<div class="btns"><button class="btn go" data-do="again">Try again</button><button class="btn" data-do="letrules">Let the rules fight</button></div>`, { shut: false }); };
// After a boss win. By default it closes by itself, so the hero is never kept waiting; a tap, a key or scrolling keeps it open. After a win by the rules the fight goes on behind it.
// What comes next is read from the game: the next zone if it is open, and the peril this win opened or that was open already.
const WIN = { short: ['Closes by itself', 'Closes after 8 seconds. Tap it to keep it open'], keep: ['Stays open', 'Stays until you close it'], off: ['Only a message', 'A short message you can tap to see the rest'] }, WIN_SECS = 8, WIN_TEXT = { toll: 'The gate stands open', founder: 'The furnace is cold', stag: 'The year moves on' }, WIN_LORE = { toll: 'He kept the crypts under water, and the drowned awake. Now it all runs out to sea, and the old harbour lies dry.', founder: 'Her great bell was to call the sea back. Nobody else knows how to cast it.', stag: 'The king stopped the year until his army came home. It never did. Now the snow falls again, and one day it will melt.' };
let win = null, winTimer = 0;
const winHow = () => WIN[mine.win] ? mine.win : 'short';
function won(hand, z, opens) {
  const boss = ZONES[z]?.mons[0], name = Content.MONSTERS[boss]?.name.split(',')[0] || 'the boss'; win = { hand, z, opens, lore: WIN_LORE[boss], title: WIN_TEXT[boss] || `${name} has fallen`, name: name.replace(/^The /, 'the '), visit: g.lastRun ? visit(g.lastRun) : '' };
  if (winHow() === 'off' || box.open && box.dataset.kind !== 'won') toast(`<strong>${win.title}</strong>${opens ? `. Peril ${opens} is open` : ''}. <u>See the visit</u>`, 'tap', 'seewin'); else winBox(winHow() === 'short');
}
function winBox(timed) {
  const w = win, n = g.peril + 1, up = n <= S.perilOpen(g) && !party.guest(), goes = up && Road.on(g) && g.road.go?.p === n, next = ZONES[w.z + 1] && g.unlocked > w.z ? w.z + 1 : -1, level = p => `Monsters there have a higher level and drop better items. ${ZONES[0].name} starts at ${tag(zoneLvl(0, p))}`;
  const says = [next >= 0 && `The way to ${ZONES[next].name} is open. Monsters there start at ${tag(zoneLvl(next))}`, w.opens && (g.peril >= w.opens || goes) ? `You opened Peril ${w.opens}, and your hero is going there now. ${level(w.opens)}` : up && `${w.opens === n ? 'You opened' : 'You can also go to'} Peril ${n}. ${level(n)}`].filter(Boolean);
  ask(w.title, `${timed ? '<p class="soft small wintime"></p>' : ''}<p>${w.hand ? `You brought ${w.name} down with your own hands.` : `Your hero beat ${w.name} by the rules you wrote.`}</p>${w.lore ? `<p class="soft"><i>${w.lore}</i></p>` : ''}${says.map(t => `<p class="soft">${t}</p>`).join('')}<div class="btns">${up && !goes ? `<button class="btn go" data-do="harder">Visit Peril ${n} once</button>` : ''}<button class="btn" data-do="close">Carry on</button></div>${w.visit ? `<h3>The fight</h3>${w.visit}` : ''}`, { stop: w.hand }); box.dataset.kind = 'won';
  clearInterval(winTimer); if (!timed) return; const end = Date.now() + WIN_SECS * 1000, line = box.querySelector('.wintime');
  const count = () => { if (!line.isConnected) return clearInterval(winTimer); const left = Math.ceil((end - Date.now()) / 1000); if (left > 0) line.textContent = `Closes in ${left}. Tap anywhere here to keep it open.`; else { clearInterval(winTimer); box.close(); } }; count(); winTimer = setInterval(count, 250);
}
for (const k of ['pointerdown', 'keydown', 'wheel']) box.addEventListener(k, () => { const line = box.dataset.kind === 'won' && box.querySelector('.wintime'); if (line) { clearInterval(winTimer); line.textContent = 'Stays open until you close it. Settings can change this.'; } }, { passive: true });
// The first screen, and later the way to change hero. The other hero waits with its own gear and progress.
let opening = false; // the very first choice, before any hero has done anything
function heroes(first) {
  opening = !!first; ask(first ? TITLE : 'Choose a hero', `<p class="soft">${first ? 'Your hero fights by your rules, and you can take over whenever you like.' : Object.keys(HERO_TEXT).length > 2 ? 'One hero plays at a time. The others wait with their own gear and progress.' : 'One hero plays at a time. The other waits with its own gear and progress.'}</p><div class="cast">${Object.entries(HERO_TEXT).map(([k, t]) => { const on = !first && k === g.hero.cls && !g.hard, lvl = on ? g.hero.lvl : rest[k] ? JSON.parse(rest[k]).hero.lvl : 0, star = Object.keys(SKILLS).filter(s => SKILLS[s].hero === k && !SKILLS[s].passive && SKILLS[s].req > 5).slice(0, 4); return `<article class="${on ? 'on' : ''}"><span class="niche">${icon(FACE[k])}</span><div><h3>${t.name}</h3><p class="${on ? 'up' : 'soft'}">${on ? `Level ${lvl}, playing now` : lvl ? `Level ${lvl}, ${homely.outside(k) || 'waiting'}` : Handover.keptFor(home || g, k) ? `New hero, with the rules of ${esc(Handover.keptFor(home || g, k).name)}` : 'New hero'}</p></div><p>${t.role}</p><p class="soft">${t.trait(HEROES[k])}</p><div class="know">${star.map(s => `<span><span class="niche">${icon(s)}</span>${SKILLS[s].name}</span>`).join('')}</div><button class="btn go" data-do="play" data-v="${k}">${on ? 'Keep playing' : lvl ? 'Play' : 'Start'} </button></article>`; }).join('')}</div>${replay.hardHeroes(rest)}`, { shut: !first });
}
// Plays the missed time by the same rules, with the player's own settings at work, then shows what it brought.
const CAP = 8 * 3600;
function away(sec) {
  sec = Math.min(CAP, sec); const a = S.summary(g), nem0 = { beaten: g.nemesis?.beaten || 0 }, had = new Set(g.bag.map(i => i.id)), total = Math.floor(sec * TPS); let done = 0; busy = true; road.tell(); S.setManual(g, false); g.ev = [];
  const from = Date.now();
  ask('While you were away', '<p>Playing out the time you missed.</p><div class="bar life"><i></i></div>', { shut: false }); const bar = box.querySelector('.bar');
  const chunk = () => {
    const t = performance.now(); hush = true;
    while (done < total && performance.now() - t < 24) for (let i = 0; i < 200 && done < total; i++, done++) { if (!g.town) due = Object.keys(g.wait).length + Object.keys(mine.later).length > 0; S.step(g); if (g.ev.length) { for (const e of g.ev) chores(e); g.ev = []; } }
    hush = false; bar.style.setProperty('--w', done / total); if (done < total) return setTimeout(chunk);
    busy = false; store(); if (replay.gone()) return; const b = S.summary(g), finds = g.bag.filter(i => !had.has(i.id)).sort((x, y) => y.rar - x.rar), n = (v, t, one = t) => `<div><b>${v > 9999 ? `${(v / 1000).toFixed(v > 99999 ? 0 : 1)}k` : v}</b>${v === 1 ? one : t}</div>`;
    ask('While you were away', `<p>Your hero fought for ${sec >= 5400 ? `${+(sec / 3600).toFixed(1)} hours` : counted(Math.round(sec / 60), 'minute')}${sec === CAP ? ', the most that counts' : ''}.</p>${b.bossKills > a.bossKills ? '<p class="up">A boss fell while you were gone.</p>' : ''}<div class="nums">${n(b.lvl - a.lvl, 'levels gained', 'level gained')}${n(b.runs - a.runs, 'zones cleared', 'zone cleared')}${n(b.kills - a.kills, 'kills', 'kill')}${n(b.gold - a.gold, 'gold')}${n(b.deaths - a.deaths, 'defeats', 'defeat')}${n(finds.length, 'items kept', 'item kept')}</div>${(l => l.length ? `<h3>Route changes</h3><ul class="facts">${l.map(x => `<li><span>${x.text}</span></li>`).join('')}</ul>` : '')(road.news(from))}${replay.nemesisSince(nem0)}${odd1.since(g.tick - total)}${homely.news()}${finds.length ? `<h3>Best finds</h3><div class="grid">${finds.slice(0, 5).map(it => nicheOf(it, 'data-do="none" tabindex="-1"')).join('')}</div>` : ''}${b.deaths > a.deaths && g.report ? `<h3>Last defeat</h3><p>By ${aFoe(g.report.src)} in ${placeOf(g.report)}.</p>${g.report.tips.slice(0, 2).map(t => `<p class="soft">${t}</p>`).join('')}` : ''}<div class="btns">${finds.some(i => i.hid) ? '<button class="btn go" data-do="revealaway">Reveal and compare</button>' : ''}<button class="btn" data-do="close">Continue</button></div>`);
  };
  setTimeout(chunk, 60);
}
const flip = (id, name, about, on, d) => `<div class="row"><label for="${id}"><strong>${name}</strong><br><span class="soft">${about}</span></label><input class="sw" type="checkbox" id="${id}" ${d} ${on ? 'checked' : ''}></div>`;
function settings() { ask('Settings', `<p class="soft small">Version ${VERSION}${newer.next ? '. <button class="link" data-do="freshen">Reload for the new one</button>' : ''}</p><h3>Speed while the rules fight</h3>${party.room?.pace ? `<p class="soft">${party.paceSays()}</p><div class="btns"><button class="btn" data-do="pacepage">Speed of the room</button></div>` : `<div class="chips">${[1, 2, 4, 8].map(n => chip('speed', n, speed === n, n + '×')).join('')}</div>`}
  <h3>Sound</h3>${flip('mute', 'Mute everything', 'Also with the N key', loud.mute, 'data-mute')}${Object.entries({ music: 'Music', effects: 'Sound effects' }).map(([k, n]) => `<label class="vol ${loud.mute ? 'dim' : ''}"><span>${n}</span><input type="range" min="0" max="100" step="5" value="${Math.round(loud[k] * 100)}" data-vol="${k}"><b>${Math.round(loud[k] * 100)}%</b></label>`).join('')}
  <div class="btns"><button class="btn" data-do="music">Choose the music</button></div>
  <h3>Controls</h3><div class="row"><div><strong>Skills and buttons</strong><br><span class="soft">${touch ? 'Big buttons' : 'Mouse'}: ${bound('l') === bound('r') ? `${skillName(bound('l'))} on both` : `${skillName(bound('l'))} and ${skillName(bound('r'))}`}</span></div><button class="btn" data-do="binds">Change</button></div>${flip('tsw', 'Touch controls', 'A stick and thumb buttons when you play by hand', touch, 'data-touch')}
  <h3>After a boss win</h3><div class="chips">${Object.entries(WIN).map(([k, [n]]) => chip('winshow', k, winHow() === k, n)).join('')}</div><p class="soft">${WIN[winHow()][1]}.</p>
  <h3>Sparkle on great finds</h3><div class="chips">${Object.entries(GLINTS).map(([k, [n]]) => chip('glshow', k, glintHow() === k, n)).join('')}</div><p class="soft">${GLINTS[glintHow()][1]}.</p>
  <h3>Status icons over enemies</h3><div class="chips">${Object.entries(Fx.WHOSE).map(([k, [n]]) => chip('marks', k, (mine.marks || 'main') === k, n)).join('')}</div><p class="soft">${Fx.WHOSE[mine.marks || 'main'][1]}.</p>${fxKey()}
  <h3>Art style</h3><div class="chips">${chip('artlook', 'ink', ink, 'Inked')}${chip('artlook', 'pixel', !ink, 'Pixel')}</div><p class="soft">Changing it loads the page again. Your hero is saved first${party.room ? '. You leave the room, so ask the host for the code again' : ''}.</p>
  ${TUTOR.on && !home && !g.puzzle ? '<h3>Tutorial</h3><p class="soft">How to set up skills, attributes, gear and your route.</p><div class="btns"><button class="btn" data-do="tutoring">Show the tutorial</button></div>' : ''}
  <h3>Practice</h3><p class="soft">A ready-made level 12 hero with full bags, to try the boss and every menu. Your own hero waits.</p><div class="btns"><button class="btn" data-do="${home ? 'home' : 'practice'}">${g.puzzle?.day != null ? 'Leave the daily dungeon' : g.puzzle ? 'Leave the puzzle' : home ? 'Leave practice' : 'Start practice'}</button></div>
  <h3>Save</h3><p class="soft">The game saves by itself in this browser. A backup file keeps all of it safe, or moves it to another device.</p><div class="btns"><button class="btn" data-do="backup">Back up to a file</button><button class="btn" data-do="paste">Load a backup</button><button class="btn" data-do="wipe">Start over</button></div>
  <h3>Credits</h3><p class="soft">Interface icons are from <a href="https://game-icons.net" target="_blank" rel="noopener" style="color:var(--go)">game-icons.net</a> by Lorc, Delapouite and contributors, <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener" style="color:var(--go)">CC BY 3.0</a>. Lettering in Grenze Gotisch, Grenze, Jersey 15 and Atkinson Hyperlegible Next, SIL Open Font License.</p>`); }
// ---------- find anything ----------
// Pages, switches and settings by name, talents, the hero's own items, and the compendium as far as it is known. [name, other words, page, what to show there]
const PLACES = [
  ['Achievements', 'progress statistics stats record milestones', 'progress'], ['Best finds', 'best item last 10 100 runs loot', 'progress'], ['Upgrade odds', 'chance better gear drop appraiser', 'progress'],
  ['Auto-spend attribute points', 'automatic level up stats', 'hero', '#spattrs'], ['Auto-spend skill points', 'automatic talents level up', 'talents', '#spgrow'], ['Auto-equip', 'goal optimize automatic gear best wear', 'gear', '#aubest'], ['Auto-equip for your mercenary', 'automatic gear', 'mercgear', '#aumerc'],
  ['Reveal finds for me', 'automatic identify unidentified', 'auto', '.unveil'], ['Bag sorting', 'automatic sell stash store junk spare goals empty', 'bag', '.bagtabs'], ['Keep great finds', 'protect great superb extraordinary finds selling top limit', 'bag', '.guards'], ['Recently sold', 'buy back undo sale', 'bag', '.bagtabs'], ['Recently stashed', 'take back stored', 'bag', '.bagtabs'], ['Stash for uniques', 'unique best rolls copies quality', 'stash', '#body'], ['Buy matches for me', 'automatic merchant loot equip filter gold keep reserve limit order', 'merchant', '#abuy'], ['Follow my Equip rules', 'automatic put on upgrades equip filter', 'auto', '#awear'], ['When the mercenary falls', 'revive revival automatic town portal interrupted', 'revive', '#body'],
  ['Attributes', 'might agility vigour focus strength points', 'hero', '#attrs'], ['Resistances', 'fire cold storm blight physical', 'hero', '.rt'], ['Critical hits', 'crit chance damage', 'hero', '.rt.crit'], ['Hit chance', 'miss hit rating accuracy', 'hero', '.hitrt'], ['Dodge chance', 'miss agility', 'hero', '.foes2'], ['Damage and flasks', 'taken negated blocked skills used statistics count dps', 'hero', '#counts'], ['Reset points', 'respec start again', 'talents', '[data-do=resetask]'], ['Change hero', 'class reaver galewright', 'hero', '[data-do=heroes]'],
  ['Optimize gear', 'best damage survival balanced', 'gear', '#main'], ['Compare items', 'sort score roll quality item level', 'gear', '#by'], ['Rune words', 'recipes runes sockets', 'gems'], ['Combine gems', 'merge upgrade cube runes', 'gems'], ['Add sockets', 'drill odo pell', 'sockets'],
  ['Primary, secondary and alternate attack', 'attacks distance', 'rules', '.hits'], ['Drink a flask below', 'life potion percent', 'rules', '#flask'], ['Drink a spirit flask below', 'mana potion percent', 'rules', '#vial'], ['Rest between fights', 'heal life', 'rules', '#rest'], ['Avoid hazards and area attacks', 'dodge aoe ground pools slam danger rule', 'rules', '#list'], ['Restore class default', 'reset rules', 'rules', '[data-do=restore]'], ['Rulesets', 'save copy rename share send paste code friend', 'rules', '#body'], ['Daily dungeon', 'day today challenge score compare friend result reward', 'daily', '#body'], ...(SHARE.on ? [['Share or paste a build', 'code friend import export copy', 'builds', '#share']] : []), ...(ADVICE.on ? [['Copy my hero for an AI', 'advisor advice claude chatgpt gemini help why died paste rules', 'advice', '#body']] : []),
  ['Difficulty', 'peril level harder', 'zones', '.perils'], ['Trials', 'challenge only one branch unlock another version of a skill', 'trials', '.trial'], ['Peril pacts', 'handicap challenge no flasks better loot rare', 'pacts', '.pacts'], ['Zone maps', 'map loot upgrade modifiers open run automatic', 'maps', '#body'], ['Riftglass', 'rift shape rare item currency floors endless depth', 'rift', '.pick'], ['Rare surprises', 'hoarder lost merchant sealed door old grave rival blessing', 'odd', '#body'], ['Nemesis', 'hunter stolen gold purse call out', 'nemesis', '#body'], ['What I am looking for', 'target farm wanted item ring unique bounty', 'jobs', '[data-do=wantpick]'], ['Route rules', 'push to new zones farm clear zones by level range party after wins defeats in a row load another route loop', 'world', '#list'], ['Drop poor zones', 'leave a zone when defeats gold limit slow', 'zones', '#poorzones'], ['Walk to chests and shrines', 'detour', 'zones', '#onway'], ['Fight the Sluicekeeper by hand', 'boss practice', 'zones', '[data-do=duel]'],
  ['Repair', 'worn gear', 'merchant', '[data-do=mend]'], ['Gamble for me', 'automatic auto gambling gold threshold lowest item level slot', 'gamble', '#autogamble'], ['Gamble for items', 'chance unique rare weapon armor armour jewelry charm gold', 'gamble', '.gbpick'], ['Buy flasks', 'supplies potions', 'merchant', '[data-do=buy]'], ['Quick move', 'stash tap', 'stash', '#quick'],
  ...(ASCEND.on ? [['Reforge an item', 'forge raise item level upgrade god-chosen fragments shards ascend refine break down celestial divine eternal', 'forge', '#body']] : []), ['Corrupt an item', 'altar riftglass corruption change for good modifier reroll', 'altar', '#body'], ['Rebuild the village', 'building timber stone iron bronze materials market smithy chapel trophy hall', 'village', '.vmats'], ['Temper an item', 'smithy reroll numbers roll quality', 'village', '.vtabs'], ['Blessings', 'chapel lamp buff damage magic find experience', 'village', '.vtabs'], ['Trophies', 'hall bonus leader boss', 'village', '.vtabs'], ...(S.tripsOn() ? [['Expeditions', 'wayhouse waiting heroes trip send materials', 'village', '.vtabs']] : []),
];
const SETS = [['Sparkle on great finds', 'stars glitter particles top exceptional appraisal shine off', '[data-do=glshow]'], ['Screen after a boss win', 'victory gate stands open close by itself popup', '[data-do=winshow]'], ['Status icons over enemies', 'effects buffs debuffs marks off', '[data-do=marks]'], ...(TUTOR.on ? [['Tutorial', 'help guide how to start beginner automatic', '[data-do=tutoring]']] : []), ['Game speed', 'fast 2x 4x 8x', '[data-do=speed]'], ['Music and sound', 'mute volume effects', '#mute'], ['Touch controls', 'stick thumb buttons', '#tsw'], ['Art style', 'inked pixel look graphics', '[data-do=artlook]'], ['Practice hero', 'level 12 test', '[data-do=practice],[data-do=home]'], ['Back up or load your game', 'backup file export import copy save restore download', '[data-do=backup]'], ['Start over', 'delete wipe new', '[data-do=wipe]'], ['Credits', 'license icons', 'a']];
let findList = [], findWord = '';
const showAt = q => { const n = document.querySelector(`${box.open ? '#box' : '#sheet'} ${q}`); if (!n) return; const at = n.closest('.row,.opt,.mini,.seek') || n; at.scrollIntoView({ block: 'center' }); at.classList.add('found1'); setTimeout(() => at.classList.remove('found1'), 1600); };
const showPage = (id, q) => { openPage(id); if (q === '.guards') bagView = 'sort'; paint(true); if (q) showAt(q); };
function finds(word) {
  const q = word.trim().toLowerCase().split(/\s+/).filter(Boolean), fits = t => q.every(w => t.toLowerCase().includes(w)), out = [], add = (kind, name, where, go, more = '') => { if (fits(`${name} ${more}`)) out.push({ kind, name, where, go, score: q.length && name.toLowerCase().startsWith(q[0]) ? 0 : fits(name) ? 1 : 2 }); };
  for (const [k, l] of Object.entries(MENU)) for (const [id, n] of Object.entries(l)) if (hasPage(id)) add('Pages', HEADS[id] || n, NAV[k], () => showPage(id), n);
  add('Pages', 'Play together', 'Co-op', () => { tab = 'party'; paint(true); }, 'party multiplayer room code friends trade'); add('Pages', 'Settings', 'Corner button', settings, 'options'); add('Pages', 'Music', 'Corner button', () => DO.music(), 'player jukebox song track synthwave listen test choose shuffle');
  if (!q.length) return out;
  for (const [n, more, id, at] of PLACES) if (hasPage(id)) add('Switches and settings', n, HEADS[id] || MENU[groupOf(id)][id], () => showPage(id, at), more);
  for (const [n, more, at] of SETS) add('Switches and settings', n, 'Settings', () => { settings(); showAt(at); }, more); add('Switches and settings', 'Keys and buttons', 'Settings', bindBox, 'controls bind keyboard mouse controller skills');
  for (const [k, x] of Object.entries(SKILLS)) if (x.hero === g.hero.cls) add('Talents', x.name, x.tree, () => { openPage('talents'); tree = x.tree; skill = k; paint(true); });
  for (const it of pool()) if (!it.hid) add('Your items', it.name, `${Content.slotOf(it)}, ${rollSay(it)}`, () => { openPage('gear'); place = S.bestSlot(g, it); item = it.id === g.hero.gear[place]?.id ? 0 : it.id; paint(true); });
  for (const x of book1.look(fits)) out.push({ kind: 'Compendium', ...x, score: 1 });
  return out.sort((a, b) => a.score - b.score);
}
function findRows() {
  const l = finds(findWord), kinds = [...new Set(l.map(x => x.kind))]; findList = kinds.flatMap(k => l.filter(x => x.kind === k).slice(0, k === 'Pages' && !findWord.trim() ? 40 : 6));
  return findList.length ? kinds.map(k => `<h3>${k}</h3><div class="hitsof">${findList.map((x, i) => x.kind === k ? `<button data-do="finds" data-v="${i}"><strong>${esc(x.name)}</strong><span class="soft">${esc(x.where)}</span></button>` : '').join('')}</div>`).join('') : '<p class="soft">Nothing matches. Try a shorter word.</p>';
}
function findBox() { findWord = ''; ask('Find', `<label class="hide" for="finder">Find a page, switch, talent, item or compendium entry</label><input id="finder" class="field" type="search" placeholder="Page, switch, talent, item, enemy" autocomplete="off"><div id="findrows">${findRows()}</div>`, { stop: false }); $('finder').focus(); }
let draft = null; // the condition being edited: [rule, group, place, condition]
let deck = null, seekC = ''; // the open group in the picker as [who, what], or null for the list of groups, and the search
const nestOf = k => { for (const [w, gs] of Object.entries(treeOf(k))) for (const [n, l] of Object.entries(gs)) if (l.includes(k)) return [w, n]; return null; };
const defOf = k => (book === 'rules' ? CONDITIONS : G.COND[book])[k], labelOf = k => book === 'rules' ? LABEL[k] || defOf(k).t : defOf(k).t;
function starts(k) { const d = defOf(k); if (book === 'rules' && k === 'tell') return { c: k, el: S.tells(g).find(t => t.known)?.id || '' }; if (book === 'rules' && k === 'modded') return { c: k, el: Object.keys(MODS).find(m => MODS[m].name && !modShut(m)) || '' }; return { c: k, n: d.n?.[3], el: d.el || (book === 'rules' && PICKS[k] && Object.keys(PICKS[k])[0]) || (d.mod && Object.keys(MODS)[0]) || (d.pick && (d.pick[main()] ? main() : Object.keys(d.pick)[0])) || undefined }; }
// The smallest and largest number, and the step. A total has wider steps the larger it gets.
function span(c) { const d = defOf(c.c).n; if (!d) return null; if (c.u !== 'flat') return c.c === 'speed' && !['over', 'under'].includes(c.el) ? null : d; const f = S.limits(c), st = c.n < 100 ? 5 : c.n < 500 ? 25 : 100; return [f[0], f[1], st, f[3], '']; }
// The attacks a rule can wait for. Those of a kind not mastered yet show how far it is.
function tellPick(c) {
  const by = Map.groupBy ? Map.groupBy(S.tells(g), t => t.kind) : S.tells(g).reduce((m, t) => m.set(t.kind, [...(m.get(t.kind) || []), t]), new Map());
  return `<div class="tells">${[...by].map(([k, l]) => { const met = S.lore(g, k).met, open = l.some(t => t.known), t = l[0]; return `<section class="${open ? '' : 'shut'}"><h4>${portrait(k, met)}<span>${met ? beastName(k) : 'Not met yet'}${open ? '' : `<small>Mastery ${Math.floor(t.points)} of ${t.need}</small>`}</span></h4>${open ? '' : `<div class="bar lore"><i style="--w:${Math.min(1, t.points / t.need)}"></i></div>`}${met ? l.map(t => `<button data-do="elem" data-v="${t.id}" aria-pressed="${c.el === t.id}" ${t.known ? '' : 'disabled'}><strong>${first(esc(t.text))}</strong></button>`).join('') : ''}</section>`; }).join('')}</div><p class="soft small">Kills master an enemy and unlock its attacks here. A kill by hand counts ${Content.LORE?.byHand || 3} times.</p>`;
}
const modShut = id => !!S.modLore && !S.modLore(g, id).rule;
function lockedMods() { const l = S.modList ? S.modList().filter(modShut) : []; return l.length ? `<p class="soft small">Locked until you beat more champions with them:</p><ul class="facts">${l.map(id => { const x = S.modLore(g, id), at = x.mastery.steps.find(s => s.id === 'rule').at; return `<li class="none">${icon(MOD_ICON[id] || 'tough')}<span>${x.met ? x.name : 'Not met yet'}, ${Math.floor(x.mastery.points)} of ${at}</span></li>`; }).join('')}</ul>` : ''; }
function valueOf(c) {
  const d = defOf(c.c), ch = book === 'rules' && CHOICE[c.c] || {}, n = span(c), opts = book === 'rules' ? d.mod ? Object.fromEntries(Object.entries(MODS).filter(([, m]) => m.name).map(([k, m]) => [k, m.name])) : PICKS[c.c] || (c.c === 'zone' ? Object.fromEntries(ZONES.map((z, i) => [i, z.name])) : c.c === 'kind' ? beastPick(c.el) : d.el ? ELEMENTS : null) : d.pick, sign = signIn(c);
  const shutMod = k => book === 'rules' && c.c === 'modded' && modShut(k) && k !== c.el;
  const isnt = n || ['always', 'any', 'choose', 'dry'].includes(c.c) ? '' : `<div class="signs two" role="group" aria-label="Is or is not"><button data-do="neg" data-v="" aria-pressed="${!c.not}">Is</button><button data-do="neg" data-v="1" aria-pressed="${!!c.not}">Is not</button></div>`;
  if (book === 'rules' && c.c === 'tell') return isnt + tellPick(c);
  const unit = c.u === 'flat' ? '' : n?.[4] || (c.c === 'far' ? 'paces' : '');
  return `${isnt}${opts ? `<div class="chips">${Object.entries(opts).map(([k, t]) => shutMod(k) ? '' : chip('elem', k, (c.el ?? (c.c === 'plain' ? 'no' : undefined)) === k || (c.c === 'speed' && k === 'over' && c.el === 'under'), first(t.replace(/^% /, '')))).join('')}</div>${book === 'rules' && c.c === 'modded' ? lockedMods() : ''}` : ''}${n && (book !== 'rules' || SIGNED) ? `<div class="signs" role="group" aria-label="Compare">${Object.entries(G.SIGNS).map(([k, t]) => `<button data-do="cop" data-v="${k.replace('<', '&lt;').replace('>', '&gt;')}" aria-pressed="${sign === k}" aria-label="${first(G.SAID[k])}" title="${first(G.SAID[k])}">${t}</button>`).join('')}</div>` : ''}
  ${n ? `<div class="amt"><button class="btn" data-do="num" data-v="-1" aria-label="Less">−</button><label><input id="cn" type="number" inputmode="numeric" value="${c.n}" min="${n[0]}" max="${n[1]}" aria-label="${labelOf(c.c)}">${unit ? `<span>${unit}</span>` : ''}</label><button class="btn" data-do="num" data-v="1" aria-label="More">+</button>${ch.u ? `<div class="chips">${chip('cunit', '%', c.u !== 'flat', c.c === 'blow' ? '% of my life' : '%')}${chip('cunit', 'flat', c.u === 'flat', 'Total')}</div>` : ''}</div>` : ''}
  ${ch.r ? `<div class="chips">${[1, 2, 3, 4, 6, 8].map(k => chip('crange', k, (c.r || 3) === k, k === 1 ? '1 pace' : `${k} paces`)).join('')}</div>` : ''}${c.c === 'group' ? '<p class="soft small">Counts the target too.</p>' : ''}${book === 'rules' ? wise(c) : ''}`;
}
const sameC = (a, b) => ['c', 'n', 'el', 'op', 'u', 'r', 'not'].every(k => (a[k] ?? '') === (b[k] ?? ''));
// Suggestions for this rule, ready to use. Only what the rules know, and nothing the rule already has.
const tipsFor = i => { const r = books()[i], has = groups(r).flat().map(x => x.c).filter(Boolean).filter(x => x !== draft?.[3]?.c || groups(r)[draft[1]]?.[draft[2]]?.c === x), tree = treeOf(); return Suggest.conditions(book, r.a || '', has, SKILLS[r.a]).filter(x => defOf(x.c) && Object.values(tree).some(gs => Object.values(gs).some(l => l.includes(x.c)))).map(x => ({ ...starts(x.c), ...x })).filter(x => x.c !== 'tell' || x.el).slice(0, 6); };
const tipFor = i => { const r = books()[i], n = book === 'rules' ? r.a && act(r.a) : book !== 'sets' && r.a && G.DEED[book][r.a]; return n ? ` <small>for “${n}”</small>` : ''; };
function condBox() {
  const [i, a, b, c] = draft, tips = tipsFor(i), isNew = !groups(books()[i])[a]?.[b]?.c, tree = treeOf(c?.c), only = !(a || b || groups(books()[i]).flat().length > 1), at = deck, l = at && tree[at[0]]?.[at[1]] || [], want = seekC.trim().toLowerCase(), was = (mine.recent?.[book] || []).filter(x => defOf(x.c) && (only || x.c !== 'always'));
  const leaf = k => c?.c === k ? `<div class="leaf on"><p><strong>${first(tint(phrase(c)))}</strong></p>${valueOf(c)}</div>` : `<button class="leaf ${inkOf(k)}" data-do="kind" data-v="${k}">${iconOf(k)}<span>${labelOf(k)}</span></button>`;
  const found = want && Object.entries(tree).flatMap(([w, gs]) => Object.entries(gs).flatMap(([n, ks]) => ks.filter(k => (only || k !== 'always') && [w, n, labelOf(k), defOf(k).t, WORDS[k] || '', ...Object.values(PICKS[k] || {})].join(' ').toLowerCase().includes(want)).map(k => [k, w, n])));
  const list = found ? `<div class="leaves">${found.map(([k, w, n]) => `<button class="leaf ${inkOf(k)}" data-do="kind" data-v="${k}">${iconOf(k)}<span>${labelOf(k)}<small>${w ? w + ', ' : ''}${n.toLowerCase()}</small></span></button>`).join('') || '<p class="soft">Nothing fits. Try a shorter word.</p>'}</div>`
    : `${tips.length ? `<section class="tips"><h3>Suggested${tipFor(i)}</h3><div class="whats">${tips.map((x, k) => `<button data-do="tip" data-v="${k}" class="${inkOf(x.c)}" aria-pressed="${!!c && sameC(c, x)}">${iconOf(x.c)}<span>${first(tint(phrase(x)))}</span></button>`).join('')}</div></section>` : ''}${was.length ? `<h3>Used lately</h3><div class="chips">${was.map((x, k) => chip('again3', k, false, first(phrase(x)))).join('')}</div>` : ''}${tips.length ? '<h3 class="allof">All</h3>' : ''}${Object.entries(tree).filter(([w]) => only || w !== 'No condition').map(([w, gs]) => `<section class="kin ${book === 'rules' ? 'is-' + w.toLowerCase().replace(' ', '') : ''}">${w ? `<h3>${icon(FACES[w])}${w}</h3>` : ''}<div class="whats">${Object.entries(gs).map(([n, ks]) => `<button data-do="deck" data-v="${w},${n}" class="${['Health', 'Spirit'].includes(n) ? inkOf(ks[0]) : ''}" aria-pressed="${!!at && at[0] === w && at[1] === n}">${iconOf(ks[0])}<span>${n}</span></button>`).join('')}</div></section>`).join('')}`;
  ask(isNew ? 'Add a condition' : 'Change the condition', `<div class="picker ${at ? 'in2' : ''}"><div class="list"><input id="cseek" class="field" type="search" placeholder="Search" aria-label="Search conditions" value="${esc(seekC)}" autocomplete="off">${list}</div>
  <div class="deck">${at ? `<button class="link up1" data-do="deck" data-v="">‹ All conditions</button><h3>${at[0] ? `${at[0]} <small>›</small> ` : ''}${at[1]}</h3><div class="leaves">${l.map(leaf).join('')}</div>` : '<p class="soft">Pick what the rule should look at.</p>'}</div></div>
  <div class="btns keep"><button class="btn go" data-do="keep" ${c && (c.c !== 'tell' || book !== 'rules' || tellOf(c.el)?.known) && (c.c !== 'modded' || c.el) ? '' : 'disabled'}>${isNew ? 'Add it' : 'Done'}</button>${isNew ? '' : '<button class="btn" data-do="cut">Remove it</button>'}</div>`, { stop: false }); box.dataset.kind = 'picker';
}
const again4 = () => { const y = box.querySelector('.list')?.scrollTop || 0; condBox(); box.querySelector('.list').scrollTop = y; };
// Picks what a gear set is after, or one of its mine.limits. k is -1 for the goal.
let aimAt = null;
function measureBox() {
  const [i, k, m] = aimAt, goal = k < 0, d = G.MEASURES[m.k], isNew = !goal && !mine.sets[i].min[k];
  ask(goal ? 'Get the most' : 'Keep at least', `<p style="font-weight:700;font-size:18px">${goal ? first(G.naming(m)) : `${d.show(m.n)} ${G.naming(m)}`}</p>${goal ? '' : `<div class="step"><button class="btn" data-do="mnum" data-v="-1" aria-label="Less">−</button><b>${d.show(m.n)}</b><button class="btn" data-do="mnum" data-v="1" aria-label="More">+</button></div><p class="soft">You have ${d.show(G.measure(g, g.hero.gear, m.k, m.el))} now.</p>`}${d.pick ? `<div class="chips">${Object.entries(d.pick).map(([e, n]) => chip('mskill', e, m.el === e, n)).join('')}</div>` : ''}
  <div class="btns" style="margin-top:4px"><button class="btn go" data-do="mkeep">${isNew ? 'Add it' : 'Done'}</button>${goal || isNew ? '' : '<button class="btn" data-do="mcut">Remove it</button>'}</div><h3>${goal ? 'Raise' : 'Limit'}</h3><div class="pick">${Object.entries(G.MEASURES).filter(([, x]) => goal || x.n).map(([e, x]) => `<button data-do="mkind" data-v="${e}" aria-pressed="${m.k === e}">${icon(x.icon)}<span>${x.t}</span></button>`).join('')}</div>`, { stop: false });
}
const starter = (k, goal) => { const d = G.MEASURES[k]; return { k, ...(goal ? {} : { n: d.n[3] }), ...(d.pick ? { el: main() } : {}) }; }, main = () => G.MAIN[g.hero.cls];
let named = null;
const naming = (what, was, fn) => { named = fn; ask(what, `<label class="hide" for="nm">Name</label><input id="nm" class="field" maxlength="24" value="${esc(was)}"><div class="btns"><button class="btn go" data-do="named">Save</button></div>`, { stop: false }); $('nm').select(); };
const RECIPES = [
  ['Finish a lone archer', 'Even when hurt, chase the last one if it shoots from range', { c: 'ranged', more: [{ j: 'and', c: 'alone', n: 1 }], a: 'chase', t: 'shooter' }],
  ['Escape when in trouble', 'Low life with no flasks, or badly outnumbered', { c: 'flasks', n: 1, more: [{ j: 'and', c: 'life', n: 30 }, { j: 'or', c: 'crowd', n: 9 }], a: 'flee', t: 'near' }],
  ['Round up, then strike', 'Pull more enemies until six are close', { c: 'few', n: 6, more: [{ j: 'and', c: 'life', n: 100 }], a: 'gather', t: 'near' }],
  ['Finish the weak', 'Hit whoever is about to die', { c: 'quick', n: 2, a: 'attack', t: 'soon' }],
  ['Fetch a blessing', 'Walk to a shrine that is near when nobody is close', { c: 'shrine', n: 25, more: [{ j: 'and', c: 'few', n: 2 }], a: 'visit', t: 'near' }],
  ['Resupply in town', 'Open a portal when flasks run out or gear wears down', { c: 'flasks', n: 1, more: [{ j: 'and', c: 'few', n: 2 }, { j: 'or', c: 'wear', n: 60 }], a: 'town', t: 'near' }],
  ['Stay out of danger', 'Leave marked ground, pools and boss attacks, and do not walk into them', { c: 'always', a: 'avoid', t: 'near' }],
];
RECIPES[2][2] = { c: 'few', n: 6, a: 'gather', t: 'near' };
const mark = k => { undo.push([k, JSON.stringify(books(k))]); if (undo.length > 30) undo.shift(); };
const change = (fn, quiet, k = bookNow()) => { mark(k); fn(); if (k === 'route') putList(k, books(k)); if (!quiet || !press) paint(true); };
const say = t => { $('said').textContent = ''; setTimeout(() => { $('said').textContent = t; }, 400); };
const mv = (i, j) => { const l = books(); if (j < 0 || j >= l.length || i === j) return; change(() => { const [r] = l.splice(i, 1); l.splice(j, 0, r); if (open === i) open = j; else if (open > -1) open = -1; }); say(`${title(l[j]).replace(/<[^>]*>/g, ' ')} is now number ${j + 1}`); };
const nums = v => v.split(',').map(Number);
// Every rule has a bin on its row. It deletes at once, and the message that follows brings the rule back where it was, whatever else changed since.
const binOf = i => `<button class="ico bin" data-do="drop" data-v="${i}" aria-label="Delete rule ${i + 1}" title="Delete"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l1 2h5v3H3V5h5zM5 10h14l-1.2 11H6.2zM9 12.5v6h1.8v-6zm4.200 0v6H15v-6z" fill="currentColor" fill-rule="evenodd"/></svg></button>`;
let gone = null;
const dropRule = i => {
  const k = bookNow(), r = books()[i]; if (!r) return; const was = open, name = title(r); change(() => { books().splice(i, 1); open = was === i ? -1 : was > i ? was - 1 : was; });
  gone = { k, i, r: structuredClone(r), mark: undo.at(-1) }; $('toasts').querySelector('[data-do=dropback]')?.remove();
  toast(`Deleted ${name}. <u>Undo</u>`, 'tap', 'dropback'); $('toasts').querySelector('[data-do=dropback]')?.classList.add('own');
};
const dropBack = () => {
  const d = gone; gone = null; $('toasts').querySelector('[data-do=dropback]')?.remove(); if (!d) return;
  if (!undo.includes(d.mark)) return toast('Too late to undo that here'); // another ruleset or hero is in use now, or the Undo below the list already did it
  if (undo.at(-1) === d.mark) { undo.pop(); putList(d.k, JSON.parse(d.mark[1])); } else { if (books(d.k).length >= (d.k === 'rules' ? S.rulePlaces(g) : d.k === 'route' ? Road.MOST.rules : 12)) return toast('No place left for that rule. Delete another first'); change(() => { books(d.k).splice(Math.min(d.i, books(d.k).length), 0, d.r); }, false, d.k); }
  if (open >= d.i && bookNow() === d.k) open++; store(); paint(true);
};

const DO = {
  torelic: () => { box.close(); openPage('book'); book1.DO.bkpart('relic'); },
  ...replay.DO, ...odd1.DO, ...homely.DO, ...altar.DO, ...forge.DO, ...pacts.DO, ...trials.DO, ...charts.DO,
  ...puz.DO, ...renown.DO, ...deeds1.DO, ...points.DO, todeeds: () => { box.close(); deeds1.open('deeds'); openPage('progress'); }, ...kinfolk.DO, tokin: () => { box.close(); openPage('family'); }, torenown: () => { box.close(); openPage('renown'); },
  ...watchDoes(() => g),
  whyhit: v => { whyHit = whyHit === +v ? -1 : +v; }, perilsay: () => perilSay(), toperil: () => { box.close(); openPage('world'); setTimeout(() => showAt('.perils')); }, ...road.DO,
  freshen: async () => { store(); freshBar(true); try { await newer.load(); } catch { freshBar('no'); } }, freshlater: () => $('newer')?.remove(),
  settings, pacepage: () => { box.close(); tab = 'party'; }, shut: () => { tab = null; trail = []; }, close: () => box.close(), running: () => { tab = 'rules'; book = 'rules'; open = g.hero.rule; paint(true); document.querySelector(`[data-rule="${open}"]`)?.scrollIntoView({ block: 'nearest' }); },
  report: () => { if (!g.manual) openPage('report'); }, page: v => openPage(v), goback: () => { const f = trail.pop(); if (f) f.go(); }, find: () => findBox(), finds: v => { const f = findList[+v]; box.close(); f?.go(); },
  attr: v => { const [k, n] = v.split(','); S.addAttr(g, k, +n); }, learn: v => { S.learn(g, v); owedRules(g, S); }, skill: v => { skill = skill === v ? null : v; }, tree: v => { tree = v; skill = null; },
  mateview: v => { mateView = v; matePick = ''; $('body').scrollTop = 0; }, matepick: v => { matePick = matePick === v ? '' : v; }, matetree: v => { tree = v; matePick = ''; }, matefit: v => { mateFit = !!v; matePick = ''; },
  revival: v => {
    const was = revival(), at = g.rules.findIndex(fetches), rule = v === 'calm' ? calmRule() : v === 'now' ? { c: 'mdown', n: 0, a: 'town' } : null; if (v === was) return;
    if (rule && at < 0 && g.rules.length >= S.rulePlaces(g)) return toast('Your rules are full. Remove one first');
    // A new trip goes below the rules that save the hero, and a changed one keeps its place.
    if (rule || at >= 0) { book = 'rules'; const urgent = g.rules.findIndex(r => r.a !== 'flee'), to = at >= 0 ? at : v === 'now' ? 0 : urgent < 0 ? g.rules.length : urgent; change(() => { g.rules = g.rules.filter(r => !fetches(r)); if (rule) g.rules.splice(to, 0, rule); }); }
    S.setRevival(g, { on: v !== 'never', keep: g.revival?.keep || 0 }); if (was === 'custom') toast('Your own rule was replaced. Undo is on the Rules page');
  }, cutset3: v => { const [i, k] = nums(v); book = 'rules'; change(() => { if (k < 0) delete g.rules[i].cut; else g.rules[i].cut = { ...Suggest.CUTS[k][1] }; }); }, cutnum: v => { const [i, k, d] = v.split(','), r = g.rules[i], c = cutOf(r); book = 'rules'; c[k] = k === 'rest' ? RESTS[Math.min(RESTS.length - 1, Math.max(0, RESTS.indexOf(c.rest) + +d))] ?? 10 : k === 'again' ? Math.min(9, Math.max(0, c.again + +d)) : Math.min(90, Math.max(0, c.life + 5 * d)); change(() => { r.cut = c; }); }, reviverule: v => { tab = 'rules'; book = 'rules'; open = +v; setTimeout(() => document.querySelector(`[data-rule="${v}"]`)?.scrollIntoView({ block: 'start' })); },
  toaim: () => { openPage('gear'); setTimeout(() => $('main')?.scrollIntoView({ block: 'center' })); }, toworn: v => { openPage('gear'); DO.place(v); }, item: v => { item = item === +v ? 0 : +v; }, unpick: () => { item = 0; skill = null; }, filter: v => { filter = v; item = 0; },
  place: v => { if (v.replace(/\d/, '') !== place.replace(/\d/, '')) pit = []; place = v; item = 0; if (innerWidth < 760) setTimeout(() => $('body')?.scrollTo({ top: document.querySelector('.head').offsetTop - 58, behavior: 'instant' })); }, look: v => { item = +v; }, full: v => full(+v), pit: v => { if (pit.includes(+v)) pit = pit.filter(x => x !== +v); else if (pit.length > 2) toast('Three at a time. Take one out first'); else pit.push(+v); item = 0; }, unpit: () => { pit = []; }, versus: () => versus(), wearpit: v => { if (free() || !waiting(+v)) DO.wear(v); pit = []; box.close(); },
  rivals: v => { const it = pool().find(i => i.id === +v); place = S.bestSlot(g, it); pit = []; tab = 'gear'; item = 0; },
  uphow: v => { const [k, h] = v.split(','), b = bagRules(); if (k === 'best') return setGoal(h); mine.auto[k].how = h; mine.auto[k].no = []; upgrade(true); },
  wear: v => { const to = tab === 'gear' ? place : undefined; if (reach(pool().find(i => i.id === +v))) { const on = new Set(Object.values(g.hero.gear)); if (putOn(+v, to)) { item = 0; const a = mine.auto.best; if (a) a.no = [...(a.no || []), ...[...on].filter(i => i && !Object.values(g.hero.gear).includes(i)).map(i => i.id)].filter(id => id !== +v); } } else if (waiting(+v)) unwait(+v); else putLater(+v, to); },
  off: v => { if (g.wait[v] === 0) S.unqueue(g, v); else if (g.bag.length >= S.bagSize(g)) toast('Your bag is full'); else { S.unequip(g, v); if (free()) item = 0; } }, lock: v => S.lock(g, +v),
  sell: v => { const it = g.bag.find(i => i.id === +v); if (it) sellOne(it, 'You sold it'); item = 0; }, reveal: v => reveal(+v), revealall: () => { for (const i of [...g.bag]) if (i.hid) reveal(i.id); },
  zonegoal: v => goalBox(+v), goalway: v => { const [z, k] = v.split(','); S.setGoal(g, +z, { ...goalOf(+z), way: k }); goalBox(+z); box.querySelector(`[data-v="${v}"]`).focus(); },
  unveil: v => { mine.auto.reveal = +v; for (const i of [...g.bag]) if (i.hid && i.rar <= +v) reveal(i.id); },
  best: () => { let n = 0; for (const it of [...g.bag]) if (g.bag.includes(it) && !waiting(it.id) && better(it)) { if (free()) putOn(it.id); else putLater(it.id); n++; } item = 0; toast(n ? `${free() ? 'Changed' : 'Next visit to town changes'} ${n} item${n > 1 ? 's' : ''}` : 'You already wear the best'); }, bagview: v => { bagView = v; item = 0; }, tosort: () => { openPage('bag'); bagView = 'sort'; }, tosold: () => { openPage('bag'); bagView = 'sold'; }, toshared: () => { openPage('bag'); bagView = 'shared'; }, tostowed: () => { openPage('bag'); bagView = 'stowed'; }, tostash1: () => openPage('stash'), toloot: () => openPage('loot'),
  guard: v => { g.guard = { ...S.guardOf(g), from: +v }; store(); paint(true); }, guardmost: v => { g.guard = { ...S.guardOf(g), most: +v }; store(); paint(true); },
  bgwhen: v => { bagRules().when = v; sortSoon(); }, bgdrop: v => { bagRules().also.splice(+v, 1); }, checkstash: () => { emptying = null; emptyBox(false, true); }, emptybag: () => { emptying = null; emptyBox(false); }, emptypick: v => { const o = emptying.off, id = +v; o.has(id) ? o.delete(id) : o.add(id); emptyBox(); },
  emptygo: () => { const { plan, off, turn } = emptying; emptying = null; allStash = false; bagRules().v = 2; if (turn) bagRules().on = true; box.close(); const d = sortBag(plan, off), gave = plan.filter(x => x.to === 'give' && !off.has(x.it.id)).length; for (const x of plan) if (x.to === 'give' && off.has(x.it.id)) x.it.stay = 1; shareNow(); store(); const did = d.sold || d.kept; toast([did && `${sorted(d)}. <u>See them</u>`, d.left && fullSay(d.left)].filter(Boolean).join('. ').replace('</u>. ', '</u> ') || (gave ? 'On the way to your teammates' : 'Your bag sorts itself from now on'), 'tap', d.sold ? 'tosold' : d.kept ? 'tostowed' : d.left ? 'tostash1' : 'tosort'); $('toasts').lastChild?.classList.add('own'); },
  buyback: v => { const x = mine.gone[+v]; if (x) buyBack([x]); }, buybackall: () => { const l = mine.gone || [], by = l[0]?.by; buyBack(by ? l.filter(x => x.by === by) : l.slice(0, 1)); }, takeback: v => { if (!takeOut(+v)) toast('Your bag is full'); }, onlybeat: () => { book = 'loot'; change(() => { for (const r of anyUnique()) r.more = [{ j: 'and', c: 'beat' }]; }); toast('Done. Worse copies are now sorted like any other item'); }, touniq: () => { openPage('stash'); find = ''; whoPick.clear(); tabAt = g.stash.indexOf(uniqTab()); }, uniq: v => uniqBox(v), uqn: v => { uniqTab().keep.n = +v; }, uxany: v => { extraOf().any = !!v; }, uxdrop: v => { extraOf().need.splice(+v, 1); }, uxadd: () => { extraOf().need.push({ k: 'roll', op: '>=', n: 50 }); }, uqhow: v => { uniqTab().keep.by = v === 'each' ? v : undefined; }, uqmin: v => { uniqTab().keep.min = +v; }, uqfile: () => { toast(filed(fileUniques()) || 'What you have stored is better, or your rules leave these out'); }, uqmove: () => { const n = strays().length, f = fileUniques(strays()); toast(`${filed(f) || 'Nothing moved'}${n > f.put.length ? '. The rest is weaker or left out by your rules' : ''}`); }, uqtake: v => { if (takeOut(+v)) uniqBox(); else toast('Your bag is full'); }, uqlock: v => { S.lock(g, +v); uniqBox(); }, uqbook: v => { box.close(); openPage('book'); DO.bkgo(`unique:${v}:unique`); }, uqown: v => { const [k, n] = v.split(','); uniqRule(o => { o[k] = n === '' ? null : +n; }); }, uqadd: () => { const [k, [, b]] = Object.entries(spanOf(uniqOf(uniqOn))).find(([, [a, b]]) => b > a); uniqRule(o => { o.need = [...(o.need || []), { k, op: '>=', n: uniqOf(uniqOn)[4][k][1] }]; }); }, uqdrop: v => uniqRule(o => { o.need = o.need.filter((_, i) => i !== +v); }), tostore: () => { openPage('stash'); }, whoopen: () => { whoOpen = !whoOpen; }, whonone: () => whoPick.clear(), whopick: v => { whoPick.has(v) ? whoPick.delete(v) : whoPick.add(v); }, sellbox: v => sellBox(v), sellpick: v => { const id = +v; selling.off.has(id) ? selling.off.delete(id) : selling.off.add(id); drawSell(); }, selllock: v => { S.lock(g, +v); drawSell(); }, sellkind: v => { selling.kinds.has(v) ? selling.kinds.delete(v) : selling.kinds.add(v); drawSell(); }, sellgo: () => sellThem(),
  open: v => { open = open === +v ? -1 : +v; }, move: v => { const [i, d] = nums(v); mv(i, i + d); }, copy: v => change(() => { books().splice(+v + 1, 0, structuredClone(books()[v])); open = +v + 1; }), drop: v => dropRule(+v), dropback: () => dropBack(),
  unsend: () => { const i = undo.findLastIndex(u => typeof u[1] === 'function'); if (i < 0) return; undo[i][1](); undo.length = i; },
  undo: () => { const [b, l] = undo.pop(); if (b === 'route') { tab = 'world'; leg = 'world'; } else { tab = 'rules'; book = b; } if (typeof l === 'function') l(); else putList(b, JSON.parse(l)); open = -1; },
  cond: v => { const [i, a, b] = nums(v), c = groups(books()[i])[a]?.[b]; draft = [i, a, b, c?.c ? { ...c } : null]; deck = c?.c ? nestOf(c.c) : null; seekC = ''; condBox(); },
  deck: v => { deck = v ? [v.slice(0, v.indexOf(',')), v.slice(v.indexOf(',') + 1)] : null; const l = deck && treeOf(draft[3]?.c)[deck[0]]?.[deck[1]]; if (l && !l.includes(draft[3]?.c) && l.length === 1) draft[3] = starts(l[0]); again4(); },
  tip: v => { draft[3] = { ...tipsFor(draft[0])[v] }; deck = nestOf(draft[3].c); again4(); }, again3: v => { draft[3] = { ...mine.recent[book][v] }; deck = nestOf(draft[3].c); again4(); }, cop: v => { draft[3].op = v; if (draft[3].el === 'under') draft[3].el = 'over'; again4(); }, crange: v => { draft[3].r = +v || undefined; again4(); },
  cunit: v => { const c = draft[3], most = { life: S.stats(g).maxHp, blow: S.stats(g).maxHp, spirit: S.stats(g).maxSp }[c.c] || 0; if ((c.u === 'flat') === (v === 'flat')) return; if (v === 'flat') { c.n = Math.max(5, Math.round((most || 200) * c.n / 500) * 5); c.u = 'flat'; } else { const d = defOf(c.c).n; c.n = most ? Math.max(d[0], Math.min(d[1], Math.round(100 * c.n / most / d[2]) * d[2])) : d[3]; delete c.u; } again4(); },
  kind: v => { if (draft[3]?.c !== v) draft[3] = starts(v); seekC = ''; deck = nestOf(v); again4(); }, elem: v => { const c = draft[3]; c.el = v; if (span(c)) delete c.not; again4(); }, neg: v => { if (v) draft[3].not = true; else delete draft[3].not; again4(); },
  num: v => { const c = draft[3], [lo, hi, st] = span(c); c.n = Math.max(lo, Math.min(hi, c.n + v * st)); again4(); box.querySelector(`[data-do="num"][data-v="${v}"]`).focus(); },
  keep: () => { const [i, a, b, c] = draft; if (!c) return; const l = (mine.recent ||= {})[book] ||= []; if (c.c !== 'always') mine.recent[book] = [{ ...c }, ...l.filter(x => !sameC(x, c))].slice(0, 4); change(() => { const gs = groups(books()[i]); (gs[a] ||= [])[b] = c; regroup(books()[i], gs); }); if (book === 'rules' && !g.rules[i].a) DO.action(i); else box.close(); }, cut: () => { const [i, a, b] = draft; change(() => { const gs = groups(books()[i]); gs[a].splice(b, 1); regroup(books()[i], gs); }); box.close(); },
  action: v => { const l = Object.keys(SKILLS).filter(k => SKILLS[k].hero === g.hero.cls && !SKILLS[k].passive), cur = g.rules[v].as != null ? '' : g.rules[v].a, b = k => `<button data-do="setact" data-tip="${k}" data-v="${v},${k}" aria-pressed="${cur === k}">${icon(k)}<span>${act(k)}${Next.note(g, k)}</span></button>`; const kin3 = Suggest.actions(groups(g.rules[v]).flat().map(x => x.c), l.filter(k => g.hero.skills[k]).map(k => [k, SKILLS[k]])).filter(k => ACTIONS[k] || SKILLS[k]).slice(0, 6); ask('Do this', `${kin3.length ? `<h3>Suggested <small>for this condition</small></h3><div class="pick tips">${kin3.map(b).join('')}</div><h3 class="allof">All</h3>` : ''}<h3>Your attacks</h3><div class="pick">${HIT.map((n, i) => `<button data-do="setact" data-v="${v},${i}" aria-pressed="${g.rules[v].as === i}" class="by a${i}" ${hits()[i] ? '' : 'disabled'}>${icon(hits()[i] || 'attack')}<span>${badge3(i)}<span class="soft">${hitName(hits()[i])}</span></span></button>`).join('')}</div><p class="soft small">The rule changes with the attack you set at the top of the page.</p><h3>Highest damage</h3><div class="pick">${Object.keys(S.BEST).map(b).join('')}</div><p class="soft small">Your hero compares the skills it knows, with the gear it wears and what the enemy resists, and uses the strongest one that is ready.</p>${l.some(k => g.hero.skills[k]) ? `<h3>Skills you know</h3><div class="pick">${l.filter(k => g.hero.skills[k]).map(b).join('')}</div>` : ''}${Object.entries({ 'Plain attack': ['attack'], Move: ['avoid', 'roll', 'back', 'flee', 'chase', 'gather'], 'Help and supplies': ['aid', 'town', 'visit'] }).map(([n, ks]) => `<h3>${n}</h3><div class="pick">${ks.filter(k => ACTIONS[k]).map(b).join('')}</div>`).join('')}${l.some(k => !g.hero.skills[k]) ? `<h3>Not learned yet</h3><div class="pick">${l.filter(k => !g.hero.skills[k]).map(b).join('')}</div>` : ''}`, { stop: false }); },
  // Shows the class's own rules first. Only the open ruleset changes, and Undo brings the old rules back.
  restore: () => { const l = S.classRules(g, hits()), none = !hits().some(Boolean); ask('Restore class default', `<p>These rules replace the ${g.rules.length} in "${esc(inUse('rules').name)}". Your other rulesets stay as they are.</p><p class="soft">${none ? 'You have not chosen any attacks yet. Choose a primary attack first for better rules.' : `Built around your attacks (${hits().filter(Boolean).map(k => act(k)).join(', ')}) and the skills you know.`}</p><ol class="fresh">${l.map(r => `<li><span class="niche">${icon(deedIcon(r))}</span><span><strong>${title(r)}</strong><span>${first(saying(r))}</span></span></li>`).join('')}</ol><div class="btns"><button class="btn go" data-do="restore2">Replace my rules</button><button class="btn" data-do="close">Keep mine</button></div>`); },
  restore2: () => { change(() => { g.rules = S.classRules(g, hits()); open = -1; follow(); }); box.close(); toast('Class rules restored. Undo is below the list'); },
  shunall: v => { const [i, on] = v.split(','); change(() => { const r = g.rules[i]; if (+on) delete r.skip; else r.skip = hazardList().map(o => o.id); follow(); }); },
  rollway: v => { const [i, k] = v.split(','); change(() => { g.rules[i].dir = k; }); },
  shunway: v => { const [i, k] = v.split(','); change(() => { const r = g.rules[i]; if (k === 'both') delete r.way; else r.way = k; follow(); }); },
  shunsize: v => { const [i, n] = v.split(','); change(() => { const r = g.rules[i]; if (+n === Content.DODGE.size) delete r.size; else r.size = +n; follow(); }); },
  setact: v => { const [i, a] = v.split(','); change(() => { const r = g.rules[i]; delete r.as; delete r.skip; delete r.way; delete r.size; if (HIT[a]) { r.as = +a; r.a = hits()[a]; r.t ||= 'near'; } else r.a = a; follow(); }); box.close(); },
  reach: v => { const [i, k, d] = v.split(','); change(() => { const r = g.rules[i], most = k === 'step' ? 8 : 12, n = k === 'max' && !r.max && d > 0 ? Math.max(1, r.min || 0) : Math.max(0, Math.min(most, (r[k] || 0) + +d)); if (n) r[k] = n; else delete r[k]; if (r.min && r.max && r.min > r.max) r[k === 'min' ? 'max' : 'min'] = n; follow(); }); },
  hit: v => { const l = Object.keys(SKILLS).filter(k => SKILLS[k].hero === g.hero.cls && !SKILLS[k].passive && g.hero.skills[k]), n = g.rules.filter(r => r.as === +v).length; ask(HIT[v], `<p class="soft">${n ? `${n} rule${n > 1 ? 's use' : ' uses'} it and will change with it.` : 'No rule uses it yet. Pick it under "Do this" in any rule.'}</p>${hits()[v] ? `<section class="hitfacts"><h3>${act(hits()[v])}</h3>${skillTip(hits()[v], false)}</section><h3>Use another skill</h3>` : ''}<div class="pick">${['attack', ...l].map(k => `<button data-do="sethit" data-v="${v},${k}" aria-pressed="${hits()[v] === k}"><span class="niche">${art(k)}</span><span>${act(k)}${Next.note(g, k)}</span></button>`).join('')}</div>${!S.skillRange ? '' : `<h3>Preferred distance</h3><div class="chips">${Object.entries(KEEP).map(([k, [t]]) => chip('keepat', `${v},${k}`, keeps()[v] === k, t)).join('')}</div><p class="soft">${KEEP[keeps()[v]][1]}. ${hits()[v] ? rangeSay(hits()[v]) : ''} A rule with its own distances uses those instead.</p>`}<div class="btns keep"><button class="btn go" data-do="close">Done</button></div>`, { stop: false }); },
  sethit: v => { const [i, k] = v.split(','); hits()[i] = k; follow(); reAim(); DO.hit(i); }, keepat: v => { const [i, k] = v.split(','); keeps()[i] = k; follow(); DO.hit(i); box.querySelector(`[data-v="${v}"]`).focus(); }, tie: () => change(() => { for (const r of loose()) r.as = hits().indexOf(r.a); }),
  ruleset: v => useSet(...v.split(',')), addset: k => naming('Name the new ruleset', `${PAGES[k]} ${shelf(k).all.length + 1}`, n => { const id = newId(); shelf(k).all.push({ id, name: n, d: holds(k) }); useSet(k, id); toast(`<strong>${esc(n)}</strong> starts as a copy`); }),
  nameset2: k => naming('Rename this ruleset', inUse(k).name, n => { inUse(k).name = n; }),
  cutset: k => { const s = shelf(k), w = mine.builds.filter(b => b.id !== mine.build && b.pick[k] === s.at), to = s.all.find(x => x.id !== s.at); ask(`Delete ${esc(inUse(k).name)}?`, `<p>This can't be undone. ${w.length ? `${w.map(b => esc(b.name)).join(' and ')} will use ${esc(to.name)} instead, and so` : 'So'} will the build you use now.</p><div class="btns"><button class="btn go" data-do="cutset2" data-v="${k}">Delete it</button><button class="btn" data-do="close">Keep it</button></div>`.replace('. So will the build you use now', `. Your build will use ${esc(to.name)} instead`), { stop: false }); },
  cutset2: k => { const s = shelf(k), id = s.at, to = s.all.find(x => x.id !== id).id; useSet(k, to); s.all = s.all.filter(x => x.id !== id); for (const b of mine.builds) if (b.pick[k] === id) b.pick[k] = to; box.close(); },
  usebuild: v => useBuild(v), surebuild: v => { box.close(); useBuild(v, true); }, quickbuild: v => { box.close(); useBuild(v); }, buildbox: () => buildBox(), tobuilds: () => { box.close(); if (g.manual) S.setManual(g, false); tab = 'rules'; book = 'builds'; }, namebuild: () => naming('Rename this build', build().name, n => { build().name = n; }),
  newbuild: () => { ask('New build', `<label for="nb">Name</label><input id="nb" class="field" maxlength="24" value="Build ${mine.builds.length + 1}"><p class="soft">It starts like ${esc(build().name)}.</p><div class="pick one"><button data-do="makebuild" data-v="own"><span>Give it its own rulesets<br><span class="soft">Changing one build leaves the other alone</span></span></button><button data-do="makebuild" data-v="same"><span>Share the rulesets<br><span class="soft">Only the attacks differ, until you pick other rulesets</span></span></button></div>`, { stop: false }); $('nb').select(); },
  makebuild: how => { const name = $('nb').value.trim() || `Build ${mine.builds.length + 1}`, b = { id: newId(), name, hits: [...hits()], keep: [...keeps()], pick: { ...build().pick }, points: S.pointsNow(g) }, full = []; if (how === 'own') for (const k in PAGES) { if (shelf(k).all.length >= MOST) { full.push(PAGES[k]); continue; } const id = newId(); shelf(k).all.push({ id, name, d: holds(k) }); b.pick[k] = id; } mine.builds.push(b); box.close(); useBuild(b.id); if (full.length) toast(`${full.join(' and ')} already has ${MOST} rulesets, so it is shared`); },
  cutbuild: () => ask(`Delete ${esc(build().name)}?`, `<p>This can't be undone. Its rulesets stay on their pages, and ${esc(mine.builds.find(b => b !== build()).name)} takes over.</p><div class="btns"><button class="btn go" data-do="cutbuild2">Delete it</button><button class="btn" data-do="close">Keep it</button></div>`, { stop: false }), cutbuild2: () => { const id = mine.build; useBuild(mine.builds.find(b => b.id !== id).id); mine.builds = mine.builds.filter(b => b.id !== id); box.close(); },
  aim: v => { const r = g.rules[v], tips = Suggest.targets(r.a, groups(r).flat().map(x => x.c), SKILLS[r.a]).filter(k => TARGETS[k]), row = l => `<div class="pick">${l.map(([k, n]) => `<button data-do="setaim" data-v="${v},${k}" aria-pressed="${g.rules[v].t === k}">${icon(k)}<span>${first(n)}</span></button>`).join('')}</div>`; ask('Aim at', `${tips.length ? `<h3>Suggested</h3>${row(tips.map(k => [k, TARGETS[k]]))}<h3 class="allof">All</h3>` : ''}${row(Object.entries(TARGETS))}`, { stop: false }); }, setaim: v => { const [i, t] = v.split(','); change(() => { g.rules[i].t = t; }); box.close(); },
  recipes: () => ask('Add a rule', `<p class="soft">Start from one of these and change anything you like.</p><div class="pick" style="grid-template-columns:1fr;margin-top:10px">${RECIPES.map(([n, d, r], i) => `<button data-do="recipe" data-v="${i}">${icon(r.a)}<span>${n}<br><span class="soft" style="font-weight:500">${d}</span></span></button>`).join('')}<button data-do="recipe" data-v="-1">${icon('rules')}<span>Empty rule<br><span class="soft" style="font-weight:500">Choose the condition and the action yourself</span></span></button></div>`, { stop: false }),
  recipe: v => { const r = v < 0 ? { c: '', a: '', t: 'near' } : structuredClone(RECIPES[v][2]); change(() => { g.rules.unshift(r); open = 0; }); $('body').scrollTop = 0; if (v < 0) DO.cond('0,0,0'); else box.close(); },
  lim: v => { const [k, d] = v.split(','); if (k === 'detour') g.detour = Math.max(0, Math.min(30, g.detour + d * 2)); else if (k === 'keep') S.setRevival(g, { on: true, keep: Math.max(0, (g.revival?.keep || 0) + d * 100) }); },
  duel: () => { S.leaveRift(g); if (!S.visit(g, LAST, g.peril)) return toast('No open way there yet'); tab = null; S.setManual(g, true); help(); }, again: () => { g.hero.dead = 0; if (!replay.again(g) && !charts.again(g)) g.run = null; S.setManual(g, true); box.close(); }, letrules: () => { S.setManual(g, false); box.close(); },
  sunk: k => { const n = $('sunk').querySelector(`[data-v="${k}"]`); if (n) showTip([n, 'sunk:' + k]); }, mark: v => toast(esc(v)), toroute: () => { box.close(); openPage('world'); }, togamble: () => { box.close(); openPage('gamble'); }, toturns: () => { if (g.manual) return; box.close(); openPage('world'); }, travel: v => { const [z, p = g.peril] = nums(v); if (p === g.peril ? S.travel(g, z) : S.visit(g, z, p)) tab = null; else toast('No open way there yet'); }, flasks: () => flaskBox(), vials: v => { if (!S.canChange(g)) return; S.setVials(g, +v); flaskBox(); }, buy: v => { S.buyFlask(g, v); Sound.play({ k: 'gold' }); }, mend: () => { S.repair(g); Sound.play({ k: 'equip' }); }, gotown: () => { if (!g.run) toast('Your hero is between zones. Try again in a moment'); S.callTown(g); }, toshop: () => { tab = 'town'; shop = 'merchant'; }, back: () => { if (g.town) S.leaveTown(g); tab = null; item = 0; },
  hunt: k => { if (g.rules.length >= S.rulePlaces(g)) return toast('All rule places are taken. Remove a rule first'); book = 'rules'; tab = 'rules'; change(() => { g.rules.unshift({ c: 'kind', el: k, a: '', t: 'near' }); open = 0; }); $('body').scrollTop = 0; DO.action(0); }, tolesson: v => { $('taught').hidden = true; lessonsOpen = true; openPage('rules'); book = 'rules'; paint(true); showAt('#ls-' + v); }, tolore: v => { tab = 'book'; if (v) { book1.to(v.startsWith('mod:') ? 'mods' : 'foes'); loreOpen = v; } }, loreopen: v => { loreOpen = loreOpen === v ? '' : v; },
  book: v => { book = v; open = -1; }, shop: v => { shop = v; item = 0; }, deep: () => { deep = !deep; again(); }, deed: v => { const [i, a] = v.split(','); change(() => { books()[i].a = a; }); },
  fresh: () => { change(() => { books().unshift({ loot: { c: '', a: '' }, equip: { c: '', a: '' }, sets: { name: 'New set', c: '', best: { k: 'find' }, min: [{ k: 'life', n: Math.round(S.stats(g).maxHp * .08) * 10 }] } }[book]); open = 0; }); $('body').scrollTop = 0; DO.cond('0,0,0'); },
  keepworn: () => change(() => { mine.sets.push({ name: 'My usual gear', c: 'choose', gear: Object.fromEntries(Object.entries(g.hero.gear).filter(([, i]) => i).map(([k, i]) => [k, i.key ||= Math.random().toString(36).slice(2)])) }); open = mine.sets.length - 1; }),
  toattrs: () => { const b = $('body'); b.scrollTop += $('attrs').getBoundingClientRect().top - b.getBoundingClientRect().top; }, goal: v => { aimAt = [+v, -1, { ...mine.sets[v].best }]; measureBox(); }, least: v => { const [i, k] = nums(v); aimAt = [i, k, mine.sets[i].min[k] ? { ...mine.sets[i].min[k] } : starter('life')]; measureBox(); }, mkind: v => { aimAt[2] = starter(v, aimAt[1] < 0); measureBox(); }, mskill: v => { aimAt[2].el = v; measureBox(); },
  mnum: v => { const m = aimAt[2], [lo, hi, st] = G.MEASURES[m.k].n; m.n = Math.round(10 * Math.max(lo, Math.min(hi, m.n + v * st))) / 10; measureBox(); box.querySelector(`[data-do="mnum"][data-v="${v}"]`).focus(); }, mkeep: () => { const [i, k, m] = aimAt; change(() => { if (k < 0) mine.sets[i].best = m; else mine.sets[i].min[k] = m; }); box.close(); }, mcut: () => { const [i, k] = aimAt; change(() => mine.sets[i].min.splice(k, 1)); box.close(); },
  wearset: v => { if (dressIn(chosen(mine.sets[v]).gear)) toast(`Wearing ${esc(mine.sets[v].name)}`); }, nameset: v => naming('Name this set', mine.sets[v].name, n => change(() => { mine.sets[v].name = n; })), named: () => { const n = $('nm').value.trim(); if (n) named(n); box.close(); },
  peek: v => ask('Item', card(pool().find(i => i.id === +v), { peek: true }), { stop: false }),
  ware: v => { item = item === +v ? 0 : +v; }, buyit: v => { const it = S.goods(g).find(i => i.id === +v); if (S.buy(g, +v)) { it.stay = 1; Sound.play({ k: 'buy' }); toast(`Bought ${it.name}`); item = 0; if (wears()) upgrade(true); } },
  stab: v => { tabAt = +v; find = ''; item = 0; }, newtab: () => naming('Name the new tab', '', n => { const at = plainTabs().length; g.stash.splice(at, 0, { name: n || `Tab ${at + 1}`, items: [] }); tabAt = at; }), nametab: () => naming('Rename this tab', g.stash[tabAt].name, n => { g.stash[tabAt].name = n; }),
  stashed: v => { if (quick && near()) DO.take(v); else item = item === +v ? 0 : +v; }, tostash: v => { if (quick && near()) DO.put(v); else item = item === +v ? 0 : +v; },
  take: v => { if (takeOut(+v)) { item = 0; if (wears()) upgrade(true); } else toast('Your bag is full'); }, put: v => { const it = g.bag.find(i => i.id === +v); if (it) delete it.stay; if (it && putAway(it, g.stash[tabAt]?.uniq ? 0 : tabAt)) { logStowed(it, 'You stored it'); item = 0; } else toast('Your stash is full'); },
  dress: v => { const was = wasGear; setGoal(v); if (!mine.auto.best?.on) dressBox(v); else if (wasGear === was) toast(bestNow().n ? 'Your gear could not change yet. The reason is at the top of this page' : 'You wear the best you own for this'); }, wearbest: () => dressBox(bagRules().main), allowall: () => { mine.auto.best.no = []; upgrade(true); }, dressup: () => {
    const { gear, name } = dressed; box.close();
    const was = free() ? { gear: { ...g.hero.gear }, text: `Wearing ${name.toLowerCase()} gear` } : { wait: { ...g.wait }, later: { ...mine.later }, text: `${name} gear goes on at your next visit to town` };
    if (dressIn(gear)) wasGear = was;
  },
  undress: () => { if (!wasGear) return; if (wasGear.gear) { if (!free()) return toast('Gear changes in town. Go there to undo this'); if (!dressIn(wasGear.gear)) return; } else { g.wait = wasGear.wait; mine.later = wasGear.later; } if (wasGear.auto && mine.auto.best) { const a = mine.auto.best; a.no = [...(a.no || []), ...wasGear.auto]; for (let i = 0; i < 6 && bestNow().n; i++) a.no = [...a.no, ...bestNow().ids]; } wasGear = null; toast('Undone'); },
  binds: () => bindBox(), walkby: v => { mine.clicks.walk = v === 'mouse'; again2(bindBox); }, rebind: a => { asking = asking === a ? null : a; again2(bindBox); }, repad: a => { askPad = askPad === a ? null : a; again2(bindBox); }, padback: () => { mine.padmap = {}; $('skills').key = ''; again2(bindBox); }, keysback: () => { mine.keymap = {}; $('skills').key = ''; again2(bindBox); }, slot: v => { slotAt = v; again2(bindBox); }, bind: v => { const [side, k] = v.split(','); if (side === 'l' || side === 'r') setBind(side, k); else setKey(+side, k); again2(bindBox); }, bindto: v => { const [side, k] = v.split(','); setBind(side, k); toast(`${side === 'l' ? LEFT() : RIGHT()}: ${skillName(k)}`); },
  ...shared.does, ...handed.does, ...advisor.does, ...tutor.does, heroes: () => heroes(), play: v => { if (g.hard && !home) { quit(); swapHero(v); } else if (opening) { if (v !== g.hero.cls) { g = begin(v); settle(); } } else if (v !== g.hero.cls) { quit(); swapHero(v); } box.close(); tab = null; store(); }, resetask: () => ask('Start the build again?', `<p>You get back every attribute and talent point.${S.resetBy(g) === 'level' ? ' It costs one level.' : ''} Rules for talents you no longer know are skipped until you learn them again.</p><div class="btns"><button class="btn go" data-do="doreset">Reset</button><button class="btn" data-do="close">Keep my build</button></div>`), doreset: () => { S.reset(g); skill = null; box.close(); toast('All points are back'); },
  grades: v => gradeBox(+v), tiers: v => { const t = tiersOf(v); if (t) { hideTip(); ask('What it can roll', t, { stop: false }); } }, affix: v => { const t = affixOn(v); if (t) { hideTip(); ask('Item modifier', `${t}<div class="btns"><button class="btn" data-do="tiers" data-v="${v.split(':')[0]}">Everything this item can roll</button></div>`, { stop: false }); } }, aspeed: v => { const t = paceOn(v); if (t) { hideTip(); ask(speedName(v.split(':')[0]), t, { stop: false }); } }, practice: () => practice(), home: () => { if (party.room) return link.leave(); if (g.puzzle) { box.close(); return puz.leave(); } if (shared.trying) { box.close(); return shared.leave(); } if (home) { g = home; home = null; settle(); } box.close(); tab = null; },
  copysave: async () => { const t = backupText(); try { await navigator.clipboard.writeText(t); box.close(); toast('Whole game copied. Paste it somewhere safe'); } catch { ask('Copy your game', `<p class="soft">Select all of this and copy it.</p><textarea class="field" rows="6" readonly>${esc(t)}</textarea>`); box.querySelector('textarea').select(); } },
  playhere: () => location.reload(), reload1: () => location.reload(), unreadfile: () => { saveFile(unread, 'dread-delvers-unopened.json'); toast('Saved. Look for it in your downloads'); unreadOut = true; },
  unreadnew: () => { if (!putAside()) { if (!unreadOut) return void toast('This browser has no room for a copy. Save it to a file first'); unread = ''; } heroes(true); },
  backup: () => { savedAs = ''; backupBox(); }, savefile: v => { savedAs = saveFile(); if (v === 'wipe') wipeBox(); else if (v === 'load' && backup) showBackup(backup); else backupBox(); },
  paste: () => { savedAs = ''; loadBox(); }, pasted: () => { const t = $('code').value, b = readBackup(t); showBackup(b); if (b.why) { box.querySelector('.paste1').open = true; $('code').value = t; $('code').select(); } }, takeback1: () => takeBackup(),
  wipe: () => { savedAs = ''; wipeBox(); },
  wiped: () => { quit(); kinfolk.forget(); rest = {}; home = null; puz.forget(); shared.forget(); puz.load(null); tab = null; g = begin('reaver'); settle(); takeOver(); store(); replaced(); savedAs = ''; heroes(true); },
  revealaway: () => { DO.revealall(); box.close(); tab = 'gear'; }, harder: () => { if (!S.visit(g, 0, g.peril + 1)) toast('No open way there yet'); box.close(); }, light: v => S.setLight(g, v), revive: () => S.revive(g),
  mercsheet: () => openPage('merc'), tosockets: () => { tab = 'town'; shop = 'sockets'; }, tohire: () => openPage('hire'), hire: v => { S.hire(g, v); toast(`${MERC_TEXT[v][0]} joins you`); },
  aid: () => { if (!S.aid(g)) toast('No flask needed right now'); },
  mercgear: k => mercSlot(k), mercpick: v => { const [k, id] = v.split(','); again2(() => mercSlot(k, +id)); }, mercbest: v => mercBest(v),
  mercwear: () => { const r = mercSet; if (S.wearMercSet(g, Object.fromEntries(r.changes.map(c => [c.slot, c.to?.id || 0])))) { Sound.play({ k: 'equip' }); mercWas = { id: g.merc.id, undo: r.undo, text: `Wearing ${r.name.toLowerCase()} gear` }; box.close(); } else toast('Your bag is too full to change gear'); },
  mercundo: () => { if (mercWas?.id !== g.merc?.id) return; if (!S.canChange(g)) return toast('Gear changes in town. Go there to undo this'); if (S.wearMercSet(g, mercWas.undo)) { const off = mercWas.auto && mine.auto.merc?.on; if (off) mine.auto.merc.on = false, wears(); mercWas = null; toast(off ? 'Undone. Auto-equip is off for your mercenary now' : 'Undone'); } else toast('Your bag is too full to change gear'); },
  glshow: v => { mine.glint = v; store(); paint(true); settings(); }, seefind: v => { const it = pool().find(i => i.id === +v); if (!it) return toast('It is no longer in your bag'); openPage('bag'); item = it.id; if (!g.bag.includes(it)) { item = 0; full(+v); } paint(true); },
  winshow: v => { mine.win = v; store(); settings(); }, seewin: () => { if (win) winBox(false); },
  marks: v => { mine.marks = v; store(); settings(); }, effects: () => { ask('Active effects', effectList(), { stop: false }); box.dataset.kind = 'effects'; },
  artlook: v => { if ((v === 'ink') === ink) return; setLook(v); store(); const u = new URL(location.href); u.searchParams.delete('art'); location.replace(u); },
  mercgive: v => { const [k, id] = v.split(','); if (S.wearMerc(g, k, +id)) { Sound.play({ k: 'equip' }); mercWas = null; mercSlot(k); } else toast(S.canChange(g) ? 'Your bag is full. Make room first' : 'Gear changes in town'); }, speed: v => { speed = +v; settings(); },
};
// Playing together lives in its own file. It borrows what it needs from here.
const shopper = buyerPage({ get g() { return g; }, want: () => wanting(), chip, esc, pic, ask, close: () => box.close(), toast, done: () => { store(); if (mine.auto.wear || wears()) upgrade(true); } });
const gems = stones({ get g() { return g; }, get mine() { return mine; }, get bySkill() { return bySkill; }, ask, close: () => box.close(), bar, chip, pic, esc, toast, done: t => { Sound.play({ k: 'equip' }); store(); toast(t); }, show: id => { tab = 'bag'; if (gems.shown) gems.DO.pouch(''); filter = 'all'; item = g.bag.some(i => i.id === id) ? id : 0; }, pouch: () => { box.close(); tab = 'bag'; item = 0; if (g.manual) S.setManual(g, false); } });
const autoWager = autogamblePage({ get g() { return g; }, chip, esc });
const wager = gambling({ auto: () => autoWager.panel(), get g() { return g; }, esc, pic, traits: it => traits(it), baseLine, gems: it => gems.row(it), row: logRow, inTown, near, toast, who: it => { judge(); return ownSay(it) + (!it.hid && !judged.own.ids?.has(it.id) ? '<p class="whoby soft">Checking who would wear it…</p>' : whoLine(it)); }, wear: it => ({ no: G.blocked(g, it), say: reach(it) ? 'Wear' : waiting(it.id) ? 'Do not wear in town' : 'Wear in town' }),
  sell: it => sellOne(it, 'You sold it'), store: it => { if (!putAway(it)) return false; delete it.stay; logStowed(it, 'You stored it'); return true; }, sound: it => Sound.play({ k: 'reveal', rar: it.rar }), bought: () => { if (wears()) upgrade(true); }, top: () => setTimeout(() => { const n = document.querySelector('.gbgot'), y = n && n.getBoundingClientRect().top - $('body').getBoundingClientRect().top; if (n && (y < 0 || y > $('body').clientHeight / 3)) n.scrollIntoView({ block: 'start' }); }) }); // Again keeps its place under the finger
const over = overall({ get g() { return g; }, get item() { return item; }, icon: it => icon(typeOf(it)), esc, clear: () => { item = 0; pit = []; } });
{ const usual = PAGE.gear; PAGE.gear = () => over.pick() + usual(); } // above the worn places, where the item box of a phone never covers it
const party = together({ gotSet: (...a) => handed.receive(...a), setsGot: () => handed.waiting(), farm: l => road.farm(l, 0), shareBox: () => shareBox(), logShared: (...a) => logShared(...a), takes: () => bagRules().take !== false, aims: () => aimList(mine.goal.own ? mine.goal.skill : ''), primary: () => primary(), stay: it => { it.stay = 1; }, own: it => ownSay(it), near: () => near(), later: id => Object.values(mine.later).includes(id), unwait: id => { for (const k in g.wait) if (g.wait[k] === id) delete g.wait[k]; for (const k in mine.later) if (mine.later[k] === id) delete mine.later[k]; }, gains: it => ORDER().filter(k => k !== 'later' && whoOf(it, 'ware')?.includes(k)).map(whoName), bought: () => { if (wears()) upgrade(true); }, whoMark: it => whoMark(it, 'ware'), whoBar: l => whoBar(l, 'ware'), whoFits: it => whoFits(it, 'ware'), naming: (...a) => naming(...a), get tab() { return tab; }, get mate() { return mate; }, save: () => store(), look: v => { mate = v; matePick = ''; TITLES.mate = esc(party.person(v)?.name || 'Teammate'); tab = 'mate'; if (g.manual) S.setManual(g, false); paint(true); $('body').scrollTop = 0; }, openItem: v => { tab = 'bag'; filter = 'all'; item = v; if (g.manual) S.setManual(g, false); paint(true); }, get g() { return g; }, get mine() { return mine; }, get bySkill() { return bySkill; }, box, FACE, ask, close: () => box.close(), esc, icon, chip, html, set, nicheOf, pic, toast, traits, bar, shift, call, inTown, paint: () => paint(), open: (t, s) => { tab = t; item = 0; if (s) shop = s; if (g.manual) S.setManual(g, false); paint(true); } });
const link = connect({ get g() { return g; }, get mine() { return mine; }, get practising() { return !!home; }, save: store, chores: ev => { hush = true; for (const e of ev) chores(e); hush = false; } }, party.tell);
const seek = id => setTimeout(() => { paint(true); $(id)?.scrollIntoView({ block: 'start' }); $(id)?.querySelector('.who1')?.focus({ preventScroll: true }); });
const book1 = compendium({ get g() { return g; }, get mine() { return mine; }, chip, icon, pic, esc, gems, beasts: beastPage, open: () => openPage('book'), first, face: k => portrait(k, true), sign: t => THEME[t][2], lvl: n => tag(n).replace('Level ', '<span class="hide">Level </span>'), goTo: seek, goFoe: k => { loreOpen = k; seek(`foe-${k}`); }, owned: () => [...pool(), ...Object.values(g.mercs || {}).flatMap(m => Object.values(m.gear || {}))].filter(Boolean) });
party.use(link); join(DO, party.DO, gems.DO, book1.DO, shopper.DO, wager.DO, autoWager.DO, { agkeep: () => openPage('merchant') }, over.DO); for (const k of ['place', 'toaim', 'rivals', 'revealaway', 'finds']) { const f = DO[k]; DO[k] = v => { if (k !== 'finds' || findList[v]?.kind !== 'Pages') over.leave(); return f(v); }; } // these lead to one item or to a control of the usual view
const quit = () => { if (party.room) link.leave(); };
// ---------- game modes ----------
// One window with every way to play, open from every one of them. The first line is always the way back.
const modeNow = () => g.puzzle?.day != null ? 'daily' : g.puzzle ? 'puzzles' : shared.trying ? 'try' : home ? 'practice' : g.guest ? 'together' : S.inTrial(g) ? 'trials' : S.inChart(g) ? 'maps' : S.inRift(g) ? 'rift' : 'world';
const LEAVING = { trials: 'This trial ends. You can start it again at any time.', maps: 'This try of the map ends.', rift: 'You keep everything you found in the Rift.' };
function modes() {
  const at = modeNow(), own = home || g, boss = Content.MONSTERS[ZONES.find(z => z.boss).mons[0]].name, won = own.bossKills > 0, first = `Opens when your hero has beaten ${midName(boss)} once`, room = party.room && 'Leave the room first', coop = document.documentElement.hasAttribute('data-coop'), deep = own.rift?.deep, n = own.charts?.length || 0;
  // [page, icon, name, what it is, why it is closed]
  const list = [
    ['rift', 'portal', 'The Rift', deep ? `Endless floors. Your deepest is ${deep}` : 'Endless floors, harder with each one', !S.riftOpen(own) && `Opens when your hero has beaten ${S.riftBoss()} once`],
    ['maps', 'find', 'Zone maps', n ? `One visit with its own dangers and rewards. You have ${n}` : 'One visit with its own dangers and rewards. Enemies drop them', !won && first],
    ['trials', 'talents', 'Trials', 'Win with one talent branch and unlock another version of a skill', !won && first],
    ['daily', 'fresh', 'Daily dungeon', 'The same three floors for everyone, new each day, with a ready-made hero', !won && first || room],
    ['puzzles', 'rules', 'Puzzles', 'Fixed fights that only your rules can win', room],
    ['practice', 'hero', 'Practice hero', 'A ready-made hero with full bags, to try things out', room],
    ...(coop ? [['together', 'group', 'Play together', 'Up to four players in one room', false]] : []),
  ].filter(([k]) => k === 'practice' || k === 'together' || (k === 'daily' ? puz.daily.on : k === 'puzzles' ? puz.on : replay.has(k) && trials.has(k) && charts.has(k)));
  const row = (k, i, name, about, shut, button) => `<div class="mode1 ${k === at ? 'on' : ''} ${shut ? 'shut' : ''}"><span class="niche">${icon(i)}</span><div><strong>${name}</strong><p class="soft small">${shut || about}</p></div>${k === at ? '<b class="up">You are here</b>' : button}</div>`;
  const back = g.guest ? '<button class="btn go" data-do="modego" data-v="together">Leave the room</button>' : `<button class="btn go" data-do="modeback">${home ? 'Back to my hero' : 'Go back'}</button>`;
  ask('Game modes', `<div class="modelist">${row('world', 'world', 'Your journey', at === 'world' ? 'The usual route through the zones, with your own hero' : LEAVING[at] || 'The usual route through the zones, with your own hero', false, back)}${at === 'try' ? row('try', 'sets', 'Trying a build', 'A made-up hero with the build you were given', false, '') : ''}${list.map(([k, i, name, about, shut]) => row(k, i, name, about, shut, shut ? '' : `<button class="btn" data-do="modego" data-v="${k}">Open</button>`)).join('')}</div>`);
}
// Back to the own hero. False while a daily run by hand still asks whether to give up.
function homeward() { if (box.open) box.close(); if (home) { DO.home(); if (home) return false; if (box.open) box.close(); } return true; }
Object.assign(DO, {
  modes: () => modes(),
  modeback: () => { const at = modeNow(); if (home) { box.close(); return DO.home(); } box.close(); tab = null; if (at === 'trials') S.leaveTrial(g); else if (at === 'maps') S.leaveChart(g); else if (at === 'rift') S.leaveRift(g); },
  modego: k => { if (!homeward()) return; if (k === 'practice') return practice(); if (k !== 'together') return openPage(k); tab = 'party'; open = -1; item = 0; if (g.manual) S.setManual(g, false); },
});
let helped = false;
const help = () => { if (helped) return; helped = true; ask('You are in control', `<p>${touch ? 'Move with the stick on the left. Hold the big button to attack, and the one beside it for your main skill. Hold the shield above the stick to stand still. You choose what the buttons do in Settings. You can also tap an enemy to go for it.' : 'Click the ground to walk and an enemy to attack. Right click and the number keys use skills. Hold Shift to stand still and cast at the pointer. Space dodges. You can change all of this under Controls in Settings.'}</p><p style="margin-top:8px">Red ground is about to be hit, so step off it.</p><div class="btns"><button class="btn go" data-do="close">Fight</button></div>`); };

document.addEventListener('click', e => {
  const t = e.target.closest('[data-tab],[data-do],[data-mode]'); if (!t || t.id === 'sheet' || t.disabled || busy) return; // a repaint here would remove a switch before its change arrives
  const from = tab && t.closest('#sheet,#box') ? spotNow() : null;
  if (t.dataset.mode) { if (g.puzzle) return; const on = t.dataset.mode === '1'; if (on !== g.manual) { S.setManual(g, on); if (on) { tab = null; help(); } } t.blur(); }
  else if (t.closest('#nav')) { const k = t.dataset.tab; if (tab && groupOf(pageId()) === k) tab = null; else openPage(lastPage[k] && hasPage(lastPage[k]) ? lastPage[k] : Object.keys(MENU[k]).find(hasPage)); }
  else if (t.dataset.tab && t.id !== 'sheet') { const same = tab === t.dataset.tab; tab = same ? null : t.dataset.tab; open = -1; item = 0; if (tab === 'chat') party.openChat(); if (g.manual) S.setManual(g, false); }
  else DO[t.dataset.do]?.(t.dataset.v);
  // A link that leads to another page leaves a way back. The menu and the row of pages start afresh.
  if (!tab || t.closest('#nav,.pages')) trail = []; else if (from && t.dataset.do !== 'goback' && (pageId() !== from.id || t.dataset.do === 'bkgo')) trail = [...trail, from].slice(-9);
  if (tab && g.town && !g.manual) g.town.left = Math.max(g.town.left, 45 * TPS); // an automatic visit waits while the player is busy in a menu
  paint(true); store();
});
document.addEventListener('pointerdown', () => { press = true; }); for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, () => setTimeout(() => { press = false; }, 40));
document.addEventListener('input', e => { const d = e.target.dataset; if (e.target.id === 'pname' || e.target.id === 'pcode') return party.typed(); if (e.target.id === 'say') return party.wrote(e.target.value); if (e.target.id === 'bkfind') { const at = e.target.selectionStart; book1.typed(e.target.value); paint(true); $('bkfind').focus(); $('bkfind').setSelectionRange(at, at); return; } if (e.target.id === 'find') { const at = e.target.selectionStart; find = e.target.value; paint(true); $('find').focus(); $('find').setSelectionRange(at, at); return; } if (d.vol) { loud[d.vol] = e.target.value / 100; e.target.nextElementSibling.textContent = e.target.value + '%'; volumes(); } if (d.set) { g[d.set] = +e.target.value; $({ flaskAt: 'fv', vialAt: 'vv', restAt: 'rv' }[d.set]).textContent = e.target.value + '%'; } });
document.addEventListener('input', e => { if (e.target.id === 'finder') { findWord = e.target.value; $('findrows').innerHTML = findRows(); } if (e.target.id === 'cseek') { seekC = e.target.value; deck = null; again4(); const n = $('cseek'); n.focus(); n.setSelectionRange(seekC.length, seekC.length); } });
document.addEventListener('change', e => { if (e.target.dataset.ag) { autoWager.set(e.target); store(); paint(true); return; } if (e.target.dataset.buyer) { shopper.set(e.target); store(); paint(true); return; } if (e.target.dataset.bk) { book1.set(e.target.dataset.bk, e.target); store(); paint(true); return; }
  if (e.target.dataset.road) { road.typed(e.target); store(); return; }
  if (e.target.matches('[data-watchon]')) { watchOn(g, e.target.checked); store(); paint(true); return; } if (e.target.dataset.ux) return extraSet(e.target.dataset.ux, e.target.type === 'checkbox' ? e.target.checked : e.target.value); if (e.target.dataset.uq) { const [k, i] = e.target.dataset.uq.split(','), v = e.target.value; return uniqRule(o => { if (k === 'by') return o.by = v; const c = o.need[i], u = uniqOf(uniqOn); if (k === 'k') { c.k = v; c.n = u[4][v][1]; } else if (k === 'op') c.op = v; else { const [a, b] = spanOf(u)[c.k]; c.n = Math.max(a, Math.min(b, Math.round(+v) || a)); } }); }
  if (e.target.dataset.bag) {
    const k = e.target.dataset.bag, v = e.target.value, b = bagRules(); if (k === 'on') { if (e.target.checked) { e.target.checked = false; emptying = null; emptyBox(true); return; } b.on = false; }
    else if (k === 'share' || k === 'take') b[k] = e.target.checked; else if (k === 'town') b.town = e.target.checked; else if (k === 'left') b.left = Math.max(1, Math.min(S.bagSize(g) - 5, Math.round(+v) || 5)); else if (k === 'tab') b.tab = +v; else if (k === 'add') { if (v) b.also.push(v); }
    else if (k === 'main') setGoal(v);
    e.target.blur(); store(); paint(true); return;
  }
  if (e.target.dataset.shun) { const [i, id] = e.target.dataset.shun.split(','), on = e.target.checked; change(() => { const r = g.rules[i], l = (r.skip || []).filter(x => x !== id); if (!on) l.push(id); if (l.length) r.skip = l; else delete r.skip; follow(); }); return; }
  if (e.target.dataset.lesson) { S.setLearned(g, e.target.dataset.lesson, e.target.checked); store(); paint(true); return; }
  if (e.target.dataset.form) { trials.flip(e.target.dataset.form, e.target.checked); store(); paint(true); return; }
  if (e.target.dataset.village) { homely.change(e.target.dataset.village, e.target); store(); paint(true); return; }
  if (e.target.dataset.replay) { replay.flip(e.target.dataset.replay, e.target.checked); pacts.flip(e.target.dataset.replay, e.target.checked); charts.flip(e.target.dataset.replay, e.target.checked); store(); paint(true); return; } if (e.target.dataset.spend) { const k = e.target.dataset.spend, a = mine[k]; if (e.target.checked) DO[k === 'grow' ? 'growhow' : 'attrhow'](a.last || 'even'); else { a.last = a.how; a.how = 'me'; } store(); paint(true); return; } if (e.target.dataset.up) { const k = e.target.dataset.up, a = mine.auto[k] ||= { how: k === 'best' ? bagRules().main : 'damage', no: [] }; a.on = e.target.checked; if (a.on) { a.no = []; if (k === 'best') a.how = bagRules().main; upgrade(true); } wears(); store(); paint(true); return; } if (e.target.id === 'cn') { const c = draft[3], [lo, hi] = span(c); c.n = Math.max(lo, Math.min(hi, +(Math.round(+e.target.value * 2) / 2).toFixed(1) || lo)); setTimeout(() => { if (box.open && box.dataset.kind === 'picker') again4(); }); return; } const d = e.target.dataset; if ('ownp' in d) { mine.ownPoints = e.target.checked; if (mine.ownPoints) for (const b of mine.builds) b.points = S.pointsNow(g); paint(true); } if (d.goal) { const [z, k] = d.goal.split(','); S.setGoal(g, +z, { ...goalOf(+z), [k]: e.target.checked }); paint(true); } if ('known' in d) change(() => { const r = g.rules[d.known]; if (e.target.checked) r.known = true; else delete r.known; }); if (d.pickset) { useSet(d.pickset, e.target.value); paint(true); } if (d.top) change(() => { const r = books()[d.top], n = +e.target.value; if (n) r.top = n; else delete r.top; }); if (d.set) e.target.blur(); if ('touch' in d) touch = e.target.checked; if ('quick' in d) quick = e.target.checked; if (d.auto) { mine.auto[d.auto] = e.target.checked; paint(true); } if ('walk' in d) { mine.clicks.walk = e.target.checked; again2(bindBox); } if ('mute' in d) { loud.mute = e.target.checked; volumes(); settings(); } if (d.vol) Sound.play({ k: 'dodge' }); if (d.astep) { mine.attrs.steps[+d.astep].k = e.target.value; e.target.blur(); paint(true); } if (e.target.id === 'arest') { mine.attrs.rest = e.target.value; e.target.blur(); paint(true); } if (e.target.id === 'askill') { mine.goal.skill = e.target.value; e.target.blur(); paint(true); } if (e.target.id === 'main') { mine.aim = e.target.value; reAim(); store(); e.target.blur(); paint(true); } if (e.target.id === 'gskill') { mine.grow.skill = e.target.value; planFight(); e.target.blur(); paint(true); } if (e.target.id === 'by') { by = e.target.value; e.target.blur(); paint(true); } if (e.target.id === 'sort') { sort = e.target.value; e.target.blur(); paint(true); } if (e.target.id === 'goalskill') { party.skill(e.target.value); e.target.blur(); } if (e.target.id === 'tgold') party.gold(e.target.value); if (d.zone && party.guest()) { const on = new Set(mine.picks); e.target.checked ? on.add(+d.zone) : on.delete(+d.zone); mine.picks = [...on].sort(); party.suggest(mine.picks); } });

// The listeners for moving a rule are added here, before those for playing by hand.
const moving = dragRules({ get g() { return g; }, PAGES, MOST, shelf, bookNow, books, byId, listIn, holds, newId, putList, twin, title, mv, esc, store, paint, toast, ask, hideTip, close: () => box.close(), fold: () => { open = -1; }, undo: x => undo.push(x) });
join(DO, moving.DO);
// ---------- playing by hand ----------
const spot = e => { const r = $('view').getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
function strike() { const h = g.hero, l = g.run?.mons.filter(m => m.hp > 0) || []; if (g.input.vx || g.input.vy || l.some(m => m.id === g.input.target)) return; const far = m => Math.hypot(m.x - h.x, m.y - h.y) + (m.wake ? 0 : 4), t = l.filter(m => far(m) < 13).sort((a, b) => far(a) - far(b))[0]; if (t) { g.input.target = t.id; g.input.go = null; } }
function use(k) { if (k === 'dodge') g.input.dodge = true; else if (k === 'portal') g.input.portal = true; else if (DRINK[k]) g.input.drink = k; else if (k !== 'attack') g.input.cast = k; else if (!touch && !g.input.target) g.input.cast = 'basic'; }
// Every frame: what is held down, and the spot under the pointer, which moves as the hero walks.
function control() {
  if (box.open) letGoAll(); const i = g.input; i.still = stay; i.hold = g.town ? null : firing;
  if (mouse) { i.aim = view.world(...mouse); if (held && !stay) i.go = i.aim; }
  if (touch && firing === 'attack' && !stay) strike();
}
// Standing still: no steps, and skills go toward the pointer or the stick.
function plant(on) { if (stay === on) return; stay = on; $('stay').classList.toggle('on', on); if (on) { g.input.go = null; g.input.target = 0; } else if (touch) g.input.aim = null; }
const release = () => { firing = null; held = false; };
function letGoAll() { if (!firing && !held && !stay && !down.size) return; release(); plant(false); if (down.size) { down.clear(); steer(); } }
document.addEventListener('pointerdown', e => { const n = e.target.closest('.skill'); if (!n || !g.manual) return; e.preventDefault(); const k = n.dataset.cast; if (touch) { mouse = null; if (!stay) g.input.aim = null; } use(k); if (k !== 'dodge' && k !== 'portal' && !DRINK[k]) { n.setPointerCapture(e.pointerId); firing = k; for (const x of ['pointerup', 'pointercancel']) n.addEventListener(x, () => { if (firing === k) firing = null; }, { once: true }); } });
for (const n of ['gesturestart', 'gesturechange']) document.addEventListener(n, e => e.preventDefault(), { passive: false }); // iPhone and iPad: two fingers never zoom the page
document.addEventListener('contextmenu', e => { if (e.target.closest('.skill,#stick,.grab') || (g?.manual && e.target.id === 'view')) e.preventDefault(); });
$('view').addEventListener('pointerdown', e => {
  if (!g.manual && !g.town) look(view.under(g, ...spot(e)), 5000); if ((!g.manual && !g.town) || e.button === 1) return; e.preventDefault();
  if (g.town) { const p = spot(e), who = view.under(g, ...p); if (tab && !g.manual) tab = null; g.input.target = who?.id || 0; g.input.go = who ? null : view.world(...p); held = !who; mouse = e.pointerType === 'touch' ? null : p; $('view').setPointerCapture(e.pointerId); return; }
  const finger = e.pointerType === 'touch', p = spot(e), m = view.under(g, ...p), right = e.button === 2, k = finger ? 'attack' : bound(right ? 'r' : 'l'); if (!finger) { mouse = p; plant(e.shiftKey); $('view').setPointerCapture(e.pointerId); }
  if (m?.who) { g.input.target = m.id; g.input.go = null; return; } // a gate or the waypoint: walk there
  look(m, 5000); g.input.aim = view.world(...p); g.input.target = m?.id || 0; g.input.go = null; if (m?.kind === 'stag') g.input.horn = view.high(m, p[1]);
  if (!m && !right && !stay && walks()) { g.input.go = g.input.aim; held = true; return; }
  if (!finger || m) { use(k); firing = finger ? null : k; }
});
$('view').addEventListener('pointermove', e => { if (!g.manual && !g.town) { if (e.pointerType !== 'touch') look(view.under(g, ...spot(e)), 1500); return; } const p = spot(e); if (e.pointerType === 'touch') { if (held) g.input.go = view.world(...p); } else { mouse = p; plant(e.shiftKey); if (!g.town) look(view.under(g, ...p), 700); } });
for (const n of ['pointerup', 'pointercancel']) $('view').addEventListener(n, release);
for (const [n, on] of [['pointerdown', true], ['pointerup', false], ['pointercancel', false]]) $('stay').addEventListener(n, e => { e.preventDefault(); if (on) $('stay').setPointerCapture(e.pointerId); plant(on); });
let grip = null; const stick = $('stick');
function push(x, y) { const r = stick.getBoundingClientRect(), k = r.width / 2; let dx = x - r.x - k, dy = y - r.y - k; const l = Math.hypot(dx, dy); if (l > k - 14) { dx *= (k - 14) / l; dy *= (k - 14) / l; } stick.style.setProperty('--x', dx + 'px'); stick.style.setProperty('--y', dy + 'px'); const on = l > 9, vx = on ? dx / 2 + dy : 0, vy = on ? dy - dx / 2 : 0, r2 = Math.hypot(vx, vy); g.input.vx = vx; g.input.vy = vy; if (stay && on) g.input.aim = { x: g.hero.x + vx / r2 * 6, y: g.hero.y + vy / r2 * 6 }; } // the ground is seen at an angle
stick.addEventListener('pointerdown', e => { if (grip != null) return; e.preventDefault(); grip = e.pointerId; stick.setPointerCapture(grip); push(e.clientX, e.clientY); });
stick.addEventListener('pointermove', e => { if (e.pointerId === grip) push(e.clientX, e.clientY); });
for (const n of ['pointerup', 'pointercancel']) stick.addEventListener(n, e => { if (e.pointerId !== grip) return; grip = null; stick.style.setProperty('--x', '0px'); stick.style.setProperty('--y', '0px'); g.input.vx = g.input.vy = 0; });
const down = new Set(), DIR = { up: [-1, -1], down: [1, 1], left: [-1, 1], right: [1, -1] }, wayOf = {};
const steer = () => { let x = 0, y = 0; for (const k of down) { x += DIR[k][0]; y += DIR[k][1]; } g.input.vx = x; g.input.vy = y; };
addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.id === 'say' && !e.isComposing) { party.say(); return; }
  if (e.key === 'Enter' && e.target.id === 'finder') { $('findrows').querySelector('button')?.click(); return; }
  if (e.key === 'Enter' && e.target.id === 'nm') { DO.named(); paint(true); return; }
  if (e.code === 'Escape' && moving.busy) return moving.letGo(false);
  if (box.open || e.ctrlKey || e.metaKey || e.target.matches?.('input,select')) return;
  const gr = e.target.closest?.('.grab'); if (gr && /^Arrow(Up|Down)$/.test(e.code)) { e.preventDefault(); const i = +gr.dataset.grab, j = i + (e.code === 'ArrowUp' ? -1 : 1); mv(i, j); (document.querySelector(`[data-grab="${j}"]`) || document.querySelector(`[data-grab="${i}"]`))?.focus(); return; }
  if (e.key === '/' && !g.manual) { e.preventDefault(); findBox(); return; }
  if (!g.manual && !g.town && !e.altKey && /^Digit[1-7]$/.test(e.code)) { $('nav').children[e.code[5] - 1]?.click(); return; }
  if (e.code === 'Backspace' && tab && trail.length) { e.preventDefault(); DO.goback(); return; }
  if (e.code === 'Escape' && tab) { tab = null; paint(true); return; }
  const does = doesKey(e.code), hit = a => does.includes(a);
  if (hit('mute')) { loud.mute = !loud.mute; volumes(); toast(loud.mute ? 'Sound is off' : 'Sound is on'); return; }
  if (hit('mode')) { document.querySelector(`[data-mode="${g.manual ? 0 : 1}"]`).click(); return; }
  if (!g.manual && !g.town) return;
  const way = does.find(a => DIR[a]) || (/^Arrow/.test(e.code) && e.code.slice(5).toLowerCase()); if (way) { down.add(way); wayOf[e.code] = way; steer(); e.preventDefault(); }
  if (hit('dodge')) { e.preventDefault(); g.input.dodge = true; } if (hit('portal')) g.input.portal = true; if (hit('aid')) g.input.aid = true; if (hit('life')) g.input.drink = 'life'; if (hit('spirit')) g.input.drink = 'spirit';
  const n = does.find(a => /^s\d/.test(a)), k = n && keysNow()[n[1] - 1]; if (k && !e.repeat) { use(k); firing = k; keyed = e.code; }
});
let keyed = '';
addEventListener('keydown', e => { if (e.key === 'Shift' && g?.manual && !box.open) plant(true); });
addEventListener('keyup', e => { if (e.key === 'Shift') plant(false); if (e.code === keyed) { keyed = ''; firing = null; } });
addEventListener('blur', () => { if (g) letGoAll(); }); document.addEventListener('visibilitychange', () => { if (g && document.hidden) letGoAll(); });
addEventListener('keyup', e => { if (down.delete(wayOf[e.code])) steer(); });

// ---------- sound ----------
// The player's own volumes, kept in this browser and not in the save.
const SOUND = 'dread-delvers.sound', loud = { music: .5, effects: .7, mute: false }; try { Object.assign(loud, JSON.parse(localStorage.getItem(SOUND))); } catch { /* fine without */ }
function volumes() { const on = !loud.mute && !document.hidden; Sound.volume({ music: on ? loud.music : 0, effects: on ? loud.effects : 0 }); try { localStorage.setItem(SOUND, JSON.stringify(loud)); } catch { /* fine without */ } }
INK.note ||= 'M176 112 448 48v300a68 58 0 1 1-44-54V150l-184 43v219a68 58 0 1 1-44-54z';
const songs1 = jukebox({ box, ask, again: again2, chip, esc, icon, loud, volumes, Sound, spotName: k => k === 'town' ? 'Town' : k === 'rift' ? 'Rifts' : ZONES.find(z => z.theme === k && !z.later)?.name || k }); Object.assign(DO, songs1.DO); document.addEventListener('change', e => songs1.pick(e.target));
document.addEventListener('visibilitychange', volumes); volumes();
let beat = 0; const tune = () => { if (performance.now() - beat < 500) return; beat = performance.now(); songs1.play(g.town ? 'town' : g.run?.rift ? 'rift' : ZONES[g.zone].theme, g.town ? 0 : !$('boss').hidden ? 1 : (g.run?.mons.filter(m => m.hp > 0 && m.wake).length || 0) / 7); }; // more enemies, more drums

// ---------- saving ----------
const KEY = 'dread-delvers.save.1';
const saved = () => ({ at: g.puzzle ? puz.since : shared.since ?? Date.now(), g: S.pack(home || g), rest });
// Nothing is written over a save that did not open (unread) or that a newer tab of the game looks after (elsewhere). A save that fails is said once, and again when it works.
let unread = '', unreadOut = false, elsewhere = false, unsaved = false; const TAB_KEY = KEY + '.tab', KEPT_KEY = KEY + '.unread', tabId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
function store() {
  if (!g || busy || unread || elsewhere) return;
  try { localStorage.setItem(KEY, JSON.stringify(saved())); if (unsaved) { unsaved = false; saveBar(); } } catch { if (!unsaved) { unsaved = true; saveBar(); } }
}
function saveBar() {
  let n = $('unsaved'); if (!unsaved && !elsewhere) return void n?.remove(); if (!n) { n = document.createElement('div'); n.id = 'unsaved'; n.setAttribute('role', 'status'); document.body.append(n); }
  n.innerHTML = elsewhere ? '<p><strong>The game is open in another tab</strong><span>Only that one saves. What happens here is not kept.</span></p><button class="btn go" data-do="playhere">Play here</button>' : '<p><strong>Your progress is not being saved</strong><span>This browser has no room or does not allow it. Keep a backup before you leave.</span></p><button class="btn go" data-do="backup">Back up</button>';
}
// The tab opened last looks after the save. Two tabs would write over each other's progress.
const claim = () => { try { localStorage.setItem(TAB_KEY, tabId); } catch { /* private window: no other tab shares its save */ } };
const takeOver = () => { elsewhere = false; claim(); saveBar(); };
addEventListener('storage', e => { if (e.key === TAB_KEY && e.newValue && e.newValue !== tabId && !elsewhere) { elsewhere = true; saveBar(); } });
// The save is there but can't be read: it stays as it is until the player decides.
function unreadBox() { ask('Your save did not open', `<p>It is still in this browser, and nothing has been changed. The game may just need a reload, for example after an update.</p><div class="btns"><button class="btn go" data-do="reload1">Reload</button><button class="btn" data-do="unreadfile">Save it to a file</button><button class="btn" data-do="paste">Load a backup</button><button class="btn" data-do="unreadnew">Start a new hero</button></div><p class="soft small">If you start a new hero, this browser also keeps a copy of the save that did not open.</p>`, { shut: false }); }
// Puts the save that did not open aside. False when there is no room for the copy.
function putAside() { if (!unread) return true; try { localStorage.setItem(KEPT_KEY, unread); } catch { return false; } unread = ''; return true; }
let left = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { left = Date.now(); store(); return; } if (!left || !g) return;
  const s = (Date.now() - left) / 1000; left = 0; last = performance.now(); if (s < 5 || busy || paused || tutor.holds() || home || g.manual || link.live) return;
  catchUp(s);
});
// Time the hero spent without being watched: a long one with a report, a short one quietly.
function catchUp(s) {
  road.tell();
  if (s > 90) away(s); else { hush = true; for (let i = 0; i < s * TPS; i++) { S.step(g); if (g.ev.length) { for (const e of g.ev) chores(e); g.ev = []; } } hush = false; }
}
addEventListener('pagehide', store); setInterval(store, 5000);

// ---------- a backup of the whole game ----------
// One file holds every hero, the shared stash, all rules and progress, the sound settings, the art style and the name in rooms.
const day1 = at => new Date(at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }), REST_KEY = KEY + '.reset';
const look1 = () => ink ? 'ink' : 'pixel', name1 = () => { try { return localStorage.getItem('hollowmark.name') || ''; } catch { return ''; } };
const backupText = () => JSON.stringify({ game: 'dread-delvers', format: 1, version: VERSION, at: Date.now(), g: S.pack(home || g), rest, sound: { ...loud }, art: look1(), name: name1(), ...puz.pack() });
const backupName = () => { const d = new Date(), two = n => String(n).padStart(2, '0'); return `dread-delvers-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}.json`; };
function saveFile(text = backupText(), name = backupName()) {
  const a = document.createElement('a'), url = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); return name;
}
// A file can come from anyone, so text in it never carries markup, and every hero must be one this game can open.
const plainText = v => typeof v === 'string' ? v.length > 2 ? v.replace(/<[^<>]*>/g, '').replace(/[<>"]/g, '') : v : Array.isArray(v) ? v.map(plainText) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([k]) => k !== '__proto__' && !/[<>"]/.test(k)).map(([k, x]) => [k, plainText(x)])) : v;
const opened = text => { const n = S.unpack(JSON.stringify(plainText(typeof text === 'string' ? JSON.parse(text) : text))); if (!HERO_TEXT[n.hero.cls] || !(n.hero.lvl >= 1) || !Array.isArray(n.bag)) throw new Error('No hero'); return n; };
// Reads a backup, a save copied as text, or an older save. Gives { why } when it can't be used, and changes nothing yet.
function readBackup(text) {
  const no = why => ({ why }); if (text.length > 3e7) return no('This file is too large to be a backup of this game.');
  let o; try { o = JSON.parse(text); } catch { return no(text.trim() ? 'This is not a backup of Dread Delvers, or the file is damaged.' : 'There is nothing in it.'); }
  if (o?.game === 'dread-delvers' && o.format > 1) return no('This backup is from a newer version of the game. Reload the page, then try again.'); const bare = o?.hero && o.v === 1; if (!bare && !o?.g) return no('This is not a backup of Dread Delvers.');
  try {
    const main = opened(bare ? o : o.g), others = {}; if (!bare) for (const [k, v] of Object.entries(o.rest || {})) if (HERO_TEXT[k] && k !== main.hero.cls) { const n = opened(v); if (n.hero.cls !== k) throw new Error('Mixed up'); others[k] = n; }
    return { bare, g: main, others, at: Number.isFinite(o.at) ? o.at : 0, version: words1(o.version), sound: o.sound, art: ['ink', 'pixel'].includes(o.art) ? o.art : '', name: words1(o.name), puzzles: o.puzzles && plainText(o.puzzles), daily: o.daily && plainText(o.daily) };
  } catch { return no('This backup is damaged, so it can\'t be loaded.'); }
}
const words1 = t => typeof t === 'string' ? t.replace(/[<>"]/g, '').slice(0, 16) : '';
// What a game holds, the same list for the backup, the game in play and what "Start over" erases.
const some = (n, t) => `${n || 'no'} ${t}${n === 1 ? '' : 's'}`;
const heroRow = (n, on) => `<li><span class="niche">${icon(FACE[n.hero.cls])}</span><span><strong>${HERO_TEXT[n.hero.cls].name}, level ${n.hero.lvl}</strong><span class="soft">${Math.floor(n.gold)} gold, ${some(n.bag.length, 'item')} in the bag${on ? ', played last' : ''}</span></span></li>`;
const gameHolds = (n, others) => { const items = (n.stash || []).reduce((s, t) => s + t.items.length, 0); return `<ul class="log held1">${heroRow(n, Object.keys(others).length > 0)}${Object.values(others).map(o => heroRow(o)).join('')}</ul><p>${items ? `${many2(items, 'item')} in the stash` : 'An empty stash'}. ${n.family?.folk.length ? `${many2(n.family.folk.length, 'ancestor')} in the family tree. ` : ''}${n.bossKills ? `${many2(n.bossKills, 'boss win')}. ` : ''}${some(n.kills || 0, 'kill').replace(/^n/, 'N')}.</p>`; };
const mineNow = () => gameHolds(home || g, Object.fromEntries(Object.entries(rest).map(([k, v]) => [k, JSON.parse(v)]))), leaving = () => party.room ? `<p class="warn">${party.room.host === 'me' ? 'Your room closes for everyone.' : 'You leave the room.'}</p>` : '';
let backup = null, savedAs = '';
const fileSay = () => savedAs ? `<p class="up" role="status">Backup made: ${savedAs}. Look for it in your downloads.</p><p class="soft small">No file there? This page may not be allowed to save files. <button class="link" data-do="copysave">Copy it as text</button> instead.</p>` : '';
function backupBox() { ask('Back up your game', `${mineNow()}<p class="soft">The file also holds your rules, progress and settings. Keep it safe, or open it on another device.</p>${fileSay()}<div class="btns"><button class="btn go" data-do="savefile" data-v="backup">${savedAs ? 'Save it again' : 'Save to a file'}</button><button class="btn" data-do="copysave">Copy as text</button><button class="btn" data-do="close">Close</button></div>`); }
function wipeBox() { ask('Start over?', `<p><strong>This erases your whole game on this device:</strong></p>${mineNow()}<p>Also all rules, builds, mastery and what the Compendium has found. It can't be undone without a backup.</p><p class="soft">Sound, art style and your name in rooms stay.</p>${leaving()}${fileSay()}<div class="btns"><button class="btn ${savedAs ? '' : 'go'}" data-do="savefile" data-v="wipe">${savedAs ? 'Save it again' : 'Save a backup first'}</button><button class="btn" data-do="close">Keep my game</button><button class="btn danger1" data-do="wiped">Erase everything</button></div>`); }
function loadBox(why = '') {
  backup = null; ask('Load a backup', `<p class="soft">Pick a backup file. You see what is in it before anything changes.</p><div class="btns"><label class="btn go filebtn">Choose a file<input type="file" id="savefile" aria-describedby="loadwhy"></label></div><p class="down" id="loadwhy" role="alert">${why}</p><details class="paste1"><summary>Paste a copied save instead</summary><textarea class="field" id="code" rows="5" aria-label="Copied save"></textarea><div class="btns"><button class="btn" data-do="pasted">Check it</button></div></details><div class="btns"><button class="btn" data-do="close">Cancel</button></div>`);
  $('savefile').addEventListener('change', async e => { const [f] = e.target.files; if (!f) return; if (f.size > 3e7) return showBackup({ why: 'This file is too large to be a backup of this game.' }); let t = ''; try { t = await f.text(); } catch { return showBackup({ why: 'The file could not be read.' }); } if (box.open && $('savefile')) showBackup(readBackup(t)); });
}
function showBackup(b) {
  if (b.why) return loadBox(b.why); backup = b; const cls = b.g.hero.cls, kept = b.bare ? Object.keys(rest).filter(k => k !== cls).concat((home || g).hero.cls !== cls ? [(home || g).hero.cls] : []) : [];
  ask('Load this backup?', `<h3>In the backup</h3>${b.at ? `<p class="soft">Made ${day1(b.at)}${b.version ? `, version ${b.version}` : ''}</p>` : ''}${gameHolds(b.g, b.others)}<h3>It replaces your game now</h3>${mineNow()}${kept.length ? `<p class="soft">This older kind of save holds one hero and the stash. ${kept.map(k => HERO_TEXT[k].name).join(' and ')} stays as it is.</p>` : ''}${leaving()}${fileSay()}<div class="btns"><button class="btn go" data-do="takeback1">Replace my game</button><button class="btn" data-do="savefile" data-v="load">Back up the current one first</button><button class="btn" data-do="close">Cancel</button></div>`);
}
// Other tabs with this game still hold the old one and would save it over the new, so they load again.
function replaced() { try { localStorage.removeItem('hollowmark.save.1'); localStorage.setItem(REST_KEY, String(Date.now())); } catch { /* private window */ } }
addEventListener('storage', e => { if (e.key === REST_KEY && e.newValue) { busy = true; location.reload(); } });
function takeBackup() {
  const b = backup; if (!b) return; if (!putAside()) return void toast('No room to keep the save that did not open. Save it to a file first, then start a new hero'); backup = null; quit(); const now = home || g; home = null; puz.forget(); shared.forget(); if (b.puzzles) puz.load(b.puzzles); if (b.daily) puz.daily.load(b.daily);
  if (b.bare && now.hero.cls !== b.g.hero.cls) rest[now.hero.cls] = S.pack(now); else if (!b.bare) rest = Object.fromEntries(Object.entries(b.others).map(([k, n]) => [k, S.pack(n)])); g = b.g; delete rest[g.hero.cls]; kinfolk.forget(); if (b.bare) S.joinFolk(g, now); settle();
  if (b.sound && typeof b.sound === 'object') { for (const k of ['music', 'effects']) if (b.sound[k] >= 0 && b.sound[k] <= 1) loud[k] = b.sound[k]; loud.mute = !!b.sound.mute; songs1.load(b.sound.songs); volumes(); } if (b.name) party.called(b.name);
  takeOver(); store(); replaced(); savedAs = ''; box.close(); tab = null; if (b.art && b.art !== look1()) { setLook(b.art); let kept = false; try { kept = JSON.parse(localStorage.getItem(KEY)).at > Date.now() - 5000; } catch { /* private window */ } if (kept) { location.reload(); return; } } toast('Backup loaded');
}

// ---------- start ----------
// A new hero knows when to go shopping. Without such a rule it would fight on with no flasks and worn gear.
const SUPPLY = { c: 'flasks', n: 1, more: [{ j: 'and', c: 'few', n: 2 }, { j: 'or', c: 'wear', n: 60 }], a: 'town', t: 'near' };
// Everything that waits for the hero to learn something.
function owedRules(g, S) { owedOnly(g, S); Handover.growInto(g); }
function begin(cls) { const n = S.newGame(Math.floor(Math.random() * 4e9), cls); n.tutor = newTutor(); n.owed = [structuredClone(SUPPLY)]; if (n.rules.length < S.rulePlaces(n) - 1) owedRules(n, S); return n; }
// A ready-made level 12 hero with things to look at in every menu.
function prepare(cls) {
  g = readyHero(1 + Math.floor(Math.random() * 1e6), 12, Next.BUILD[cls] || (cls === 'gale' ? 'storm' : 'arc')); g.hero.skillPts += 2; g.hero.attrPts += 5; g.gold += 1200; g.freeHoles = 3; for (const [i, s] of S.STONES.entries()) g.stones[s.id] = s.kind === 'rune' ? (s.level < 7 ? 3 : 1) : s.level < 3 ? 3 : 1; if (g.merc) g.merc.down = false;
  const many = (n, slots, rar, il = i => 11 + i % 4) => Array.from({ length: n }, (_, i) => { const it = S.makeItem(g, il(i), rar[i % rar.length], slots?.[i % slots.length]); it.hid = false; return it; });
  g.bag.push(...many(12, ['weapon', 'ring', 'weapon', 'body', 'helm', 'feet', 'amulet', 'belt', 'charm', 'hands', 'offhand', 'helm'], [2, 2, 1, 2, 1, 2, 1, 1, 1, 2, 1, 3], () => 13), S.makeItem(g, 13, 2, 'amulet'), S.makeItem(g, 13, 3));
  g.stash = [['Lucky gear', many(9, ['ring', 'amulet', 'helm', 'feet', 'charm'], [2, 1, 2])], ['Weapons', many(11, ['weapon'], [2, 1, 2, 1])], ['Old finds', many(5, null, [3])], ['Mercenary', many(6, ['weapon', 'body', 'helm'], [2, 1])]].map(([name, items]) => ({ name, items }));
  g.ui = fresh(G.MAIN[cls], true); g.ui.bag = freshBag(false); Road.start(g, [Road.zonesRule([LAST - 2, LAST - 1], 0, 'never')]); Road.go(g); g.run = null;
}
function practice(then) {
  if (home) return then?.(); store(); const cls = g.hero.cls, was = g; busy = true; ask('Training a hero', '<p>One moment.</p>', { shut: false });
  setTimeout(() => { prepare(cls); home = was; busy = false; settle(); tab = null; box.close(); then ? then() : toast('This is a practice hero. Leave practice from Settings or the Route page'); paint(true); }, 60);
}
// Points the screens at the hero in play. A hero from an older save gets its filters here.
function settle() {
  if (!g.puzzle) { gather(g, home ? {} : rest); poolKnown(g, home ? {} : rest); } // the relic codex and what is known about enemies belong to all heroes
  mine = g.ui ||= { ...fresh(G.MAIN[g.hero.cls]), bag: freshBag(true) }; if (mine.bag && mine.bag.v !== 2 && !mine.bag.marked) { mine.bag.marked = 1; for (const x of mine.stowed || []) if (x.why !== 'You stored it') { const it = inStash(x); if (it && it.rar < 3) it.auto = g.hero.cls; } } leaner(); buyer(g, mine.auto); gambler(g); delete mine.auto.buy; delete mine.auto.cap; mine.auto.reveal ??= mine.auto.wear ? 2 : 0; wears(); mine.later ||= {}; mine.attrs ||= P.freshAttrs(g.hero.cls, mine.grow.how === 'me' ? 'me' : 'even'); mine.clicks ||= {}; mine.goal ||= { how: 'damage', skill: G.MAIN[g.hero.cls] }; mine.back ||= 'mates'; mine.picks ||= []; g.ev = []; g.auto = null; g.filter = { min: 0, below: 0 }; g.sellBelow = 0; // the filters and plans of these screens take over from the game's simpler ones
  { const a = mine.auto.best, b = bagRules(); if (a?.on && a.how !== b.main) { b.also = [...new Set([b.main, ...b.also])].filter(x => x !== a.how); b.main = a.how; } } // the goal gear was put on for stays the goal
  G.forHero(g.hero.cls); bySkill = G.MAIN[g.hero.cls]; by = 'goal'; tree = ''; skill = null; points.stop(); wasGear = null; item = 0; tabAt = 0; open = -1; book = 'rules'; pit = []; undo = []; picked.clear(); shelves(); road.reset(); if (!g.puzzle) { if (!g.road) { const old = heroRoad(g, mine), known = g.runs + g.deaths > 0 && !home; road.start(old); if (known) toast('Your route now goes by rules. Tap to see them', 'tap', 'toturns'); } takeLimits(g, mine); road.tell(); } S.setManual(g, false);
  // Skills went from 12 to 20 points (30 Dec 2026). A hero from before gets the points back, and they go in again by the player's own choice.
  if (!home && !g.puzzle && g.ranks !== MAX_SKILL) { g.ranks = MAX_SKILL; const h = g.hero; if (Object.keys(h.skills).length && mine.grow.how !== 'me') { for (const k in h.skills) h.skillPts += h.skills[k]; h.skills = {}; g.d = null; grow(true); toast('Talents now go up to 20 points. Yours were placed again'); } else if (Object.keys(h.skills).length) toast('Talents now go up to 20 points. Taking yours back is free'); }
}
// The heroes share one stash. It goes along to whoever plays.
function swapHero(cls, gone) {
  if (home) { g = home; home = null; puz.forget(); shared.forget(); if (cls === (g.hard ? 'hard:' : '') + g.hero.cls) return settle(); }
  const old = g, hard = cls.startsWith('hard:'), was = !!g.hard; if (g.hard?.over) Handover.keep(g, 'your fallen hero', Date.now()); if (was && g.codex) rest.$hardcodex = g.codex; if (was) rest.$hardknown = knownOf(g); let stash = g.stash, town = g.village; if (!g.hard?.over && !gone) rest[(was ? 'hard:' : '') + g.hero.cls] = S.pack(g); if (hard !== was) { rest[was ? '$hardstash' : '$stash'] = stash; stash = rest[hard ? '$hardstash' : '$stash'] || S.newStash(); if (S.villageOn()) { rest[was ? '$hardvillage' : '$village'] = town; town = rest[hard ? '$hardvillage' : '$village']; } }
  if (rest[cls]) g = S.unpack(rest[cls]); else { g = begin(cls.replace('hard:', '')); if (hard) S.harden(g); } delete rest[cls]; S.adopt(g, stash); if (S.villageOn() && (town || g.village)) { g.village = town || S.newVillage(); g.d = null; } if (old.family) { g.family = old.family; g.d = null; } carry(g, old); if (gone) S.inherit(g, old); const way = g.ui || !g.family ? null : Handover.takeOver(g, gone && old, { ...fresh(G.MAIN[g.hero.cls]), bag: freshBag(true) }); if (g.ui) g.ui.later = {}; settle(); homely.back(); if (way) owedRules(g, S); return way;
}
// ---------- retiring a hero ----------
// What becomes of its rules and settings is in handover.js.
function retire({ name, gift, next, step }) {
  if (home || party.room || !HERO_TEXT[next]) return null; const old = g, was = Handover.snapshot(old), done = S.farewell(old, { name, gift, step }, Date.now()); if (!done) return null; Handover.keep(old, done.a.name, Date.now(), was);
  done.way = swapHero(next, true); if (!done.way) Handover.addSets(g, old, done.a.name); tab = null; trail = []; takeOver(); store(); replaced(); paint(true); return done;
}
// The whole game as it was before, from the text of backupText().
function restore(text) { const o = JSON.parse(text); quit(); home = null; g = S.unpack(o.g); rest = o.rest || {}; settle(); takeOver(); store(); replaced(); box.close(); tab = null; paint(true); }
// The figures the first picture needs: both heroes, the mercenary, and who lives in the zone the save stands in.
function firstSeen(data) {
  let s = {}; try { s = typeof data?.g === 'string' ? JSON.parse(data.g) : data?.g || {}; } catch { /* a new hero */ }
  const z = ZONES[s.zone] || ZONES[0], art = k => { const a = Content.MONSTERS[k]; return [k, a?.art === 'archer' ? 'thorn' : a?.art]; }; return ['reaver', 'gale', Content.RANGED && 'rook', 'waypoint', 'reaver-' + Content.BASES.weapon[s.hero?.gear?.weapon?.b]?.[5], s.merc?.id, ...z.mons.flatMap(art)].filter(Boolean);
}
async function start(hot) {
  document.documentElement.classList.toggle('ink', ink);
  document.title = $('load').firstElementChild.textContent = TITLE;
  let data = null, raw = ''; try { raw = localStorage.getItem(KEY) || localStorage.getItem('hollowmark.save.1') || ''; data = JSON.parse(raw || 'null'); } catch { unread = raw; } if (hot?.g && !(data?.at > hot.at)) data = hot; claim();
  try { await loadArt(share => $('load').lastElementChild.style.setProperty('--w', share), firstSeen(data)); } catch { $('load').lastElementChild.replaceWith('The art did not load. Check your connection and open the page again.'); return; }
  view = makeView($('view')); $('load').remove();
  if (data?.g) try { g = S.unpack(data.g); rest = data.rest || {}; unread = ''; } catch { g = null; unread = raw || JSON.stringify(data); } else if (raw && !unread) unread = raw; const known = !!g; g ||= begin('reaver'); settle();
  const [a, b] = $('mode').children; a.innerHTML = icon('rules') + 'Rules fight'; b.innerHTML = icon('hand') + 'I fight'; $('place').querySelector('[data-do]').innerHTML = icon('gears'); $('build').innerHTML = icon('swap'); $('tunes').innerHTML = icon('note'); $('modes').innerHTML = icon('portal') + 'Modes'; $('modes').setAttribute('aria-label', 'Game modes'); $('chat').innerHTML = icon('chat') + '<u></u>'; $('party').innerHTML = icon('group'); $('party').hidden = !document.documentElement.hasAttribute('data-coop'); /* co-op screens still run on pretend teammates, so a release leaves this out */ $('home').innerHTML = `${icon('portal')}<span>Back to the fight</span>`; $('map').addEventListener('click', mapBox); $('stay').innerHTML = icon('defence'); new ResizeObserver(() => root.style.setProperty('--low', $('vitals').offsetTop + $('vitals').offsetHeight + 'px')).observe($('vitals'));
  setInterval(() => { if (busy) return; if (g.puzzle) { if (!press) paint(); return; } homely.tick(); kinfolk.tick(); if (ledger.run !== g.run && g.run) study('first'); else study(); if (!paused) S.goods(g); if (redo && S.gearReady(g) && !party.busy) suit(); if (mine.auto.best?.on && !stuck && !party.busy && free() && S.gearReady(g) && bestNow().n) upgrade(); if (mercDue && mine.auto.merc?.on && !party.busy && allJudged()) { mercDue = false; mercUp(); } a.setAttribute('aria-pressed', !g.manual); b.setAttribute('aria-pressed', g.manual); if (!press) paint(); }, 200);
  paint(true); requestAnimationFrame(loop); window.ui = { link, get g() { return g; }, get home() { return home; }, away, won, party };
  view.filter(wanted);
  if (unread) unreadBox(); else if (!known) heroes(true); else if (replay.gone()); else if (Date.now() - data.at > 90000) away((Date.now() - data.at) / 1000);
}
const hot = window.claude?.hot; hot?.snapshot?.(saved);
if (hot?.ready) hot.ready(start); else start(hot?.data);
