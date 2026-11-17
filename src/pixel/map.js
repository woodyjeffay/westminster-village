// Puts the pixel-art village together as one SVG.
// Layers, back to front: the ground (one image, rendered once) → boats on the
// river → everything that stands up, sorted so nearer things overlap further
// ones → name tags → whatever villager you're carrying.
//
// Every image comes in a day and a night version; CSS cross-fades them.

import { LOCATIONS } from '../config/locations.js';
import { CHARACTERS } from '../config/characters.js';
import { mulberry } from '../map/helpers.js';
import { Pix, Raster, box, project, shades, dayNight, toImage, upscale } from './kit.js';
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
  const img = toImage(pix, 'day');
  return `<g class="label" data-loc="${loc.id}" transform="${at(sx - w / 2, sy)}" aria-hidden="true"><image x="${img.x}" y="${img.y}" width="${img.w}" height="${img.h}" href="${img.href}"/></g>`;
}

// the ground each building covers, in world units, so trees keep clear of them
const footprints = [];
function footprint(s, wx, wy) {
  const [x0, y0, x1, y1] = s.foot, [ox, oy] = s.o;
  footprints.push([wx + (x0 - ox) * 2, wy + (y0 - oy) * 2, wx + (x1 - ox) * 2, wy + (y1 - oy) * 2]);
}

function buildings(tags) {
  for (const loc of LOCATIONS) {
    const draw = BUILDINGS[loc.id];
    if (!draw) continue;
    const s = draw();
    const [wx, wy] = placeAt(loc.id);
    const [sx, sy] = ground(wx, wy);
    footprint(s, wx, wy);
    drawn.push({ pix: s.pix, ox: sx - s.anchor[0], oy: sy - s.anchor[1], sy });
    add(sy, `<g class="building" id="loc-${loc.id}" data-loc="${loc.id}" tabindex="0" role="button" aria-label="${loc.full || loc.name}"><g class="building-art">${sprite(s, sx, sy, '', true)}</g></g>`);
    // the sign hangs on the building's own front, so it's clear whose it is
    const [tx, ty] = s.tag || [s.anchor[0], s.pix.bounds().y1 + 3];
    tags.push(nameTag(loc, sx + tx - s.anchor[0], sy + ty - s.anchor[1]));
  }
}

