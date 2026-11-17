// Puts the pixel-art village together as one SVG.
// Layers, back to front: the ground (one image, rendered once) → boats on the
// river → everything that stands up, sorted so nearer things overlap further
// ones → name tags → whatever villager you're carrying.
//
// Every image comes in a day and a night version; CSS cross-fades them.

import { LOCATIONS } from '../config/locations.js';
import { CHARACTERS } from '../config/characters.js';
import { Pix, Raster, box, project, shades, dayNight, toImage, upscale, mulberry } from './kit.js';
import { C } from './sprites.js';
import { B, BUILDINGS, SCENERY } from './buildings.js';
import * as props from './props.js';

// the small things (people, birds, boats, trees, lamps…) are shown at double size, like the buildings
// (props are pure, so each distinct one is drawn and enlarged once, then shared; nothing changes a sprite after)
const big = (fn) => {
  const made = new Map();
  return (...a) => {
    const key = JSON.stringify(a);
    if (!made.has(key)) { const s = fn(...a); made.set(key, s && upscale(s, 2)); }
    return made.get(key);
  };
};
const tree = big(props.tree), pigeon = big(props.pigeon), lamp = big(props.lamp), bush = big(props.bush);
const flowers = big(props.flowers), bench = big(props.bench), boat = big(props.boat), villager = big(props.villager);
import { textPixels } from './font.js';
import { t } from '../copy/index.js';
import { T, LAND, WATER, U_MAX, V_MIN, V_MAX, BRIDGE_V, WALK, roadV, TILES, PLACES, PIER, TRAIN, placeAt, placeUV, riverU, uvToWorld, isWet, kindAt, riverLine, pondUV } from './world.js';

const px = (u) => u * 16, py = (v) => v * 8; // u/v to screen pixels
/** the ground drawn, in screen pixels */
export const EXTENT = { x: px(-U_MAX) - 40, y: py(V_MIN) - 24, w: px(U_MAX * 2) + 80, h: py(V_MAX - V_MIN) + 48 };
/** how far you can pan and zoom out: always inside the ground, so it fills the screen */
export const ROAM = { x: px(-U_MAX + 1.5), y: py(V_MIN + 3), w: px(U_MAX * 2 - 3), h: py(V_MAX - V_MIN - 6) };
const at = (x, y) => `translate(${Math.round(x)} ${Math.round(y)})`;
const ground = (wx, wy, z = LAND) => project(wx, wy, z);

// ── the ground ──────────────────────────────────────────────────────────

const STONE = shades('#d9c8a0');
const EARTH = { left: C.dirt, right: C.dirtLo };
const WATERS = { top: '#62b8dc', left: '#3f8fb8', right: '#2f78a2' };
const PATH = '#ecdcb4';
/** is there water at ground level here? (the river runs on under the bridge) */
const under = (kind) => isWet(kind) || kind === 'bridge';
const GRAVEL = '#b7ad9d', SLEEPER = '#7d5436', RAIL = '#5a5566';

function drawGround() {
  const r = new Raster(EXTENT.x, EXTENT.y, EXTENT.w, EXTENT.h);
  const rnd = mulberry(7);
  const order = [...TILES.keys()].map((k) => k.split(',').map(Number));
  order.sort((a, b) => a[0] + a[1] - (b[0] + b[1]) || a[0] - b[0]);
  for (const [tx, ty] of order) {
    const kind = kindAt(tx, ty), k = kind === 'bridge' ? 'water' : kind, wet = isWet(k);
    const top = wet ? WATER : LAND;
    const z0 = wet ? -2 : -1;
    const stoneRight = !wet && under(kindAt(tx + 1, ty)), stoneLeft = !wet && under(kindAt(tx, ty + 1));
    const c = wet
      ? { top: k === 'pond' ? '#7ccbe2' : WATERS.top, left: WATERS.left, right: WATERS.right }
      : { top: k === 'path' ? PATH : k === 'bridge' ? '#d2ccbf' : k === 'rail' ? GRAVEL : C.grass, left: stoneLeft ? STONE.left : EARTH.left, right: stoneRight ? STONE.right : EARTH.right };
    const t = box(r, tx * T, ty * T, z0, T, T, top - z0 + 1, c);
    if (k === 'rail') {
      // sleepers across, two rails along
      for (let u = 1; u < T; u += 4) for (let v = 2; v < T - 2; v++) { t.top(u, v, SLEEPER); t.top(u + 1, v, SLEEPER); }
      for (let u = 0; u < T; u++) for (const v of [4, 11]) t.top(u, v, RAIL);
      continue;
    }
    // a little texture on top
    for (let i = 0; i < 5; i++) {
      const u = Math.floor(rnd() * 15), v = Math.floor(rnd() * 15);
      if (k === 'grass') { t.top(u, v, C.grassHi); t.top(u + 1, v, C.grassLo); }
      else if (k === 'path' && i < 2) t.top(u, v, '#d8c493');
      else if (k === 'bridge' && i < 2) t.top(u, v, '#bfb8aa');
      else if (wet && i < 2) { t.top(u, v, '#a6e0f2'); t.top(u + 1, v, '#a6e0f2'); }
    }
    // a stone kerb where the land meets the water
    if (stoneRight) for (let v = 0; v < T; v++) t.top(T - 1, v, STONE.top);
    if (stoneLeft) for (let u = 0; u < T; u++) t.top(u, T - 1, STONE.top);
  }
  return r;
}

