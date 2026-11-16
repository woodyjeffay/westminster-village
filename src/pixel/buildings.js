// A pixel sprite for every building on the map. Each is built from
// isometric blocks (see kit.js) with windows, doors and trim painted onto its
// walls, and returns { pix, anchor } like the other sprites: `anchor` is the
// pixel over the middle of its footprint, on the ground.

import { Pix, box, wallDisc, shades, darken, lighten, P, scale, atScale } from './kit.js';
import { C, bigBen } from './sprites.js';

export const B = {
  ...C,
  window: '#4a5b8c', pane: '#5c6f9f',
  lords: '#d0564f', commons: '#4f9d6a', slate: '#8796b4', brick: '#b5654e', no10: '#3d3134',
  white: '#f4efe2', paleBlue: '#cfe0f2', cream: '#f3e2bb', pink: '#efc2c0', coral: '#e8876a',
  plum: '#9a6ea6', teal: '#5aa7a0', mustard: '#e3b54d', sky: '#7ab8e0', wood: '#b07c4f', woodLo: '#7d5436',
  redbox: '#d23c3c', door: '#6b4230', black: '#2f2a33', orange: '#f2a04c', paper: '#fffaf0',
};

// ── building blocks ─────────────────────────────────────────────────────

/** the walls of a building: a box in one material */
const walls = (pix, x, y, z, w, d, h, colour) => box(pix, x, y, z, w, d, h, { ...shades(colour), corner: lighten(colour, 0.35) });

/** a stepped roof. 'hip' slopes on all four sides; 'gable' has a ridge running along x, 'ridgeY' along y */
function roof(pix, x, y, z, w, d, colour, type = 'hip', step = 2) {
  const c = shades(colour);
  let i = 0;
  while (true) {
    const ix = type === 'gable' ? 0 : i, iy = type === 'ridgeY' ? 0 : i;
    const ww = w - ix * 2, dd = d - iy * 2;
    if (ww < 2 || dd < 2) break;
    box(pix, x + ix, y + iy, z + i * step, ww, dd, step, c);
    i++;
  }
  return z + i * step;
}

/** a row of windows along a wall, `every` apart, `rows` storeys high */
function windows(wall, { from = 2, to, every = 4, v0 = 3, rows = 1, storey = 7, h = 3, arch = false } = {}) {
  for (let r = 0; r < rows; r++) for (let u = from; u + 1 < to; u += every) {
    const v = v0 + r * storey;
    for (let k = 0; k < h; k++) { wall(u, v + k, k === h - 1 ? B.pane : B.window); wall(u + 1, v + k, k === h - 1 ? B.pane : B.window); }
    if (arch) { wall(u, v + h, B.pane); wall(u + 1, v + h, B.pane); }
  }
}

function door(wall, u, { colour = B.door, w = 3, h = 5, knob = B.gold, fan = false } = {}) {
  for (let i = 0; i < w; i++) for (let k = 0; k < h; k++) wall(u + i, k, colour);
  wall(u + w - 1, 2, knob);
  if (fan) for (let i = 0; i < w; i++) wall(u + i, h, B.pane);
}

const flag = (pix, sx, sy, colour) => {
  const k = scale();
  for (let j = 0; j < 9 * k; j++) pix.set(sx, sy - j, B.black);
  for (let i = 1; i <= 4 * k; i++) for (let j = 6 * k; j <= 8 * k; j++) pix.set(sx + i, sy - j + (i > 2 * k ? k : 0), colour);
};

const done = (pix, anchor, sh = [0, 0, 0, 0]) => {
  pix.outline();
  if (sh[2]) pix.shadow(sh[0], sh[1], sh[2] * scale(), sh[3] * scale());
  return { pix, anchor };
};

// ── the Palace ──────────────────────────────────────────────────────────
// Honey-coloured gothic stone, ribbed with buttresses, tall pointed windows,
// a fringe of pinnacles and steep slate roofs, the same stone as Big Ben, so
// the Lords, the Commons and the clock tower read as one Palace.

const HONEY = '#ecc988', SLATE = '#7d8ca6';