/** things drawn like buildings that aren't places to visit: the pier and the train */
function fixtures() {
  const pier = SCENERY.pier();
  const [px, py] = ground(...uvToWorld(PIER.u, PIER.v), WATER);
  add(py, sprite(pier, px, py));
  const train = SCENERY.train();
  const [tx, ty] = ground(...TRAIN);
  footprint(train, ...TRAIN);
  drawn.push({ pix: train.pix, ox: tx - train.anchor[0], oy: ty - train.anchor[1], sy: ty });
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
// everything placed so far: [screen x, screen y, half-width]
const placed = [];

/**
 * Stand a prop at (u, v) if there's room: not hidden behind a building, not
 * under a building's sign, and not on top of another prop. Returns whether it
 * was placed. `extra` is drawn with it (a lamp's glow).
 */
function prop(s, u, v, extra = '') {
  const [sx, sy] = standOn(u, v);
  const b = s.pix.bounds(), half = b.w / 2, top = sy - (s.anchor[1] - b.y0);
  if (hiddenAt(sx, sy - 2, sy) || hiddenAt(sx, (sy + top) / 2, sy) || hiddenAt(sx - half + 2, sy - 3, sy) || hiddenAt(sx + half - 2, sy - 3, sy)) return false;
  if (placed.some(([x, y, w]) => Math.abs(x - sx) < half + w + 2 && Math.abs(y - sy) < 12)) return false;
  placed.push([sx, sy, half]);
  add(sy, extra + sprite(s, sx, sy));
  return true;
}

function scenery() {
  const rnd = mulberry(11);
  const glow = (u, v) => { const [sx, sy] = standOn(u, v); return `<ellipse class="glow" cx="${sx}" cy="${sy - 30}" rx="40" ry="32" fill="url(#lampGlow)"/>`; };
  // lamps first, since everything else fits round them: one at each end of the bridge, then down both
  // riverside walks, leaving a gap either side of the bridge so its lamps stand on their own
  for (const side of [-1, 1]) { const u = riverU(BRIDGE_V) + side * 3.1, v = BRIDGE_V - 1.6; prop(lamp(), u, v, glow(u, v)); }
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
        prop(rnd() < 0.85 ? tree() : bush(), u, v);
      }
    }
  }
  // Victoria Tower Gardens: a little park between the Lords and the river
  for (const [u, v] of [[-3.2, 39], [-5, 43], [-1.8, 43.5], [-7.5, 47], [-4, 48]]) {
    if (grassAt(u, v) && clearOfPlaces(u, v, 14)) prop(tree(), u, v);
  }
  // a ring of trees round the pond
  const [pu, pv] = pondUV();
  for (let a = 0; a < 6; a++) {
    const u = pu + Math.cos((a / 6) * Math.PI * 2) * 5.2, v = pv + Math.sin((a / 6) * Math.PI * 2) * 7.5;
    if (grassAt(u, v)) prop(a % 2 ? bush() : tree(), u, v);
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

/**
 * A stroll from a world point, given as a move across the screen, that keeps
 * to the right kind of ground the whole way: the first of a few variations
 * (shorter, or the other way) that does.
 */
function safeWalk(wx, wy, dx, dy, ok) {
  for (const f of [1, 0.6, -1, -0.6, 0.3, -0.3]) {
    let clear = true;
    for (let t = 0; t <= 1.15 && clear; t += 0.05) {
      const mx = dx * f * t, my = dy * f * t; // a move across the screen is this far in the world
      clear = ok(wx + (mx + 2 * my) / 2, wy + (2 * my - mx) / 2);
    }
    if (clear) return [Math.round(dx * f), Math.round(dy * f)];
  }
  return [0, 0];
}

function villagers() {
  for (const c of CHARACTERS) {
    const [du, dv] = c.off || [0, 0];
    let u, v;
    if (c.near === 'pond') { const [pu, pv] = pondUV(); u = pu + du; v = pv + dv; }
    else { const [bu, bv] = placeUV(c.near); u = bu - PLACES[c.near].side * du; v = bv + dv; }
    // nobody starts in the river, or with their feet over the edge: step back from the bank until there's room
    if (c.near !== 'pond') {
      const side = PLACES[c.near].side;
      for (let i = 0; i < 12 && !dryAt(...uvToWorld(u, v)); i++) u += side * 0.5;
    }
    const [wx, wy] = uvToWorld(u, v);
    const [sx, sy] = ground(wx, wy, c.kind === 'duck' ? WATER : LAND);
    let art;
    if (c.kind === 'pigeon') {
      art = `<g class="peck-a">${sprite(pigeon(0), 0, 0)}</g><g class="peck-b">${sprite(pigeon(1), 0, 0)}</g>`;
    } else art = sprite(villager(c), 0, 0);
    // ducks stay on the pond; everyone else keeps to dry land, with a margin
    const [dx, dy] = c.walk ? safeWalk(wx, wy, c.walk[0] * 2, c.walk[1] * 2, c.kind === 'duck' ? onPond : dryAt) : [0, 0];
    const moving = dx || dy;
    const style = moving ? `style="--dx:${dx}px;--dy:${dy}px;animation-duration:${c.dur || 20}s;animation-delay:-${Math.abs(Math.round(sx)) % 7}s"` : '';
    const idle = c.kind === 'pigeon' ? 'hop' : c.kind === 'duck' ? 'bob' : 'breathe';
    const inner = `<g class="${moving ? 'stroll' : 'still'}" ${style}><g class="sprite" data-char="${c.id}" data-kind="${c.kind}" tabindex="0" role="button" aria-label="${c.name}. Click to chat, drag to move.">` +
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
  footprints.length = 0; drawn.length = 0; placed.length = 0;
  buildings(tags);
  fixtures();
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
    `<svg id="map" class="pixel-map" xmlns="http://www.w3.org/2000/svg" viewBox="${ROAM.x} ${ROAM.y} ${ROAM.w} ${ROAM.h}" preserveAspectRatio="xMidYMid slice" role="group" aria-label="Pixel-art map of the Westminster Village. Each building is a button.">` +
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
