// The screens of the replay features: the Rift and Bounties pages of the Route tab, and what hardcore adds to choosing a hero.
// ui.js makes one of these with what it shares, asks it for its pages, and passes events and buttons on.
import { aFoe, counted, withA } from './words.js';
import { about } from './about.js';
import * as S from './sim.js'; import { ZONES, HERO, UNIQUES, MONSTERS, MERC_TEXT, HERO_TEXT, SLOTS, WEAPON_TEXT, MODS } from './content.js';
import { REPLAY, RIFT, RIFT_TEXT, BOUNTY, HARD, NEMESIS } from './replay.js'; import { floorPlan, riftOf, riftBoss, oddsFor, holdsAny, riftShard, chestWait } from './rift.js'; import { DEPTHS, lookOf } from './depths.js';
const first = t => t.charAt(0).toUpperCase() + t.slice(1), many = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`;
const kindName = k => WEAPON_TEXT[k]?.[0] || SLOTS[k];
// The name of the place a visit or a defeat belongs to: a floor of the rift, or a zone.
export const placeOf = r => r?.rift ? RIFT_TEXT.floor(r.rift.d || r.rift) : (ZONES[r?.z ?? r?.zone]?.name || '') + (r?.chart ? ' map' : '');

export function replayScreens(u) {
  const { icon, chip, tag, clock, toast, ask, nicheOf, esc } = u, art = k => `<span class="niche">${icon(k)}</span>`; let shaped = null;
  const slotIcon = k => k in SLOTS ? k : ({ axe: 'axe', thrust: 'pole', great: 'blade', staff: 'staff', wand: 'wand' })[k] || 'at-weapon';
  const row = (title, about, side) => `<div class="row"><div><strong>${title}</strong><br><span class="soft">${about}</span></div>${side}</div>`, flip = (id, title, about, on, d) => `<div class="row"><label for="${id}"><strong>${title}</strong><br><span class="soft">${about}</span></label><input class="sw" type="checkbox" id="${id}" data-replay="${d}" ${on ? 'checked' : ''}></div>`;
  const button = (d, v, t, go, off) => `<button class="btn ${go ? 'go' : ''}" data-do="${d}" data-v="${v}" ${off ? 'disabled' : ''}>${t}</button>`;

  // ---------- the rift ----------
  const activeOf = g => { const p = g.run?.rift; return !p || g.puzzle ? [] : Object.entries(p.sunk || {}).map(([k, n]) => [k, lookOf(k).icon, n, first(lookOf(k).says(n))]); };
  const pct = n => `${+n.toFixed(1)}%`, floors = RIFT.boss * RIFT.bosses, nth = ['first', 'second', 'third', 'fourth', 'fifth'], kindOf = k => kindName(k).toLowerCase();
  const LOOT = { unique: 'a unique', full: 'a rare with six modifiers', rare: 'a rare', magic: 'a magic item', none: 'nothing' };
  // What the chest holds after so many bosses, in words.
  const holds = (won, lvl) => { const o = oddsFor(won), s = riftShard(won, lvl), l = Object.keys(LOOT).filter(k => o[k] > 0); return !holdsAny(won) ? 'No item yet' : `${first(l.map(k => o[k] === 100 ? LOOT[k] : `${pct(o[k])} ${LOOT[k]}`).join(', '))}${s ? `, and ${pct(s)} a God Shard with it` : ''}`; };
  const ends = x => x.won >= RIFT.bosses ? 'All five bosses beaten' : `${{ fall: x.by ? `Defeated by ${esc(x.by)}` : 'Defeated', stuck: 'Could not finish a floor', left: 'Left', done: 'Went home' }[x.why]}, ${x.won ? `${many(x.won, 'boss', 'bosses')} beaten` : 'no boss beaten'}`;
  const got = x => !holdsAny(x.won) ? '' : !x.kept ? 'the chest was lost' : x.got ? `<span class="r${x.got.rar}">${esc(x.got.name)}</span>` : x.got === 0 ? 'the chest was empty' : 'the chest is waiting';
  const lossy = r => !r.rest && holdsAny(r.won), leaving = () => { const r = u.g.rift; return !r?.on ? '' : lossy(r) ? `Leaving in the middle of a floor saves the chest only ${Math.round(RIFT.saved * 100)}% of the time.` : 'You keep everything you found in the Rift.'; };
  const choices = (l, now) => l.map(k => `<button data-do="riftpick" data-v="${k}" aria-pressed="${k === now}">${icon(lookOf(k).icon)}<span>${lookOf(k).name}<br><span class="soft small">${first(lookOf(k).says(lookOf(k).by))}</span></span></button>`).join('');
  const sunkList = o => { const l = Object.entries(o || {}); return l.length ? `<h3>Modifiers of this run <span class="soft">+${RIFT.find * l.length}% magic find</span></h3><ul class="facts riftsunk">${l.map(([k, n]) => `<li>${icon(lookOf(k).icon)}<span>${first(lookOf(k).says(n))}</span></li>`).join('')}</ul>` : ''; };
  function running(g, r) {
    const plan = floorPlan(r), d = r.depth;
    return `<div class="stop here riftnow">${art(plan.boss ? 'boss' : 'portal')}<div><strong>Floor ${d} of ${floors}</strong> ${tag(plan.lvl)}<br><span class="soft">${r.rest ? `The ${nth[r.won - 1]} boss is beaten` : plan.boss ? 'A boss waits here' : plan.mons.map(k => MONSTERS[k].name).join(', ')}</span></div>${button('riftleave', '', r.rest ? 'Take the chest and leave' : 'Leave')}</div>
    <p><strong>Your chest:</strong> ${holds(r.won, S.riftLevel(r.at))}. <span class="soft">For ${kindOf(r.now?.kind || S.riftKind(g))}. If your hero falls, it is saved ${Math.round(RIFT.saved * 100)}% of the time.</span></p>
    ${sunkList(r.sunk)}
    <p class="soft">This run: ${r.now?.glass || 0} riftglass so far, yours to keep.</p>`;
  }
  function setup(g, r) {
    const p = S.riftPeril(g), high = S.perilOpen(g), kind = S.riftKind(g);
    return `<h3>Which peril</h3><div class="mini perilpick">${button('riftstep', -10, '−10', false, p <= 1)}${button('riftstep', -1, '−', false, p <= 1)}<b>Peril ${p}</b>${button('riftstep', 1, '+', false, p >= high)}${button('riftstep', 10, '+10', false, p >= high)}</div><p class="soft">All enemies and the item in the chest are level ${S.riftLevel(p)}. You can go up to Peril ${high}, the highest you have opened.</p>
    <h3>What the chest should hold</h3><div class="pick">${S.shapes(g).map(k => `<button data-do="riftkind" data-v="${k}" aria-pressed="${k === kind}">${icon(slotIcon(k))}<span>${kindName(k)}</span></button>`).join('')}</div>
    <h3>The first modifier</h3><p class="soft">Choose one of three. All enemies have it from the first floor on.</p><div class="pick">${choices(S.riftOffers(g), S.riftFirst(g))}</div>
    <div class="btns">${button('riftgo', '', `Enter the Rift at Peril ${p}`, true)}</div>${g.hard ? '<p class="soft">A defeat down there is final, as everywhere.</p>' : ''}`;
  }
  const chests = (g, r) => r.chests.length ? `<h3>${r.chests.length > 1 ? 'Chests' : 'A chest'} to open</h3>${r.chests.map(c => { const no = chestWait(g, c); return row(`Level ${c.lvl}, ${kindOf(c.kind)}`, no ? `${no}.` : holds(c.won, c.lvl), button('riftopen', c.id, 'Open', true, !!no)); }).join('')}` : '';
  function rift() {
    const g = u.g, r = riftOf(g), on = S.inRift(g), guest = !!g.guest, lvl = S.shapeLevel(g), full = g.bag.length >= S.bagSize(g);
    if (!S.riftOpen(g) && !guest) return `<p class="soft">${RIFT_TEXT.shut || 'Under the great sluice something has opened.'}</p>${row('Closed for now', `Beat ${riftBoss()} once to open the way down.`, '')}`;
    return `${about('rift', `${floors} floors, all at the level of the peril you choose. Every third floor has a boss, and champions or a leader guard the floor before it. Enemies start with one modifier, and each boss but the last adds another by chance. Every modifier gives you ${RIFT.find}% more magic find. After each boss you go home with the chest, or go on for a better one.`, `${floors} floors with ${RIFT.bosses} bosses. Every boss makes the chest better and the enemies harder.`)}
    ${on ? running(g, r) : guest ? '<p class="soft">The host decides when the group goes in. You are paid for every floor you clear together, and get a chest of your own.</p>' : ''}${chests(g, r)}${on || guest ? '' : setup(g, r)}
    <h3>What the chest holds</h3><p class="soft">One item. The last boss you beat decides what it can be. Magic find doesn't change these chances. Its modifiers never have the lowest tier for their level${RIFT.second < 1 ? `, and in the chest of boss ${RIFT.bosses} the second lowest is ${Math.round(100 - RIFT.second * 100)}% less likely` : ''}.</p><ol class="riftpay">${RIFT.pay.map((_, i) => `<li class="${on && r.won === i + 1 ? 'on' : ''}"><strong>Boss ${i + 1}</strong><span>${holds(i + 1, S.riftLevel(on ? r.at : S.riftPeril(g)))}</span></li>`).join('')}</ol>
    <p class="soft">Enemies drop what they always drop, and you keep it. Every floor gives riftglass at once, ${S.floorPay(1)} to ${S.floorPay(floors)}, and ${Array.from({ length: floors }, (_, i) => S.floorPay(i + 1)).reduce((a, b) => a + b)} for a whole run. There is no way to town, and your flasks don't refill. Each boss gives one of each kind back.</p>
    ${guest ? '' : `<h3>While your rules fight</h3><p>Go home after boss</p><div class="chips">${RIFT.pay.map((_, i) => chip('riftstop', i + 1, r.stop === i + 1, i + 1)).join('')}</div><p>Don't start with these when there is a choice</p><div class="chips">${Object.entries(DEPTHS.set).map(([k, s]) => chip('riftavoid', k, r.avoid.includes(k), s.name)).join('')}</div>
    ${flip('riftagain', 'Start again after each run', `Otherwise your hero returns to its route. After ${RIFT.falls} defeats in a row it does so anyway`, r.again, 'again')}`}
    <h3>Best finished run</h3><div class="nums">${[['rules', 'by your rules'], ['hand', 'by hand'], ['group', 'in a group']].map(([k, t]) => `<div><b>${r.best[k] ? r.best[k].lvl : '–'}</b>${r.best[k] ? `level, ${clock(r.best[k].secs)}, ` : ''}${t}</div>`).join('')}</div>
    <h3>Riftglass <span class="soft">${r.glass}</span></h3><p class="soft">Shape a rare item of the kind you choose, level ${lvl}. ${Math.round(RIFT.shape.unique * 100)} in 100 come out unique. The level is the same as for gambling.</p>
    ${shaped && g.bag.includes(shaped) ? `<div class="stop">${nicheOf(shaped, `data-do="riftsee" data-v="${shaped.id}"`)}<div><strong class="r${shaped.rar}">${esc(shaped.name)}</strong><br><span class="soft">Just shaped. It is in your bag</span></div></div>` : ''}${full ? '<p class="down">Your bag is full.</p>' : ''}
    <div class="pick shapes">${S.shapes(g).map(k => { const c = S.shapeCost(g, k); return `<button data-do="riftshape" data-v="${k}" ${full || r.glass < c ? 'disabled' : ''}>${icon(slotIcon(k))}<span>${kindName(k)}<br><span class="soft small">${c} riftglass</span></span></button>`; }).join('')}</div>
    ${r.runs.length ? `<h3>Last runs</h3>${[...r.runs].reverse().map(x => row(`Level ${x.lvl}${x.group ? ', in a group' : ''}`, [ends(x), got(x)].filter(Boolean).join(', '), `<span class="soft">+${x.glass}</span>`)).join('')}` : ''}`;
  }
  // The chest, opened: shown large by hand, as a message while the rules play.
  function opened(e) {
    const more = e.shards ? `<br>${many(e.shards, 'God Shard')} with it` : ''; if (!e.it) return toast(`<strong>The chest was empty</strong>${more}`, 'tap', 'page', 'rift');
    if (!u.g.manual && !asked) return toast(`<strong>From the chest:</strong> <span class="r${e.it.rar}">${esc(e.it.name)}</span>${more}`, 'tap', 'page', 'rift');
    asked = false; u.reveal(e.it); ask('The chest is open', `<div class="gbitem">${nicheOf(e.it, `data-do="riftsee" data-v="${e.it.id}"`)}<p class="name r${e.it.rar}">${esc(e.it.name)}</p></div><p class="soft">Level ${e.it.il} ${kindName(e.it.slot === 'weapon' ? S.armOf(e.it) : e.it.slot).toLowerCase()}. ${u.wornAt(e.it.id) ? 'It suits your goal, so your hero put it on.' : 'It is in your bag.'}${e.shards ? ` ${many(e.shards, 'God Shard')} came with it.` : ''}</p><div class="btns">${button('riftsee', e.it.id, 'Look at it', true)}</div>`);
  }
  let asked = false;

  // ---------- bounties ----------
  const PAY = { item: w => withA(`rare ${w}`), stone: () => 'a gem or rune', gold: () => '' };
  const pays = (g, j) => { const w = g.bounty.want, n = !w ? 'item' : w.kind === 'unique' ? SLOTS[S.wantFrom(w).slot].toLowerCase() : kindName(w.id).toLowerCase(), more = PAY[j.pay](n); return `${S.jobGold(g, j)} gold${more ? ` and ${more}` : ''}`; };
  function jobs() {
    const g = u.g; if (!S.bountiesOpen(g)) return `<p class="soft">The board in the village is still empty.</p>${row('Closed for now', `Clear ${ZONES[0].name} and the first jobs go up.`, '')}`;
    const b = S.bountiesOf(g), w = b.want, src = w && S.wantFrom(w), at = w && S.wantPlace(g), seen = UNIQUES.filter(x => g.seen?.unique?.[x[6]]), wantName = w && (w.kind === 'unique' ? UNIQUES.find(x => x[6] === w.id)[0] : kindName(w.id));
    return `<p class="soft">Jobs count while your hero plays, by rules or by hand. They pay out by themselves${g.mates || g.guest ? ', and in a group every kill counts for everyone' : ''}.</p>
    ${b.jobs.map(j => { const p = S.rerollPrice(g, j); return `<div class="job"><div><strong>${esc(S.jobText(j))}</strong><span class="soft">${j.zone != null ? `${ZONES[j.zone].name}. ` : ''}Pays ${pays(g, j)}</span></div><b>${j.have}/${j.need}</b><div class="bar lore"><i style="--w:${Math.min(1, j.have / j.need).toFixed(3)}"></i></div><span class="soft small">${j.rest > g.hero.lvl ? `Your hero lost here twice and returns at level ${j.rest}` : ''}</span><button class="link" data-do="jobswap" data-v="${j.id}" ${g.gold < p ? 'disabled' : ''}>Swap for ${p ? `${p} gold` : 'free'}</button></div>`; }).join('')}
    ${g.guest || g.mates ? '' : flip('jobfollow', 'Go where the bounties are', 'While a route rule clears zones, your hero visits the zones of these jobs first. Not while it pushes to new zones', b.follow, 'follow')}
    <h3>What I am looking for</h3>${w ? `<div class="job want">${art(w.kind === 'unique' ? 'rarity' : slotIcon(w.id))}<div><strong class="${w.kind === 'unique' ? 'r3' : ''}">${esc(wantName)}</strong><span class="soft">${w.kind === 'unique' ? `${BOUNTY.want.one} in 100 uniques become this one, from monsters of level ${src.lvl} up` : `${BOUNTY.want.slot} in 100 drops become this${src.lvl > 1 ? `, from monsters of level ${src.lvl} up` : ''}`}. Bounties pay it too.</span></div><button class="link" data-do="wantclear">Stop looking</button></div>
      ${src.named.length ? `<p class="soft">${src.named.map(n => `${n.name} in ${ZONES[n.zone].name}`).join(' and ')} often carr${src.named.length > 1 ? 'y' : 'ies'} this kind.</p>` : ''}${g.guest ? '' : at ? row('Best place for you', `${ZONES[at.z].name}, Peril ${at.p} ${tag(at.lvl)}`, button('wantgo', `${at.z},${at.p}`, 'Farm there')) : `<p class="soft">No zone you have opened drops it yet. It needs monsters of level ${src.lvl}.</p>`}` : `<p class="soft">Choose one thing and it turns up more often, in place of other drops.</p>`}
    <div class="btns">${button('wantpick', 'slot', w?.kind === 'slot' ? 'Another kind of item' : 'A kind of item', !w)}${button('wantpick', 'unique', 'A unique I have found', false, !seen.length)}</div>
    ${b.last.length ? `<h3>Done lately <span class="soft">${b.done} in all</span></h3>${b.last.map(x => row(esc(x.text), `${x.gold} gold${{ item: ' and an item', stone: ' and a gem or rune' }[x.pay] || ''}`, icon('gold'))).join('')}` : ''}`;
  }
  const wantBox = kind => { const g = u.g, w = g.bounty?.want, l = kind === 'slot' ? S.wants(g).map(k => [k, kindName(k), slotIcon(k), '']) : UNIQUES.filter(x => g.seen?.unique?.[x[6]]).map(x => [x[6], x[0], slotIcon(x[1]), SLOTS[x[1]]]).sort((a, b) => a[1].localeCompare(b[1])); ask(kind === 'slot' ? 'Look for a kind of item' : 'Look for a unique', `<div class="pick">${l.map(([id, n, i, more]) => `<button data-do="want" data-v="${kind},${id}" aria-pressed="${w?.kind === kind && w.id === id}">${icon(i)}<span class="${kind === 'unique' ? 'r3' : ''}">${esc(n)}${more ? `<br><span class="soft small">${more}</span>` : ''}</span></button>`).join('')}</div>`, { stop: false }); };

  // ---------- hardcore ----------
  const lived = s => s > 5400 ? `${(s / 3600).toFixed(1)} hours` : counted(Math.max(1, Math.round(s / 60)), 'minute'), hardKey = cls => 'hard:' + cls;
  const story = o => `Level ${o.lvl} ${HERO_TEXT[o.cls].name}. ${o.src ? `Fell to ${esc(aFoe(o.src))}` : 'Fell'} in ${esc(placeOf(o))}${o.rift ? '' : `, Peril ${o.peril}`}, after ${lived(o.secs)} and ${counted(o.kills, 'kill')}.`;
  // Under the usual heroes on the page where one is chosen.
  function hardHeroes(rest) {
    if (!REPLAY.hard) return ''; const g = u.g, fallen = rest.$fallen || [], lvl = k => g.hard && !g.hard.over && g.hero.cls === k ? g.hero.lvl : rest[hardKey(k)] ? JSON.parse(rest[hardKey(k)]).hero.lvl : 0;
    return `<h3>Hardcore</h3><p class="soft">One life. When a hardcore hero falls it is gone, with all it wore and carried. They learn ${HARD.xp}% faster, share a stash of their own, and play only with other hardcore heroes.</p><div class="pick">${Object.entries(HERO_TEXT).map(([k, t]) => { const n = lvl(k), on = g.hard && !g.hard.over && g.hero.cls === k; return `<button data-do="playhard" data-v="${k}" aria-pressed="${!!on}">${icon(u.face(k))}<span>${t.name}<br><span class="soft small">${on ? `Level ${n}, playing now` : n ? `Level ${n}, waiting` : 'Start a hardcore hero'}</span></span></button>`; }).join('')}</div>${fallen.length ? `<h3>The fallen</h3>${fallen.slice(0, 5).map(o => `<p class="soft">${story(o)}</p>`).join('')}` : ''}`;
  }
  const careful = () => u.g.hard ? flip('careful', 'Careful hero', `Your rules move on only after a visit that never took your hero below ${HARD.safe}% life, and wait until it is strong enough for the boss. After a close call it goes somewhere easier for a level. This makes time away much safer, but it is no guarantee`, u.g.hard.careful, 'careful') : '';
  function dead(o, rest, quiet) { rest.$fallen = [o, ...(rest.$fallen || [])].slice(0, HARD.keep); delete rest[hardKey(o.cls)]; if (!quiet) gone(); }
  // Shown when it happens, after time away, and when the page is opened on a hero that fell.
  function gone() { const o = u.g.hard?.over; if (!o) return false; ask('Your hero is gone', `<p>${story(o)}</p><p class="soft">Its name stays among the fallen. The hardcore stash stays too, for the next one.</p><div class="btns">${button('playhard', o.cls, 'Start another', true)}${button('heroes', '', 'Choose a hero')}</div>`, { shut: false }); return true; }

  // ---------- the nemesis ----------
  const coins = n => `${n} gold`, share = `${Math.round(NEMESIS.share * 100)}%`, times = n => n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`;
  const BORN = { boss: n => `It robbed your hero after a boss won in ${ZONES[n.zone].name}`, champion: n => `It beat your hero in ${ZONES[n.zone].name}`, common: n => `It beat your hero in ${ZONES[n.zone].name} and made its name that way` };
  function nemesis() {
    const g = u.g, s = S.nemesisOf(g), n = s.now, here = S.hunter(g), alone = !g.mates && !g.guest, left = n ? Math.max(1, Math.min(NEMESIS.zones - (g.runs - n.runs), 999)) : 0, wins = n ? NEMESIS.wins - n.wins : 0;
    const intro = about('nemesis', `When your hero falls, an enemy may take ${share} of your gold and make a name for itself. It then hunts your hero, and gets stronger every time it wins.`, 'An enemy that beat you and now hunts you.');
    const now = g.hard ? row('Not for hardcore heroes', 'They fall only once.', '') : !n ? row('Nobody is hunting you', g.hero.lvl < NEMESIS.from ? `The first one can appear at level ${NEMESIS.from}.` : 'The next one that beats your hero may change that.', '')
      : `<div class="stop here nemnow">${u.portrait(n.kind)}<div><strong>${esc(S.titleOf(n))}</strong> ${tag(n.lvl)}<br><span class="soft">${MONSTERS[n.kind].name}, rank ${n.rank}</span></div></div>
      <p class="nemmods">${n.mods.map(k => `<span title="${esc(MODS[k].text)}">${icon('mod-' + k)}${MODS[k].name}</span>`).join(' ')}</p>
      <div class="nums"><div><b>${n.purse}</b>of your gold</div><div><b>${n.wins}</b>${n.wins === 1 ? 'win' : 'wins'} since</div><div><b>${left}</b>${left === 1 ? 'zone' : 'zones'} until it gives up</div></div>
      <p>${BORN[n.from](n)}. ${here ? '<strong class="down">It is in this zone now.</strong>' : !alone ? 'It stays away while you play together.' : n.call ? g.run?.nem ? 'You called it out. It is on its way.' : S.here(g) < S.nemesisFrom(n) ? `You called it out. It comes once your hero is in a zone of level ${S.nemesisFrom(n)} or higher.` : 'You called it out. It comes on your next visit.' : `It hunts in zones of level ${S.nemesisFrom(n)} and up.`}</p>
      <p class="soft">Beat it for your gold and ${n.rank >= NEMESIS.second ? 'two rare items' : 'a rare item'}, with a chance of a unique that grows with its rank. If it gives up, or wins ${wins === 1 ? 'once' : times(wins)} more, it leaves and all your gold comes back.</p>
      ${here || n.call || !alone ? '' : `<div class="btns">${button('nemcall', '', 'Call it out', true)}</div>`}`;
    return `${intro}${now}${s.beaten ? `<h3>Settled <span class="soft">${s.beaten} beaten, best rank ${s.best}</span></h3>` : s.last.length ? '<h3>Settled</h3>' : ''}${s.last.map(l => row(esc(l.name), `${MONSTERS[l.kind].name}, level ${l.lvl}, rank ${l.rank}. ${l.how === 'slain' ? `Beaten ${l.hand ? 'by hand' : 'by your rules'}` : 'Gave up and left your gold'}`, `<span class="soft">+${l.purse}</span>`)).join('')}`;
  }
  const NEWS = {
    born: e => `<strong>${esc(e.name)}</strong> ${e.took ? `took ${coins(e.took)}` : 'found your purse empty'} and hunts your hero now`, won: e => `<strong>${esc(e.name)} won again</strong>. Now rank ${e.rank}${e.took ? `, with ${e.took} more of your gold` : ''}`,
    here: e => `<strong>${esc(e.name)} has found your hero</strong>`, slain: e => `<strong>${esc(e.name)} is beaten</strong>${e.took ? `<br>You have your ${coins(e.took)} back` : ''}`, left: e => `<strong>${esc(e.name)} gave up the hunt</strong>${e.took ? `<br>Your ${coins(e.took)} came back` : ''}`, off: e => `${esc(e.name)} slipped away for now`,
  };
  // For the list of what happened while the player was away. `s` is what it was before.
  const nemesisSince = was => { const s = u.g.nemesis; if (!REPLAY.nemesis || !s) return ''; const n = s.now, done = s.beaten - (was?.beaten || 0), l = []; if (done > 0) l.push(`Your hero beat ${done === 1 ? 'a nemesis' : `${done} nemeses`}`); if (n) l.push(`${esc(S.titleOf(n))} hunts your hero and holds ${coins(n.purse)}`); return l.length ? `<h3>Nemesis</h3><ul class="facts">${l.map(t => `<li><span>${t}</span></li>`).join('')}</ul>` : ''; };

  const LEGS = { rift, jobs, nemesis };
  return {
    get key() { const g = u.g; return JSON.stringify([g.rift, g.peril, g.perils, !!g.manual, g.bounty, g.hard, REPLAY.nemesis && [g.nemesis, S.hunter(g)?.id, !!g.run?.nem, g.runs, !!g.mates], g.bag.length >= S.bagSize(g), shaped?.id]); },
    has: id => id === 'rift' ? REPLAY.rifts : id === 'jobs' ? REPLAY.bounties : id === 'nemesis' ? REPLAY.nemesis : true, nemesisSince, page: id => LEGS[id]?.() ?? null, hardHeroes, careful, dead, gone, placeOf,
    // For the line under the name of the place.
    hunted: g => { const m = S.hunter(g); return m ? `<span class="far hunt"><span class="down">Nemesis here</span></span>` : null; },
    leaving, floor: g => S.inRift(g) || g.guest ? `<span class="far">${many(Object.keys(g.run.rift.sunk || {}).length, 'modifier')}</span>` : '',
    // The box beside the hero's life: what all enemies of this rift run have. Its words are a tooltip, for a mouse and for a tap.
    sunk: g => activeOf(g).map(([k, i, n, text]) => `<button data-do="sunk" data-v="${k}" data-tip="sunk:${k}" aria-label="${text}">${icon(i)}${n ? `<b>${n}</b>` : ''}</button>`).join(''),
    sunkTip: k => { const x = activeOf(u.g).find(a => a[0] === k), n = activeOf(u.g).length; return x ? `<header>${icon(x[1])}<strong>All enemies</strong></header><p>${x[3]}</p><p class="soft">Until this run ends. ${counted(n, 'modifier')} ${n > 1 ? 'give' : 'gives'} you ${n * RIFT.find}% more magic find.</p>` : ''; },
    title: g => g.run?.rift ? placeOf(g.run) : S.inRift(g) ? RIFT_TEXT.floor(g.rift.depth) : null,
    // Playing by hand, once the floor is clear.
    onward: g => { const r = g.rift; if (!g.run?.rift || !S.inRift(g)) return null; const d = g.run.rift.d, home = button('riftleave', '', r.won >= RIFT.bosses ? 'Open the chest' : 'Take the chest and leave', r.won >= RIFT.bosses), gained = r => { const k = Object.keys(r.sunk).at(-1); return `Enemies from here on: ${lookOf(k).says(r.sunk[k])}`; }, on = `<button class="btn go" data-do="riftdown">Floor ${d + 1}</button>`;
      if (!r.rest) return `<strong>Floor ${d} cleared</strong><span>Take the gate, or go straight on</span>${on}`; if (r.won >= RIFT.bosses) return `<strong>The Rift is beaten</strong><span>${holds(r.won, S.riftLevel(r.at))}</span>${home}`;
      return `<strong>The ${nth[r.won - 1]} boss is beaten</strong><span>Go home, or go on. ${gained(r)}</span>${on}${holdsAny(r.won) ? home : button('riftleave', '', 'Leave')}`; },
    again: g => { if (!S.inRift(g)) return false; const p = g.rift.at; S.leaveRift(g); const was = g.rift.p; g.rift.p = p; S.enterRift(g); g.rift.p = was; return true; },
    happened(e) {
      if (e.k === 'nemesis') toast(NEWS[e.how](e), 'tap', 'page', 'nemesis');
      if (e.k === 'floor') toast(e.boss ? `<strong>Boss ${e.won} of ${RIFT.bosses} beaten</strong><br>${e.glass} riftglass. ${holdsAny(e.won) ? 'Your chest got better' : 'No item in the chest yet'}${e.gain ? `<br>From here on: ${lookOf(e.gain).says(lookOf(e.gain).by)}` : ''}` : `<strong>Floor ${e.d} cleared</strong><br>${e.glass} riftglass`, 'tap', 'page', 'rift');
      if (e.k === 'riftend' && (e.r.won || e.r.why !== 'left')) toast(`<strong>${e.r.won >= RIFT.bosses ? 'The Rift is beaten' : 'The Rift run is over'}</strong><br>${many(e.r.won, 'boss', 'bosses')}, ${e.r.glass} riftglass${!holdsAny(e.r.won) || e.r.safe ? '' : e.r.kept ? '. The chest was saved' : '. The chest was lost'}${e.r.tired ? '. Your hero returns to its route' : ''}`, 'tap', 'page', 'rift');
      if (e.k === 'riftchest') opened(e);
      if (e.k === 'bounty') toast(`<strong>Bounty done</strong><br>${esc(e.text)}: ${e.gold} gold${{ item: ' and an item', stone: ' and a gem or rune' }[e.pay] || ''}`, 'tap', 'page', 'jobs');
      if (e.k === 'scare') toast(`Close call in ${ZONES[e.zone].name}, down to ${e.low}% life. Your hero stays away until its next level`);
    },
    // Switches with data-replay.
    flip(k, on) { const g = u.g; if (k === 'again') S.setRift(g, { again: on }); if (k === 'follow') S.setFollow(g, on); if (k === 'careful') S.setCareful(g, on); },
    DO: {
      nemcall: () => { if (S.callOut(u.g)) toast(u.g.run?.nem ? 'It heard you, and is on its way' : 'It heard you, and comes on your next visit'); },
      riftgo: () => { if (!S.enterRift(u.g)) toast('The way down is closed'); }, riftdown: () => S.travel(u.g, u.g.zone), riftpick: k => S.setRift(u.g, { first: k }),
      // In the middle of a floor the chest is at risk, so it asks first.
      riftleave: v => { const g = u.g, r = riftOf(g); if (v !== 'yes' && lossy(r)) return ask('Leave in the middle of a floor?', `<p>${leaving()} After a boss it is safe.</p><div class="btns">${button('riftleave', 'yes', 'Leave anyway')}</div>`); if (v === 'yes') u.close(); const whole = r.rest; S.leaveRift(g); const c = r.chests.at(-1); if (g.manual && whole && c) { asked = true; if (!S.openChest(g, c.id)) { asked = false; toast(chestWait(g, c) || ''); } } },
      riftopen: v => { asked = true; if (!S.openChest(u.g, +v)) asked = false; }, riftstep: v => S.setRift(u.g, { p: S.riftPeril(u.g) + +v }), riftkind: k => S.setRift(u.g, { kind: k }), riftstop: v => S.setRift(u.g, { stop: v }),
      riftavoid: k => { const l = riftOf(u.g).avoid; S.setRift(u.g, { avoid: l.includes(k) ? l.filter(x => x !== k) : [...l, k] }); },
      riftshape: k => { const it = S.shape(u.g, k); if (!it) return; shaped = it; u.reveal(it); }, riftsee: v => { u.close(); u.openItem(+v); },
      jobswap: v => { if (!S.reroll(u.g, +v)) toast('Not enough gold'); }, wantpick: v => wantBox(v), want: v => { const [kind, id] = v.split(','); S.setWant(u.g, { kind, id }); u.close(); }, wantclear: () => S.setWant(u.g, null),
      wantgo: v => { const [z, p] = v.split(',').map(Number); u.farm(z, p); toast(`Your hero farms ${ZONES[z].name} at Peril ${p}. That is the first rule of your route now`, 'tap', 'toroute'); },
      playhard: v => { const g = u.g; if (g.hard && !g.hard.over && g.hero.cls === v) return u.close(); u.swap(hardKey(v)); u.close(); },
    },
  };
}
