// A tiny pixel-art kit for the isometric redesign.
//
// Sprites are drawn into a Pix (a sparse grid of coloured pixels) and turned
// into crisp SVG. Isometric shapes use the classic 2:1 projection, so every
// slanted edge is a neat staircase of two pixels across, one down:
//   screen x = x − y,  screen y = ⌊(x + y) / 2⌋ − z
// with the viewer looking from the front corner (big x, big y). Lit from the
// top left: tops are lightest, left faces mid, right faces darkest.

export const OUTLINE = '#2a2433';
export const SHADOW = 'shadow';
// outline pixels are marked, not just coloured, so a sprite can be scaled up and outlined afresh
export const OUT = 'outline';

// Each pixel is kept under one number made from its x and y (much quicker
// than a "x,y" string: drawing the village sets and reads millions of them).
// Coordinates must be whole numbers within ±32768.
const SPAN = 65536, MID = 32768;
const cell = (x, y) => (y + MID) * SPAN + (x + MID);

export class Pix {
  constructor() { this.px = new Map(); }
  set(x, y, c) { this.px.set(cell(x, y), c); }
  get(x, y) { return this.px.get(cell(x, y)); }
  has(x, y) { return this.px.has(cell(x, y)); }
  /** set only where nothing's been drawn yet */
  under(x, y, c) { const k = cell(x, y); if (!this.px.has(k)) this.px.set(k, c); }
  /** every pixel drawn, as [x, y, colour], in the order first drawn */
  *each() { for (const [k, c] of this.px) yield [(k % SPAN) - MID, Math.floor(k / SPAN) - MID, c]; }
  bounds() {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const k of this.px.keys()) {
      const x = (k % SPAN) - MID, y = Math.floor(k / SPAN) - MID;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    return { x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }

  /** a dark 1px line round the outside of everything drawn so far */
  outline(colour = OUT) {
    const add = [];
    for (const [x, y, c] of this.each()) {
      if (c === SHADOW || c === OUT) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = this.get(x + dx, y + dy);
        if (n === undefined || n === SHADOW) add.push([x + dx, y + dy]);
      }
    }
    for (const [x, y] of add) this.set(x, y, colour);
    return this;
  }

  /** a soft flat shadow on the ground, under whatever's already there */
  shadow(cx, cy, rx, ry) {
    for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
      if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1) this.under(cx + x, cy + y, SHADOW);
    }
    return this;
  }

  /** stamp a hand-drawn grid: rows of characters, each mapped to a colour ('.' is empty) */
  stamp(rows, colours, ox = 0, oy = 0) {
    rows.forEach((row, y) => [...row].forEach((ch, x) => { if (colours[ch]) this.set(ox + x, oy + y, colours[ch]); }));
    return this;
  }
}

/** a seeded random number generator: the same seed always gives the same sequence */
export function mulberry(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const project = (x, y, z) => [x - y, Math.floor((x + y) / 2) - z];

// Buildings are drawn at a bigger scale than everything else: with scale K,
// every block is K times the size and every pixel painted on a wall becomes a
// K×K block, but outlines stay one pixel thin, so it all still sits together.
let K = 1;
export const scale = () => K;
/** draw `fn` at scale k, then go back to normal */
export function atScale(k, fn) { const was = K; K = k; try { return fn(); } finally { K = was; } }
/** project design coordinates at the current scale */
export const P = (x, y, z) => project(x * K, y * K, z * K);

/**
 * An isometric box with its back corner at (x0, y0, z0), w along x, d along y,
 * h tall. `c` gives { top, left, right } colours. Returns painters for its two
 * visible walls, in wall coordinates: u runs left to right, v runs upwards.
 */
export function box(pix, x0, y0, z0, w, d, h, c) {
  const k = K;
  [x0, y0, z0, w, d, h] = [x0, y0, z0, w, d, h].map((n) => Math.round(n * k));
  const at = (x, y, z, col) => { const [sx, sy] = project(x, y, z); pix.set(sx, sy, col); };
  for (let x = 0; x < w; x++) for (let z = 0; z < h; z++) at(x0 + x, y0 + d - 1, z0 + z, c.left);
  for (let y = 0; y < d; y++) for (let z = 0; z < h; z++) at(x0 + w - 1, y0 + y, z0 + z, c.right);
  for (let x = 0; x < w; x++) for (let y = 0; y < d; y++) at(x0 + x, y0 + y, z0 + h - 1, c.top);
  // a lighter seam down the front corner, so the two walls read as a solid
  if (c.corner) for (let z = 0; z < h - 1; z++) at(x0 + w - 1, y0 + d - 1, z0 + z, c.corner);
  // painters take design coordinates and fill a k×k block
  const block = (fn) => (u, v, col) => { for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) fn(u * k + i, v * k + j, col); };
  return {
    left: block((u, v, col) => { if (u >= 0 && u < w && v >= 0 && v < h) at(x0 + u, y0 + d - 1, z0 + v, col); }),
    right: block((u, v, col) => { if (u >= 0 && u < d && v >= 0 && v < h) at(x0 + w - 1, y0 + d - 1 - u, z0 + v, col); }),
    top: block((u, v, col) => at(x0 + u, y0 + v, z0 + h - 1, col)),
    w: w / k, d: d / k, h: h / k,
  };
}

