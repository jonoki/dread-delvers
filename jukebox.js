// The music player: listen to every piece, and choose what plays while the hero fights.
//   place  each place has its own pieces and goes on to the next of them at every visit and after every play
//   mix    the pieces switched on, one after the other in a random order
//   one    one piece everywhere
import { SONGS } from './songs.js'; import { HUSH_FIRST } from './act3-music.js';
// The first set, which had no names while nobody could see them. [name, what it is like, its place]
const FIRST = {
  heath: ['Ashen Mile', 'A steady night drive', 'heath'], wood: ['Under the Boughs', 'Stalking, a little crooked', 'wood'], crypt: ['Drowned Lamps', 'Slow and under water', 'crypt'], tower: ['Floodgate', 'Boss music, fast and dark', 'tower'], town: ['Hearthside', 'Soft and warm', 'town'],
  harbour: ['Slack Water', 'A slow swell', 'harbour'], bone: ['Dry Rattle', 'Dry and ticking', 'bone'], cloister: ['Vespers in Ash', 'A hot march', 'cloister'], foundry: ['Hammerfall', 'Boss music with hammer strokes', 'foundry'], ...HUSH_FIRST,
};
export const LIST = { ...Object.fromEntries(Object.entries(SONGS).map(([id, s]) => [id, { name: s.name, mood: s.mood, at: s.at }])), ...Object.fromEntries(Object.entries(FIRST).map(([id, [name, mood, at]]) => [id, { name, mood, at: [at] }])) };
const IDS = Object.keys(LIST), has = id => typeof id === 'string' && Object.hasOwn(LIST, id);
export const SPOTS = ['heath', 'wood', 'crypt', 'tower', 'harbour', 'bone', 'cloister', 'foundry', 'stair', 'tarn', 'court', 'throne', 'town', 'rift'];
export const piecesOf = spot => IDS.filter(id => LIST[id].at.includes(spot));
// The player's choice, made safe: it may come from an old browser or a backup file. by: a piece for one place, off: left out of the mix.
export function clean(c) {
  const o = c && typeof c === 'object' ? c : {}, by = {}; for (const s of SPOTS) if (has(o.by?.[s])) by[s] = o.by[s];
  const off = Array.isArray(o.off) ? IDS.filter(id => o.off.includes(id)) : []; return { how: ['place', 'mix', 'one'].includes(o.how) ? o.how : 'place', one: has(o.one) ? o.one : 'delvers', by, off: off.length < IDS.length ? off : [] };
}
// Decides which piece plays. No sound and no page in here, so it can be tested.
export function chooser(set, rnd = Math.random) {
  let spot = null, now = null, how = null; const turn = {}; let bag = [];
  const draw = () => { const on = IDS.filter(id => !set().off.includes(id)); bag = bag.filter(id => on.includes(id)); if (!bag.length) { bag = [...on]; for (let i = bag.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [bag[i], bag[j]] = [bag[j], bag[i]]; } if (bag.length > 1 && bag[0] === now) bag.push(bag.shift()); } return bag.shift(); };
  const local = (s, step) => { const own = set().by[s]; if (own) return own; const l = piecesOf(s); if (!l.length) return null; turn[s] = ((turn[s] ?? -1) + step) % l.length; return l[turn[s]]; };
  return {
    // The piece for this moment. It changes only when the place or the choice does.
    pick(s) {
      const c = set(); if (c.how === 'one') now = c.one; else if (c.how === 'mix') { if (how !== 'mix' || c.off.includes(now)) now = draw(); } else if (s !== spot || how !== 'place') now = local(s, 1); else if (c.by[s] && now !== c.by[s]) now = c.by[s]; else if (!c.by[s] && !piecesOf(s).includes(now)) now = local(s, 1);
      spot = s; how = c.how; return now;
    },
    // The next piece once one has been played to its end, or when the player skips it.
    next() { const c = set(); if (c.how === 'mix') now = draw(); else if (c.how === 'place' && spot) now = local(spot, 1); return now; },
  };
}
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
// ui: { box, ask, again, chip, esc, icon, loud, volumes, Sound, spotName } from the page. loud.songs holds the choice.
export function jukebox(ui) {
  const { Sound, loud } = ui, set = () => loud.songs, who = chooser(set); loud.songs = clean(loud.songs); let trial = null, fight = 0, timer = 0;
  const open = () => ui.box.open && ui.box.dataset.kind === 'music'; let last = ['heath', 0];
  Sound.onEnd(id => trial ? id : who.next());
  const go = () => { if (trial) Sound.music(trial, fight); else Sound.music(who.pick(last[0]), last[1]); }, save = () => { ui.volumes(); go(); };
  const facts = () => { const p = Sound.playing(), id = p?.id; return { p, id, t: id ? LIST[id] : null }; };
  function page() {
    const c = set(), { p, id, t } = facts(), quiet = loud.mute || !loud.music, HOW = { place: ['Fits the place', 'Every zone, the town and each boss have their own tracks, and they take turns.'], mix: ['Shuffle', 'All tracks you leave switched on, in random order, wherever you are.'], one: ['One track', `${LIST[c.one].name} plays everywhere.`] };
    const row = k => { const x = LIST[k], on = id === k; return `<li class="${on ? 'on' : ''}"><button class="song" data-do="mtry" data-v="${k}" aria-pressed="${trial === k}"><span class="spin" aria-hidden="true">${on ? '<i></i><i></i><i></i>' : ui.icon('note')}</span><span><strong>${x.name}</strong><span class="soft">${x.mood}</span></span></button>${c.how === 'mix' ? `<input class="sw" type="checkbox" data-song="${k}" aria-label="${x.name} in the shuffle" ${c.off.includes(k) ? '' : 'checked'}>` : c.how === 'one' ? `<button class="btn" data-do="mone" data-v="${k}" ${c.one === k ? 'disabled' : ''}>${c.one === k ? 'Chosen' : 'Choose'}</button>` : ''}</li>`; };
    return `<div class="deckm"><p class="soft small" id="mwhat">${trial ? 'Listening to' : 'Now playing'}</p><p class="name" id="mname">${t ? t.name : 'Nothing yet'}</p><div class="bar" id="mbar"><i></i></div><p class="soft small" id="mtime">${p ? `${clock(p.at)} of ${clock(p.of)}` : ''}</p>
      <div class="btns">${trial ? `<button class="btn go" data-do="mstop">Back to the game's music</button>` : c.how === 'one' ? '' : '<button class="btn" data-do="mnext">Next track</button>'}</div>
      ${trial ? `<div class="chips" role="group" aria-label="How it sounds">${ui.chip('mheat', 0, !fight, 'While walking')}${ui.chip('mheat', 1, !!fight, 'In a big fight')}</div>` : ''}
      ${loud.mute ? '<p>Sound is muted. <button class="link" data-do="mloud">Turn it on</button></p>' : ''}<label class="vol ${quiet ? 'dim' : ''}"><span>Music</span><input type="range" min="0" max="100" step="5" value="${Math.round(loud.music * 100)}" data-vol="music"><b>${Math.round(loud.music * 100)}%</b></label></div>
    <h3>What plays in the game</h3><div class="chips">${Object.entries(HOW).map(([k, [n]]) => ui.chip('mhow', k, c.how === k, n)).join('')}</div><p class="soft">${HOW[c.how][1]}</p>
    ${c.how === 'place' ? `<details class="mby" ${Object.keys(c.by).length || byOpen ? 'open' : ''}><summary>Choose a track for each place</summary>${SPOTS.map(s => `<label class="lvnum"><span>${ui.esc(ui.spotName(s))}</span><select data-song-at="${s}"><option value="">Its own tracks</option>${IDS.map(k => `<option value="${k}" ${c.by[s] === k ? 'selected' : ''}>${LIST[k].name}</option>`).join('')}</select></label>`).join('')}</details>` : ''}
    <h3>Listen</h3><p class="soft">Tap a track to hear it. Closing this window brings back the game's music.</p><ul class="songs">${IDS.map(row).join('')}</ul>`;
  }
  let byOpen = false, shown = '';
  const draw = () => { const p = Sound.playing(); shown = p?.id; ui.ask('Music', page()); ui.box.dataset.kind = 'music'; tick(); }, again = () => { byOpen = !!ui.box.querySelector('.mby')?.open; const f = document.activeElement, d = f?.dataset, key = d && Object.keys(d).map(k => `[data-${k.replace(/[A-Z]/g, x => '-' + x.toLowerCase())}="${d[k]}"]`).join(''); ui.again(draw); if (key) ui.box.querySelector(key)?.focus(); };
  function tick() {
    clearTimeout(timer); if (!open()) { if (trial) { trial = null; go(); } return; } const p = Sound.playing(); if (p) { if (p.id !== shown) return again(); ui.box.querySelector('#mbar').style.setProperty('--w', p.at / p.of); ui.box.querySelector('#mtime').textContent = `${clock(p.at)} of ${clock(p.of)}`; }
    // While the game stands still nobody else keeps the drums in step with what is asked here.
    go(); timer = setTimeout(tick, 400);
  }
  return {
    // Called by the page a few times a second with where the hero is and how hard the fight is.
    play(spot, heat) { last = [spot, heat]; if (trial && !open()) trial = null; go(); },
    load(c) { loud.songs = clean(c); trial = null; },
    pick(e) {
      const d = e.dataset, c = set(); if (d.songAt) { if (e.value) c.by[d.songAt] = e.value; else delete c.by[d.songAt]; }
      else if (d.song) { const off = c.off.filter(x => x !== d.song); if (!e.checked) off.push(d.song); if (off.length < IDS.length) c.off = off; } else return false;
      trial = null; save(); again(); return true;
    },
    DO: {
      music: () => { trial = null; fight = 0; byOpen = false; draw(); },
      mtry: k => { if (!has(k)) return; trial = k; Sound.music(k, fight, true); again(); }, mstop: () => { trial = null; go(); again(); }, mheat: v => { fight = +v; go(); again(); },
      mnext: () => { trial = null; Sound.music(who.next(), last[1], true); again(); }, mhow: k => { trial = null; set().how = k; save(); again(); }, mone: k => { if (has(k)) { trial = null; set().one = k; save(); again(); } }, mloud: () => { loud.mute = false; ui.volumes(); again(); },
    },
  };
}
