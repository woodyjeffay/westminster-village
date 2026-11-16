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

/** a little Union flag on a pole */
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

/**
 * Finish a building. `o` is the design point over the middle of its footprint
 * (where it stands), `foot` its footprint [x0, y0, x1, y1], and `tag` where
 * its name sign goes (the sign hangs centred below that point). Buildings
 * joined to a neighbour skip the ground shadow, which would fall across it.
 */
const done = (pix, o, foot, { tag, shadow = true } = {}) => {
  pix.outline();
  if (shadow) {
    const [x0, y0, x1, y1] = foot, r = (x1 - x0 + y1 - y0) * 0.62 * scale();
    const [sx, sy] = P((x0 + x1) / 2 + 2, (y0 + y1) / 2 + 2, 0);
    pix.shadow(sx, sy, Math.round(r), Math.round(r / 3));
  }
  return { pix, anchor: P(o[0], o[1], 0), o, foot, tag: tag ? P(tag[0], tag[1], 0) : null };
};

// ── the Palace ──────────────────────────────────────────────────────────
// One long range of honey-coloured gothic stone facing the river: Big Ben at
// the bridge end, then the Commons (green roof), the Central Lobby's spire
// where the two Houses meet, the Lords (red roof), and Victoria Tower. Each
// part is its own building to click, drawn so they join end to end.

const HONEY = '#ecc988', SLATE = '#7d8ca6';
const COMMONS_ROOF = '#5f9c74', LORDS_ROOF = '#b8615a';
const PLINTH = shades(B.stoneLo);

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

/** Big Ben: the clock tower at the bridge end of the Palace */
function bigBenTower() {
  const s = bigBen();
  return { ...s, o: [6, 6], foot: [-1, -1, 13, 13], tag: P(17, 6, 0) };
}

/** the House of Commons: the green-roofed half, with the Central Lobby's spire where it meets the Lords */
export function commons() {
  const pix = new Pix();
  box(pix, -1, -1, 0, 14, 33, 2, PLINTH);
  gothic(pix, 0, 0, 2, 12, 32, 18);
  const top = roof(pix, 0, 0, 20, 12, 32, COMMONS_ROOF, 'ridgeY');
  // the Central Lobby: a lantern rising out of the roof, and a tall, slender spire
  gothic(pix, 2, 23, 20, 8, 8, 16);
  let z = 36;
  for (const [s, h] of [[8, 4], [6, 5], [4, 6], [2, 6]]) { const o = (8 - s) / 2; box(pix, 2 + o, 23 + o, z, s, s, h, shades(SLATE)); z += h; }
  box(pix, 5, 26, z, 2, 2, 3, shades(B.gold));
  // a green pennant: the Commons' colour
  const [fx, fy] = P(6, 8, top);
  flag(pix, fx, fy, B.commons);
  return done(pix, [6, 16], [-1, -1, 13, 32], { tag: [17, 13], shadow: false });
}

/** the House of Lords: the red-roofed half, ending in Victoria Tower */
export function lords() {
  const pix = new Pix();
  box(pix, -1, 0, 0, 14, 43, 2, PLINTH);
  gothic(pix, 0, 0, 2, 12, 30, 18);
  const top = roof(pix, 0, 0, 20, 12, 30, LORDS_ROOF, 'ridgeY');
  // a red pennant: the Lords' colour
  const [px, py] = P(6, 12, top);
  flag(pix, px, py, B.lords);
  // Victoria Tower, square and tall, with the royal gateway and the Union flag
  const t = gothic(pix, 0, 30, 2, 12, 12, 50);
  for (const wall of [t.left, t.right]) for (let u = 4; u < 8; u++) for (let v = 0; v < 9; v++) wall(u, v, v === 8 && (u === 4 || u === 7) ? HONEY : '#3b3550');
  for (const [cx, cy] of [[0, 30], [10, 30], [0, 40], [10, 40]]) {
    gothic(pix, cx, cy, 52, 2, 2, 6);
    roof(pix, cx, cy, 58, 2, 2, B.gold, 'hip', 2);
  }
  const [fx, fy] = P(6, 36, 52);
  flagUnion(pix, fx, fy);
  return done(pix, [6, 15], [-1, 0, 13, 43], { tag: [17, 15], shadow: false });
}

