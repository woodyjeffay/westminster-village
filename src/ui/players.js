// Characters on the map: yours, and everyone else's who's here. Each is a
// little person with their username on a tag at their feet. The tag is part
// of them, so whatever hides them (a building they walk behind) hides it too,
// and being at their feet it never covers anyone else: anything further down
// the screen is drawn after it, on top. Click the
// ground and you waddle there (over the bridge if it's across the river);
// others see you go, and you see them. What anyone says floats above their
// head for a while.

import { person } from '../pixel/props.js';
import { Pix, dayNight, upscale } from '../pixel/kit.js';
import { textPixels } from '../pixel/font.js';
import { SKIN, HAIR, SHIRT, cleanLook } from '../config/avatar.js';
import { toScreen, fromScreen } from '../pixel/walk.js';

const SPEED = 46;        // world units a second: a gentle waddle
const STRIDE = 8.3;      // world units walked per waddle, one way and back (about a third of a second)
const ROCK = 6;          // how far they rock from side to side, in degrees
const TURN = 0.5;        // how much of each step must head across the screen before you turn to face that way
const SAY_FOR = 7000;    // how long words stay above someone's head
const INK = '#2b2420', PAPER = '#fbf9f1';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/**
 * A member's character, as SVG, standing at (0, 0). The outer group is the
 * waddle: walking rocks it from side to side about their feet. The code sets
 * that rock as they go, from how far they've walked, rather than a CSS
 * animation (which restarted, and jerked, every time a walking character
 * was moved about in the page as they passed in front of and behind things).
 */
function figure(look) {
  const l = cleanLook(look);
  const s = upscale(person({ coat: SHIRT[l.shirt], skin: SKIN[l.skin], hair: HAIR[l.hair] }), 2);
  return `<g class="waddle"><g transform="translate(${-s.anchor[0]} ${-s.anchor[1]})">${dayNight(s.pix)}</g></g>`;
}

/** rock someone's waddle to match how far they've walked; `still` eases them back upright */
function waddle(p, still) {
  const target = still ? 0 : ROCK * Math.sin((p.walked / STRIDE) * Math.PI);
  p.rock = still ? (p.rock || 0) * 0.6 : target;
  if (Math.abs(p.rock) < 0.2) p.rock = 0;
  const lift = Math.abs(p.rock) / ROCK; // a little bob at each end of the rock
  p.el.querySelector('.waddle')?.setAttribute('transform', p.rock ? `translate(0 ${(-lift).toFixed(2)}) rotate(${p.rock.toFixed(2)})` : '');
  return p.rock !== 0;
}

/** a small pixel tag with their username, just below their feet */
function tag(name, mine) {
  const { pixels, width } = textPixels(String(name).toUpperCase());
  const pix = new Pix(), w = width + 6, h = 11;
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) {
    const edge = x === 0 || y === 0 || x === w - 1 || y === h - 1;
    if (edge && (x === 0 || x === w - 1) && (y === 0 || y === h - 1)) continue;
    pix.set(x, y, edge ? INK : mine ? '#ffe39a' : PAPER);
  }
  for (const [x, y] of pixels) pix.set(3 + x, 2 + y, INK);
  return `<g class="player-tag" transform="translate(${-Math.round(w / 2)} 3)">${dayNight(pix)}</g>`;
}