function gothic(pix, x, y, z, w, d, h) {
  const b = walls(pix, x, y, z, w, d, h, HONEY);
  const rib = lighten(HONEY, 0.42), deep = darken(HONEY, 0.16);
  for (const [wall, len] of [[b.left, w], [b.right, d]]) {
    for (let u = 0; u < len; u++) {
      if (u % 3 === 1) for (let v = 0; v < h - 1; v++) wall(u, v, rib); // a buttress
      if (u % 3 === 2) for (let v0 = 2; v0 + 5 < h; v0 += 6) {
        for (let k = 0; k < 4; k++) wall(u, v0 + k, k === 3 ? B.pane : B.window); // a tall pointed window
        wall(u, v0 + 4, deep);
      }
      wall(u, h - 1, B.gold);
    }
  }
  // a fringe of pinnacles along both front edges
  for (let i = 1; i < w; i += 3) box(pix, x + i, y + d - 1, z + h, 1, 1, 3, shades(rib));
  for (let i = 1; i < d; i += 3) box(pix, x + w - 1, y + i, z + h, 1, 1, 3, shades(rib));
  return b;
}

function slateRoof(pix, x, y, z, w, d, type = 'gable') {
  return roof(pix, x, y, z, w, d, SLATE, type, 2);
}

/** the House of Lords: a long gothic front on the river, Victoria Tower at its far end */
export function lords() {
  const pix = new Pix();
  // Victoria Tower, square and tall, at the far end of the wing
  box(pix, -1, -13, 0, 14, 14, 2, shades(B.stoneLo));
  const t = gothic(pix, 0, -12, 2, 12, 12, 50);
  for (let u = 4; u < 8; u++) for (let v = 0; v < 8; v++) t.right(u, v, v > 6 && (u === 4 || u === 7) ? HONEY : '#3b3550'); // the royal gateway
  for (const [cx, cy] of [[0, -12], [10, -12], [0, -2], [10, -2]]) {
    gothic(pix, cx, cy, 52, 2, 2, 6);
    roof(pix, cx, cy, 58, 2, 2, B.gold, 'hip', 2);
  }
  const [fx, fy] = P(6, -6, 52);
  flagUnion(pix, fx, fy);
  // the wing, its long row of windows facing the river
  box(pix, -1, -1, 0, 14, 32, 2, shades(B.stoneLo));
  gothic(pix, 0, 0, 2, 12, 30, 18);
  slateRoof(pix, 0, 0, 20, 12, 30, 'ridgeY');
  // a red pennant: the Lords' colour
  const [px, py] = P(6, 26, 30);
  flag(pix, px, py, B.lords);
  return done(pix, P(6, 10, 0), [...P(8, 12, 0), 36, 12]);
}

/** the House of Commons: a gothic front on the river, the Central Lobby's spire rising from the middle */
export function commons() {
  const pix = new Pix();
  box(pix, -1, -1, 0, 14, 34, 2, shades(B.stoneLo));
  gothic(pix, 0, 0, 2, 12, 32, 18);
  slateRoof(pix, 0, 0, 20, 12, 32, 'ridgeY');
  // little turrets at each end
  for (const y of [0, 30]) { gothic(pix, 9, y, 20, 3, 2, 8); roof(pix, 9, y, 28, 3, 2, SLATE, 'hip', 2); }
  // the Central Lobby: a lantern rising out of the roof, and a tall, slender spire
  gothic(pix, 2, 12, 20, 8, 8, 16);
  let z = 36;
  for (const [s, h] of [[8, 4], [6, 5], [4, 6], [2, 6]]) { const o = (8 - s) / 2; box(pix, 2 + o, 12 + o, z, s, s, h, shades(SLATE)); z += h; }
  box(pix, 5, 15, z, 2, 2, 3, shades(B.gold));
  const [px, py] = P(6, 16, z + 3);
  flag(pix, px, py, B.commons);
  return done(pix, P(6, 16, 0), [...P(8, 18, 0), 34, 11]);
}