/** Committee Corridor: one long gallery with a door for every committee room */
export function committees() {
  const pix = new Pix();
  const W = 50, D = 8, H = 13;
  box(pix, -1, -1, 0, W + 2, D + 2, 1, PLINTH);
  const b = walls(pix, 0, 0, 1, W, D, H, HONEY);
  const rib = lighten(HONEY, 0.42);
  // door after door, each with a room number plate above and a tall window beside it
  for (let u = 1; u + 5 < W; u += 7) {
    for (let v = 0; v < H - 1; v++) b.left(u, v, rib); // a buttress between rooms
    door(b.left, u + 2, { colour: B.commons, w: 3, h: 6 });
    b.left(u + 3, 7, B.gold);
    for (let v = 3; v < 8; v++) b.left(u + 6, v, v > 5 ? B.pane : B.window);
    for (let v = 9; v < 11; v++) for (const du of [2, 4, 6]) b.left(u + du, v, B.window); // a clerestory above
  }
  for (let u = 0; u < W; u++) b.left(u, H - 1, B.gold);
  for (let u = 0; u < D; u++) b.right(u, H - 1, B.gold);
  // an open archway at the Palace end
  for (let u = 2; u < 6; u++) for (let v = 0; v < 8; v++) b.right(u, v, v === 7 && (u === 2 || u === 5) ? HONEY : '#3b3550');
  roof(pix, 0, 0, H + 1, W, D, SLATE, 'gable', 1);
  // skylights along the ridge
  for (let x = 4; x < W - 2; x += 7) box(pix, x, 2.5, H + 4, 3, 3, 2, { top: B.pane, left: B.window, right: B.window });
  return done(pix, [W / 2, D / 2], [-1, -1, W + 1, D + 1], { tag: [10, D + 5] });
}

// ── Whitehall ───────────────────────────────────────────────────────────
// Downing Street and the Cabinet Office stand side by side as one terrace.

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
  return done(pix, [6, 18], [0, 0, 14, 36], { tag: [17, 18] });
}


/**
 * The Cabinet Office, joined on to Downing Street: white stone, a dark green
 * door with red boxes waiting on the step, and a copper dome over the room
 * with the big round table.
 */