/**
 * Westminster Bridge: a stone deck raised on piers, high enough for the boats
 * to sail underneath, with steps up at each end. Drawn above the boats.
 */
function drawBridge() {
  const pix = new Pix();
  const DECK = LAND + 7;
  const stone = { top: '#d2ccbf', left: '#b3aca0', right: '#968f86' };
  const parapet = { ...shades('#9e97a8'), top: '#c9c3d2' };
  const tiles = [...TILES].filter(([, kind]) => kind === 'bridge').map(([k]) => k.split(',').map(Number));
  tiles.sort((a, b) => a[0] + a[1] - (b[0] + b[1]) || a[0] - b[0]);
  const isBridge = (tx, ty) => kindAt(tx, ty) === 'bridge';
  // steps up from each bank
  const ramps = new Map();
  for (const [tx, ty] of tiles) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const k = kindAt(tx + dx, ty + dy);
    if (k && !isBridge(tx + dx, ty + dy) && !isWet(k)) ramps.set(`${tx + dx},${ty + dy}`, [tx + dx, ty + dy]);
  }
  const all = [...tiles.map((t) => [...t, true]), ...[...ramps.values()].map((t) => [...t, false])];
  all.sort((a, b) => a[0] + a[1] - (b[0] + b[1]) || a[0] - b[0]);
  for (const [tx, ty, deck] of all) {
    if (!deck) { box(pix, tx * T, ty * T, LAND + 1, T, T, 3, stone); continue; }
    // a pier under every other tile, then the deck
    if ((tx + ty) % 2 === 0) box(pix, tx * T + 5, ty * T + 5, WATER, 6, 6, DECK - WATER - 2, stone);
    const d = box(pix, tx * T, ty * T, DECK - 2, T, T, 3, stone);
    for (let i = 2; i < T; i += 5) d.top(i, 8, '#bfb8aa');
    const z = DECK + 1;
    if (isWet(kindAt(tx + 1, ty))) box(pix, (tx + 1) * T - 2, ty * T, z, 2, T, 4, parapet);
    if (isWet(kindAt(tx, ty - 1))) box(pix, tx * T, ty * T, z, T, 2, 4, parapet);
    if (isWet(kindAt(tx - 1, ty))) box(pix, tx * T, ty * T, z, 2, T, 4, parapet);
    if (isWet(kindAt(tx, ty + 1))) box(pix, tx * T, (ty + 1) * T - 2, z, T, 2, 4, parapet);
  }
  pix.outline();
  return `<g id="bridge">${dayNight(pix)}</g>`;
}

/** an invisible outline of all the water, so a dropped villager knows they're wet */
function waterOutline() {
  let d = '';
  for (const [k, kind] of TILES) {
    if (!isWet(kind)) continue;
    const [tx, ty] = k.split(',').map(Number);
    const pts = [[tx, ty], [tx + 1, ty], [tx + 1, ty + 1], [tx, ty + 1]].map(([x, y]) => project(x * T, y * T, WATER));
    d += 'M' + pts.map((p) => p.join(' ')).join('L') + 'Z';
  }
  return d;
}

// ── things that stand up ────────────────────────────────────────────────

const items = [];
const add = (sy, svg, attrs = '') => items.push({ y: sy, svg: `<g data-y="${Math.round(sy)}" ${attrs}>${svg}</g>` });

