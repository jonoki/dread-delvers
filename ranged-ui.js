// The words and signs of the next update for the menus: which weapon a skill needs, and whether it works with the one in hand.
// Every function gives nothing while the switch is off, so the pages stay as they were.
import { withA } from './words.js';
import * as S from './sim.js';
import { RANGED, SKILLS, HEROES, BASES, WEAPONS, WEAPON_TEXT } from './content.js';
import './ranged-art.js';

const typeOf = g => g.hero.gear.weapon ? BASES.weapon[g.hero.gear.weapon.b][5] : HEROES[g.hero.cls].bare || null;
// Whether the plain attack is a shot from a bow.
export const shoots = g => RANGED && typeOf(g) === 'bow';
const SAID = { axe: 'greataxe', thrust: 'thrusting sword', great: 'greatsword', bow: 'bow', staff: 'staff', wand: 'wand' };
export const needSay = l => l.length > 2 ? 'Needs a melee weapon' : `Needs ${withA(l.map(k => SAID[k]).join(' or '))}`;
const inHand = g => g.hero.gear.weapon ? `you hold ${withA((SAID[typeOf(g)] || WEAPON_TEXT[typeOf(g)][0]).toLowerCase())}` : 'your hands are empty';
// A skill that does not work with the weapon in hand.
export const wrong = (g, id) => RANGED && !!SKILLS[id]?.arms && !S.armed(g, id);
// The short sign, for lists and buttons.
export const note = (g, id) => wrong(g, id) ? `<small class="unarmed">${needSay(SKILLS[id].arms)}</small>` : '';
// For the details of a skill: what it needs, and whether that is there.
export const needs = (g, id) => !RANGED || !SKILLS[id]?.arms ? '' : wrong(g, id) ? `<p class="unarmed big"><strong>${needSay(SKILLS[id].arms)}</strong>Not usable now, because ${inHand(g)}.</p>` : `<p class="armedok">${needSay(SKILLS[id].arms)}.</p>`;
// Marks a skill button.
export function mark(n, g, id) { if (!RANGED) return; const w = wrong(g, id); if (n.classList.toggle('unfit', w)) n.title = needSay(SKILLS[id].arms); else if (n.title.startsWith('Needs a ')) n.removeAttribute('title'); }
// Whether changing to this weapon would switch a skill off, and the words for the comparison.
export const stops = (g, id, it) => RANGED && !!SKILLS[id]?.arms && it?.slot === 'weapon' && !S.armed(g, id, { ...g.hero.gear, weapon: it });
export const stopNote = (g, id, it) => stops(g, id, it) ? `<p class="unarmed big"><strong>${SKILLS[id].name} won't work with it</strong>${needSay(SKILLS[id].arms)}.</p>` : wrong(g, id) && it?.slot === 'weapon' ? `<p class="armedok">${SKILLS[id].name} works with it. It doesn't with what you hold now.</p>` : '';
// What the hero is heard doing: a plain attack with a bow sounds like a bow, and the bolt of a staff or wand like a spell of its kind.
const BOLT_SOUND = { fire: 'brand', cold: 'needle', storm: 'surge', blight: 'pitch' };
export const heard = (g, e) => e.k === 'cast' && e.id === 'basic' && shoots(g) ? { ...e, id: 'bead' } : e.k === 'cast' && e.id === 'basic' && WEAPONS[typeOf(g)]?.bolt ? { ...e, id: BOLT_SOUND[S.skillFacts(g, 'basic').el] || 'surge' } : e;
export const WORDS = RANGED ? { life: 'damage it can take', spirit: 'spirit for each kill', dodge: 'dodge chance %' } : {};
export const FACES = { rook: 'rook' }, BUILD = { rook: 'quill' }; // the class's icon, and the practice hero it gets

if (RANGED && typeof document !== 'undefined') {
  const s = document.createElement('style'); s.textContent = `
@media(min-width:900px){#box:has(.cast article:nth-child(3)){width:min(940px,94vw);max-width:none}}
small.unarmed.unarmed.unarmed{display:block;color:#ff9a7a;font-weight:700;font-size:13px;line-height:1.2}
.unarmed.big{font-weight:500;font-size:inherit;border:2px solid #a8493c;background:#3a1c1ccc;color:#f3d9cf;padding:8px 12px;margin:10px 0}.unarmed.big strong{display:block;color:#ff9a7a}
.armedok{color:var(--soft);margin:6px 0}
.unfit .pic,.unfit>.i{filter:grayscale(1) brightness(.5)}
.node:has(.unarmed) .pic{filter:grayscale(1) brightness(.55)}
.unfit::before{background-color:#a8493c!important}
.niche.unfit>b.cdn{visibility:hidden}.skill.unfit::after,.spell1.unfit::after{background:linear-gradient(to top right,#0000 46%,#e0604c 46% 54%,#0000 54%)}
.rule.unfitr{border-color:#a8493c}.rule.unfitr .sum .niche{filter:grayscale(1) brightness(.65)}`; document.head.append(s);
}