export function cabinet() {
  const pix = new Pix();
  const W = 12, D = 28, H = 24;
  const body = walls(pix, 0, 0, 0, W, D, H, B.white);
  const front = body.right, side = body.left;
  const line = darken(B.white, 0.14);
  // a rusticated ground floor, a band above it, and a gold cornice
  for (let u = 0; u < D; u++) { for (const v of [2, 5]) front(u, v, line); front(u, 8, B.stoneLo); front(u, H - 1, B.gold); }
  for (let u = 0; u < W; u++) { for (const v of [2, 5]) side(u, v, line); side(u, 8, B.stoneLo); side(u, H - 1, B.gold); }
  // two floors of tall windows between pilasters
  for (const v of [10, 17]) {
    for (let u = 2; u + 1 < D; u += 4) for (let k = 0; k < 5; k++) { front(u, v + k, k > 2 ? B.pane : B.window); front(u + 1, v + k, k > 2 ? B.pane : B.window); }
    for (let u = 3; u + 1 < W; u += 5) for (let k = 0; k < 5; k++) { side(u, v + k, k > 2 ? B.pane : B.window); side(u + 1, v + k, k > 2 ? B.pane : B.window); }
  }
  for (let u = 0; u < D; u += 4) for (let v = 9; v < H - 1; v++) front(u, v, lighten(B.white, 0.5));
  // the door, in a stone surround, with a brass plate
  for (let u = 11; u <= 16; u++) for (let v = 0; v < 8; v++) front(u, v, u === 11 || u === 16 || v === 7 ? B.stoneLo : '#2f5d46');
  front(13, 3, B.gold); front(14, 3, B.gold);
  for (const u of [3, 7, 20, 24]) for (let k = 3; k < 6; k++) { front(u, k, B.window); front(u + 1, k, B.window); }
  // steps, and red boxes waiting to go in
  box(pix, W, D - 18, 0, 2, 8, 1, shades('#c9c1b2'));
  for (const y of [D - 21, D - 24]) box(pix, W + 1, y, 0, 2, 2, 2, shades(B.redbox));
  // a parapet, then the drum and copper dome over the Cabinet Room
  box(pix, 0, 0, H, W, D, 1, shades(B.stoneLo));
  const drum = walls(pix, 2, 10, H + 1, 8, 8, 4, B.white);
  for (const wall of [drum.left, drum.right]) for (const u of [1, 3, 5]) { wall(u, 1, B.window); wall(u, 2, B.pane); }
  let z = H + 5;
  for (const [s, h] of [[8, 2], [6, 2], [4, 2], [2, 1]]) { const o = (8 - s) / 2; box(pix, 2 + o, 10 + o, z, s, s, h, shades('#86bfae')); z += h; }
  box(pix, 5.5, 13.5, z, 1, 1, 2, shades(B.gold));
  const [fx, fy] = P(6, 3, H + 1);
  flagUnion(pix, fx, fy);
  return done(pix, [6, 14], [0, 0, 14, 28], { tag: [17, 14], shadow: false });
}

/** the Treasury, at the end of the terrace: sandstone, a great gold coin over the door, and the red Budget box on the step */
export function treasury() {
  const pix = new Pix();
  const W = 12, D = 32, H = 22, SAND = '#e3cf9f';
  const body = walls(pix, 0, 0, 0, W, D, H, SAND);
  const front = body.right, side = body.left;
  const line = darken(SAND, 0.14);
  for (let u = 0; u < D; u++) { for (const v of [2, 5]) front(u, v, line); front(u, 8, B.stoneLo); front(u, H - 1, B.gold); }
  for (let u = 0; u < W; u++) { for (const v of [2, 5]) side(u, v, line); side(u, 8, B.stoneLo); side(u, H - 1, B.gold); }
  // columns between tall windows
  for (let u = 1; u < D; u += 4) for (let v = 9; v < H - 1; v++) front(u, v, lighten(SAND, 0.5));
  for (let u = 3; u + 1 < D; u += 4) for (let k = 0; k < 7; k++) { if (u > 11 && u < 19) continue; front(u, 11 + k, k > 4 ? B.pane : B.window); front(u + 1, 11 + k, k > 4 ? B.pane : B.window); }
  for (let u = 3; u + 1 < W; u += 5) for (let k = 0; k < 7; k++) { side(u, 11 + k, k > 4 ? B.pane : B.window); side(u + 1, 11 + k, k > 4 ? B.pane : B.window); }
  // a great gold coin over the door
  wallDisc(front, 16, 14, 4, B.gold, B.goldLo);
  for (const [u, v] of [[15, 12], [15, 13], [15, 14], [15, 15], [16, 16], [17, 16], [16, 14], [14, 14], [15, 11], [16, 11], [17, 12]]) front(u, v, B.goldLo);
  for (let u = 13; u <= 18; u++) for (let v = 0; v < 8; v++) front(u, v, u === 13 || u === 18 || v === 7 ? B.stoneLo : '#4a3526');
  front(16, 3, B.gold);
  // steps, and the Budget box
  box(pix, W, D - 20, 0, 2, 8, 1, shades('#c9c1b2'));
  box(pix, W + 1, D - 23, 0, 2, 3, 2, shades(B.redbox));
  // a copper roof
  box(pix, 0, 0, H, W, D, 1, shades(B.stoneLo));
  roof(pix, 1, 1, H + 1, W - 2, D - 2, '#86bfae', 'hip', 1);
  return done(pix, [6, 16], [0, 0, 14, 32], { tag: [17, 16], shadow: false });
}

