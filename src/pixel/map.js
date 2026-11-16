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
import { B, BUILDINGS } from './buildings.js';
import * as props from './props.js';

// the small things (people, birds, boats, trees, lamps…) are shown at double size, like the buildings
const big = (fn) => (...a) => { const s = fn(...a); return s && upscale(s, 2); };
const tree = big(props.tree), pigeon = big(props.pigeon), lamp = big(props.lamp), bush = big(props.bush);
const flowers = big(props.flowers), bench = big(props.bench), boat = big(props.boat), villager = big(props.villager);
import { textPixels } from './font.js';
import { T, LAND, WATER, U_MAX, V_MIN, V_MAX, BRIDGE_V, WALK, roadV, TILES, PLACES, placeAt, placeUV, riverU, uvToWorld, isWet, kindAt, riverLine, pondUV } from './world.js';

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

function drawGround() {
  const r = new Raster(EXTENT.x, EXTENT.y, EXTENT.w, EXTENT.h);
  const rnd = mulberry(7);
  const order = [...TILES.keys()].map((k) => k.split(',').map(Number));
  order.sort((a, b) => a[0] + a[1] - (b[0] + b[1]) || a[0] - b[0]);
  for (const [tx, ty] of order) {
    const k = kindAt(tx, ty), wet = isWet(k);
    const top = wet ? WATER : LAND;
    const z0 = wet ? -2 : -1;
    const stoneRight = !wet && isWet(kindAt(tx + 1, ty)), stoneLeft = !wet && isWet(kindAt(tx, ty + 1));
    const c = wet
      ? { top: k === 'pond' ? '#7ccbe2' : WATERS.top, left: WATERS.left, right: WATERS.right }
      : { top: k === 'path' ? PATH : k === 'bridge' ? '#d2ccbf' : C.grass, left: stoneLeft ? STONE.left : EARTH.left, right: stoneRight ? STONE.right : EARTH.right };
    const t = box(r, tx * T, ty * T, z0, T, T, top - z0 + 1, c);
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
  // stone parapets along both sides of the bridge
  const PARAPET = { ...shades('#9e97a8'), top: '#c9c3d2' };
  for (const [tx, ty] of order) {
    if (kindAt(tx, ty) !== 'bridge') continue;
    const z = LAND + 1;
    if (isWet(kindAt(tx + 1, ty))) box(r, (tx + 1) * T - 2, ty * T, z, 2, T, 4, PARAPET);
    if (isWet(kindAt(tx, ty - 1))) box(r, tx * T, ty * T, z, T, 2, 4, PARAPET);
    if (isWet(kindAt(tx - 1, ty))) box(r, tx * T, ty * T, z, 2, T, 4, PARAPET);
    if (isWet(kindAt(tx, ty + 1))) box(r, tx * T, (ty + 1) * T - 2, z, T, 2, 4, PARAPET);
  }
  return r;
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

/** an image group for a sprite, standing on screen point (sx, sy) */
const sprite = (s, sx, sy, extra = '') => `<g transform="${at(sx - s.anchor[0], sy - s.anchor[1])}" ${extra}>${dayNight(s.pix)}</g>`;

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

function buildings(tags) {
  for (const loc of LOCATIONS) {
    const draw = BUILDINGS[loc.id];
    if (!draw) continue;
    const s = draw();
    const [wx, wy] = placeAt(loc.id);
    const [sx, sy] = ground(wx, wy, loc.id === 'thames' ? WATER : LAND);
    add(sy, `<g class="building" id="loc-${loc.id}" data-loc="${loc.id}" tabindex="0" role="button" aria-label="${loc.full || loc.name}"><g class="building-art">${sprite(s, sx, sy)}</g></g>`);
    // the sign stands just in front of the building
    const front = s.pix.bounds().y1 - s.anchor[1];
    tags.push(nameTag(loc, sx, sy + Math.min(front, 30) + 3));
  }
}

const standOn = (u, v) => { const [wx, wy] = uvToWorld(u, v); return ground(wx, wy); };
const clearOfPlaces = (u, v, du = 6, dv = 8) => !Object.keys(PLACES).some((id) => { const [pu, pv] = placeUV(id); return Math.abs(u - pu) < du && Math.abs(v - pv) < dv; });
const grassAt = (u, v) => { const [wx, wy] = uvToWorld(u, v); return kindAt(Math.floor(wx / T), Math.floor(wy / T)) === 'grass'; };

function scenery() {
  const rnd = mulberry(11);
  // avenues of trees in neat rows down both sides, behind the buildings
  for (const side of [-1, 1]) {
    for (const [dist, step, start] of [[15, 6, 4], [19.5, 6, 7], [24, 6, 4]]) {
      for (let v = start; v < V_MAX; v += step) {
        const u = riverU(v) + side * dist;
        if (Math.abs(u) > U_MAX - 1 || !grassAt(u, v) || !clearOfPlaces(u, v, 6.5, 9)) continue;
        if (Math.abs(v - roadV(u)) < 3) continue;
        const [sx, sy] = standOn(u, v);
        add(sy, sprite(rnd() < 0.85 ? tree() : bush(), sx, sy));
      }
    }
  }
  // flower beds along the outer edge of the walks, between the buildings
  for (const side of [-1, 1]) for (let v = 4; v < V_MAX; v += 8) {
    const u = riverU(v) + side * (WALK + 1.1);
    if (!grassAt(u, v) || !clearOfPlaces(u, v, 5, 5)) continue;
    const [sx, sy] = standOn(u, v);
    add(sy, sprite(flowers([B.coral, B.mustard, B.pink, B.paper][Math.floor(v / 8) % 4]), sx, sy));
  }
  // lamps down both riverside walks, with a glow at night
  for (const side of [-1, 1]) for (let v = 2; v < V_MAX; v += 10) {
    if (Math.abs(v - BRIDGE_V) < 3) continue;
    const u = riverU(v) + side * 2.95;
    const [sx, sy] = standOn(u, v);
    add(sy, `<ellipse class="glow" cx="${sx}" cy="${sy - 30}" rx="40" ry="32" fill="url(#lampGlow)"/>` + sprite(lamp(), sx, sy));
  }
  // lamps at each end of the bridge
  for (const side of [-1, 1]) for (const dv of [-1.6, 1.6]) {
    const [sx, sy] = standOn(riverU(BRIDGE_V) + side * 3.1, BRIDGE_V + dv);
    add(sy, `<ellipse class="glow" cx="${sx}" cy="${sy - 30}" rx="40" ry="32" fill="url(#lampGlow)"/>` + sprite(lamp(), sx, sy));
  }
  // benches facing the river, between the buildings
  for (const side of [-1, 1]) for (const v of [20, 36, 50, 88, 104]) {
    const u = riverU(v) + side * 3.4;
    const [sx, sy] = standOn(u, v);
    add(sy, sprite(bench(), sx, sy));
  }
  // a ring of trees round the pond
  const [pu, pv] = pondUV();
  for (let a = 0; a < 6; a++) {
    const u = pu + Math.cos((a / 6) * Math.PI * 2) * 5.2, v = pv + Math.sin((a / 6) * Math.PI * 2) * 7.5;
    if (!grassAt(u, v)) continue;
    const [sx, sy] = standOn(u, v);
    add(sy, sprite(a % 2 ? bush() : tree(), sx, sy));
  }
}

function villagers() {
  for (const c of CHARACTERS) {
    const [du, dv] = c.off || [0, 0];
    let u, v;
    if (c.near === 'pond') { const [pu, pv] = pondUV(); u = pu + du; v = pv + dv; }
    else { const [bu, bv] = placeUV(c.near); u = bu - PLACES[c.near].side * du; v = bv + dv; }
    const [wx, wy] = uvToWorld(u, v);
    const [sx, sy] = ground(wx, wy, c.kind === 'duck' ? WATER : LAND);
    let art;
    if (c.kind === 'pigeon') {
      art = `<g class="peck-a">${sprite(pigeon(0), 0, 0)}</g><g class="peck-b">${sprite(pigeon(1), 0, 0)}</g>`;
    } else art = sprite(villager(c), 0, 0);
    const [dx, dy] = (c.walk || [0, 0]).map((n) => n * 2);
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

function boats() {
  const line = riverLine().map(([x, y]) => project(x, y, WATER));
  const d = 'M' + line.map((p) => p.join(' ')).join('L');
  let s = `<path id="river-centre" d="${d}" fill="none" stroke="none"/>`;
  LANES.forEach((b, i) => {
    const sp = boat(b.kind, b.flag);
    const begin = `-${Math.round(b.dur * b.at)}s`;
    s += `<g class="boat-lane" data-at="${b.at}" opacity="0"><animateMotion dur="${b.dur}s" begin="${begin}" repeatCount="indefinite" path="${d}"/>` +
      `<animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.03;0.97;1" dur="${b.dur}s" begin="${begin}" repeatCount="indefinite"/>` +
      `<g transform="translate(${b.off} 0)"><g class="bob" style="animation-delay:-${i * 0.7}s"><g class="boat" data-loc="thames">${sprite(sp, 0, 0)}</g></g></g></g>`;
  });
  return `<g id="boats">${s}</g>`;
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
  buildings(tags);
  scenery();
  villagers();
  items.sort((a, b) => a.y - b.y);
  const g = drawGround();
  const gd = toImage(g, 'day'), gn = toImage(g, 'night');
  const groundImg = `<image class="px-day" x="${gd.x}" y="${gd.y}" width="${gd.w}" height="${gd.h}" href="${gd.href}"/><image class="px-night" x="${gn.x}" y="${gn.y}" width="${gn.w}" height="${gn.h}" href="${gn.href}"/>`;
  return `<g id="ground">${groundImg}<path id="river-water" d="${waterOutline()}" fill="none" stroke="none"/>${ripples()}</g>` +
    boats() +
    `<g id="things">${items.map((i) => i.svg).join('')}</g>` +
    `<g id="labels">${tags.join('')}</g>` +
    `<g id="flags"></g><g id="carried"></g>`;
}

const DEFS = `<defs>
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

/** where to start: close in on the Palace, Big Ben and the bridge */
export function homeView(aspect) {
  const w = aspect < 0.8 ? 330 : Math.min(760, Math.max(560, 420 * aspect));
  const h = w / aspect;
  const [cx, cy] = [px(riverU(42)), py(42)];
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}