/** a little Union flag on a pole, for Victoria Tower */
function flagUnion(pix, sx, sy) {
  const k = scale();
  for (let j = 0; j < 12 * k; j++) pix.set(sx, sy - j, B.black);
  const w = 7 * k, h = 4 * k, top = sy - 12 * k;
  for (let i = 1; i <= w; i++) for (let j = 0; j < h; j++) {
    const cx = Math.abs(i - w / 2) < k * 0.8, cy = Math.abs(j - h / 2 + 0.5) < k * 0.6;
    const diag = Math.abs((i / w) * h - j) < k * 0.6 || Math.abs((1 - i / w) * h - j) < k * 0.6;
    pix.set(sx + i, top + j, cx || cy ? B.redbox : diag ? B.paper : '#2f4f9a');
  }
}

export function committees() {
  const pix = new Pix();
  const W = 24, D = 16;
  const body = walls(pix, 0, 0, 0, W, D, 14, B.cream);
  windows(body.left, { from: 2, to: W - 1, every: 4, v0: 8, h: 3 });
  for (const u of [3, 10, 17]) door(body.left, u, { colour: B.commons });
  windows(body.right, { from: 2, to: D - 1, every: 4, v0: 3, rows: 2, storey: 5, h: 3 });
  for (let u = 0; u < W; u++) body.left(u, 13, B.gold);
  for (let u = 0; u < D; u++) body.right(u, 13, B.gold);
  roof(pix, 0, 0, 14, W, D, B.slate, 'hip');
  return done(pix, P(W / 2, D / 2, 0), [...P(W / 2 + 3, D / 2 + 3, 0), 20, 7]);
}

export { bigBen };

// ── Whitehall ───────────────────────────────────────────────────────────

/**
 * Downing Street: a black-brick Georgian terrace. Number 10 has the famous
 * black door in a white doorcase, a fanlight, the lantern above, a lion's-head
 * knocker, and black railings along the front.
 */
export function downing() {
  const pix = new Pix();
  const W = 12, D = 36, H = 26;
  const body = walls(pix, 0, 0, 0, W, D, H, B.no10);
  const front = body.right, side = body.left;
  // the odd lighter brick
  for (let i = 0; i < 40; i++) front((i * 7) % D, (i * 11) % H, '#4a3c40');
  // a white band between ground floor and first floor, and a cornice
  for (let u = 0; u < D; u++) { front(u, 8, B.white); front(u, H - 1, B.white); }
  for (let u = 0; u < W; u++) { side(u, 8, B.white); side(u, H - 1, B.white); }
  // white-framed sash windows
  const sash = (wall, u, v, h = 5) => {
    for (let k = -1; k <= h; k++) { wall(u - 1, v + k, B.white); wall(u + 2, v + k, B.white); }
    for (let i = -1; i <= 2; i++) { wall(u + i, v - 1, B.white); wall(u + i, v + h, B.white); }
    for (let k = 0; k < h; k++) { wall(u, v + k, k === 2 ? B.white : k > 2 ? B.pane : B.window); wall(u + 1, v + k, k === 2 ? B.white : k > 2 ? B.pane : B.window); }
  };
  for (const v of [11, 18]) for (const u of [3, 8, 14, 21, 27, 32]) sash(front, u, v);
  for (const u of [3, 8, 27, 32]) sash(front, u, 2, 4);
  for (const v of [11, 18]) for (const u of [3, 8]) sash(side, u, v);
  // Number 10's door: black, in a white doorcase with a fanlight
  for (let v = 0; v < 12; v++) { front(14, v, B.white); front(21, v, B.white); }
  for (let u = 13; u <= 22; u++) front(u, 12, B.white);
  for (let u = 15; u <= 20; u++) for (let v = 0; v < 9; v++) front(u, v, '#17141a');
  for (let u = 16; u <= 19; u++) { front(u, 10, B.pane); front(u, 11, u === 16 || u === 19 ? B.white : B.pane); }
  for (let u = 15; u <= 20; u++) front(u, 9, B.white);
  // the number, the knocker and the letterbox
  for (let v = 5; v <= 7; v++) front(16, v, B.white);
  for (const [u, v] of [[18, 5], [18, 6], [18, 7], [19, 5], [19, 7], [20, 5], [20, 6], [20, 7]]) front(u, v, B.white);
  front(17, 3, B.gold); front(17, 2, B.gold); front(18, 2, B.gold);
  // steps up to the door, and the lantern above it on its bracket (the front wall's u runs from y = D−1 down)
  box(pix, W, D - 23, 0, 2, 10, 1, shades('#c9c1b2'));
  box(pix, W, D - 19, 14, 2, 2, 3, { top: B.black, left: '#fff6d0', right: '#ffe39a' });
  box(pix, W, D - 19, 17, 2, 2, 1, shades(B.black));
  // a low slate roof with three chimney stacks
  roof(pix, 0, 0, H, W, D, B.slate, 'hip');
  for (const y of [4, 16, 28]) {
    walls(pix, 4, y, H + 2, 3, 4, 5, B.brick);
    for (const dy of [0, 2]) box(pix, 5, y + dy, H + 7, 1, 1, 1, shades(B.coral));
  }
  // black railings with gold tips, either side of the steps
  const k = scale();
  for (let u = 1; u < D; u += 1.5) {
    if (u > 12 && u < 23) continue;
    const [rx, ry] = P(W + 2.5, D - 1 - u, 0);
    for (let j = 1; j < 5 * k; j++) pix.set(Math.round(rx), ry - j, B.black);
    pix.set(Math.round(rx), ry - 5 * k, B.gold);
  }
  return done(pix, P(W / 2, D / 2, 0), [...P(W / 2 + 3, D / 2 + 3, 0), 22, 7]);
}