/** the Supreme Court: pale carved stone, a central tower, and the scales of justice over the door */
export function supremeCourt() {
  const pix = new Pix();
  const W = 14, D = 22, H = 15, PALE = '#e9e4d6';
  box(pix, -1, -1, 0, W + 4, D + 2, 1, PLINTH);
  const body = walls(pix, 0, 0, 1, W, D, H, PALE);
  const front = body.right, side = body.left;
  for (let u = 0; u < D; u++) front(u, H - 1, B.stoneLo);
  for (let u = 0; u < W; u++) side(u, H - 1, B.stoneLo);
  for (const u of [2, 5, 15, 18]) for (let k = 0; k < 6; k++) { front(u, 4 + k, k > 3 ? B.pane : B.window); front(u + 1, 4 + k, k > 3 ? B.pane : B.window); }
  for (let u = 3; u + 1 < W; u += 4) for (let k = 0; k < 6; k++) { side(u, 4 + k, k > 3 ? B.pane : B.window); side(u + 1, 4 + k, k > 3 ? B.pane : B.window); }
  roof(pix, 0, 0, H + 1, W, D, SLATE, 'ridgeY', 1);
  // the tower over the entrance
  const t = walls(pix, 8, 7, 1, 7, 8, H + 9, PALE);
  for (let u = 2; u < 6; u++) for (let v = 0; v < 8; v++) t.right(u, v, v === 7 && (u === 2 || u === 5) ? PALE : '#3b3550');
  // the scales of justice, in gold
  for (let u = 1; u < 7; u++) t.right(u, 17, B.gold);
  for (const v of [14, 15, 16, 18]) { t.right(3, v, B.gold); t.right(4, v, B.gold); }
  for (const u of [1, 6]) { t.right(u, 16, B.gold); t.right(u, 15, B.gold); }
  for (const u of [0, 1, 2, 5, 6, 7]) t.right(u, 14, B.goldLo);
  for (let u = 0; u < 8; u++) { t.right(u, H + 8, B.stoneLo); t.left(u < 7 ? u : 6, H + 8, B.stoneLo); }
  for (const [cx, cy] of [[8, 7], [14, 7], [8, 14], [14, 14]]) box(pix, cx, cy, H + 10, 1, 1, 3, shades(lighten(PALE, 0.4)));
  const top = roof(pix, 8, 7, H + 10, 7, 8, SLATE, 'hip', 2);
  const [fx, fy] = P(11.5, 11, top);
  flagUnion(pix, fx, fy);
  box(pix, W + 1, 8, 0, 2, 6, 1, shades('#c9c1b2'));
  return done(pix, [7, 11], [-1, -1, W + 3, D + 1], { tag: [20, 11] });
}

