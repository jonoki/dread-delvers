// The screens of the replay features: the Rift and Bounties pages of the Route tab, and what hardcore adds to choosing a hero.
// ui.js makes one of these with what it shares, asks it for its pages, and passes events and buttons on.
import { aFoe, counted, withA } from './words.js';
import { about } from './about.js';
import * as S from './sim.js'; import { ZONES, HERO, UNIQUES, MONSTERS, MERC_TEXT, HERO_TEXT, SLOTS, WEAPON_TEXT, MODS } from './content.js';
import { REPLAY, RIFT, RIFT_TEXT, BOUNTY, HARD, NEMESIS } from './replay.js'; import { floorPlan, riftOf, riftBoss } from './rift.js'; import { DEPTHS, lookOf } from './depths.js';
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
  const waits = g => S.sealed(g) && g.tick - (g.run.held1 ?? -1e9) < 60; // a rule wants to go to town
  const sunkOf = p => Object.entries(p?.sunk || {}).map(([k, n]) => [lookOf(k), n]), activeOf = g => { const p = g.run?.rift; return !p || g.puzzle ? [] : [...(p.omen ? [['omen', 'mod-' + p.omen, 0, RIFT_TEXT.omens[p.omen] || first(MODS[p.omen].name)]] : []), ...Object.entries(p.sunk || {}).map(([k, n]) => [k, lookOf(k).icon, n, first(lookOf(k).says(n))])]; };
  const ends = r => ({ fall: r.by ? `Defeated by ${esc(r.by)}` : 'Defeated', stuck: 'Could not finish a floor', left: 'Came back up' })[r.why];
  function rift() {
    const g = u.g, r = riftOf(g), on = S.inRift(g), guest = !!g.guest, d = on ? r.depth : S.startFloor(g), plan = on ? floorPlan(r.seed, d) : null, lvl = S.shapeLevel(g), full = g.bag.length >= S.bagSize(g);
    if (!S.riftOpen(g) && !guest) return `<p class="soft">${RIFT_TEXT.shut || 'Under the great sluice something has opened. It has no bottom.'}</p>${row('Closed for now', `Beat ${riftBoss()} once to open the way down.`, '')}`;
    return `<p class="soft">Your hero goes down floor by floor until it falls. Every floor is a level harder, and every ${RIFT.boss}th has a boss.${DEPTHS.on ? ' Each boss beaten makes all enemies below it stronger in one more way.' : ''}</p>
    ${on ? `<div class="stop here riftnow">${art(plan.boss ? 'boss' : 'portal')}<div><strong>Floor ${d}</strong> ${tag(plan.lvl)}<br><span class="soft">${plan.boss ? 'A boss waits here' : plan.mons.map(k => MONSTERS[k].name).join(', ')}</span></div>${guest ? '' : button('riftleave', '', 'Go back up')}</div>${plan.omen ? `<p class="riftomen">${icon('mod-' + plan.omen)}${RIFT_TEXT.omens[plan.omen] || first(MODS[plan.omen].name)}</p>` : ''}${plan.sunk ? `<h3>What the bosses left behind</h3><ul class="facts riftsunk">${sunkOf(plan).map(([s, n]) => `<li>${icon(s.icon)}<span>${first(s.says(n))}</span></li>`).join('')}</ul>` : ''}<p class="soft">This descent: ${many(r.now?.floors || 0, 'floor')} cleared, ${r.now?.glass || 0} riftglass.</p>`
      : guest ? '<p class="soft">The host decides when the group goes down. You are paid for every floor you clear together.</p>' : `<div class="btns">${button('riftgo', '', `Go down from floor ${d}`, true)}</div>${g.hard ? '<p class="soft">A defeat down there is final, as everywhere.</p>' : ''}`}
    <h3>Deepest floor</h3><div class="nums">${[['rules', 'by your rules'], ['hand', 'by hand'], ['group', 'in a group']].map(([k, t]) => `<div><b>${r.best[k]?.d || '–'}</b>${t}</div>`).join('')}</div>
    ${guest ? '' : `<h3>Where to start</h3><div class="chips">${chip('riftstart', 'auto', r.start === 'auto', 'Last floor completed')}${chip('riftstart', r.start === 'auto' ? d : r.start, r.start !== 'auto', 'A floor I choose')}</div>${r.start === 'auto' ? `<p class="soft">${S.lastDone(g) ? `Starts on the last floor your hero completed, now floor ${S.startFloor(g)}.` : 'Starts on floor 1 until your hero has completed a floor.'}</p>` : `<div class="mini"><span>Start on floor</span>${button('riftstep', -5, '−5')}${button('riftstep', -1, '−')}<b>${S.startFloor(g)}</b>${button('riftstep', 1, '+')}${button('riftstep', 5, '+5')}</div><p class="soft small">${r.deep ? `Up to floor ${r.deep}, the deepest you have completed.` : 'Only floor 1 until your hero has completed a floor.'}</p>`}
    ${flip('riftagain', 'Go down again after a defeat', 'While the rules fight. Otherwise your hero returns to its route', r.again, 'again')}`}
    <h3>Riftglass <span class="soft">${r.glass}</span></h3><p class="soft">Shape a rare item of the kind you choose, level ${lvl}. ${Math.round(RIFT.shape.unique * 100)} in 100 come out unique. The level follows your deepest floor${u.g.hero.lvl >= HERO.maxLevel ? ' or your gambling level, whichever is higher' : `, up to ${RIFT.shape.above} above your own`}.</p>
    ${shaped && g.bag.includes(shaped) ? `<div class="stop">${nicheOf(shaped, `data-do="riftsee" data-v="${shaped.id}"`)}<div><strong class="r${shaped.rar}">${esc(shaped.name)}</strong><br><span class="soft">Just shaped. It is in your bag</span></div></div>` : ''}${full ? '<p class="down">Your bag is full.</p>' : ''}
    <div class="pick">${S.shapes(g).map(k => { const c = S.shapeCost(g, k); return `<button data-do="riftshape" data-v="${k}" ${full || r.glass < c ? 'disabled' : ''}>${icon(slotIcon(k))}<span>${kindName(k)}<br><span class="soft small">${c} riftglass</span></span></button>`; }).join('')}</div>
    ${r.runs.length ? `<h3>Last descents</h3>${[...r.runs].reverse().map(x => row(x.from === x.to ? `Floor ${x.to}` : `Floor ${x.from} to ${x.to}`, `${ends(x)}, after ${clock(x.secs)}`, `<span class="soft">+${x.glass}</span>`)).join('')}` : ''}`;
  }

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
    get key() { const g = u.g; return JSON.stringify([g.rift, g.bounty, g.hard, REPLAY.nemesis && [g.nemesis, S.hunter(g)?.id, !!g.run?.nem, g.runs, !!g.mates], g.bag.length >= S.bagSize(g), shaped?.id]); },
    has: id => id === 'rift' ? REPLAY.rifts : id === 'jobs' ? REPLAY.bounties : id === 'nemesis' ? REPLAY.nemesis : true, nemesisSince, page: id => LEGS[id]?.() ?? null, hardHeroes, careful, dead, gone, placeOf,
    // For the line under the name of the place.
    hunted: g => { const m = S.hunter(g); return m ? `<span class="far hunt"><span class="down">Nemesis here</span></span>` : null; },
    floor: g => waits(g) ? '<span class="tolater">To town once this floor is clear</span>' : '',
    // The box beside the hero's life: what all enemies of this floor have, the shared modifier of the floor first. Its words are a tooltip, for a mouse and for a tap.
    sunk: g => activeOf(g).map(([k, i, n, text]) => `<button data-do="sunk" data-v="${k}" data-tip="sunk:${k}" class="${k === 'omen' ? 'omen2' : ''}" aria-label="${text}">${icon(i)}${n ? `<b>${n}</b>` : ''}</button>`).join(''),
    sunkTip: k => { const x = activeOf(u.g).find(a => a[0] === k), s = DEPTHS.set[k]; return x ? `<header>${icon(x[1])}<strong>${k === 'omen' ? 'This floor' : 'All enemies'}</strong></header><p>${x[3]}</p>${k === 'omen' ? '' : `<p class="soft">${!s ? 'Grows with every boss floor.' : s.most ? `From the bosses you passed. At most ${s.most}%.` : 'From the bosses you passed. It has no limit.'}</p>`}` : ''; },
    title: g => g.run?.rift ? placeOf(g.run) : S.inRift(g) ? RIFT_TEXT.floor(g.rift.depth) : null,
    // Playing by hand, once the floor is clear.
    onward: g => g.run?.rift ? `<strong>Floor ${g.run.rift.d} cleared</strong><span>Take the gate, or go straight down</span><button class="btn go" data-do="riftdown">Floor ${g.run.rift.d + 1}</button>` : null,
    again: g => { if (!S.inRift(g)) return false; const d = g.rift.depth; S.leaveRift(g); const was = g.rift.start; g.rift.start = 'auto'; g.rift.start = Math.min(d, S.startFloor(g)); S.enterRift(g); g.rift.start = was; return true; },
    happened(e) {
      if (e.k === 'nemesis') toast(NEWS[e.how](e), 'tap', 'page', 'nemesis');
      if (e.k === 'floor') { toast(`<strong>Floor ${e.d} cleared</strong><br>${e.glass} riftglass${e.record && (e.how !== 'group' || e.d > 1) ? `. Your deepest ${{ rules: 'by your rules', hand: 'by hand', group: 'in a group' }[e.how]}` : ''}`, 'tap', 'page', 'rift'); if (e.gain) toast(`<strong>Enemies below grow stronger</strong><br>${first(Object.entries(e.gain).map(([k, n]) => lookOf(k).says(n)).join(', '))}`, 'tap', 'page', 'rift'); if (e.first) toast('First win over this boss floor. Odo Pell will add a socket for free'); }
      if (e.k === 'riftend' && e.r.why !== 'left') toast(`<strong>The descent ended on floor ${e.r.to}</strong><br>${many(e.r.floors, 'floor')}, ${e.r.glass} riftglass`, 'tap', 'page', 'rift');
      if (e.k === 'bounty') toast(`<strong>Bounty done</strong><br>${esc(e.text)}: ${e.gold} gold${{ item: ' and an item', stone: ' and a gem or rune' }[e.pay] || ''}`, 'tap', 'page', 'jobs');
      if (e.k === 'scare') toast(`Close call in ${ZONES[e.zone].name}, down to ${e.low}% life. Your hero stays away until its next level`);
    },
    // Switches with data-replay.
    flip(k, on) { const g = u.g; if (k === 'again') S.setRift(g, { again: on }); if (k === 'follow') S.setFollow(g, on); if (k === 'careful') S.setCareful(g, on); },
    DO: {
      nemcall: () => { if (S.callOut(u.g)) toast(u.g.run?.nem ? 'It heard you, and is on its way' : 'It heard you, and comes on your next visit'); },
      riftgo: () => { if (!S.enterRift(u.g)) toast('The way down is closed'); }, riftleave: () => S.leaveRift(u.g), riftdown: () => S.travel(u.g, u.g.zone), riftstart: v => S.setRift(u.g, { start: v }), riftstep: v => S.setRift(u.g, { start: Math.max(1, S.startFloor(u.g) + +v) }),
      riftshape: k => { const it = S.shape(u.g, k); if (!it) return; shaped = it; u.reveal(it); }, riftsee: v => u.openItem(+v),
      jobswap: v => { if (!S.reroll(u.g, +v)) toast('Not enough gold'); }, wantpick: v => wantBox(v), want: v => { const [kind, id] = v.split(','); S.setWant(u.g, { kind, id }); u.close(); }, wantclear: () => S.setWant(u.g, null),
      wantgo: v => { const [z, p] = v.split(',').map(Number); u.farm(z, p); toast(`Your hero farms ${ZONES[z].name} at Peril ${p}. That is the first rule of your route now`, 'tap', 'toroute'); },
      playhard: v => { const g = u.g; if (g.hard && !g.hard.over && g.hero.cls === v) return u.close(); u.swap(hardKey(v)); u.close(); },
    },
  };
}
