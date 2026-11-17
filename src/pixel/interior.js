// A kit for the insides of buildings: cosy cutaway rooms in the same
// isometric pixel art as the map. A room is a floor and two back walls, with
// furniture standing on it. Each piece is drawn on its own, outlined, then
// stacked back to front, so everything stays crisp where pieces overlap.
//
// Room coordinates: x runs down-right, y runs down-left, z is up; (0, 0) is
// the far corner where the two back walls meet. Rooms are laid out in design
// units and drawn at S pixels to the unit, with outlines one pixel thin, so
// floors, walls, windows and bookshelves can carry finer detail.

import { Pix, box, project, shades, lighten, darken, atScale, upscale } from './kit.js';
import { B } from './buildings.js';

export { B };
export const S = 2;
export const WOOD = '#b98556', WOOD_LO = '#8a5c3b', WOOD_HI = '#d9a877';
const SKIN = ['#f6d2b0', '#d9a27a', '#9a6646', '#f0c39a'];
const HAIR = ['#5a3a2a', '#2f2a33', '#b8b4c4', '#c0703c', '#e8d07a', '#3d2a22'];
const BOOKS = [B.lords, B.teal, B.mustard, B.plum, B.sky, B.commons, B.coral, B.paper, '#3d6fa0', '#8a5c3b'];