/** Buckingham Palace: a long cream front, the balcony over the central arch, gilded gates, and the flag flying */
export function palace() {
  const pix = new Pix();
  const W = 10, D = 38, H = 18, CREAM = '#f3e8c9';
  const body = walls(pix, 0, 0, 0, W, D, H, CREAM);
  const front = body.right, side = body.left;
  const line = darken(CREAM, 0.12);
  for (let u = 0; u < D; u++) { front(u, 5, line); front(u, H - 1, B.stoneLo); }
  for (let u = 0; u < W; u++) { side(u, 5, line); side(u, H - 1, B.stoneLo); }
  for (const v of [1, 7, 12]) for (let u = 2; u + 1 < D; u += 4) { if (u > 13 && u < 23) continue; for (let k = 0; k < 3; k++) { front(u, v + k, k === 2 ? B.pane : B.window); front(u + 1, v + k, k === 2 ? B.pane : B.window); } }
  for (const v of [1, 7, 12]) for (let u = 2; u + 1 < W; u += 4) for (let k = 0; k < 3; k++) { side(u, v + k, k === 2 ? B.pane : B.window); side(u + 1, v + k, k === 2 ? B.pane : B.window); }
  box(pix, 0, 0, H, W, D, 1, shades(B.stoneLo));
  // the centre steps forward: an arch below, the famous balcony above, a pediment on top
  const mid = walls(pix, W, 14, 0, 2, 10, H + 3, CREAM);
  for (let u = 3; u < 7; u++) for (let v = 0; v < 6; v++) mid.right(u, v, v === 5 && (u === 3 || u === 6) ? CREAM : '#3b3550');
  for (let u = 0; u < 10; u += 3) for (let v = 9; v < H; v++) mid.right(u, v, lighten(CREAM, 0.5));
  for (const u of [1, 4, 7]) for (let k = 0; k < 4; k++) { mid.right(u, 10 + k, B.window); mid.right(u + 1, 10 + k, B.window); }
  box(pix, W + 2, 13, 7, 1, 12, 1, shades(B.stoneLo));
  for (let y = 13; y < 25; y += 2) box(pix, W + 2, y, 8, 1, 1, 1, shades(B.gold));
  roof(pix, W - 2, 14, H + 3, 4, 10, B.stoneLo, 'ridgeY', 1);
  const [fx, fy] = P(W / 2, D / 2, H + 1);
  flagUnion(pix, fx, fy);
  // black railings with gold tips, and gateposts topped with lamps
  const k = scale();
  for (let y = 0; y < D; y += 1.5) {
    if (y > 14 && y < 24) continue;
    const [rx, ry] = P(W + 5, y, 0);
    for (let j = 1; j < 5 * k; j++) pix.set(Math.round(rx), ry - j, B.black);
    pix.set(Math.round(rx), ry - 5 * k, B.gold);
  }
  for (const y of [13, 24]) { box(pix, W + 4.5, y, 0, 2, 2, 7, shades(B.stoneLo)); box(pix, W + 5, y + 0.5, 7, 1, 1, 2, shades(B.gold)); }
  return done(pix, [5, 19], [0, 0, W + 6, D], { tag: [W + 9, 19] });
}

/**
 * The Opposition's headquarters: a navy townhouse with a great megaphone on
 * the roof, aimed across the river at the government, and a lectern and
 * placards outside ready for the next announcement.
 */
export function opposition() {
  const pix = new Pix();
  const W = 26, D = 16, H = 18, NAVY = '#52659a';
  const b = walls(pix, 0, 0, 0, W, D, H, NAVY);
  for (let u = 0; u < W; u++) { b.left(u, 9, B.white); b.left(u, H - 1, B.white); }
  for (let u = 0; u < D; u++) { b.right(u, 9, B.white); b.right(u, H - 1, B.white); }
  windows(b.left, { from: 3, to: W - 2, every: 5, v0: 11, h: 4 });
  windows(b.left, { from: 3, to: 10, every: 5, v0: 3, h: 4 });
  windows(b.left, { from: 18, to: W - 2, every: 5, v0: 3, h: 4 });
  windows(b.right, { from: 3, to: D - 2, every: 5, v0: 3, rows: 2, storey: 8, h: 4 });
  // a coral door with a white surround
  for (let u = 11; u <= 15; u++) for (let v = 0; v < 8; v++) b.left(u, v, u === 11 || u === 15 || v === 7 ? B.white : B.coral);
  b.left(14, 3, B.gold);
  const top = roof(pix, 0, 0, H, W, D, B.slate, 'hip', 1);
  // the megaphone, on a stand, opening towards the river
  box(pix, 12.5, 7, top - 2, 1, 1, 5, shades(B.black));
  for (let i = 0; i < 5; i++) { const sz = 2 + i * 1.5; box(pix, 13 - sz / 2, 3 + i * 2, top + 5 - sz / 2, sz, 2, sz, shades(i === 4 ? B.white : B.coral)); }
  const mouth = box(pix, 9, 13, top + 1, 8, 1, 8, { top: B.white, left: '#3b3550', right: B.stoneLo });
  for (let u = 0; u < 8; u++) for (const v of [0, 7]) { mouth.left(u, v, B.white); mouth.left(v, u, B.white); }
  // outside: a lectern, and placards on sticks
  box(pix, 5, D + 3, 0, 3, 2, 5, shades(B.wood));
  box(pix, 5, D + 3, 5, 3, 2, 1, shades(B.woodLo));
  for (const [x, c] of [[17, B.coral], [22, B.mustard]]) {
    box(pix, x + 1.5, D + 3, 0, 1, 1, 6, shades(B.woodLo));
    const board = box(pix, x, D + 3, 6, 4, 1, 4, shades(B.paper));
    for (let u = 1; u < 3; u++) for (let v = 1; v < 3; v++) board.left(u, v, c);
  }
  return done(pix, [13, 8], [0, 0, W, D + 4], { tag: [13, D + 7] });
}

