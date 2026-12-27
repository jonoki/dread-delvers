// Game controllers, through the browser's own gamepad support. This file only reads the controller and answers questions.
// The interface acts on them with the same actions as the keyboard, so a skill, dodge or flask has one path whatever starts it.
//   const pad = createPad();  every frame: const p = pad.read(performance.now()); if (p?.used) ...
export const BUTTONS = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'Left stick', 'Right stick', 'Up', 'Down', 'Left', 'Right', 'Home'];
export const SONY = ['Cross', 'Circle', 'Square', 'Triangle', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3', 'Up', 'Down', 'Left', 'Right', 'PS'];
// Button number for every action. l and r are the two mouse buttons' skills, s1 to s9 the skill places, still stands in place.
export const PAD = { l: 7, r: 5, s1: 0, s2: 2, s3: 3, s4: 4, s5: 11, dodge: 1, still: 6, life: 14, spirit: 15, portal: 12, aid: 13, mode: 10, map: 8, menu: 9 };
const DEAD = .25, PULL = .4, FIRST = 380, NEXT = 130; // stick rest zone, trigger travel, and the repeat times in menus

// A direction on the screen as one on the ground, which is seen at an angle. Length one.
export function ground(x, y) { const vx = x / 2 + y, vy = y - x / 2, l = Math.hypot(vx, vy); return l ? { x: vx / l, y: vy / l } : null; }
const tilt = (gp, i) => { const x = gp.axes[i] || 0, y = gp.axes[i + 1] || 0; return Math.hypot(x, y) > DEAD ? [x, y] : null; };

// `find` returns the connected controllers and `map` the player's own buttons, laid over the usual ones.
export function createPad({ find = () => globalThis.navigator?.getGamepads?.() || [], map = () => null } = {}) {
  let was = new Set(), who = null, way = null, again = 0;
  return {
    // null without a controller. held, pressed and released are actions, buttons the numbers that went down just now (for rebinding).
    // move and aim are ground directions or null, dir a step for menus that repeats while held, used whether the player touched anything.
    read(now) {
      const all = [...find()].filter(p => p?.connected && p.mapping === 'standard'), on = p => p.buttons.some(b => b.pressed) || tilt(p, 0) || tilt(p, 2);
      const gp = all.find(p => p.index === who && on(p)) || all.find(on) || all.find(p => p.index === who) || all[0];
      if (!gp) { was = new Set(); who = way = null; return null; }
      if (gp.index !== who) { who = gp.index; was = new Set(); }
      const down = new Set(gp.buttons.flatMap((b, i) => b.pressed || b.value > PULL ? [i] : [])), keys = { ...PAD, ...map() }, act = set => Object.keys(keys).filter(a => set.has(keys[a]));
      const fresh = new Set([...down].filter(b => !was.has(b))), gone = new Set([...was].filter(b => !down.has(b))); was = down;
      const l = tilt(gp, 0), r = tilt(gp, 2), to = down.has(12) ? 'up' : down.has(13) ? 'down' : down.has(14) ? 'left' : down.has(15) ? 'right' : l && Math.hypot(...l) > .5 ? Math.abs(l[0]) > Math.abs(l[1]) ? l[0] > 0 ? 'right' : 'left' : l[1] > 0 ? 'down' : 'up' : null;
      let dir = null; if (to !== way) { way = dir = to; again = now + FIRST; } else if (to && now >= again) { dir = to; again = now + NEXT; }
      return { move: l && ground(...l), aim: r && ground(...r), scroll: r ? r[1] : 0, held: act(down), pressed: act(fresh), released: act(gone), buttons: [...fresh], dir, used: !!(down.size || gone.size || l || r), names: /054c|playstation|dualsense|dualshock/i.test(gp.id) ? SONY : BUTTONS };
    },
  };
}

// Where a skill goes. The enemy closest to the stick's line within a narrow wedge is picked, so aiming needs no perfect thumb.
// Without the stick it is the nearest enemy in front of the hero, then the nearest at all. sees(m) says whether the hero sees an enemy.
export function aimHelp(g, dir, { sees = () => true, reach = 12, wedge = .35 } = {}) {
  const h = g.hero, way = dir || { x: h.fx || 0, y: h.fy || 0 }; let best = null, least = 1e9;
  for (const m of g.run?.mons || []) {
    if (m.hp <= 0) continue; const x = m.x - h.x, y = m.y - h.y, d = Math.hypot(x, y); if (d > reach || !sees(m)) continue;
    const off = d ? Math.acos(Math.max(-1, Math.min(1, (x * way.x + y * way.y) / d / (Math.hypot(way.x, way.y) || 1)))) : 0, wide = wedge + Math.asin(Math.min(1, (m.r || .4) / Math.max(d, .5)));
    if (dir && off > wide) continue; const score = dir ? off * 6 + d * .4 : d + (off > 1.2 ? 4 : 0) + (m.wake ? 0 : 4); if (score < least) { least = score; best = m; }
  }
  return { target: best?.id || 0, aim: best ? { x: best.x, y: best.y } : dir ? { x: h.x + dir.x * 6, y: h.y + dir.y * 6 } : null };
}
// What the A button uses when the hero stands next to it: somebody in town, a gate or the waypoint. The answer goes into g.input.target.
export function beside(g) {
  if (g.town) return close(g.town.me, g.town.place.people, 2.4, p => p.id);
  const r = g.run; return r && close(g.hero, [...(r.way ? [{ ...r.way, id: 'way' }] : []), ...(r.gates || []).map(o => ({ x: o.x, y: o.y, id: 'gate' + o.to }))], 2.4, o => o.id);
}
const close = (h, list, most, id) => { let b = null, d = most; for (const o of list) { const n = Math.hypot(o.x - h.x, o.y - h.y); if (n < d) { d = n; b = o; } } return b ? id(b) : null; };

// ---------- menus ----------
// The next box in a direction: near counts, and staying in the same row or column counts more. Returns its place in the list or -1.
export function nextBox(boxes, from, dir) {
  const flat = dir === 'left' || dir === 'right', sign = dir === 'left' || dir === 'up' ? -1 : 1, mid = b => [b.x + b.width / 2, b.y + b.height / 2], [fx, fy] = mid(from); let best = -1, least = 1e9;
  boxes.forEach((b, i) => {
    const [x, y] = mid(b), along = (flat ? x - fx : y - fy) * sign; if (along < 4) return;
    const apart = flat ? Math.max(0, b.y - from.y - from.height, from.y - b.y - b.height) : Math.max(0, b.x - from.x - from.width, from.x - b.x - b.width), side = Math.abs(flat ? y - fy : x - fx);
    const score = along + apart * 4 + side * .3; if (score < least) { least = score; best = i; }
  }); return best;
}
// Moves the focus inside a menu. Returns the element, so the interface can show it.
export function moveFocus(root, dir) {
  const all = [...root.querySelectorAll('button,input,select,summary,a[href],[tabindex="0"]')].filter(n => !n.disabled && n.getClientRects().length), at = document.activeElement;
  if (!all.length) return null; const boxes = all.map(n => n.getBoundingClientRect()), i = all.includes(at) ? nextBox(boxes, at.getBoundingClientRect(), dir) : 0;
  if (i < 0) return at; all[i].focus({ focusVisible: true, preventScroll: true }); all[i].scrollIntoView({ block: 'nearest' }); return all[i];
}