const hash = (a, b) => { let h = (Math.round(a) * 73856093) ^ (Math.round(b) * 19349663); h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/** fill one design unit at (x, y, z) in a layer: an S×S×S block of pixels */
export function dot(p, x, y, z, c) {
  for (let i = 0; i < S; i++) for (let j = 0; j < S; j++) for (let k = 0; k < S; k++) {
    const [sx, sy] = project(Math.round(x * S) + i, Math.round(y * S) + j, Math.round(z * S) + k);
    p.set(sx, sy, c);
  }
}

/**
 * Start a room. `floor` is two colours and `pattern` how they're laid
 * ('boards', 'check', 'plain' or 'grass'); `wall` and `dado` colour the walls
 * (leave `wall` out for somewhere outdoors).
 */
export function makeRoom({ w = 44, d = 44, h = 28, floor = [WOOD_HI, WOOD], pattern = 'boards', wall = '#f3e2c4', dado = null } = {}) {
  const pix = new Pix();
  const items = [], actors = [];
  const W = w * S, D = d * S, H = h * S;
  const px = (x, y, z, c) => { const [sx, sy] = project(x, y, z); pix.set(sx, sy, c); };

  // the floor, pixel by pixel, with a slab of thickness along the two front edges
  const seam = darken(floor[1], 0.16);
  for (let x = 0; x < W; x++) for (let y = 0; y < D; y++) {
    let c = floor[0];
    if (pattern === 'boards') { const plank = y >> 3; c = y % 8 === 7 || (x + plank * 11) % 26 === 0 ? seam : floor[plank % 2]; if (c !== seam && hash(x, y) < 0.03) c = darken(c, 0.07); }
    else if (pattern === 'check') c = x % 8 === 0 || y % 8 === 0 ? seam : floor[((x >> 3) + (y >> 3)) % 2];
    else if (pattern === 'grass') { const r = hash(x, y); c = r < 0.05 ? lighten(floor[0], 0.3) : r < 0.1 ? floor[1] : floor[0]; }
    else if (hash(x, y) < 0.05) c = darken(floor[0], 0.06);
    px(x, y, -1, c);
  }
  const edge = pattern === 'grass' ? ['#c48d59', '#956340'] : [darken(floor[1], 0.25), darken(floor[1], 0.4)];
  for (let z = -8; z < -1; z++) { for (let x = 0; x < W; x++) px(x, D - 1, z, edge[0]); for (let y = 0; y < D; y++) px(W - 1, y, z, edge[1]); }

  // the two back walls: skirting, a dado with its rail, then faintly striped wallpaper
  if (wall) {
    const lo = dado || darken(wall, 0.1);
    const band = (u, z) => (z >= H ? lighten(wall, 0.55) : z < 3 ? darken(lo, 0.32) : z < 15 ? (u % 8 === 0 ? darken(lo, 0.08) : lo) : z < 17 ? darken(lo, 0.2) : z > H - 4 ? lighten(wall, 0.3) : u % 6 === 0 ? lighten(wall, 0.14) : wall);
    for (let z = 0; z <= H + 1; z++) {
      for (let y = 0; y < D; y++) px(-1, y, z, z >= H ? band(y, z) : darken(band(y, z), 0.1));
      for (let x = -1; x < W; x++) px(x, -1, z, band(x, z));
    }
  }

  const R = {
    pix, w, d, h, actors,
    /** paint a design unit onto a wall: `wallX` is the wall on the left of the screen (y runs along it), `wallY` the one on the right */
    wallX: (y, z, c) => { for (let i = 0; i < S; i++) for (let j = 0; j < S; j++) px(-1, Math.round(y * S) + i, Math.round(z * S) + j, darken(c, 0.1)); },
    wallY: (x, z, c) => { for (let i = 0; i < S; i++) for (let j = 0; j < S; j++) px(Math.round(x * S) + i, -1, Math.round(z * S) + j, c); },
    floor: (x, y, c) => { for (let i = 0; i < S; i++) for (let j = 0; j < S; j++) px(Math.round(x * S) + i, Math.round(y * S) + j, -1, c); },
    /** the same, one pixel at a time, for fine detail (coordinates in pixels) */
    fine: {
      wallX: (y, z, c) => px(-1, y, z, darken(c, 0.1)),
      wallY: (x, z, c) => px(x, -1, z, c),
      floor: (x, y, c) => px(x, y, -1, c),
    },

    /** add a piece of furniture: `draw(p)` draws it into its own layer, which is then outlined */
    piece(depth, draw, vol) {
      const p = new Pix();
      atScale(S, () => draw(p));
      p.outline();
      items.push({ depth, p, vol });
    },
    /** a plain box, with an optional `paint(faces)` for details */
    box(x, y, z, bw, bd, bh, colour, paint) {
      R.piece(x + bw / 2 + y + bd / 2 + z * 0.01, (p) => { const f = box(p, x, y, z, bw, bd, bh, typeof colour === 'string' ? shades(colour) : colour); paint?.(f, p); },
        { x0: x, x1: x + bw, y0: y, y1: y + bd, z0: z, z1: z + bh });
    },
    /** stand a sprite on the floor at (x, y) */
    sprite(s, x, y, z = 0, depth = x + y) {
      const big = s.fine ? s : upscale(s, S);
      const [sx, sy] = project(Math.round(x * S), Math.round(y * S), Math.round(z * S));
      const p = new Pix();
      for (const [qx, qy, c] of big.pix.each()) if (c !== 'shadow') p.set(qx - big.anchor[0] + sx, qy - big.anchor[1] + sy, c);
      // every sprite stood in a room is a person; `seated` ones are allowed to be partly behind a desk or bench
      // a person takes up a little column of space: a seated one is head and shoulders, someone standing is taller
      // (`behind`: someone standing behind a desk or lectern, who may be partly hidden by it, like someone seated)
      const r = s.fine ? 1 : 1.2, tall = s.fine ? 4 : 9;
      items.push({ depth, p, person: s.fine || s.behind ? 'seated' : 'standing', at: [x, y, z], vol: { x0: x - r, x1: x + r, y0: y - r, y1: y + r, z0: z, z1: z + tall } });
    },
    /** someone or something that moves or can be talked to; drawn on top of the room */
    actor(a) {
      const [sx, sy] = project(Math.round(a.x * S), Math.round(a.y * S), Math.round((a.z || 0) * S));
      actors.push({ ...a, sprite: upscale(a.sprite, S), walk: a.walk && a.walk.map((n) => n * S), sx, sy });
    },

    finish() {
      depthSort(items);
      // which item ends up showing at each pixel, so we can tell what's hidden behind what
      const owner = new Map();
      items.forEach(({ p }, i) => { for (const [x, y, c] of p.each()) { pix.set(x, y, c); owner.set(`${x},${y}`, i); } });
      pix.outline();
      return { pix, actors, audit: () => auditRoom(items, owner, actors) };
    },
  };
  return R;
}

/**
 * Put a room's items in drawing order, back to front. Each starts with a
 * single depth number, which is fine for small things but goes wrong for long
 * ones (a bench's middle is far from its end, so people sitting at the end
 * were drawn under it). So wherever two items overlap on screen and both
 * know the space they take up, the one that's clearly behind the other along
 * x, y or z is drawn first; anything else keeps its depth order.
 */
function depthSort(items) {
  items.sort((a, b) => a.depth - b.depth);
  const n = items.length;
  const box = items.map(({ p }) => p.bounds());
  const E = 0.01;
  const behind = (A, B) => {
    if (A.x1 <= B.x0 + E) return 1; if (B.x1 <= A.x0 + E) return -1;
    if (A.y1 <= B.y0 + E) return 1; if (B.y1 <= A.y0 + E) return -1;
    if (A.z1 <= B.z0 + E) return 1; if (B.z1 <= A.z0 + E) return -1;
    return 0;
  };
  const after = Array.from({ length: n }, () => []), needs = new Array(n).fill(0);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const a = box[i], b = box[j];
    if (a.x1 < b.x0 || b.x1 < a.x0 || a.y1 < b.y0 || b.y1 < a.y0) continue; // not overlapping on screen
    const rel = items[i].vol && items[j].vol ? behind(items[i].vol, items[j].vol) : 0;
    const [first, second] = rel === -1 ? [j, i] : [i, j];
    after[first].push(second); needs[second]++;
  }
  // draw in that order, taking the earliest-by-depth item that's free to go next
  const out = [], ready = [];
  for (let i = 0; i < n; i++) if (!needs[i]) ready.push(i);
  const done = new Array(n).fill(false);
  while (out.length < n) {
    if (!ready.length) { const k = done.indexOf(false); ready.push(k); needs[k] = 0; } // a loop: fall back to depth order
    ready.sort((a, b) => a - b);
    const i = ready.shift();
    if (done[i]) continue;
    done[i] = true; out.push(items[i]);
    for (const j of after[i]) if (!done[j] && --needs[j] === 0) ready.push(j);
  }
  items.splice(0, n, ...out);
}