// ── the river ───────────────────────────────────────────────────────────

/** a pier on the Thames: just scenery, for the boats */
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
  return done(pix, [W / 2, D / 2], [0, 0, W, D], { shadow: false });
}

// ── the right bank ──────────────────────────────────────────────────────

function stall(pix, x, y, colour) {
  for (const [px, py] of [[0, 0], [7, 0], [0, 5], [7, 5]]) box(pix, x + px, y + py, 0, 1, 1, 9, shades(B.woodLo));
  box(pix, x, y + 3, 0, 8, 3, 3, shades(B.wood));
  for (let k = 0; k < 3; k++) box(pix, x + 1 + k * 2, y + 4, 3, 1, 1, 1, shades(k === 1 ? colour : B.paper));
  const aw = box(pix, x - 1, y - 1, 9, 10, 8, 2, shades(colour));
  for (let u = 0; u < 10; u += 2) for (let v = 0; v < 8; v++) aw.top(u, v, B.paper);
  for (let u = 0; u < 10; u += 2) { aw.left(u, 0, B.paper); aw.left(u, 1, B.paper); }
}

/** pressure groups: think tanks, unions and campaigners, their stalls in a ring round a soapbox */
export function pressure() {
  const pix = new Pix();
  const colours = [B.sky, B.coral, B.teal, B.mustard, B.plum, B.lords];
  const C0 = 20, R = 16;
  const stalls = colours.map((c, i) => {
    const a = (i / colours.length) * Math.PI * 2 + 0.52;
    return [Math.round(C0 + R * Math.cos(a) - 4), Math.round(C0 + R * Math.sin(a) - 3), c];
  }).sort((a, b) => a[0] + a[1] - (b[0] + b[1]));
  // back to front: the far stalls, the soapbox and its placard in the middle, then the near stalls
  for (const [x, y, c] of stalls.slice(0, 3)) stall(pix, x, y, c);
  box(pix, C0 - 3, C0 - 3, 0, 6, 6, 2, shades(B.wood));
  box(pix, C0 - 0.5, C0 - 0.5, 2, 1, 1, 13, shades(B.woodLo));
  const board = box(pix, C0 - 4, C0, 9, 8, 1, 6, shades(B.paper));
  for (let v = 2; v < 5; v++) { board.left(3, v, B.lords); board.left(4, v, B.lords); }
  board.left(3, 0, B.lords); board.left(4, 0, B.lords);
  for (const [x, y, c] of stalls.slice(3)) stall(pix, x, y, c);
  return done(pix, [C0, C0], [0, 0, 41, 40], { tag: [C0, 45] });
}

const BOOKS = [B.lords, B.teal, B.mustard, B.plum, B.sky, B.commons, B.coral, B.paper];