/** an image group for a sprite, standing on screen point (sx, sy); `hit` adds a click area that follows its outline */
const sprite = (s, sx, sy, extra = '', hit = false) =>
  `<g transform="${at(sx - s.anchor[0], sy - s.anchor[1])}" ${extra}>${dayNight(s.pix)}${hit ? `<path class="hit" d="${silhouette(s.pix)}" fill="transparent"/>` : ''}</g>`;

/** the outline of a sprite, row by row (ignoring its ground shadow), as a path */
function silhouette(pix) {
  const rows = new Map();
  for (const [x, y, c] of pix.each()) {
    if (c === 'shadow') continue;
    const r = rows.get(y);
    if (!r) rows.set(y, [x, x]); else { if (x < r[0]) r[0] = x; if (x > r[1]) r[1] = x; }
  }
  const ys = [...rows.keys()].sort((a, b) => a - b);
  let d = '';
  for (const y of ys) d += `${d ? 'L' : 'M'}${rows.get(y)[0]} ${y}V${y + 1}`;
  for (const y of ys.reverse()) d += `L${rows.get(y)[1] + 1} ${y + 1}V${y}`;
  return d + 'Z';
}

function nameTag(loc, sx, sy) {
  const { pixels, width } = textPixels(loc.sign || loc.name);
  const pix = new Pix();
  const w = width + 8, h = 13;
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) {
    const edge = x === 0 || y === 0 || x === w - 1 || y === h - 1;
    if (edge && (x === 0 || x === w - 1) && (y === 0 || y === h - 1)) continue; // rounded corners
    pix.set(x, y, edge ? C.ink : y === h - 2 ? '#e8dfc8' : B.paper);
  }
  // a hard drop shadow, down and to the right
  for (let x = 2; x <= w; x++) pix.set(x, h, C.ink);
  for (let y = 2; y < h; y++) pix.set(w, y, C.ink);
  for (const [x, y] of pixels) pix.set(4 + x, 3 + y, C.ink);
  tagRects.push([Math.round(sx - w / 2), Math.round(sy), Math.round(sx - w / 2) + w + 1, Math.round(sy) + h + 1]);
  const img = toImage(pix, 'day');
  return `<g class="label" data-loc="${loc.id}" transform="${at(sx - w / 2, sy)}" aria-hidden="true"><image x="${img.x}" y="${img.y}" width="${img.w}" height="${img.h}" href="${img.href}"/></g>`;
}

// the ground each building covers, in world units, so trees keep clear of them (and walkers walk round them)
const footprints = [];
/** a copy of every building's footprint ([x0, y0, x1, y1] in world units), once the map is drawn */
export const buildingFootprints = () => footprints.map((f) => [...f]);
function footprint(s, wx, wy) {
  const [x0, y0, x1, y1] = s.foot, [ox, oy] = s.o;
  footprints.push([wx + (x0 - ox) * 2, wy + (y0 - oy) * 2, wx + (x1 - ox) * 2, wy + (y1 - oy) * 2]);
}

function buildings(pending) {
  for (const loc of LOCATIONS) {
    const draw = BUILDINGS[loc.id];
    if (!draw) continue;
    const s = draw();
    const [wx, wy] = placeAt(loc.id);
    const [sx, sy] = ground(wx, wy);
    footprint(s, wx, wy);
    drawn.push({ pix: s.pix, ox: sx - s.anchor[0], oy: sy - s.anchor[1], sy, id: loc.id });
    add(sy, `<g class="building" id="loc-${loc.id}" data-loc="${loc.id}" role="button" aria-label="${loc.full || loc.name}"><g class="building-art">${sprite(s, sx, sy, '', true)}</g></g>`);
    // the sign hangs on the building's own front, so it's clear whose it is
    const [tx, ty] = s.tag || [s.anchor[0], s.pix.bounds().y1 + 3];
    pending.push({ loc, x: sx + tx - s.anchor[0], y: sy + ty - s.anchor[1] });
  }
}

/**
 * Would someone standing at this world point look as if they were on a
 * building rather than beside it? True if their feet are inside a building's
 * footprint (or right up against it), or land on the wall of a building
 * standing behind them.
 */