/**
 * How well can everyone in a room be seen? For each person stood in it: the
 * share of their pixels left showing. For each actor (anyone who walks about,
 * drawn on top of the room): the share of their pixels, anywhere on their
 * stroll, that land on furniture standing in front of them (so they'd look as
 * if they walk through it) or on another person. Used by scripts/check-art.mjs.
 */
function auditRoom(items, owner, actors) {
  const people = [];
  items.forEach((it, i) => {
    if (!it.person) return;
    let total = 0, seen = 0;
    for (const [x, y] of it.p.each()) { total++; if (owner.get(`${x},${y}`) === i) seen++; }
    people.push({ kind: it.person, at: it.at, visible: total ? seen / total : 1, pixels: () => [...it.p.each()] });
  });
  const walkers = actors.map((a) => {
    const depth = (a.x + a.y) * 1;
    let total = 0, through = 0, onPeople = 0;
    const [wx, wy] = a.walk || [0, 0];
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      const dx = wx * t, dy = wy * t; // a stroll is a move across the screen, in pixels
      for (const [qx, qy, c] of a.sprite.pix.each()) {
        if (c === 'shadow') continue;
        const k = owner.get(`${Math.round(a.sx + dx + qx - a.sprite.anchor[0])},${Math.round(a.sy + dy + qy - a.sprite.anchor[1])}`);
        total++;
        if (k === undefined) continue;
        if (items[k].person) onPeople++;
        else if (items[k].depth > depth + 0.5) through++;
      }
    }
    return { name: a.name, at: [a.x, a.y], through: total ? through / total : 0, onPeople: total ? onPeople / total : 0 };
  });
  // walkers mustn't bump into each other: compare the boxes they sweep out on their strolls
  const sweep = actors.map((a) => {
    const b = a.sprite.pix.bounds(), [wx, wy] = a.walk || [0, 0];
    const x0 = a.sx + b.x0 - a.sprite.anchor[0], y0 = a.sy + b.y0 - a.sprite.anchor[1];
    return [x0 + Math.min(0, wx), y0 + Math.min(0, wy), x0 + b.w + Math.max(0, wx), y0 + b.h + Math.max(0, wy)];
  });
  walkers.forEach((w, i) => {
    w.bumps = actors.filter((_, j) => j !== i && actors[j].lines && sweep[i][0] < sweep[j][2] && sweep[i][2] > sweep[j][0] && sweep[i][1] < sweep[j][3] && sweep[i][3] > sweep[j][1]).map((o) => o.name);
  });
  return { people, walkers };
}