// a classical front: columns along the front, a pediment above
function temple(wallColour, roofColour, { mirror = false } = {}) {
  const pix = new Pix();
  const W = 30, D = 18;
  box(pix, -2, -2, 0, W + 4, D + 4, 2, shades(B.stoneLo));
  const body = walls(pix, 0, 0, 2, W, D, 15, wallColour);
  // columns: light stripes with shadowed gaps
  for (let u = 2; u < W - 1; u += 4) for (let v = 0; v < 13; v++) { body.left(u, v, B.white); body.left(u + 1, v, lighten(wallColour, 0.5)); body.left(u + 2, v, darken(wallColour, 0.15)); }
  for (let u = 1; u < D; u += 4) for (let v = 0; v < 13; v++) { body.right(u, v, lighten(wallColour, 0.3)); body.right(u + 1, v, darken(wallColour, 0.3)); }
  for (let u = 0; u < W; u++) body.left(u, 13, B.gold);
  for (let u = 0; u < D; u++) body.right(u, 13, B.gold);
  if (mirror) {
    for (let u = 11; u < 19; u++) for (let v = 0; v < 13; v++) body.left(u, v, wallColour);
    wallDisc(body.left, 15, 6, 5, '#9fd6e8', B.gold);
    body.left(13, 8, B.white); body.left(14, 9, B.white);
  } else {
    door(body.left, 14, { colour: B.door, h: 7 });
  }
  const top = roof(pix, 0, 0, 17, W, D, roofColour, 'gable');
  box(pix, W / 2 - 1, D / 2 - 1, top, 2, 2, 3, shades(B.gold));
  return { pix, W, D, body };
}

export function cabinet() {
  const { pix, W, D } = temple(B.white, B.slate);
  // red boxes waiting on the step
  for (const [x, y] of [[W - 6, D + 1], [W - 3, D + 1]]) box(pix, x, y, 0, 2, 2, 2, shades(B.redbox));
  return done(pix, P(W / 2, D / 2, 0), [...P(W / 2 + 4, D / 2 + 4, 0), 26, 9]);
}

export function opposition() {
  const { pix, W, D } = temple(B.paleBlue, B.sky, { mirror: true });
  return done(pix, P(W / 2, D / 2, 0), [...P(W / 2 + 4, D / 2 + 4, 0), 26, 9]);
}

// ── the river ───────────────────────────────────────────────────────────