function onBuilding(wx, wy, m = 4) {
  if (footprints.some(([x0, y0, x1, y1]) => wx > x0 - m && wx < x1 + m && wy > y0 - m && wy < y1 + m)) return true;
  const [sx, sy] = project(wx, wy, LAND);
  return drawn.some((b) => b.sy <= sy && [[0, -1], [-3, -1], [3, -1], [0, -4]].some(([dx, dy]) => {
    const c = b.pix.get(Math.round(sx + dx - b.ox), Math.round(sy + dy - b.oy));
    return c && c !== 'shadow';
  }));
}
/** the same, for the rest of the village (once the map is drawn) */
export const standsOnBuilding = (wx, wy) => onBuilding(wx, wy);

/** is any building other than `self` drawn at this screen point? */
const buildingAt = (x, y, self) => drawn.some((b) => b.id !== self && b.pix.has(Math.round(x - b.ox), Math.round(y - b.oy)) && b.pix.get(Math.round(x - b.ox), Math.round(y - b.oy)) !== 'shadow');

// nudges to try, nearest first, if a sign would cover another building or sign
const TAG_NUDGES = [[0, 0], [6, 0], [-6, 0], [0, 4], [0, -4], [12, 0], [-12, 0], [6, 4], [-6, 4], [6, -4], [-6, -4], [18, 0], [-18, 0], [0, 8], [0, -8], [24, 0], [-24, 0], [12, 8], [-12, 8], [12, -8], [-12, -8]];

/**
 * Hang each building's sign where it wanted to go, or as close as possible
 * without covering another building or another sign.
 */
function hangTags(pending, tags) {
  for (const t of pending) {
    if (!textPixels(t.loc.sign || t.loc.name).width) continue; // a blank sign in the copy file: no sign at all
    const w = textPixels(t.loc.sign || t.loc.name).width + 8, h = 14;
    const fits = ([dx, dy]) => {
      const x0 = Math.round(t.x + dx - w / 2), y0 = Math.round(t.y + dy), r = [x0, y0, x0 + w + 1, y0 + h];
      if (tagRects.some((o) => hits(r, o, 3))) return false;
      for (let x = r[0]; x <= r[2]; x += 2) for (let y = r[1]; y <= r[3]; y += 2) if (buildingAt(x, y, t.loc.id)) return false;
      return true;
    };
    const [dx, dy] = TAG_NUDGES.find(fits) || [0, 0];
    tags.push(nameTag(t.loc, t.x + dx, t.y + dy));
  }
}

/** things drawn like buildings that aren't places to visit: the pier and the train */
function fixtures() {
  const pier = SCENERY.pier();
  const [px, py] = ground(...uvToWorld(PIER.u, PIER.v), WATER);
  drawn.push({ pix: pier.pix, ox: px - pier.anchor[0], oy: py - pier.anchor[1], sy: py, id: 'pier' });
  placed.push({ x: px, y: py, half: 0, rect: boxOf(pier, px, py), tree: false });
  add(py, sprite(pier, px, py));
  const train = SCENERY.train();
  const [tx, ty] = ground(...TRAIN);
  footprint(train, ...TRAIN);
  drawn.push({ pix: train.pix, ox: tx - train.anchor[0], oy: ty - train.anchor[1], sy: ty, id: 'station' });
  add(ty, `<g class="building-extra" data-loc="station">${sprite(train, tx, ty, '', true)}</g>`);
}

const standOn = (u, v) => { const [wx, wy] = uvToWorld(u, v); return ground(wx, wy); };
/** true if (u, v) is at least `m` world units from every building */
const clearOfPlaces = (u, v, m = 30) => {
  const [x, y] = uvToWorld(u, v);
  return !footprints.some(([x0, y0, x1, y1]) => x > x0 - m && x < x1 + m && y > y0 - m && y < y1 + m);
};
const grassAt = (u, v) => { const [wx, wy] = uvToWorld(u, v); return kindAt(Math.floor(wx / T), Math.floor(wy / T)) === 'grass'; };

// ── scenery: placed only where it can be seen and doesn't collide ─────────

// every building as drawn, so we can tell what it would hide
const drawn = [];
/** is this screen point covered by a building that stands in front of it? */
const hiddenAt = (x, y, sy) => drawn.some((b) => b.sy > sy && b.pix.has(Math.round(x - b.ox), Math.round(y - b.oy)) && b.pix.get(Math.round(x - b.ox), Math.round(y - b.oy)) !== 'shadow');
// everything placed so far: { x, y, half, rect: [x0, y0, x1, y1] on screen, tree }
const placed = [];
// the screen space each building's name tag covers: [x0, y0, x1, y1]
const tagRects = [];
const hits = (a, b, m = 0) => a[0] < b[2] + m && a[2] > b[0] - m && a[1] < b[3] + m && a[3] > b[1] - m;
/** a sprite's drawn box on screen (ignoring its ground shadow), standing at (sx, sy) */
function boxOf(s, sx, sy) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y, c] of s.pix.each()) {
    if (c === 'shadow') continue;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  const ox = sx - s.anchor[0], oy = sy - s.anchor[1];
  return [ox + x0, oy + y0, ox + x1 + 1, oy + y1 + 1];
}