// ── things on the walls, drawn pixel by pixel ───────────────────────────

const fineWall = (R, on) => (on === 'x' ? R.fine.wallX : R.fine.wallY);

/** a window with a view of the sky, glazing bars, a sill and curtains. `on` is 'x' or 'y' (which wall), `at` how far along */
export function window_(R, on, at, { z = 11, w = 8, h = 10, curtain = B.lords, sky = '#bfe6f2' } = {}) {
  const P = fineWall(R, on), A = at * S, Z = z * S, Wd = w * S, Hd = h * S;
  for (let u = -2; u <= Wd + 1; u++) for (let v = -2; v <= Hd + 1; v++) {
    const frame = u < 0 || u >= Wd || v < 0 || v >= Hd;
    const bar = u === (Wd >> 1) || v === (Hd >> 1) || (Hd > 20 && v === Math.round(Hd * 0.75));
    const cloud = Math.hypot((u - Wd * 0.3) * 0.6, v - Hd * 0.7) < 2.4 || Math.hypot((u - Wd * 0.7) * 0.6, v - Hd * 0.35) < 2;
    P(A + u, Z + v, frame ? (u === -2 || v === -2 ? '#d9cdb8' : B.paper) : bar ? B.paper : cloud ? '#ffffff' : v < Hd * 0.3 ? lighten(sky, 0.25) : sky);
  }
  for (let u = -3; u <= Wd + 2; u++) for (const v of [-3, -4]) P(A + u, Z + v, v === -3 ? '#f4efe2' : '#c9bfa8'); // the sill
  if (curtain) {
    for (let v = -5; v <= Hd + 3; v++) for (let k = 0; k < 5; k++) for (const u of [-3 - k, Wd + 2 + k]) {
      const fold = (k + (v > Hd * 0.3 ? 0 : 1)) % 2 ? curtain : darken(curtain, 0.16);
      P(A + u, Z + v, v > Hd * 0.25 && v < Hd * 0.25 + 2 ? B.gold : fold);
    }
    for (let u = -9; u <= Wd + 8; u++) for (const v of [Hd + 4, Hd + 5]) P(A + u, Z + v, v === Hd + 5 ? WOOD : WOOD_LO);
  }
}

/** a framed picture: a little landscape, or a portrait if `portrait` is set */
export function picture(R, on, at, { z = 14, w = 6, h = 6, frame = B.gold, colours = ['#8fc0dd', '#7cbd57'], portrait = false } = {}) {
  const P = fineWall(R, on), A = at * S, Z = z * S, Wd = w * S, Hd = h * S;
  for (let u = -2; u <= Wd + 1; u++) for (let v = -2; v <= Hd + 1; v++) {
    const outer = u === -2 || u === Wd + 1 || v === -2 || v === Hd + 1, inner = u === -1 || u === Wd || v === -1 || v === Hd;
    let c;
    if (outer) c = darken(frame, 0.2); else if (inner) c = frame;
    else if (portrait) {
      const head = Math.hypot(u - Wd / 2, v - Hd * 0.62) < Wd * 0.2, body = v < Hd * 0.42 && Math.abs(u - Wd / 2) < Wd * 0.32;
      c = head ? '#e8c39e' : body ? colours[1] : colours[0];
    } else {
      const hill = v < Hd * 0.3 + Math.sin(u * 0.7) * 1.6 + 2;
      c = hill ? colours[1] : Math.hypot(u - Wd * 0.72, v - Hd * 0.72) < 1.6 ? '#fff3b0' : colours[0];
    }
    P(A + u, Z + v, c);
  }
}

