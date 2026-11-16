// A kit for the insides of buildings: cosy cutaway rooms in the same
// isometric pixel art as the map. A room is a floor and two back walls, with
// furniture standing on it. Each piece is drawn on its own, outlined, then
// stacked back to front, so everything stays crisp where pieces overlap.
//
// Room coordinates: x runs down-right, y runs down-left, z is up; (0, 0) is
// the far corner where the two back walls meet. One unit is one pixel.

import { Pix, box, project, shades, lighten, darken } from './kit.js';
import { B } from './buildings.js';

export { B };
export const WOOD = '#b98556', WOOD_LO = '#8a5c3b', WOOD_HI = '#d9a877';
const SKIN = ['#f6d2b0', '#d9a27a', '#9a6646', '#f0c39a'];
const HAIR = ['#5a3a2a', '#2f2a33', '#b8b4c4', '#c0703c', '#e8d07a', '#3d2a22'];

const hash = (a, b) => { let h = (a * 73856093) ^ (b * 19349663); h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/**
 * Start a room. `floor` is two colours and `pattern` how they're laid
 * ('boards', 'check', 'plain' or 'grass'); `wall` and `dado` colour the walls
 * (leave `wall` out for somewhere outdoors).
 */
export function makeRoom({ w = 44, d = 44, h = 28, floor = [WOOD_HI, WOOD], pattern = 'boards', wall = '#f3e2c4', dado = null } = {}) {
  const pix = new Pix();
  const items = [], actors = [];
  const set = (x, y, z, c) => { const [sx, sy] = project(x, y, z); pix.set(sx, sy, c); };

  // the floor, with a slab of thickness along the two front edges
  for (let x = 0; x < w; x++) for (let y = 0; y < d; y++) {
    let c = floor[0];
    if (pattern === 'boards') c = y % 4 === 3 ? darken(floor[1], 0.12) : floor[(y >> 2) % 2];
    else if (pattern === 'check') c = floor[((x >> 2) + (y >> 2)) % 2];
    else if (pattern === 'grass') c = hash(x, y) < 0.06 ? lighten(floor[0], 0.3) : hash(y, x) < 0.05 ? floor[1] : floor[0];
    set(x, y, -1, c);
  }
  const edge = pattern === 'grass' ? ['#c48d59', '#956340'] : [darken(floor[1], 0.25), darken(floor[1], 0.4)];
  for (let z = -4; z < -1; z++) { for (let x = 0; x < w; x++) set(x, d - 1, z, edge[0]); for (let y = 0; y < d; y++) set(w - 1, y, z, edge[1]); }

  // the two back walls
  if (wall) {
    const lo = dado || darken(wall, 0.1);
    for (let z = 0; z <= h; z++) {
      const band = z === h ? lighten(wall, 0.5) : z === 0 ? darken(lo, 0.3) : z < 8 ? lo : z === 8 ? darken(lo, 0.18) : wall;
      for (let y = 0; y < d; y++) set(-1, y, z, z === h ? band : darken(band, 0.1));
      for (let x = -1; x < w; x++) set(x, -1, z, band);
    }
  }

  const R = {
    pix, w, d, h, actors,
    /** paint straight onto a wall: `wallX` is the wall on the left of the screen (y runs along it), `wallY` the one on the right (x runs along it) */
    wallX: (y, z, c) => set(-1, y, z, darken(c, 0.1)),
    wallY: (x, z, c) => set(x, -1, z, c),
    floor: (x, y, c) => set(x, y, -1, c),

    /** add a piece of furniture: `draw(p)` draws it into its own layer, which is then outlined */
    piece(depth, draw) {
      const p = new Pix();
      draw(p);
      p.outline();
      items.push({ depth, p });
    },
    /** a plain box, with an optional `paint(faces)` for details */
    box(x, y, z, bw, bd, bh, colour, paint) {
      R.piece(x + bw / 2 + y + bd / 2 + z * 0.01, (p) => { const f = box(p, x, y, z, bw, bd, bh, typeof colour === 'string' ? shades(colour) : colour); paint?.(f, p); });
    },
    /** stand a sprite on the floor at (x, y) */
    sprite(s, x, y, z = 0, depth = x + y) {
      const [sx, sy] = project(Math.round(x), Math.round(y), Math.round(z));
      const p = new Pix();
      for (const [px, py, c] of s.pix.each()) if (c !== 'shadow') p.set(px - s.anchor[0] + sx, py - s.anchor[1] + sy, c);
      items.push({ depth, p });
    },
    /** someone or something that moves or can be talked to; drawn on top of the room */
    actor(a) { const [sx, sy] = project(Math.round(a.x), Math.round(a.y), Math.round(a.z || 0)); actors.push({ ...a, sx, sy }); },

    finish() {
      items.sort((a, b) => a.depth - b.depth);
      for (const { p } of items) for (const [x, y, c] of p.each()) pix.set(x, y, c);
      pix.outline();
      return { pix, actors };
    },
  };
  return R;
}

// ── things on the walls ─────────────────────────────────────────────────

const wallOf = (R, on) => (on === 'x' ? R.wallX : R.wallY);

/** a window with a view of the sky, a frame and curtains. `on` is 'x' or 'y' (which wall), `at` how far along */
export function window_(R, on, at, { z = 11, w = 8, h = 10, curtain = B.lords, sky = '#bfe6f2' } = {}) {
  const W = wallOf(R, on);
  for (let u = -1; u <= w; u++) for (let v = -1; v <= h; v++) {
    const frame = u === -1 || u === w || v === -1 || v === h || u === Math.floor(w / 2) || v === Math.floor(h / 2);
    W(at + u, z + v, frame ? B.paper : v > h * 0.7 && (u + v) % 5 < 2 ? '#ffffff' : sky);
  }
  if (curtain) for (let v = -2; v <= h + 1; v++) for (const u of [-3, -2, w + 1, w + 2]) W(at + u, z + v, (u + v) % 2 ? curtain : darken(curtain, 0.15));
  for (let u = -3; u <= w + 2; u++) W(at + u, z + h + 2, WOOD_LO);
}

/** a framed picture */
export function picture(R, on, at, { z = 14, w = 6, h = 6, frame = B.gold, colours = ['#8fc0dd', '#7cbd57'] } = {}) {
  const W = wallOf(R, on);
  for (let u = -1; u <= w; u++) for (let v = -1; v <= h; v++) {
    const edge = u === -1 || u === w || v === -1 || v === h;
    W(at + u, z + v, edge ? frame : v < h * 0.4 ? colours[1] : colours[0]);
  }
}

/** a door in a wall */
export function doorway(R, on, at, { w = 7, h = 16, colour = WOOD_LO } = {}) {
  const W = wallOf(R, on);
  for (let u = -1; u <= w; u++) for (let v = 0; v <= h; v++) W(at + u, v, u === -1 || u === w || v === h ? WOOD_HI : (u === 1 || u === w - 2) && v > 2 && v < h - 2 ? darken(colour, 0.15) : colour);
  W(at + (on === 'x' ? 1 : w - 2), 8, B.gold);
}

/** shelves of books painted on a wall, from `from` to `to` along it */
export function wallBooks(R, on, from, to, { z0 = 2, rows = 4 } = {}) {
  const W = wallOf(R, on);
  const cols = [B.lords, B.teal, B.mustard, B.plum, B.sky, B.commons, B.coral, B.paper];
  for (let u = from; u < to; u++) for (let v = z0; v < z0 + rows * 6 + 1; v++) {
    const r = (v - z0) % 6;
    const tall = 3 + Math.floor(hash(u, Math.floor((v - z0) / 6)) * 3);
    W(u, v, u === from || u === to - 1 || r === 0 ? WOOD_LO : r <= tall ? cols[Math.floor(hash(u * 3, Math.floor((v - z0) / 6) * 7) * cols.length)] : darken(WOOD_LO, 0.3));
  }
}

// ── furniture ───────────────────────────────────────────────────────────

/** a rug on the floor */
export function rug(R, x, y, w, d, colour = B.lords, trim = B.gold) {
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) {
    const edge = i === 0 || j === 0 || i === w - 1 || j === d - 1;
    const inner = i === 2 || j === 2 || i === w - 3 || j === d - 3;
    R.floor(x + i, y + j, edge ? darken(colour, 0.2) : inner ? trim : colour);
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
  const c = shades(colour);
  R.piece(cx + cy, (p) => {
    for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) {
      if (dx * dx + dy * dy > r * r + 1) continue;
      for (let z = 0; z < h; z++) { const [sx, sy] = project(cx + dx, cy + dy, z); p.set(sx, sy, dx > dy ? c.right : c.left); }
    }
    for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) {
      const q = dx * dx + dy * dy;
      if (q > r * r + 1) continue;
      const [sx, sy] = project(cx + dx, cy + dy, h);
      p.set(sx, sy, q > (r - 1.5) * (r - 1.5) ? B.gold : c.top);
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
  R.box(x, y, 0, 3, 3, 3, B.coral);
  R.piece(x + y + 3, (p) => {
    const leaves = big ? [[1, 1, 3], [0, 1, 5], [2, 1, 6], [1, 0, 7], [1, 2, 8], [1, 1, 9], [0, 2, 4], [2, 0, 5]] : [[1, 1, 3], [0, 1, 4], [2, 1, 4], [1, 1, 5]];
    for (const [dx, dy, z] of leaves) for (const [ox, oz, c] of [[0, 0, B.leafMid], [-1, 0, B.leaf], [1, 0, B.leafLo], [0, 1, B.leafHi]]) { const [sx, sy] = project(x + dx, y + dy, z + oz); p.set(sx + ox, sy, c); }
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
  const pix = new Pix().stamp(['.hhh.', 'hsssh', '.sss.', 'ccccc', 'ccccc'], { h: hair, s: skin, c: coat });
  pix.outline();
  return { pix, anchor: [2, 4] };
}

/** seat a row of people from (x, y), stepping by (dx, dy); `coat(i)` picks each one's colour */
export function seatRow(R, x, y, z, n, dx, dy, coat, skip = 0.12) {
  for (let i = 0; i < n; i++) {
    if (hash(x * 7 + i, y * 3 + z) < skip) continue;
    const c = typeof coat === 'function' ? coat(i) : coat;
    R.sprite(sitter(c, Math.floor(hash(i, x + y * 5) * 97)), x + i * dx, y + i * dy, z, x + i * dx + y + i * dy + 1.5);
  }
}
