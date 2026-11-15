// Puts the whole map together as one SVG.
// Layers, back to front: sky → ground → paths → river and bridge → everything
// that stands up (sorted by how far down the map it is) → bulbs → fog →
// labels → whatever villager you're carrying.

import { LOCATIONS, MAP } from '../config/locations.js';
import { CHARACTERS } from '../config/characters.js';
import { pen, at, mulberry } from './helpers.js';
import { terrain } from './terrain.js';
import { BRIDGE, northBankEvery } from './geometry.js';
import { ART } from './buildings/index.js';
import { victoriaTower, centralLobby } from './buildings/palace.js';
import { gate, lectern } from './buildings/whitehall.js';
import { tree, lamp, bulbString, statue, bench } from './props.js';
import { drawCharacter } from './sprites.js';
import { labelCard, refitLabels } from './labels.js';

// A few trees, placed on purpose rather than scattered.
const TREES = [
  // Victoria Tower Gardens, west of the Palace
  [262, 372, 'round'], [330, 300, 'tall'], [392, 470, 'round'], [300, 520, 'bush'],
  // Parliament Square, behind the Palace
  [640, 316, 'round'], [1080, 318, 'round'], [1320, 262, 'tall'],
  // behind Downing Street and The Cabinet
  [1376, 404, 'round'], [1612, 446, 'bush'], [1570, 318, 'tall'], [1900, 420, 'round'],
  // between the south-bank buildings
  [404, 1066, 'round'], [716, 1068, 'tall'], [1088, 1070, 'bush'],
  // the south-bank gardens
  [150, 1262, 'round'], [470, 1296, 'tall'], [800, 1262, 'round'], [1140, 1300, 'round'],
  [1556, 1124, 'round'], [1916, 1104, 'tall'], [1600, 1280, 'round'], [1890, 1290, 'round'], [1800, 1040, 'bush'],
  // along the banks
  [300, 880, 'bush'], [980, 930, 'bush'], [1560, 760, 'bush'], [1900, 790, 'round'], [100, 800, 'tall'],
];

const SOUTH_LAMPS = [[-360, 1136], [-130, 1136], [100, 1136], [330, 1136], [560, 1136], [790, 1136], [1020, 1136], [1250, 1128]];
const EAST_LAMPS = [[1560, 962], [1790, 960], [2020, 964], [2250, 968]];

function building(loc) {
  const p = pen(loc.id);
  const art = ART[loc.art];
  if (!art) throw new Error(`No art called “${loc.art}” for ${loc.id}`);
  const drawn = art(p, loc);
  const inner = `<g class="building" id="loc-${loc.id}" data-loc="${loc.id}" tabindex="0" role="button" aria-label="${loc.full || loc.name}">` +
    `<g class="building-art">${loc.scale ? `<g transform="scale(${loc.scale})">${drawn}</g>` : drawn}</g></g>`;
  return at(loc.x, loc.y, inner, loc.lean || 0);
}

function character(c) {
  const p = pen('char-' + c.id, 0.7);
  const moving = c.dx || c.dy;
  const style = moving ? `style="--dx:${c.dx || 0}px;--dy:${c.dy || 0}px;animation-duration:${c.dur || 20}s;animation-delay:-${(c.x % 7)}s"` : '';
  const idle = c.kind === 'pigeon' ? 'hop' : c.kind === 'duck' ? 'bob' : 'breathe';
  return `<g class="${moving ? 'stroll' : 'still'}" ${style}><g class="sprite" data-char="${c.id}" data-kind="${c.kind}" tabindex="0" role="button" aria-label="${c.name}. Click to chat, drag to move.">` +
    `<ellipse class="sprite-shadow" cx="0" cy="1" rx="12" ry="3.5"/><g class="${idle}" style="animation-delay:-${(c.y % 5) / 2}s">${drawCharacter(p, c)}</g></g></g>`;
}