/** a panelled door in a wall */
export function doorway(R, on, at, { w = 7, h = 16, colour = WOOD_LO } = {}) {
  const P = fineWall(R, on), A = at * S, Wd = w * S, Hd = h * S;
  for (let u = -2; u <= Wd + 1; u++) for (let v = 0; v <= Hd + 1; v++) {
    const frame = u < 0 || u >= Wd || v >= Hd;
    const panel = u > 2 && u < Wd - 3 && ((v > 3 && v < Hd * 0.45) || (v > Hd * 0.52 && v < Hd - 4));
    const rim = panel && (u === 3 || u === Wd - 4 || v === 4 || v === Math.ceil(Hd * 0.52) + 0 || v === Hd - 5);
    P(A + u, v, frame ? WOOD_HI : rim ? darken(colour, 0.25) : panel ? lighten(colour, 0.08) : colour);
  }
  for (const v of [Hd * 0.48, Hd * 0.48 + 1]) P(A + (on === 'x' ? 2 : Wd - 3), Math.round(v), B.gold);
}

/** shelves of books painted on a wall, from `from` to `to` along it: every spine its own width, height and colour */
export function wallBooks(R, on, from, to, { z0 = 2, rows = 4 } = {}) {
  const P = fineWall(R, on), A = from * S, Z = z0 * S, Wd = (to - from) * S, ROW = 12;
  for (let u = 0; u < Wd; u++) for (let v = 0; v <= rows * ROW + 1; v++) {
    const side = u < 2 || u >= Wd - 2, board = v % ROW < 2;
    P(A + u, Z + v, side ? WOOD : board ? (v % ROW ? WOOD_LO : WOOD) : darken(WOOD_LO, 0.38));
  }
  for (let r = 0; r < rows; r++) {
    let u = 2;
    while (u < Wd - 3) {
      const seed = hash(from * 31 + u, r * 17 + (on === 'x' ? 5 : 9));
      if (seed < 0.06) { u += 2; continue; } // a gap on the shelf
      const bw = 1 + Math.floor(seed * 3), bh = 6 + Math.floor(hash(u, r + from) * 4), c = BOOKS[Math.floor(hash(u * 3, r * 7 + from) * BOOKS.length)];
      for (let i = 0; i < bw && u + i < Wd - 2; i++) for (let k = 0; k < bh; k++) P(A + u + i, Z + r * ROW + 2 + k, i === bw - 1 && bw > 1 ? darken(c, 0.2) : k === bh - 2 && bw > 1 ? B.gold : c);
      u += bw;
    }
  }
}

// ── furniture ───────────────────────────────────────────────────────────

/** a patterned rug on the floor */
export function rug(R, x, y, w, d, colour = B.lords, trim = B.gold) {
  const Wd = w * S, Dd = d * S;
  for (let i = 0; i < Wd; i++) for (let j = 0; j < Dd; j++) {
    const m = Math.min(i, j, Wd - 1 - i, Dd - 1 - j);
    const diamond = (Math.abs(i - Wd / 2) + Math.abs(j - Dd / 2)) % 12 < 1.5 && m > 6;
    const fringe = (i === 0 || i === Wd - 1) && j % 2 === 0;
    R.fine.floor(x * S + i, y * S + j, fringe ? B.paper : m < 2 ? darken(colour, 0.22) : m === 3 || m === 4 ? trim : diamond ? lighten(colour, 0.22) : colour);
  }
}