/** a filled circle on a wall (it comes out as a slanted ellipse, as it should) */
export function wallDisc(paint, cu, cv, r, fill, rim) {
  for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) {
    const d = u * u + v * v;
    if (d <= r * r) paint(cu + u, cv + v, rim && d > (r - 1) * (r - 1) ? rim : fill);
  }
}

/** SVG for a Pix: one rect per horizontal run of the same colour */
export function toSVG(pix) {
  const rows = new Map();
  for (const [x, y, c] of pix.each()) { if (!rows.has(y)) rows.set(y, []); rows.get(y).push([x, c]); }
  let s = '';
  for (const [y, cells] of rows) {
    cells.sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < cells.length;) {
      let j = i;
      while (j + 1 < cells.length && cells[j + 1][0] === cells[j][0] + 1 && cells[j + 1][1] === cells[i][1]) j++;
      const c = cells[i][1];
      const fill = c === SHADOW ? `fill="${OUTLINE}" fill-opacity=".22"` : `fill="${c === OUT ? OUTLINE : c}"`;
      s += `<rect x="${cells[i][0]}" y="${y}" width="${j - i + 1}" height="1" ${fill}/>`;
      i = j + 1;
    }
  }
  return s;
}

/** a standalone SVG of a sprite at a whole-number scale */
export function spriteSVG(pix, scale = 4, pad = 1) {
  const b = pix.bounds();
  const w = b.w + pad * 2, h = b.h + pad * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${b.x0 - pad} ${b.y0 - pad} ${w} ${h}" width="${w * scale}" height="${h * scale}" shape-rendering="crispEdges">${toSVG(pix)}</svg>`;
}

// ── colour ──────────────────────────────────────────────────────────────

const hexRGB = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgbHex = (r) => '#' + r.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const A = hexRGB(a), B = hexRGB(b); return rgbHex(A.map((v, i) => v + (B[i] - v) * t)); };
export const lighten = (c, t = 0.22) => mix(c, '#fff8e8', t);
export const darken = (c, t = 0.22) => mix(c, '#2a2433', t);
/** the three shades of one material: { top, left, right } */
export const shades = (base) => ({ top: lighten(base, 0.25), left: base, right: darken(base, 0.24) });

// ── night ───────────────────────────────────────────────────────────────

// Windows, lamps and the like light up at night; everything else sinks into blue.
export const LIT = new Map([
  ['#4a5b8c', '#ffd56b'], // window
  ['#5c6f9f', '#ffe39a'], // window, upper pane
  ['#fff9e0', '#fff4c2'], // clock glass
  ['#fff6d0', '#fff6d0'], // lamp glass
]);
const NIGHT = '#1a1f4c';
export function nightColour(c) {
  if (c === SHADOW || c === OUTLINE || c === OUT) return OUTLINE;
  return LIT.get(c) || mix(c, NIGHT, 0.52);
}

// ── turning pixels into an image ────────────────────────────────────────

/**
 * Draw a Pix into a canvas and return { href, x, y, w, h }: a PNG data URL and
 * where its top-left pixel sits. `mode` 'night' swaps in the night colours.
 */