function scene() {
  const t = terrain();
  const items = [];
  const add = (y, svg, attrs = '') => items.push({ y, svg: `<g data-y="${Math.round(y)}" ${attrs}>${svg}</g>` });
  const scaled = (k, svg) => `<g transform="scale(${k})">${svg}</g>`;

  for (const loc of LOCATIONS) add(loc.y, building(loc));

  // the rest of the Palace
  add(583, at(481, 585, scaled(0.82, victoriaTower(pen('victoria'))), -0.6));
  add(582, at(797, 585, scaled(0.82, centralLobby(pen('lobby'))), 0.4));
  // Downing Street's gate, lectern, and the statue in Parliament Square
  add(508, at(1574, 508, gate(pen('gate'))));
  add(498, at(1462, 498, lectern(pen('lectern'))));
  add(330, at(860, 332, statue(pen('statue'))));
  add(324, at(760, 326, bench(pen('bench1'))));
  add(1120, at(1600, 1122, bench(pen('bench2'))));

  const tp = pen('trees', 1.6);
  for (const [x, y, kind] of TREES) add(y, at(x, y, tree(tp, kind, 0.95 + tp.rnd() * 0.3)));
  // a handful more in the margins so wide screens aren't bare
  const r = mulberry(77);
  for (let i = 0; i < 16; i++) {
    const left = i % 2 === 0;
    const x = left ? -400 + r() * 300 : 2080 + r() * 320;
    const y = left ? 300 + r() * 720 : (i % 4 === 1 ? 280 + r() * 150 : 1020 + r() * 300);
    add(y, at(x, y, tree(tp, ['round', 'tall', 'bush'][Math.floor(r() * 3)], 0.95 + r() * 0.35)));
  }

  // lamps: along the north bank at the water's edge, and along the south-bank walk
  const lp = pen('lamps', 0.8);
  const near = (a, b, d) => Math.hypot(a[0] - b[0], a[1] - b[1]) < d;
  const northLamps = northBankEvery(150, 9).filter((pt) => !near(pt, [797, 656], 46) && !near(pt, BRIDGE.head, 60));
  const bridgeLamps = [BRIDGE.head, BRIDGE.foot].flatMap(([x, y]) => [[x - BRIDGE.ny * 34 + 4, y + BRIDGE.nx * 34], [x + BRIDGE.ny * 34, y - BRIDGE.nx * 34]]);
  for (const [x, y] of [...northLamps, ...SOUTH_LAMPS, ...EAST_LAMPS, ...bridgeLamps]) add(y, at(x, y, `<g class="lamp">${lamp(lp)}</g>`));

  for (const c of CHARACTERS) add(c.y, character(c), `class="char" id="char-${c.id}" data-x="${c.x}" transform="translate(${c.x} ${c.y})"`);

  items.sort((a, b) => a.y - b.y);

  // strings of bulbs between neighbouring lamps
  const bp = pen('bulbs');
  let bulbs = '';
  const top = ([x, y]) => [Math.round(x), Math.round(y - 76)];
  for (const run of [northLamps, SOUTH_LAMPS, EAST_LAMPS]) {
    for (let i = 0; i < run.length - 1; i++) {
      if (near(run[i], run[i + 1], 240)) bulbs += bulbString(bp, top(run[i]), top(run[i + 1]), 12);
    }
  }

  return t.back +
    `<g id="things">${items.map((i) => i.svg).join('')}</g>` +
    `<g id="bulbs">${bulbs}</g>` + t.fog +
    `<g id="labels">${LOCATIONS.map(labelCard).join('')}</g>` +
    `<g id="flags"></g><g id="carried"></g>`;
}

const DEFS = (() => {
  const r = mulberry(5);
  let dots = '';
  for (let i = 0; i < 26; i++) dots += `<circle cx="${(4 + r() * 72).toFixed(1)}" cy="${(4 + r() * 72).toFixed(1)}" r="${(0.7 + r() * 1.1).toFixed(1)}"/>`;
  return `<defs>
    <radialGradient id="lampGlow"><stop offset="0" stop-color="#ffe8a3" stop-opacity=".75"/><stop offset=".45" stop-color="#ffe8a3" stop-opacity=".28"/><stop offset="1" stop-color="#ffe8a3" stop-opacity="0"/></radialGradient>
    <pattern id="grain" width="80" height="80" patternUnits="userSpaceOnUse"><g fill="#2b2420" fill-opacity=".17" stroke="none">${dots}</g></pattern>
    <filter id="fogBlur" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="22"/></filter>
    <clipPath id="belowHorizon"><rect x="-3000" y="217" width="8000" height="3000"/></clipPath>
  </defs>`;
})();

// With reduced motion, boats don't sail: moor each one at a spot along the river instead.
function moorBoats(svg) {
  const line = svg.querySelector('#river-centre');
  const len = line.getTotalLength();
  svg.querySelectorAll('.boat-lane').forEach((lane) => {
    lane.querySelectorAll('animateMotion, animate').forEach((a) => a.remove());
    const pt = line.getPointAtLength(len * Number(lane.dataset.at));
    lane.setAttribute('transform', `translate(${pt.x.toFixed(0)} ${pt.y.toFixed(0)})`);
  });
}

export function mountMap(holder) {
  holder.innerHTML =
    `<svg id="map" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${MAP.w} ${MAP.h}" preserveAspectRatio="xMidYMid meet" role="group" aria-label="Illustrated map of the Westminster Village. Each building is a button.">` +
    `${DEFS}<g id="scene">${scene()}</g></svg>`;
  const svg = holder.querySelector('svg');
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) moorBoats(svg);
  if (document.fonts?.ready) document.fonts.ready.then(() => refitLabels(svg));
  return svg;
}