/** a fireplace against the right-hand wall, with a fire that flickers */
export function fireplace(R, x, { stone = '#d9cdb8' } = {}) {
  R.box(x, 0, 0, 12, 3, 13, stone, (f) => {
    for (let u = 3; u < 9; u++) for (let v = 0; v < 8; v++) f.left(u, v, v === 7 && (u === 3 || u === 8) ? stone : '#3a2a2e');
    for (const [u, v, c] of [[4, 0, '#e8672a'], [5, 0, '#ffb23e'], [6, 0, '#e8672a'], [7, 0, '#ffb23e'], [5, 1, '#ffd56b'], [6, 1, '#ffb23e'], [5, 2, '#ffb23e'], [6, 3, '#ffd56b']]) f.left(u, v, c);
    for (let u = 0; u < 12; u++) f.left(u, 12, darken(stone, 0.18));
  });
  R.box(x - 1, 0, 13, 14, 4, 1, WOOD_LO);
  // on the mantelpiece: a clock and a candlestick
  R.box(x + 5, 1, 14, 3, 2, 4, B.gold, (f) => { f.left(1, 2, B.paper); });
  R.box(x + 1, 1, 14, 1, 1, 3, B.paper);
  const flame = new Pix().stamp(['.y.', 'yoy', 'oro'], { y: '#ffe27a', o: '#ffb23e', r: '#e8672a' });
  R.actor({ sprite: { pix: flame, anchor: [1, 2] }, x: x + 6, y: 3, z: 3, cls: 'flicker' });
}

export function table(R, x, y, w, d, { h = 6, colour = WOOD, cloth = null } = {}) {
  if (cloth) return R.box(x, y, 0, w, d, h, cloth);
  for (const [lx, ly] of [[x, y], [x + w - 1, y], [x, y + d - 1], [x + w - 1, y + d - 1]]) R.box(lx, ly, 0, 1, 1, h - 1, WOOD_LO);
  R.box(x, y, h - 1, w, d, 1, colour);
}

/** a round table with a cloth down to the floor */
export function roundTable(R, cx, cy, r, { h = 7, colour = B.commons } = {}) {
  const c = shades(colour), rr = r * S, top = h * S;
  R.piece(cx + cy, (p) => {
    const at = (dx, dy, z, col) => { const [sx, sy] = project(cx * S + dx, cy * S + dy, z); p.set(sx, sy, col); };
    for (let dx = -rr; dx <= rr; dx++) for (let dy = -rr; dy <= rr; dy++) {
      if (dx * dx + dy * dy > rr * rr) continue;
      // the cloth hangs in folds
      for (let z = 0; z < top; z++) at(dx, dy, z, (dx - dy + 400) % 6 < 3 ? (dx > dy ? c.right : c.left) : darken(dx > dy ? c.right : c.left, 0.08));
    }
    for (let dx = -rr; dx <= rr; dx++) for (let dy = -rr; dy <= rr; dy++) {
      const q = Math.hypot(dx, dy);
      if (q > rr) continue;
      at(dx, dy, top, q > rr - 2 ? B.gold : q > rr - 4 ? darken(c.top, 0.1) : c.top);
    }
  });
}

export const chair = (R, x, y, colour = B.lords, back = 'y') => {
  R.box(x, y, 0, 3, 3, 3, colour);
  if (back === 'y') R.box(x, y, 3, 3, 1, 4, colour); else R.box(x, y, 3, 1, 3, 4, colour);
};

export function armchair(R, x, y, colour = B.teal) {
  R.box(x, y, 0, 7, 7, 4, colour);
  R.box(x, y, 4, 7, 2, 5, colour);
  R.box(x, y + 2, 4, 2, 5, 2, colour);
  R.box(x + 5, y + 2, 4, 2, 5, 2, colour);
}

export function desk(R, x, y, w = 10, d = 5) {
  R.box(x, y, 0, w, d, 6, WOOD, (f) => { for (let u = 1; u < w - 1; u++) for (const v of [1, 3]) f.left(u, v, WOOD_LO); f.left(Math.floor(w / 2), 2, B.gold); });
}

