// The Family page of the Hero tab: the tree with the gifts at work, every ancestor and their story, the family chest, and the way to retire a hero.
// ui.js makes one of these with what it shares, asks it for its page, and passes buttons on. The rules are in family.js.
import { aFoe, counted } from './words.js';
import { ZONES, SKILLS, HERO_TEXT, MONSTERS, SLOTS, slotOf, HELD, LOST, WEAPON_TEXT, fullName } from './content.js';
import { FAVOR, favorOn, crafts, craftCost, craftLevel, craftNo, craft, quote } from './favor.js';
import { STONES } from './sim.js';
import { FAMILY, giftOf, favorOf, renownPlan, deepest, GIFT_TEXT, KINDS, active, counts, kinSum, setGift, offers, suggestName, retireNo, estate, pickGift, chestOf, chestFull, takeHeirloom, takeRest, mapsFor, cleanName } from './family.js';
const ICON = { arm: 'attack', giant: 'boss', blood: 'life', steady: 'tough', foot: 'move', eye: 'find', purse: 'gold', mind: 'learn', well: 'spirit', belt: 'flasks' };
const KIND = { attack: 'For attack', guard: 'For defense', way: 'For the road' };
const PLACES = [[50, 13], [26, 21], [74, 21], [10, 40], [90, 40]]; // where the branches of the picture end, in percent
const BACK = 30 * 60e3; // how long a retirement can be taken back, while the page stays open
const num = n => Math.round(n).toLocaleString('en'), many = (n, t, ts = t + 's') => `${num(n)} ${n === 1 ? t : ts}`, and = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0] || '', gift = k => GIFT_TEXT[k] || ['', () => ''];