export function pier() {
  const pix = new Pix();
  const W = 26, D = 14;
  for (const [x, y] of [[1, D - 2], [W - 3, D - 2], [W - 3, 1]]) box(pix, x, y, -6, 2, 2, 6, shades(B.woodLo));
  const deck = box(pix, 0, 0, 0, W, D, 2, shades(B.wood));
  for (let u = 1; u < W; u += 3) for (let k = 0; k < D; k++) deck.top(u, k, darken(B.wood, 0.12));
  const hut = walls(pix, 3, 2, 2, 9, 8, 9, B.paper);
  windows(hut.left, { from: 2, to: 8, every: 4, v0: 4, h: 3 });
  roof(pix, 2, 1, 11, 11, 10, B.teal, 'hip');
  // a life ring on the front post
  const [rx, ry] = P(W - 2, D, 5);
  for (const [dx, dy] of [[-1, -1], [0, -2], [1, -1], [1, 0], [0, 1], [-1, 0]]) pix.set(rx + dx, ry + dy, B.orange);
  return done(pix, P(W / 2, D / 2, 0));
}

// ── the south bank ──────────────────────────────────────────────────────

function stall(pix, x, y, colour) {
  for (const [px, py] of [[0, 0], [7, 0], [0, 5], [7, 5]]) box(pix, x + px, y + py, 0, 1, 1, 9, shades(B.woodLo));
  box(pix, x, y + 3, 0, 8, 3, 3, shades(B.wood));
  for (let k = 0; k < 3; k++) box(pix, x + 1 + k * 2, y + 4, 3, 1, 1, 1, shades(k === 1 ? colour : B.paper));
  const aw = box(pix, x - 1, y - 1, 9, 10, 8, 2, shades(colour));
  for (let u = 0; u < 10; u += 2) for (let v = 0; v < 8; v++) aw.top(u, v, B.paper);
  for (let u = 0; u < 10; u += 2) { aw.left(u, 0, B.paper); aw.left(u, 1, B.paper); }
}

export function thinktanks() {
  const pix = new Pix();
  stall(pix, 0, 0, B.sky);
  stall(pix, 12, 4, B.coral);
  stall(pix, 24, 8, B.teal);
  return done(pix, P(16, 8, 0), [...P(18, 10, 0), 26, 8]);
}

export function library() {
  const pix = new Pix();
  const W = 26, D = 18;
  const body = walls(pix, 0, 0, 0, W, D, 15, B.cream);
  windows(body.left, { from: 2, to: 8, every: 4, v0: 3, rows: 2, storey: 6, h: 3 });
  windows(body.left, { from: 18, to: 25, every: 4, v0: 3, rows: 2, storey: 6, h: 3 });
  wallDisc(body.left, 13, 10, 3, B.window, B.woodLo);
  door(body.left, 12, { colour: B.plum, h: 6 });
  // a sign: an open book
  for (const [u, v, c] of [[10, 7, B.paper], [11, 7, B.paper], [15, 7, B.paper], [16, 7, B.paper], [13, 6, B.plum]]) body.left(u, v, c);
  // books in the side window
  for (let u = 3; u < D - 3; u++) for (let v = 4; v < 9; v++) body.right(u, v, v === 8 ? B.woodLo : [B.lords, B.teal, B.mustard, B.plum, B.sky][(u + v) % 5]);
  roof(pix, 0, 0, 15, W, D, B.brick, 'gable');
  walls(pix, W - 7, 4, 21, 3, 3, 8, B.brick);
  return done(pix, P(W / 2, D / 2, 0), [...P(W / 2 + 3, D / 2 + 3, 0), 22, 8]);
}