/** the Library: tall open-air bookshelves, a reading desk and a pile of returns */
export function library() {
  const pix = new Pix();
  const wood = { top: lighten(B.wood, 0.2), left: B.woodLo, right: darken(B.woodLo, 0.25) };
  const shelf = (x, y, w, h) => {
    const b = box(pix, x, y, 0, w, 3, h, wood);
    // rows of books, some taller than others, with a shelf between
    for (let v0 = 1; v0 + 4 <= h; v0 += 5) for (let u = 1; u < w - 1; u++) {
      const tall = 3 + ((u * 5 + v0 + x) % 2);
      for (let k = 0; k < tall; k++) b.left(u, v0 + k, BOOKS[(u * 7 + v0 * 3 + x) % BOOKS.length]);
    }
  };
  shelf(0, 0, 16, 22);
  shelf(4, 6, 16, 17);
  shelf(8, 12, 16, 12);
  // a reading desk with an open book, and a stack of returns
  box(pix, 1, 19, 0, 6, 4, 4, shades(B.wood));
  box(pix, 2, 20, 4, 4, 2, 1, { top: B.paper, left: B.stoneLo, right: B.stoneLo });
  [B.plum, B.mustard, B.teal, B.lords].forEach((c, k) => box(pix, 25 + (k % 2), 16, k, 4, 3, 1, shades(c)));
  return done(pix, [12, 9], [0, 0, 26, 23], { tag: [12, 27] });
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
  return done(pix, [16, 12], [0, 0, 32, 22], { tag: [15, 26] });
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
  return done(pix, [W / 2, D / 2], [0, 0, W, D], { tag: [W / 2, D + 3] });
}

export function signpost() {
  const pix = new Pix();
  box(pix, 0, 0, 0, 2, 2, 22, shades(B.wood));
  // arms pointing every which way
  const arm = (z, dir, len, c) => box(pix, dir > 0 ? 1 : 0, dir < 0 ? 1 : 0, z, dir > 0 ? len : 1, dir < 0 ? len : 1, 2, shades(c));
  arm(19, 1, 9, B.paper); arm(15, -1, 9, B.paper); arm(11, 1, 7, B.mustard);
  return done(pix, [1, 1], [-2, -2, 4, 4], { tag: [1, 4] });
}

export function yourOffice() {
  const pix = new Pix();
  const W = 18, D = 14;
  const body = walls(pix, 0, 0, 0, W, D, 10, B.pink);
  const front = body.right, side = body.left; // on the left bank, so the door faces the river
  for (const u of [2, 10]) for (let k = 0; k < 3; k++) { front(u, 4 + k, k === 2 ? B.pane : B.window); front(u + 1, 4 + k, k === 2 ? B.pane : B.window); }
  door(front, 5, { colour: B.teal });
  // a window box of flowers
  for (let u = 10; u < 13; u++) front(u, 3, u % 2 ? B.coral : B.leafHi);
  windows(side, { from: 3, to: W - 2, every: 5, v0: 4, h: 3 });
  roof(pix, 0, 0, 10, W, D, B.coral, 'gable');
  walls(pix, 3, 3, 16, 3, 3, 5, B.brick);
  const [fx, fy] = P(W + 2, D - 1, 0);
  flag(pix, fx, fy, B.coral);
  return done(pix, [W / 2, D / 2], [0, 0, W, D], { tag: [W + 5, D / 2] });
}

// ── the railway ─────────────────────────────────────────────────────────