export function toImage(pix, mode = 'day') {
  const b = pix.bounds();
  const canvas = document.createElement('canvas');
  canvas.width = b.w; canvas.height = b.h;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(b.w, b.h);
  const cache = new Map();
  const rgba = (c) => {
    if (cache.has(c)) return cache.get(c);
    let v;
    if (c === SHADOW) v = [...hexRGB(OUTLINE), 56];
    else if (c === OUT) v = [...hexRGB(OUTLINE), 255];
    else v = [...hexRGB(mode === 'night' ? nightColour(c) : c), 255];
    cache.set(c, v);
    return v;
  };
  const data = img.data;
  const paint = (i, [r, g, bl, a]) => { data[i] = r; data[i + 1] = g; data[i + 2] = bl; data[i + 3] = a; };
  if (pix instanceof Raster) {
    // a dense grid covers exactly its bounds, so its cells are already in the image's order
    const pal = pix.pal.map((c) => (c ? rgba(c) : null));
    for (let i = 0; i < pix.cells.length; i++) { const v = pal[pix.cells[i]]; if (v) paint(i * 4, v); }
  } else {
    for (const [x, y, c] of pix.each()) paint(((y - b.y0) * b.w + (x - b.x0)) * 4, rgba(c));
  }
  ctx.putImageData(img, 0, 0);
  return { href: canvas.toDataURL('image/png'), x: b.x0, y: b.y0, w: b.w, h: b.h };
}

/** an <image> for both day and night, cross-faded by CSS */
// the same sprite (a tree, a lamp) is drawn many times: encode each one only once
const encoded = new WeakMap();
export function dayNight(pix, extra = '') {
  let pair = encoded.get(pix);
  if (!pair) encoded.set(pix, (pair = [toImage(pix, 'day'), toImage(pix, 'night')]));
  const [d, n] = pair;
  const at = `x="${d.x}" y="${d.y}" width="${d.w}" height="${d.h}"`;
  return `<image class="px-day" ${at} href="${d.href}" ${extra}/><image class="px-night" ${at} href="${n.href}" ${extra}/>`;
}

/** a dense pixel grid for big things (the ground): same set/get as Pix, but fast */
export class Raster {
  constructor(x0, y0, w, h) { this.x0 = x0; this.y0 = y0; this.w = w; this.h = h; this.cells = new Uint16Array(w * h); this.pal = [null]; this.idx = new Map(); }
  set(x, y, c) {
    x -= this.x0; y -= this.y0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    let i = this.idx.get(c);
    if (i === undefined) { i = this.pal.length; this.pal.push(c); this.idx.set(c, i); }
    this.cells[y * this.w + x] = i;
  }
  get(x, y) { x -= this.x0; y -= this.y0; return x < 0 || y < 0 || x >= this.w || y >= this.h ? undefined : this.pal[this.cells[y * this.w + x]] ?? undefined; }
  has(x, y) { return this.get(x, y) !== undefined; }
  under(x, y, c) { if (!this.has(x, y)) this.set(x, y, c); }
  *each() { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const c = this.pal[this.cells[y * this.w + x]]; if (c) yield [x + this.x0, y + this.y0, c]; } }
  bounds() { return { x0: this.x0, y0: this.y0, x1: this.x0 + this.w - 1, y1: this.y0 + this.h - 1, w: this.w, h: this.h }; }
}

/**
 * A sprite at k times the size: each pixel becomes a k×k block, then the
 * outline is drawn afresh one pixel thin, and the ground shadow scaled to match.
 */
export function upscale(sprite, k = 2) {
  const pix = new Pix(), shade = [];
  for (const [x, y, c] of sprite.pix.each()) {
    if (c === OUT) continue;
    if (c === SHADOW) { shade.push([x, y]); continue; }
    for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) pix.set(x * k + i, y * k + j, c);
  }
  pix.outline();
  for (const [x, y] of shade) for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) pix.under(x * k + i, y * k + j, SHADOW);
  const [ax, ay] = sprite.anchor;
  const out = { ...sprite, pix, anchor: [ax * k + Math.floor(k / 2), ay * k + k - 1] };
  if (sprite.glow) out.glow = sprite.glow.map((n) => n * k);
  return out;
}