export function createPlayers(svg, walker, { onBubbleOpen } = {}) {
  const things = svg.querySelector('#things');
  const layer = document.createElement('div');
  layer.className = 'say-layer';
  layer.setAttribute('aria-live', 'polite');
  svg.parentElement.appendChild(layer);
  const players = new Map(); // id → { el, at:[wx,wy], path:[], name, look, mine, bubble, sortY }
  let frame = 0;

  // Everything on the map is kept in order, back to front, by how far down it
  // stands (data-y), so the first thing further down than y is found by halving.
  function firstBelow(y, self) {
    const list = things.children;
    let lo = 0, hi = list.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (Number(list[mid].dataset.y) > y) hi = mid; else lo = mid + 1;
    }
    let next = list[lo] || null;
    if (next === self) next = next.nextElementSibling;
    return next;
  }

  function place(p) {
    const [sx, sy] = toScreen(...p.at);
    p.el.setAttribute('transform', `translate(${Math.round(sx)} ${Math.round(sy)})`);
    // keep them in the right place among the buildings, so they can walk behind things
    const y = Math.round(sy);
    if (y !== p.sortY) {
      p.sortY = y;
      p.el.dataset.y = y;
      const next = firstBelow(y, p.el);
      if (p.el.nextSibling !== next) things.insertBefore(p.el, next || null);
    }
  }

  function draw(p) {
    p.el.innerHTML = `<g class="player-art${p.facing < 0 ? ' left' : ''}">${figure(p.look)}</g>${tag(p.name, p.mine)}` +
      `<rect class="hit" x="-12" y="-30" width="24" height="34" fill="transparent"/>`;
  }

  function add(id, { username, look, at }, mine = false) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    el.setAttribute('class', `player${mine ? ' me' : ''}`);
    el.dataset.player = id;
    el.setAttribute('aria-label', `${username}${mine ? ' (you)' : ''}`);
    const p = { id, el, at: [...at], path: [], name: username, look, mine, facing: 1, sortY: null };
    players.set(id, p);
    draw(p);
    things.appendChild(el);
    place(p);
    return p;
  }

  function remove(id) {
    const p = players.get(id);
    if (!p) return;
    p.el.remove(); p.bubble?.el.remove();
    players.delete(id);
  }

  function walk(id, to) {
    const p = players.get(id);
    if (!p) return [];
    p.path = walker.route(p.at, to);
    if (p.path.length) p.el.classList.add('walking');
    if (!frame) frame = requestAnimationFrame(tick);
    return p.path;
  }

  let last = performance.now();
  function tick(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    let moving = false;
    for (const p of players.values()) {
      if (!p.path.length) continue;
      moving = true;
      let step = SPEED * dt;
      p.walked = (p.walked || 0) + step;
      while (step > 0 && p.path.length) {
        const [tx, ty] = p.path[0];
        const dx = tx - p.at[0], dy = ty - p.at[1], d = Math.hypot(dx, dy);
        // facing: left or right on screen (screen x is world x − world y); only turn
        // when clearly heading the other way, so walking straight up or down doesn't flicker
        const across = (dx - dy) / (d || 1);
        const face = across < -TURN ? -1 : across > TURN ? 1 : p.facing;
        if (face !== p.facing) { p.facing = face; p.el.querySelector('.player-art')?.classList.toggle('left', face < 0); }
        if (d <= step) { p.at = [tx, ty]; p.path.shift(); step -= d; }
        else { p.at = [p.at[0] + (dx / d) * step, p.at[1] + (dy / d) * step]; step = 0; }
      }
      place(p);
      waddle(p, false);
      if (!p.path.length) { p.el.classList.remove('walking'); p.walked = 0; p.onArrive?.(); }
    }
    // anyone who's just stopped settles back upright
    for (const p of players.values()) if (!p.path.length && p.rock && waddle(p, true)) moving = true;
    for (const p of players.values()) if (p.bubble) follow(p);
    frame = moving || [...players.values()].some((p) => p.bubble) ? requestAnimationFrame(tick) : 0;
  }

  // ── words above heads ─────────────────────────────────────────────────
  function follow(p) {
    const r = p.el.querySelector('.player-art')?.getBoundingClientRect();
    const host = layer.getBoundingClientRect();
    if (!r || !r.width) return;
    const b = p.bubble.el, w = b.offsetWidth, h = b.offsetHeight, edge = 8;
    // above their head, kept inside the screen: slid sideways at the edges,
    // and dropped below their feet if there's no room above (the tail follows them)
    const cx = r.left + r.width / 2 - host.left;
    const x = Math.min(Math.max(cx - w / 2, edge), host.width - w - edge);
    const above = r.top - host.top - h - 10, below = r.bottom - host.top + 22;
    const flip = above < edge && below + h < host.height - edge;
    const y = flip ? below : Math.min(Math.max(above, edge), host.height - h - edge);
    b.classList.toggle('below', flip);
    b.style.setProperty('--tail', `${Math.round(Math.min(Math.max(cx - x, 14), w - 14))}px`);
    b.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }

  function say(id, text) {
    const p = players.get(id);
    if (!p || !text) return;
    if (!p.bubble) {
      const el = document.createElement('div');
      el.className = 'say-bubble';
      layer.appendChild(el);
      p.bubble = { el };
    }
    p.bubble.el.innerHTML = `<b>${esc(p.name)}</b> ${esc(text)}`;
    clearTimeout(p.bubble.timer);
    p.bubble.timer = setTimeout(() => { p.bubble?.el.remove(); p.bubble = null; }, SAY_FOR);
    follow(p);
    onBubbleOpen?.(p);
    if (!frame) frame = requestAnimationFrame(tick);
  }

  return {
    add, remove, walk, say,
    get: (id) => players.get(id),
    all: () => [...players.values()],
    restyle(id, { username, look }) {
      const p = players.get(id);
      if (!p) return;
      p.name = username; p.look = look;
      p.el.setAttribute('aria-label', `${username}${p.mine ? ' (you)' : ''}`);
      draw(p);
    },
    /** the ground point under a point on the map (in map units) */
    groundAt: (mx, my) => fromScreen(mx, my),
    clear() { for (const id of [...players.keys()]) remove(id); },
  };
}