/** a freestanding bookcase, its books facing down-left */
export function bookcase(R, x, y, w = 10, h = 16) {
  const cols = [B.lords, B.teal, B.mustard, B.plum, B.sky, B.commons, B.coral, B.paper];
  R.box(x, y, 0, w, 3, h, { top: WOOD_HI, left: WOOD_LO, right: darken(WOOD_LO, 0.25) }, (f) => {
    for (let v0 = 1; v0 + 4 <= h; v0 += 5) for (let u = 1; u < w - 1; u++) {
      const tall = 3 + ((u * 5 + v0 + x) % 2);
      for (let k = 0; k < tall; k++) f.left(u, v0 + k, cols[(u * 7 + v0 * 3 + x) % cols.length]);
    }
  });
}

export function plant(R, x, y, big = false) {
  R.box(x, y, 0, 3, 3, 3, B.coral, (f) => { for (let u = 0; u < 3; u++) f.left(u, 2, darken(B.coral, 0.15)); });
  R.piece(x + y + 3, (p) => {
    const tips = big ? [[1, 1, 11], [-1, 1, 8], [3, 1, 8], [1, -1, 9], [1, 3, 7], [0, 0, 6], [2, 2, 6]] : [[1, 1, 7], [0, 1, 5], [2, 1, 5]];
    // each frond is a short curve of leaf pixels from the pot up to its tip
    for (const [tx, ty, tz] of tips) for (let t = 0; t <= 1; t += 0.08) {
      const fx = (x + 1 + (tx - 1) * t * t) * S, fy = (y + 1 + (ty - 1) * t * t) * S, fz = (3 + (tz - 3) * t) * S;
      const [sx, sy] = project(Math.round(fx), Math.round(fy), Math.round(fz));
      p.set(sx, sy, t > 0.8 ? B.leafHi : B.leaf); p.set(sx + 1, sy, B.leafMid); p.set(sx, sy + 1, B.leafLo);
    }
  });
}

/** a standing lamp with a warm shade */
export function lamp(R, x, y) {
  R.box(x, y, 0, 1, 1, 12, B.black);
  R.box(x - 1, y - 1, 12, 3, 3, 3, { top: '#fff6d0', left: '#ffe39a', right: '#ffd56b' });
}

/** a stack of things: boxes, papers, coins */
export function stack(R, x, y, n, colour, { w = 3, d = 3, h = 1 } = {}) {
  for (let i = 0; i < n; i++) R.box(x + (i % 2 ? 0.5 : 0), y, i * h, w, d, h, Array.isArray(colour) ? colour[i % colour.length] : colour);
}

// ── people ──────────────────────────────────────────────────────────────

/** someone sitting down: just head and shoulders, in a coat of the given colour */
export function sitter(coat, i = 0) {
  const skin = SKIN[i % SKIN.length], hair = HAIR[(i * 5 + 2) % HAIR.length];
  const small = { pix: new Pix().stamp(['.hhh.', 'hsssh', '.sss.', 'ccccc', 'ccccc'], { h: hair, s: skin, c: coat }), anchor: [2, 4] };
  const s = upscale(small, S);
  // a face, a collar and a shaded shoulder, at the finer scale
  s.pix.set(3, 3, B.ink); s.pix.set(6, 3, B.ink);
  s.pix.set(4, 6, B.paper); s.pix.set(5, 6, B.paper);
  for (let y = 6; y < 10; y++) for (const x of [8, 9]) s.pix.set(x, y, darken(coat, 0.18));
  return { ...s, fine: true };
}

/** seat a row of people from (x, y), stepping by (dx, dy); `coat(i)` picks each one's colour */
export function seatRow(R, x, y, z, n, dx, dy, coat, skip = 0.12) {
  for (let i = 0; i < n; i++) {
    if (hash(x * 7 + i, y * 3 + z) < skip) continue;
    const c = typeof coat === 'function' ? coat(i) : coat;
    R.sprite(sitter(c, Math.floor(hash(i, x + y * 5) * 97)), x + i * dx, y + i * dy, z, x + i * dx + y + i * dy + 1.5);
  }
}