/** the station: red brick, a clock tower, and a platform beside the track */
export function station() {
  const pix = new Pix();
  const W = 30, D = 10, H = 13, BRICK = '#c26b55';
  // the platform, with its yellow line
  const slab = box(pix, -2, D, 0, W + 4, 6, 1, shades('#c4bcae'));
  for (let u = 0; u < W + 4; u++) slab.top(u, 4, B.mustard);
  const b = walls(pix, 0, 0, 0, W, D, H, BRICK);
  for (let u = 0; u < W; u++) { b.left(u, H - 1, B.cream); b.left(u, 0, darken(BRICK, 0.2)); }
  for (let u = 0; u < D; u++) b.right(u, H - 1, B.cream);
  // arched windows either side of a wide entrance
  for (const u of [2, 6, 22, 26]) { for (let k = 3; k < 8; k++) { b.left(u, k, k > 5 ? B.pane : B.window); b.left(u + 1, k, k > 5 ? B.pane : B.window); } b.left(u, 8, B.cream); b.left(u + 1, 8, B.cream); }
  for (let u = 12; u <= 17; u++) for (let v = 0; v < 9; v++) b.left(u, v, u === 12 || u === 17 || v === 8 ? B.cream : '#3b3550');
  windows(b.right, { from: 2, to: D - 1, every: 4, v0: 4, h: 4 });
  roof(pix, 0, 0, H, W, D, B.slate, 'gable', 1);
  // the clock tower over the entrance
  const t = walls(pix, 11, 1, H, 8, 8, 12, BRICK);
  for (const wall of [t.left, t.right]) {
    wallDisc(wall, 4, 6, 3, B.glass, B.goldMid);
    for (let k = 0; k <= 2; k++) wall(4, 6 + k, B.ink);
    wall(5, 6, B.ink);
    for (let u = 0; u < 8; u++) wall(u, 11, B.cream);
  }
  const top = roof(pix, 11, 1, H + 12, 8, 8, B.teal, 'hip', 2);
  box(pix, 14.5, 4.5, top, 1, 1, 3, shades(B.gold));
  // a bench and a lamp on the platform
  box(pix, 3, D + 1, 1, 5, 1, 2, shades(B.wood));
  box(pix, 24, D + 1, 1, 5, 1, 2, shades(B.wood));
  return done(pix, [15, 8], [-2, 0, W + 2, 16], { tag: [34, 7] });
}

/** a steam engine and two carriages, waiting at the platform */
export function train() {
  const pix = new Pix();
  const car = (x, colour) => {
    box(pix, x + 1, 0, 0, 12, 6, 1, shades(B.black));
    const c = box(pix, x, 0, 1, 14, 6, 7, shades(colour));
    for (let u = 0; u < 14; u++) c.left(u, 1, B.cream);
    for (let u = 2; u < 13; u += 3) for (let v = 3; v < 6; v++) { c.left(u, v, v === 5 ? B.pane : B.window); c.left(u + 1, v, v === 5 ? B.pane : B.window); }
    box(pix, x, 0, 8, 14, 6, 1, shades('#d8d2c4'));
  };
  car(0, B.lords);
  car(15, B.lords);
  // the engine: boiler, cab, chimney and a brass dome
  box(pix, 31, 0, 0, 13, 6, 1, shades(B.black));
  const boiler = box(pix, 35, 0, 1, 9, 6, 6, shades(B.commons));
  for (let v = 1; v < 5; v++) for (let u = 2; u < 4; u++) boiler.right(u, v, v === 3 ? B.gold : B.black);
  const cab = box(pix, 30, 0, 1, 5, 6, 10, shades(B.commons));
  for (let v = 6; v < 9; v++) for (let u = 1; u < 4; u++) cab.left(u, v, B.window);
  box(pix, 30, 0, 11, 6, 6, 1, shades(B.black));
  box(pix, 41, 2, 7, 2, 2, 4, shades(B.black));
  box(pix, 37, 2, 7, 2, 2, 2, shades(B.gold));
  return done(pix, [22, 3], [0, 0, 44, 6], { shadow: false });
}

// buildings are drawn at twice the scale of everything else
const big = (fn) => () => atScale(2, fn);
export const BUILDINGS = Object.fromEntries(Object.entries({
  station, palace, downing, cabinet, treasury, 'supreme-court': supremeCourt, 'big-ben': bigBenTower, commons, lords, committees, 'your-office': yourOffice,
  opposition, pressure, signpost, library, quangos, planning,
}).map(([id, fn]) => [id, big(fn)]));
/** scenery drawn the same way, but not places to visit */
export const SCENERY = { pier: big(pier), train: big(train) };