/**
 * Stand a prop at (u, v) if there's room: not hidden behind a building, not
 * under a building's sign, and not on top of another prop. Returns whether it
 * was placed. `extra` is drawn with it (a lamp's glow).
 */
function prop(s, u, v, extra = '', isTree = false, dryRun = false) {
  const [sx, sy] = standOn(u, v);
  const b = s.pix.bounds(), half = b.w / 2, top = sy - (s.anchor[1] - b.y0);
  if (hiddenAt(sx, sy - 2, sy) || hiddenAt(sx, (sy + top) / 2, sy) || hiddenAt(sx - half + 2, sy - 3, sy) || hiddenAt(sx + half - 2, sy - 3, sy)) return false;
  const rect = boxOf(s, sx, sy);
  // never in front of (or behind) any part of a building
  for (let x = rect[0] + 1; x < rect[2]; x += 3) for (let y = rect[1] + 1; y < rect[3]; y += 3) if (buildingAt(x, y)) return false;
  // never under a building's name tag
  if (tagRects.some((t) => hits(rect, t, 6))) return false;
  // trees may stand in rows, one behind another, but nothing else may touch anything
  if (placed.some((o) => (isTree && o.tree)
    ? Math.abs(o.x - sx) < half + o.half + 2 && Math.abs(o.y - sy) < 12
    : hits(rect, o.rect, 2))) return false;
  if (dryRun) return true;
  placed.push({ x: sx, y: sy, half, rect, tree: isTree });
  add(sy, extra + sprite(s, sx, sy));
  return true;
}

function scenery() {
  const rnd = mulberry(11);
  const glow = (u, v) => { const [sx, sy] = standOn(u, v); return `<ellipse class="glow" cx="${sx}" cy="${sy - 30}" rx="40" ry="32" fill="url(#lampGlow)"/>`; };
  // lamps first, since everything else fits round them: one at each end of the bridge, then down both
  // riverside walks, leaving a gap either side of the bridge so its lamps stand on their own
  // (as a matching pair: nudged along the walk together until both have room)
  for (const dv of [-1.6, 1.6, -2.2, 2.2, -1.1, 1.1, -2.8, 2.8]) {
    const spots = [-1, 1].map((side) => [riverU(BRIDGE_V) + side * 3.1, BRIDGE_V + dv]);
    if (spots.every(([u, v]) => prop(lamp(), u, v, '', false, true))) { for (const [u, v] of spots) prop(lamp(), u, v, glow(u, v)); break; }
  }
  for (const side of [-1, 1]) for (let v = V_MIN + 4; v < V_MAX; v += 10) {
    if (Math.abs(v - BRIDGE_V) < 7) continue;
    const u = riverU(v) + side * 2.95;
    prop(lamp(), u, v, glow(u, v));
  }
  // benches facing the river, half-way between the lamps
  for (const side of [-1, 1]) for (let v = V_MIN + 9; v < V_MAX; v += 10) {
    if (Math.abs(v - BRIDGE_V) < 4) continue;
    prop(bench(), riverU(v) + side * 3.4, v);
  }
  // avenues of trees in neat rows down both sides, behind the buildings
  for (const side of [-1, 1]) {
    for (const [dist, step, start] of [[15, 6, 4], [19.5, 6, 7], [24, 6, 4]]) {
      for (let v = V_MIN + start; v < V_MAX; v += step) {
        const u = riverU(v) + side * dist;
        if (Math.abs(u) > U_MAX - 1 || !grassAt(u, v) || !clearOfPlaces(u, v, 40)) continue;
        if (Math.abs(v - roadV(u)) < 3) continue;
        prop(rnd() < 0.85 ? tree() : bush(), u, v, '', true);
      }
    }
  }
  // Victoria Tower Gardens: a little park between the Lords and the river
  for (const [u, v] of [[-3.2, 39], [-5, 43], [-1.8, 43.5], [-7.5, 47], [-4, 48]]) {
    if (grassAt(u, v) && clearOfPlaces(u, v, 14)) prop(tree(), u, v, '', true);
  }
  // a ring of trees round the pond
  const [pu, pv] = pondUV();
  for (let a = 0; a < 6; a++) {
    const u = pu + Math.cos((a / 6) * Math.PI * 2) * 5.2, v = pv + Math.sin((a / 6) * Math.PI * 2) * 7.5;
    if (grassAt(u, v)) prop(a % 2 ? bush() : tree(), u, v, '', true);
  }
  // flower beds along the outer edge of the walks, wherever there's still room
  for (const side of [-1, 1]) for (let v = V_MIN + 4; v < V_MAX; v += 8) {
    const u = riverU(v) + side * (WALK + 1.1);
    if (grassAt(u, v) && clearOfPlaces(u, v, 12)) prop(flowers([B.coral, B.mustard, B.pink, B.paper][Math.floor(v / 8) % 4]), u, v);
  }
}

