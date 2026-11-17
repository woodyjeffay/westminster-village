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
import { toScreen, fromScreen, stepAlong, waddle, SPEED } from '../pixel/walk.js';
import { restack } from './depth.js';
import { readingTime } from './bubble.js';
import { esc } from './html.js';
import { t } from '../copy/index.js';

const SAY_FOR = 7000;    // the least time words stay above someone's head (longer ones stay longer)
const INK = '#2b2420', PAPER = '#fbf9f1';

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

export function createPlayers(svg, walker) {
  const things = svg.querySelector('#things');
  const layer = document.createElement('div');
  layer.className = 'say-layer';
  layer.setAttribute('aria-live', 'polite');
  svg.parentElement.appendChild(layer);
  const players = new Map(); // id → { el, at:[wx,wy], path:[], name, look, mine, facing, walked, rock, bubble }
  let frame = 0;

  function place(p) {
    const [sx, sy] = toScreen(...p.at);
    p.el.setAttribute('transform', `translate(${Math.round(sx)} ${Math.round(sy)})`);
    restack(things, p.el, sy); // in the right place among the buildings, so they can walk behind things
  }

  function draw(p) {
    p.el.innerHTML = `<g class="player-art${p.facing < 0 ? ' left' : ''}">${figure(p.look)}</g>${tag(p.name, p.mine)}` +
      `<rect class="hit" x="-12" y="-30" width="24" height="34" fill="transparent"/>`;
  }

  const label = (p) => p.el.setAttribute('aria-label', p.mine ? `${p.name} ${t('members.lobby.you')}` : p.name);

  function add(id, { username, look, at }, mine = false) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    el.setAttribute('class', `player${mine ? ' me' : ''}`);
    el.dataset.player = id;
    const p = { id, el, at: [...at], path: [], name: username, look, mine, facing: 1, walked: 0, rock: 0 };
    players.set(id, p);
    label(p);
    draw(p);
    place(p);
    return p;
  }

  function remove(id) {
    const p = players.get(id);
    if (!p) return;
    p.el.remove();
    if (p.bubble) { clearTimeout(p.bubble.timer); p.bubble.el.remove(); }
    players.delete(id);
  }

  const run = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } };

  function walk(id, to) {
    const p = players.get(id);
    if (!p) return [];
    p.path = walker.route(p.at, to);
    if (p.path.length) run();
    return p.path;
  }

  const rock = (p, still) => {
    const tr = waddle(p, still);
    p.el.querySelector('.waddle')?.setAttribute('transform', tr);
    return p.rock !== 0;
  };

  let last = 0;
  function tick(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    let busy = false;
    for (const p of players.values()) {
      if (p.path.length) {
        busy = true;
        if (stepAlong(p, SPEED * dt)) p.el.querySelector('.player-art')?.classList.toggle('left', p.facing < 0);
        place(p);
        rock(p, false);
        if (!p.path.length) { p.walked = 0; p.onArrive?.(); }
      } else if (p.rock && rock(p, true)) busy = true; // just stopped: settling back upright
      if (p.bubble) { busy = true; follow(p); }
    }
    frame = busy ? requestAnimationFrame(tick) : 0;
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
    p.bubble.timer = setTimeout(() => { p.bubble?.el.remove(); p.bubble = null; }, readingTime(text, SAY_FOR));
    follow(p);
    run();
  }

  return {
    add, remove, walk, say,
    get: (id) => players.get(id),
    all: () => [...players.values()],
    restyle(id, { username, look }) {
      const p = players.get(id);
      if (!p) return;
      p.name = username; p.look = look;
      label(p);
      draw(p);
    },
    /** the ground point under a point on the map (in map units) */
    groundAt: (mx, my) => fromScreen(mx, my),
    clear() { for (const id of [...players.keys()]) remove(id); },
  };
}