export function quangos() {
  const pix = new Pix();
  // oddly sized huts, each in its own colour
  const huts = [
    [0, 0, 7, 7, 16, B.cream, B.plum, 'hip'],
    [10, 2, 11, 9, 7, B.white, B.mustard, 'gable'],
    [24, 6, 8, 8, 10, B.paleBlue, B.teal, 'hip'],
    [6, 13, 6, 6, 6, B.pink, B.coral, 'hip'],
    [17, 15, 9, 7, 9, B.cream, B.lords, 'gable'],
  ];
  for (const [x, y, w, d, h, wall, top, type] of huts) {
    const b = walls(pix, x, y, 0, w, d, h, wall);
    door(b.left, Math.floor(w / 2) - 1, { colour: darken(top, 0.2), w: 2, h: Math.min(4, h - 2) });
    if (h > 8) windows(b.right, { from: 2, to: d - 1, every: 3, v0: h - 5, h: 2 });
    roof(pix, x, y, h, w, d, top, type);
  }
  return done(pix, P(16, 12, 0), [...P(18, 14, 0), 26, 9]);
}

export function planning() {
  const pix = new Pix();
  const W = 22, D = 16;
  // the crane, behind
  const crane = shades(B.mustard);
  box(pix, -4, -4, 0, 1, 1, 38, crane);
  box(pix, -10, -4, 38, 32, 1, 1, crane);
  box(pix, -10, -5, 36, 3, 3, 3, shades('#5a5566'));
  { const [x, y] = P(18, -3, 38); for (let k = 1; k < 14 * scale(); k++) pix.set(x, y + k, B.black); box(pix, 17, -4, 22, 3, 3, 3, shades(B.coral)); }
  const body = walls(pix, 0, 0, 0, W, D, 13, '#d9d3c4');
  windows(body.left, { from: 2, to: W - 1, every: 4, v0: 7, h: 3 });
  door(body.left, 3);
  windows(body.right, { from: 2, to: D - 1, every: 4, v0: 3, rows: 2, storey: 5, h: 3 });
  box(pix, 0, 0, 13, W, D, 1, shades('#b9b2a2'));
  // a teetering pile of paper on the roof
  for (let k = 0; k < 4; k++) box(pix, 6 + (k % 2), 5, 14 + k * 2, 6, 5, 2, shades(B.paper));
  return done(pix, P(W / 2, D / 2, 0), [...P(W / 2 + 3, D / 2 + 3, 0), 20, 7]);
}

export function signpost() {
  const pix = new Pix();
  box(pix, 0, 0, 0, 2, 2, 22, shades(B.wood));
  // arms pointing every which way
  const arm = (z, dir, len, c) => box(pix, dir > 0 ? 1 : 0, dir < 0 ? 1 : 0, z, dir > 0 ? len : 1, dir < 0 ? len : 1, 2, shades(c));
  arm(19, 1, 9, B.paper); arm(15, -1, 9, B.paper); arm(11, 1, 7, B.mustard);
  return done(pix, P(1, 1, 0), [...P(2, 2, 0), 6, 2]);
}

export function yourOffice() {
  const pix = new Pix();
  const W = 18, D = 14;
  const body = walls(pix, 0, 0, 0, W, D, 10, B.pink);
  windows(body.left, { from: 2, to: 7, every: 4, v0: 4, h: 3 });
  windows(body.left, { from: 12, to: W - 1, every: 4, v0: 4, h: 3 });
  door(body.left, 8, { colour: B.teal });
  // a window box of flowers
  for (let u = 12; u < 16; u++) body.left(u, 3, u % 2 ? B.coral : B.leafHi);
  windows(body.right, { from: 3, to: D - 2, every: 5, v0: 4, h: 3 });
  roof(pix, 0, 0, 10, W, D, B.coral, 'gable');
  walls(pix, 3, 3, 16, 3, 3, 5, B.brick);
  const [fx, fy] = P(W, D + 2, 0);
  flag(pix, fx, fy, B.coral);
  return done(pix, P(W / 2, D / 2, 0), [...P(W / 2 + 3, D / 2 + 3, 0), 16, 6]);
}

// buildings are drawn at twice the scale of everything else
const big = (fn) => () => atScale(2, fn);
export const BUILDINGS = Object.fromEntries(Object.entries({
  lords, commons, committees, 'big-ben': bigBen, downing, cabinet, opposition,
  thames: pier, thinktanks, library, quangos, planning, signpost, 'your-office': yourOffice,
}).map(([id, fn]) => [id, big(fn)]));