/** is there room to stand at this world point: dry ground here and a few pixels all round? */
function dryAt(wx, wy, m = 9) {
  for (const [dx, dy] of [[0, 0], [m, 0], [-m, 0], [0, m], [0, -m], [m, m], [-m, -m]]) {
    const k = kindAt(Math.floor((wx + dx) / T), Math.floor((wy + dy) / T));
    if (k !== 'grass' && k !== 'path') return false;
  }
  return true;
}
const onPond = (wx, wy) => kindAt(Math.floor(wx / T), Math.floor(wy / T)) === 'pond';

// where each villager has been put: the box they sweep out over their whole stroll
const crowd = [];

/**
 * Is a villager standing at screen point (sx, sy) with this box clear of
 * everything? Not behind a building that stands in front of them (`depth` is
 * where they're layered), not under a name tag, not touching a lamp, bench,
 * tree or flower bed, and not bumping into another villager.
 */
function clearFor(box, sx, sy, depth) {
  const r = [sx + box[0], sy + box[1], sx + box[2], sy + box[3]];
  for (let fx = 0.15; fx < 1; fx += 0.23) for (let fy = 0.1; fy < 1.05; fy += 0.2) {
    if (hiddenAt(r[0] + (r[2] - r[0]) * fx, r[1] + (r[3] - r[1]) * fy, depth)) return false;
  }
  if (tagRects.some((t) => hits(r, t, 3))) return false;
  if (placed.some((o) => hits(r, o.rect, 2))) return false;
  if (crowd.some((o) => hits(r, o, 3))) return false;
  return true;
}

/** a move across the screen of (mx, my) pixels is this far in the world */
const screenToWorld = (mx, my) => [(mx + 2 * my) / 2, (2 * my - mx) / 2];

/**
 * A stroll from a spot, given as a move across the screen, that keeps to the
 * right ground and clear of everything the whole way: the first of a few
 * variations (shorter, or the other way) that does.
 */
function safeWalk(wx, wy, sx, sy, dx, dy, ground, box) {
  for (const f of [1, 0.6, -1, -0.6, 0.3, -0.3]) {
    let clear = true;
    for (let t = 0.1; t <= 1.12 && clear; t += 0.1) {
      const mx = dx * f * t, my = dy * f * t;
      const [ex, ey] = screenToWorld(mx, my);
      clear = ground(wx + ex, wy + ey) && clearFor(box, sx + mx, sy + my, sy);
    }
    if (clear) return [Math.round(dx * f), Math.round(dy * f)];
  }
  return [0, 0];
}

// nearby spots to try, nearest first, in steps of half a tile
const NEARBY = (() => {
  const out = [];
  for (let du = -5; du <= 5; du += 0.5) for (let dv = -5; dv <= 5; dv += 0.5) out.push([du, dv]);
  return out.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
})();