// u: g, real, icon, chip, toast, ask, esc, nicheOf, traits, face, waiting() -> [{ cls, lvl }], inTown(), gate(), room(), text() -> the whole game as text, reveal(it), openItem(id), retire({ name, gift, next, step }), restore(text), backup() -> file name, paint(), close()
export function familyScreens(u) {
  const { icon, chip, esc } = u; let sel = 0, made = null, who = '', plan = null, before = null, clock = 0;
  const button = (d, v, t, go, off) => `<button class="btn ${go ? 'go' : ''}" data-do="${d}" data-v="${v}" ${off ? 'disabled' : ''}>${t}</button>`;
  const kin = () => u.g.family?.folk || [], has = () => FAMILY.on && u.real === u.g && !u.g.puzzle && (kin().length > 0 || chestFull(u.g) || favorOf(u.g) > 0 || u.g.hero.lvl >= FAMILY.show || u.waiting().some(w => w.lvl >= FAMILY.show));
  const day = at => new Date(at).toLocaleDateString([], { dateStyle: 'medium' }), said = (k, n = FAMILY.gifts[k].n) => gift(k)[1](n), left = a => said(a.gift, giftOf(a.gift, a.step)), kindName = k => WEAPON_TEXT[k]?.[0] || HELD[k]?.name || SLOTS[k], kindIcon = k => k in SLOTS || k in HELD ? k : ({ axe: 'axe', thrust: 'pole', great: 'blade', staff: 'staff', wand: 'wand' })[k] || 'at-weapon', hours = h => h >= 1.5 ? `${num(h)} hours` : counted(Math.max(1, Math.round(h * 60)), 'minute');
  // An ancestor's life in a few sentences.
  function tale(a) {
    const d = a.did, out = [`${a.hard ? 'Fell' : 'Retired'} on ${day(a.at)} after ${hours(d.hours || 0)} and ${many(d.kills || 0, 'kill')}${d.hand >= 50 ? `, most of them by your own hand` : ''}.`], went = [ZONES[d.zone] && `went as far as ${ZONES[d.zone].name}`, d.peril > 1 && `opened Peril ${d.peril}`, d.deep && `reached floor ${d.deep} of the rift`, d.boss && `won ${many(d.boss, 'boss fight')}`, d.nemesis && `settled ${many(d.nemesis, 'old grudge')}`, d.renown && `earned Renown ${d.renown}`].filter(Boolean);
    if (went.length) out.push(`${esc(a.name)} ${and(went)}.`); if (SKILLS[d.skill]) out.push(`Trusted ${SKILLS[d.skill].name} above all${d.item ? `, and wore <span class="r${/^[0-3w]$/.test(d.rar) ? d.rar : 1}">${esc(d.item)}</span> to the end` : ''}.`);
    out.push(d.deaths ? `Went down ${many(d.deaths, 'time')}${MONSTERS[d.foe] ? `, most often to ${aFoe(MONSTERS[d.foe].name)}` : ''}.` : 'Never went down once.'); return out.join(' ');
  }
  function tree() {
    const l = active(u.g), sum = kinSum(u.g);
    return `<div class="kintree"><img src="ink/family.webp" alt="" width="1080" height="720">${PLACES.map(([x, y], i) => { const a = l[i]; return a ? `<button class="niche on" style="left:${x}%;top:${y}%" data-do="kinopen" data-v="${esc(a.id)}" aria-label="${esc(a.name)}: ${gift(a.gift)[0]}">${icon(ICON[a.gift])}<small>${esc(a.name)}</small></button>` : `<span class="niche" style="left:${x}%;top:${y}%"></span>`; }).join('')}</div>
    <div class="head"><h3>Gifts at work</h3><span class="soft">${l.length} of ${FAMILY.up}</span></div>${sum.length ? `<ul class="kinsum">${sum.map(([k, n]) => `<li>${icon(ICON[k])}${said(k, n)}</li>`).join('')}</ul><p class="soft small">${u.g.hard ? 'Hardcore heroes only get the gifts of heroes who fell.' : 'They help every hero you play.'}</p>` : `<p class="soft">No ancestor yet. A hero that has reached level ${FAMILY.from} and cleared floor ${FAMILY.floor} of the rift can retire and leave one small gift to all your heroes.</p>`}`;
  }
  function ancestors() {
    const g = u.g, l = kin(), up = active(g).map(a => a.id), full = up.length >= FAMILY.up; if (!l.length) return '';
    return `<h3>Ancestors</h3>${[...l].reverse().map(a => { const on = up.includes(a.id), may = counts(g, a); return `<article class="kinrow ${on ? 'on' : ''}" data-kin="${esc(a.id)}"><span class="niche">${icon(u.face(a.cls))}</span><div><h4>${esc(a.name)}</h4><span class="soft">${HERO_TEXT[a.cls].name}, level ${a.lvl}${a.hard ? ', hardcore' : ''}</span></div>
      ${a.open ? `<div><p><strong>Choose the gift.</strong> Until then ${esc(a.name)} leaves the first that fits.</p><div class="btns">${a.open.map(o => button('kinpick', `${esc(a.id)},${o.k}`, said(o.k), o.k === a.gift)).join('')}</div></div>` : `<div class="kingift"><span class="${on ? 'up' : ''}">${icon(ICON[a.gift])}<span><strong>${gift(a.gift)[0]}</strong><br>${left(a)}${a.step ? `<br><span class="soft small">Made stronger with ${FAMILY.steps[a.step - 1]} Renown</span>` : ''}</span></span>${may ? button('kinset', `${esc(a.id)},${on ? '' : 1}`, on ? 'Leave out' : 'Use', !on && !full, !on && full) : '<span class="soft">Not for hardcore heroes</span>'}</div>`}
      <button class="link" data-do="kinopen" data-v="${esc(a.id)}" aria-expanded="${who === a.id}">${who === a.id ? 'Close the story' : 'Read the story'}</button>${who === a.id ? `<p>${tale(a)}</p>` : ''}</article>`; }).join('')}${full && l.length > up.length ? `<p class="soft small">${FAMILY.up} gifts count at once. Leave one out to use another. Changing is free.</p>` : ''}`;
  }
  const loose = c => [c.gold && `${num(c.gold)} gold`, STONES.some(s => c.stones[s.id]) && many(STONES.reduce((n, s) => n + (c.stones[s.id] || 0), 0), 'gem or rune', 'gems and runes'), c.glass && `${num(c.glass)} riftglass`, c.shards && many(c.shards, 'memory shard'), c.holes && many(c.holes, 'free socket'), c.charts.length && many(c.charts.length, 'zone map')].filter(Boolean);
  function chest() {
    const g = u.g, c = chestOf(g); if (!chestFull(g) || g.hard) return ''; const it = c.items.find(i => i.id === sel) || null, rest = loose(c), wait = c.charts.length - mapsFor(g).length, only = rest.length === 1 && c.charts.length && !mapsFor(g).length, off = u.room();
    return `<h3>Family chest</h3><p class="soft">What your ancestors carried. Nothing in here is ever sold, and nothing can be put in.</p>${off ? '<p class="soft">It stays shut while you are in a room.</p>' : ''}
    ${rest.length ? `<div class="row"><div><strong>${and(rest)}</strong>${wait ? `<br><span class="soft small">${many(wait, 'map')} ${wait === 1 ? 'leads' : 'lead'} further than this hero has been. ${wait === 1 ? 'It waits' : 'They wait'} here.</span>` : ''}</div>${button('kinrest', '', 'Take', true, off || only)}</div>` : ''}
    ${c.items.length ? `<div class="head"><h4>${many(c.items.length, 'item')}</h4>${button('kinall', '', 'Move all to the stash', false, off)}</div><div class="grid">${c.items.map(i => `<div class="cell">${u.nicheOf(i, `data-do="kinitem" data-v="${i.id}"`, i.id === sel)}</div>`).join('')}</div>` : ''}
    ${it ? `<section class="opt"><p class="name r${it.word ? 'w' : it.rar}">${it.hid ? 'Not revealed yet' : esc(it.name)}</p><p class="soft">${slotOf(it)}, item level ${it.il}</p>${it.hid ? '' : u.traits(it)}<div class="btns">${button('kintake', `${it.id},bag`, 'Take it', true, off)}${button('kintake', `${it.id},stash`, 'To the stash', false, off)}</div></section>` : ''}`;
  }
  // Death's Favor: the bank, and what it buys.
  const worn = it => Object.values(u.g.hero.gear).includes(it);
  function favor() {
    const g = u.g, has = favorOf(g); if (!favorOn(g) || (!has && !kin().length)) return ''; const cost = craftCost(g), off = u.room(), full = !off && has >= cost && craftNo(g, crafts(g)[0]);
    return `<h3>Death's Favor <span class="soft">${num(has)}</span></h3><p class="soft">Renown that a retired hero did not put into its gift. All your heroes share it. For ${cost} Favor your level ${g.hero.lvl} hero gets an item of item level ${craftLevel(g)}, rare or better, with an overall roll of at least ${FAVOR.roll}%. ${Math.round(FAVOR.unique * 100)} in 100 come out unique.</p>
    ${off ? '<p class="soft">It rests while you are in a room.</p>' : full ? `<p class="down">${full}.</p>` : ''}${made && (g.bag.includes(made) || worn(made)) ? `<div class="stop">${u.nicheOf(made, `data-do="kinmade" data-v="${made.id}"`)}<div><strong class="r${made.rar}">${esc(made.name)}</strong><br><span class="soft">Just made, overall roll ${made.gr}%. ${worn(made) ? 'Your hero wears it' : 'It is in your bag'}</span></div></div>` : ''}
    <div class="pick">${crafts(g).map(k => { const q = quote(g, k); return `<button data-do="kinmake" data-v="${k}" ${!q || off || craftNo(g, k) ? 'disabled' : ''}>${icon(kindIcon(k))}<span>${kindName(k)}<br><span class="soft small">${q?.why ? q.why[0].toUpperCase() + q.why.slice(1) : `${cost} Favor`}</span></span></button>`; }).join('')}</div>`;
  }
  // Asks before paying, and warns when the hero can't wear the item yet.
  function makeBox(k) {
    const g = u.g, q = quote(g, k); if (!q || craftNo(g, k)) return u.toast(craftNo(g, k) || 'Not possible'); const name = x => `<strong>${esc(fullName(x))}</strong>`, now = q.now && !q.now.why ? q.now : null;
    u.ask(`Make with Death's Favor: ${kindName(k)}`, `<p>The base will be ${name(q)}.</p>${q.why ? `<p class="down"><strong>Your hero can't wear it yet.</strong> It ${q.why}. Your hero is level ${g.hero.lvl}.</p>` : '<p class="up">Your hero can wear it right away.</p>'}
      <ul class="kinlist"><li>Item level ${q.il}, overall roll at least ${FAVOR.roll}%</li><li>Rare, or in ${Math.round(FAVOR.unique * 100)} of 100 cases a unique. A unique can have another base, but never needs a higher level than ${q.level > g.hero.lvl ? q.level : 'your hero has'}</li><li>Costs ${q.cost} of your ${num(favorOf(g))} Favor</li></ul>
      ${now ? `<p>Or take the base ${name(now)}. It is weaker, but your hero can wear it right away. Item level, rolls and price are the same.</p>` : ''}
      <div class="btns">${button('kinmake1', k, q.why ? 'Make it for later' : 'Make it', !now)}${now ? button('kinmake1', `${k},now`, 'Make one to wear now', true) : ''}${button('close', '', 'Not now')}</div>`);
  }
  const undoable = () => before && !u.room() && Date.now() - before.at < BACK;
  function leave() {
    const g = u.g, no = retireNo(g), name = HERO_TEXT[g.hero.cls].name, deep = deepest(g), high = g.hero.lvl >= FAMILY.from && deep >= FAMILY.floor;
    const step = (t, now, need) => `<li class="${now >= need ? 'met' : ''}"><span>${t}</span><b>${now >= need ? 'Done' : `${num(now)} of ${num(need)}`}</b><div class="bar"><i style="--w:${Math.min(1, now / need)}"></i></div></li>`;
    return `${undoable() ? `<section class="opt"><h3>Changed your mind?</h3><p>You can still take back that ${esc(before.name)} retired, for ${counted(Math.max(1, Math.ceil((BACK - Date.now() + before.at) / 60e3)), 'more minute')} and while this page stays open. Everything since then is undone as well.</p><div class="btns">${button('kinback', '', `Bring ${esc(before.name)} back`)}</div></section>` : ''}
    ${g.hard ? '' : `<h3>Retire this hero</h3><p class="soft">${high ? `Your ${name} is ready. A hero that retires is gone for good, but leaves a gift to all your heroes, and everything it owned stays with you. There is no hurry: the longer it plays on, the more Renown it earns, and Renown makes the gift stronger or becomes Death's Favor, which buys gear for your next heroes. It has Renown ${num(g.renown?.rank || 0)} now.` : `Your ${name} can retire after both of these. Rift floors cleared together with other players don't count.`}</p><ul class="kinsteps">${step(`Reach level ${FAMILY.from}`, g.hero.lvl, FAMILY.from)}${step(`Clear floor ${FAMILY.floor} of the rift`, deep, FAMILY.floor)}</ul>${high ? `${no && no.includes('town') ? u.gate() : no ? `<p class="soft">${no}.</p>` : ''}<div class="btns">${button('kinask', '', 'Retire…', false, no)}</div>` : ''}`}`;
  }
  // What happens to the rules, for the class that carries on.
  function rulesSay(k) {
    const own = HERO_TEXT[u.g.hero.cls].name, name = HERO_TEXT[k].name, waits = u.waiting().some(w => w.cls === k), kept = `<li>All rules and settings of your ${own} are kept for your next new ${own}.</li>`;
    if (k === u.g.hero.cls) return '<li>All rules, rulesets, builds, gear sets and automatic settings pass on and stay in use. Rules for talents your new hero has not learned wait until it learns them.</li>';
    return kept + (waits ? `<li>Your ${name} keeps its own settings. Loot, equip and gear set rules of your ${own} are added as rulesets to switch to, five on a page at most.</li>` : u.kept(k) ? `<li>Your new ${name} takes over the rules and settings of ${esc(u.kept(k).name)}.</li>` : `<li>Loot, equip, gear set, route and bag rules and all automatic settings also pass on to your new ${name}. It fights by the starting rules of its own class.</li>`);
  }
  // Rules that wait for a new hero of their class.
  function waitingRules() { const l = Object.keys(HERO_TEXT).filter(k => u.kept(k)); return l.length ? `<h3>Rules kept for later</h3><p class="soft">${l.map(k => `A new ${HERO_TEXT[k].name} starts with all rules and settings of ${esc(u.kept(k).name)}.`).join(' ')}</p>` : ''; }
  // ---------- the farewell ----------
  function dialog() {
    const g = u.g, p = plan, e = estate(g), cls = g.hero.cls, own = HERO_TEXT[cls].name, wait = u.waiting(), rest = loose({ ...e, stones: e.stones });
    const can = Object.keys(HERO_TEXT).map(k => { const w = wait.find(x => x.cls === k); return [k, `${HERO_TEXT[k].name}, ${w ? `level ${w.lvl}` : 'new'}`]; });
    u.ask(`Retire your ${own}?`, `<p>After level ${g.hero.lvl}, this hero hangs up its weapons and becomes an ancestor. <strong>This is final.</strong></p>
      <h3>Name for the tree</h3><label class="hide" for="kinname">Name</label><input id="kinname" class="field" maxlength="18" value="${esc(p.name)}">
      <h3>The gift</h3><p class="soft">Chosen by how this hero fought.</p><div class="kinoffers">${p.can.map((o, i) => `<button data-do="kingift" data-v="${o.k}" aria-pressed="${p.gift === o.k}"><span class="niche">${icon(ICON[o.k])}</span><span><small>${KIND[KINDS[i]]}</small><strong>${gift(o.k)[0]}</strong><span>${said(o.k, giftOf(o.k, renownPlan(g, o.k, p.step).step))}</span><span class="soft small">${o.why}</span></span></button>`).join('')}</div>
      <h3>Renown for the gift</h3>${FAMILY.gifts[p.gift].fixed ? '<p class="soft">Renown can\'t make this gift stronger.</p>' : `<div class="chips">${[0, ...FAMILY.steps].map((n, i) => `<button data-do="kinstep" data-v="${i}" aria-pressed="${renownPlan(g, p.gift, p.step).step === i}" ${n > (g.renown?.rank || 0) ? 'disabled' : ''}>${n ? `${n} for ${Math.round(100 * FAMILY.step * i)}% more` : 'None'}</button>`).join('')}</div>`}<p role="status">${(r => `Your hero has Renown ${num(g.renown?.rank || 0)}. ${r.paid ? `${r.paid} go into the gift: ${said(p.gift, giftOf(p.gift, r.step))} instead of ${said(p.gift)}. ` : ''}${r.favor ? `${r.paid ? 'The other ' : ''}${num(r.favor)} become${r.favor === 1 ? 's' : ''} Death's Favor, which buys rare gear for the heroes that follow.` : r.paid ? 'Nothing is left for Death\'s Favor.' : ''}`)(renownPlan(g, p.gift, p.step))}</p>
      <h3>Who carries on</h3><div class="chips">${can.map(([k, t]) => chip('kinnext', k, p.next === k, t)).join('')}</div>
      <h3>What stays with you</h3><ul class="kinlist"><li>${many(e.worn.length, 'worn item')}, the mercenaries' too, ${e.worn.length === 1 ? 'goes' : 'go'} to the stash. What has no room there waits in the family chest.</li>${e.bag.length || rest.length ? `<li>The family chest keeps ${and([e.bag.length && `${many(e.bag.length, 'item')} from the bag`, ...rest].filter(Boolean))}.</li>` : ''}${e.lost.length ? `<li>Maud still holds ${many(e.lost.length, 'find')} for the next hero. She has room for ${LOST.most}, and lets the weakest go first.</li>` : ''}<li>Mastery of enemies, learned dodging, the relic codex, the compendium and the village stay as they are.</li>${rulesSay(p.next)}</ul>
      <h3>What is gone</h3><ul class="kinlist"><li>Level, attributes, talents${g.renown?.rank ? ', the bonuses of Renown' : ''} and trials</li><li>Zones, perils and quests</li><li>The mercenary and running bounties</li></ul>
      <p class="${p.file ? 'up' : 'soft'}" role="status">${p.file ? `Backup made: ${esc(p.file)}. Look for it in your downloads.` : 'A backup is the only way back once you close the page.'}</p>
      <label class="kinsure"><input type="checkbox" id="kinsure" ${p.sure ? 'checked' : ''}><span>I understand that my level ${g.hero.lvl} ${own} can't be played again</span></label>
      <div class="btns">${button('close', '', 'Keep playing', true)}${button('kinfile', '', p.file ? 'Save the backup again' : 'Save a backup first')}<button class="btn danger1" data-do="kingo" id="kingo" ${p.sure ? '' : 'disabled'}>Retire for good</button></div>`);
    document.getElementById('kinsure').addEventListener('change', x => { plan.sure = x.target.checked; document.getElementById('kingo').disabled = !plan.sure; });
    document.getElementById('kinname').addEventListener('input', x => { plan.name = x.target.value; });
  }
  // The same window again after a choice, at the same height.
  const again = () => { const el = document.querySelector('#box .in'), y = el?.scrollTop || 0, f = document.activeElement?.dataset, key = f?.do && `[data-do="${f.do}"][data-v="${f.v}"]`; dialog(); const now = document.querySelector('#box .in'); if (now) now.scrollTop = y; if (key) document.querySelector(`#box ${key}`)?.focus({ preventScroll: true }); };
  return {
    page: () => `${tree()}${favor()}${ancestors()}${chest()}${waitingRules()}${leave()}`, open: has, get todo() { return FAMILY.on ? kin().filter(a => a.open).length : 0; },
    get key() { if (!FAMILY.on || !u.g.family && !u.g.town) return ''; const c = chestOf(u.g); return JSON.stringify([kin().map(a => [a.id, a.gift]), favorOf(u.g), made?.id, u.g.bag.length >= 0 && craftNo(u.g, 'helm'), u.g.family?.up, c.items.length, c.gold, c.charts.length, sel, who, !!undoable(), u.room(), retireNo(u.g), u.g.hero.lvl, deepest(u.g)]); },
    // Called often: in a room items can change hands, so a retirement can't be taken back after that.
    tick() { if (before && (u.room() || Date.now() - before.at >= BACK)) before = null; }, forget() { before = null; },
    DO: {
      kinopen: v => { who = who === v ? '' : v; setTimeout(() => { if (who) document.querySelector(`[data-kin="${CSS.escape(who)}"]`)?.scrollIntoView({ block: 'nearest' }); }); },
      kinset: v => { const i = v.lastIndexOf(','); setGift(u.g, v.slice(0, i), !!v.slice(i + 1)); }, kinpick: v => { const i = v.lastIndexOf(','); pickGift(u.g, v.slice(0, i), v.slice(i + 1)); },
      kinitem: v => { sel = sel === +v ? 0 : +v; }, kintake: v => { const [id, to] = v.split(','), it = takeHeirloom(u.g, +id, to); if (it) { sel = 0; u.toast(to === 'stash' ? 'Moved to the stash' : 'It is in your bag'); } else u.toast(to === 'stash' ? 'Your stash is full' : 'Your bag is full'); },
      kinall: () => { let n = 0; for (const i of [...chestOf(u.g).items]) { if (!takeHeirloom(u.g, i.id, 'stash')) break; n++; } sel = 0; const left = chestOf(u.g).items.length; u.toast(`${many(n, 'item')} moved${left ? `. Your stash is full, so ${left} stay${left === 1 ? 's' : ''} here` : ''}`); },
      kinrest: () => { if (takeRest(u.g)) u.toast('Taken from the family chest'); },
      kinask: () => { if (retireNo(u.g)) return; const can = offers(u.g); plan = { name: suggestName(u.g), can, gift: can[0].k, step: 0, next: u.g.hero.cls, sure: false, file: '', id: u.g.seed }; dialog(); },
      kingift: v => { plan.gift = v; again(); }, kinstep: v => { plan.step = +v; again(); },
      kinmake: k => makeBox(k), kinmade: v => u.openItem(+v), kinmake1: v => { const [k, now] = v.split(','), no = craftNo(u.g, k); if (no) return u.toast(no); const it = craft(u.g, k, !!now); if (!it) return; made = it; u.close(); u.reveal(it); }, kinnext: v => { plan.next = v; again(); }, kinfile: () => { plan.file = u.backup(); again(); },
      kingo: () => {
        const p = plan; if (!p?.sure || p.id !== u.g.seed) return; const no = retireNo(u.g); if (no) return u.toast(no); if (Date.now() - clock < 1000) return; clock = Date.now(); plan = null; const text = u.text(), name = cleanName(p.name) || suggestName(u.g), done = u.retire({ name, gift: p.gift, step: p.step, next: p.next });
        if (!done) return u.toast('That did not work. Your hero stays'); before = { text, at: Date.now(), name: done.a.name }; who = done.a.id; sel = 0;
        u.ask(`${esc(done.a.name)} joins the family`, `<p>${tale(done.a)}</p><p class="up">${left(done.a)}, for every hero you play.</p>${done.favor ? `<p class="up">${num(done.favor)} Death's Favor, to make gear with on the Family page.</p>` : ''}<p class="soft">${many(done.stowed, 'item')} went to the stash${done.kept ? ` and ${num(done.kept)} wait${done.kept === 1 ? 's' : ''} in the family chest` : ''}.</p><p class="soft">${done.way ? done.way.whole ? 'Your new hero has the rules and settings kept for its class' : 'Your rules and settings passed on, as far as they fit the new class' : 'Your other hero keeps its own rules'}${p.next === done.a.cls ? '' : `. Everything ${esc(done.a.name)} had set up is kept for your next new ${HERO_TEXT[done.a.cls].name}`}.</p><div class="btns">${button('tokin', '', 'See the family tree', true)}${button('close', '', `Play your ${HERO_TEXT[p.next].name}`)}</div>`);
      },
      kinback: () => { if (undoable()) u.ask(`Bring ${esc(before.name)} back?`, `<p>The game goes back to the moment before ${esc(before.name)} retired. What your heroes did in the ${counted(Math.max(1, Math.round((Date.now() - before.at) / 60e3)), 'minute')} since then is lost.</p><div class="btns">${button('kinback1', '', `Bring ${esc(before.name)} back`)}${button('close', '', 'Leave it as it is', true)}</div>`); },
      kinback1: () => { if (!undoable()) return u.toast('It is too late for that'); const b = before; before = null; u.restore(b.text); u.toast(`${esc(b.name)} is back`); },
    },
  };
}