function villagers() {
  crowd.length = 0;
  for (const c of CHARACTERS) {
    const [du, dv] = c.off || [0, 0];
    let u0, v0;
    if (c.near === 'pond') { const [pu, pv] = pondUV(); u0 = pu + du; v0 = pv + dv; }
    else { const [bu, bv] = placeUV(c.near); u0 = bu - PLACES[c.near].side * du; v0 = bv + dv; }
    const duck = c.kind === 'duck';
    // ducks stay on the pond; everyone else keeps to dry land, and off the buildings
    const ground = duck ? onPond : (wx, wy) => dryAt(wx, wy) && !onBuilding(wx, wy);
    const art0 = c.kind === 'pigeon' ? pigeon(0) : villager(c);
    const box = boxOf(art0, 0, 0);
    // the nearest spot to where they're meant to be that's on the right ground and clear of everything
    let spot = null;
    for (const [eu, ev] of NEARBY) {
      const [wx, wy] = uvToWorld(u0 + eu, v0 + ev);
      if (!ground(wx, wy)) continue;
      const [sx, sy] = ground === onPond ? project(wx, wy, WATER) : project(wx, wy, LAND);
      if (clearFor(box, sx, sy, sy)) { spot = { wx, wy, sx, sy }; break; }
    }
    if (!spot) { console.warn(`No clear spot for ${c.id}`); continue; }
    const { wx, wy, sx, sy } = spot;
    let art;
    if (c.kind === 'pigeon') {
      art = `<g class="peck-a">${sprite(pigeon(0), 0, 0)}</g><g class="peck-b">${sprite(pigeon(1), 0, 0)}</g>`;
    } else art = sprite(art0, 0, 0);
    const [dx, dy] = c.walk ? safeWalk(wx, wy, sx, sy, c.walk[0] * 2, c.walk[1] * 2, ground, box) : [0, 0];
    // everything they pass through on their stroll is theirs
    crowd.push([sx + box[0] + Math.min(0, dx), sy + box[1] + Math.min(0, dy), sx + box[2] + Math.max(0, dx), sy + box[3] + Math.max(0, dy)]);
    const moving = dx || dy;
    const style = moving ? `style="--dx:${dx}px;--dy:${dy}px;animation-duration:${c.dur || 20}s;animation-delay:-${Math.abs(Math.round(sx)) % 7}s"` : '';
    const idle = c.kind === 'pigeon' ? 'hop' : duck ? 'bob' : 'breathe';
    const inner = `<g class="${moving ? 'stroll' : 'still'}" ${style}><g class="sprite" data-char="${c.id}" data-kind="${c.kind}" role="button" aria-label="${t('aria.villager', { name: c.name })}">` +
      `<rect x="-14" y="-34" width="28" height="38" fill="transparent"/><g class="${idle}" style="animation-delay:-${Math.round(sy) % 5 / 2}s">${art}</g></g></g>`;
    add(sy, inner, `class="char" id="char-${c.id}" data-x="${Math.round(sx)}" transform="${at(sx, sy)}"`);
  }
}

// ── boats ───────────────────────────────────────────────────────────────

const LANES = [
  { kind: 'bill', flag: B.commons, dur: 150, at: 0.1, off: -10 },
  { kind: 'si', dur: 110, at: 0.45, off: 10 },
  { kind: 'petition', dur: 130, at: 0.75, off: -4 },
  { kind: 'big', dur: 200, at: 0.3, off: 6 },
  { kind: 'bill', flag: B.lords, dur: 170, at: 0.6, off: 0 },
];

// Each boat is drawn twice with the same motion. One copy sits below the
// bridge and is only visible upstream of it; the other sits above the bridge
// and is only visible once it has come out from underneath.
const UPSTREAM = py(BRIDGE_V - 1.7) + 1;        // the bridge's far edge, at the waterline
const DOWNSTREAM = py(BRIDGE_V + 1.7) + 1 - 8;  // the underside of its near edge

function boats() {
  const line = riverLine().map(([x, y]) => project(x, y, WATER));
  const d = 'M' + line.map((p) => p.join(' ')).join('L');
  let lanes = '';
  LANES.forEach((b, i) => {
    const sp = boat(b.kind, b.flag);
    const begin = `-${Math.round(b.dur * b.at)}s`;
    lanes += `<g class="boat-lane" data-at="${b.at}" opacity="0"><animateMotion dur="${b.dur}s" begin="${begin}" repeatCount="indefinite" path="${d}"/>` +
      `<animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.03;0.97;1" dur="${b.dur}s" begin="${begin}" repeatCount="indefinite"/>` +
      `<g transform="translate(${b.off} 0)"><g class="bob" style="animation-delay:-${i * 0.7}s"><g class="boat">${sprite(sp, 0, 0)}</g></g></g></g>`;
  });
  return {
    upstream: `<path id="river-centre" d="${d}" fill="none" stroke="none"/><g id="boats" clip-path="url(#upstream)">${lanes}</g>`,
    downstream: `<g id="boats-near" clip-path="url(#downstream)">${lanes}</g>`,
  };
}

// little glints that come and go on the water
function ripples() {
  const rnd = mulberry(3);
  let s = '';
  for (let i = 0; i < 90; i++) {
    const v = V_MIN + rnd() * (V_MAX - V_MIN), u = riverU(v) + (rnd() - 0.5) * 3.6;
    const [wx, wy] = uvToWorld(u, v);
    if (!isWet(kindAt(Math.floor(wx / T), Math.floor(wy / T)))) continue;
    const [sx, sy] = project(wx, wy, WATER);
    s += `<rect class="glint" x="${Math.round(sx)}" y="${Math.round(sy)}" width="${2 + Math.floor(rnd() * 3)}" height="1" style="animation-delay:-${(rnd() * 4).toFixed(1)}s"/>`;
  }
  return `<g id="glints">${s}</g>`;
}

// ── putting it together ─────────────────────────────────────────────────

function scene() {
  items.length = 0;
  const tags = [];
  footprints.length = 0; drawn.length = 0; placed.length = 0; tagRects.length = 0;
  const pending = [];
  buildings(pending);
  fixtures();
  hangTags(pending, tags);
  scenery();
  villagers();
  items.sort((a, b) => a.y - b.y);
  const river = boats();
  const g = drawGround();
  const gd = toImage(g, 'day'), gn = toImage(g, 'night');
  const groundImg = `<image class="px-day" x="${gd.x}" y="${gd.y}" width="${gd.w}" height="${gd.h}" href="${gd.href}"/><image class="px-night" x="${gn.x}" y="${gn.y}" width="${gn.w}" height="${gn.h}" href="${gn.href}"/>`;
  return `<g id="ground">${groundImg}<path id="river-water" d="${waterOutline()}" fill="none" stroke="none"/>${ripples()}</g>` +
    river.upstream + drawBridge() + river.downstream +
    `<g id="things">${items.map((i) => i.svg).join('')}</g>` +
    `<g id="labels">${tags.join('')}</g>` +
    `<g id="flags"></g><g id="carried"></g>`;
}

const DEFS = `<defs>
  <clipPath id="upstream"><rect x="${EXTENT.x}" y="${EXTENT.y}" width="${EXTENT.w}" height="${UPSTREAM - EXTENT.y}"/></clipPath>
  <clipPath id="downstream"><rect x="${EXTENT.x}" y="${DOWNSTREAM}" width="${EXTENT.w}" height="${EXTENT.y + EXTENT.h - DOWNSTREAM}"/></clipPath>
  <radialGradient id="lampGlow"><stop offset="0" stop-color="#ffe8a3" stop-opacity=".7"/><stop offset=".5" stop-color="#ffe8a3" stop-opacity=".22"/><stop offset="1" stop-color="#ffe8a3" stop-opacity="0"/></radialGradient>
</defs>`;

// With reduced motion, boats don't sail: moor each one at a spot along the river instead.
function moorBoats(svg) {
  const line = svg.querySelector('#river-centre');
  const len = line.getTotalLength();
  svg.querySelectorAll('.boat-lane').forEach((lane) => {
    lane.querySelectorAll('animateMotion, animate').forEach((a) => a.remove());
    lane.setAttribute('opacity', '1');
    const pt = line.getPointAtLength(len * Number(lane.dataset.at));
    lane.setAttribute('transform', `translate(${pt.x.toFixed(0)} ${pt.y.toFixed(0)})`);
  });
}

export function mountMap(holder) {
  holder.innerHTML =
    `<svg id="map" class="pixel-map" xmlns="http://www.w3.org/2000/svg" viewBox="${ROAM.x} ${ROAM.y} ${ROAM.w} ${ROAM.h}" preserveAspectRatio="xMidYMid slice" role="group" aria-label="${t('aria.map')}">` +
    `${DEFS}<g id="world">${scene()}</g></svg>`;
  const svg = holder.querySelector('svg');
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) moorBoats(svg);
  return svg;
}

/** where to start: the whole Palace in view, from the top of Big Ben to Victoria Tower */
export function homeView(aspect) {
  // the Palace is about 290 px wide and 330 px tall, sign to spire
  const w = Math.max(aspect < 0.8 ? 330 : 520, 400 * aspect, 340), h = w / aspect;
  const [cx, cy] = [px(-6.5), py(24.5)];
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}
