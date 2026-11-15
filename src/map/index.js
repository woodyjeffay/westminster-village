// Puts the whole map together as one SVG.
// Layers, back to front: sky → ground → paths → river → everything that
// stands up (sorted by how far down the map it is) → bulbs → fog → labels.

import { LOCATIONS, MAP } from '../config/locations.js';
import { CHARACTERS } from '../config/characters.js';
import { pen, at, mulberry } from './helpers.js';
import { terrain } from './terrain.js';
import { ART } from './buildings/index.js';
import { victoriaTower, centralLobby, cloister } from './buildings/palace.js';
import { gate, lectern } from './buildings/whitehall.js';
import { tree, lamp, bulbString, statue, bench, column } from './props.js';
import { drawCharacter } from './sprites.js';
import { labelCard, refitLabels } from './labels.js';

const TREES = [
  [835, 776, 'round'], [1016, 792, 'round'],
  [1480, 402, 'round'], [1545, 474, 'tall'], [1800, 478, 'round'], [1856, 404, 'tall'], [1740, 352, 'bush'], [1566, 350, 'round'],
  [150, 1012, 'round'], [186, 932, 'tall'], [404, 962, 'bush'], [120, 1070, 'bush'],
  [1604, 882, 'round'], [1684, 862, 'tall'], [1806, 884, 'round'], [1884, 866, 'round'],
  [1176, 332, 'round'], [1184, 452, 'tall'], [1178, 566, 'bush'], [1236, 300, 'round'], [1334, 384, 'tall'], [1404, 506, 'round'],
  [1324, 566, 'bush'], [1424, 654, 'round'], [1506, 624, 'tall'], [1384, 302, 'round'], [1292, 474, 'round'],
  [90, 362, 'round'], [392, 392, 'tall'], [452, 430, 'round'], [60, 566, 'tall'], [40, 764, 'round'], [432, 304, 'round'],
  [702, 580, 'bush'], [640, 896, 'round'], [566, 912, 'tall'], [700, 886, 'bush'], [712, 250, 'bush'],
  [1500, 264, 'round'], [1640, 252, 'tall'], [1250, 252, 'bush'], [124, 258, 'tall'], [300, 268, 'bush'],
  [1904, 566, 'round'], [1846, 704, 'tall'], [1934, 806, 'round'], [1530, 988, 'bush'], [1770, 720, 'bush'],
  [480, 1010, 'bush'], [1396, 1000, 'bush'],
];

const WHITEHALL_LAMPS = [[874, 664], [974, 602], [882, 452], [982, 392], [873, 338], [992, 276]];
const EMBANKMENT_LAMPS = [[-130, 1140], [80, 1140], [290, 1140], [500, 1140], [710, 1140], [1010, 1140], [1180, 1140], [1326, 1140]];
const EAST_LAMPS = [[1600, 1140], [1810, 1140], [2020, 1140], [2230, 1140]];
const BRIDGE_LAMPS = [[1424, 1196], [1436, 1290], [1448, 1384]];

function building(loc) {
  const p = pen(loc.id);
  const art = ART[loc.art];
  if (!art) throw new Error(`No art called “${loc.art}” for ${loc.id}`);
  const inner = `<g class="building" id="loc-${loc.id}" data-loc="${loc.id}" tabindex="0" role="button" aria-label="${loc.full || loc.name}">` +
    `<g class="building-art">${loc.scale ? `<g transform="scale(${loc.scale})">${art(p, loc)}</g>` : art(p, loc)}</g></g>`;
  return at(loc.x, loc.y, inner, loc.lean || 0);
}

function character(c) {
  const p = pen('char-' + c.id, 0.7);
  const moving = c.dx || c.dy;
  const style = moving ? `style="--dx:${c.dx || 0}px;--dy:${c.dy || 0}px;animation-duration:${c.dur || 20}s;animation-delay:-${(c.x % 7)}s"` : '';
  const idle = c.kind === 'pigeon' ? 'hop' : c.kind === 'duck' ? 'bob' : 'breathe';
  return at(c.x, c.y,
    `<g class="${moving ? 'stroll' : ''}" ${style}><g class="sprite" data-char="${c.id}" tabindex="0" role="button" aria-label="${c.name}">` +
    `<ellipse class="sprite-shadow" cx="0" cy="1" rx="12" ry="3.5"/><g class="${idle}" style="animation-delay:-${(c.y % 5) / 2}s">${drawCharacter(p, c)}</g></g></g>`);
}

function scene() {
  const t = terrain();
  const items = [];
  const add = (y, svg) => items.push({ y, svg });

  for (const loc of LOCATIONS) add(loc.y, building(loc));

  // the rest of the Palace, Downing Street's gate, statue and so on
  add(1063, at(505, 1065, `<g transform="scale(.8)">${victoriaTower(pen('victoria'))}</g>`, -0.6));
  add(1062, at(910, 1064, `<g transform="scale(.92)">${centralLobby(pen('lobby'))}</g>`, 0.4));
  add(1061, at(1291, 1065, `<g transform="scale(1.15 .95)">${cloister(pen('cloister'))}</g>`));
  add(506, at(660, 506, gate(pen('gate'))));
  add(470, at(606, 470, lectern(pen('lectern'))));
  add(790, at(925, 792, statue(pen('statue'))));
  add(226, at(946, 228, column(pen('column'))));
  add(806, at(872, 770, bench(pen('bench1'))));
  add(432, at(1560, 432, bench(pen('bench2'))));

  const tp = pen('trees', 1.6);
  for (const [x, y, kind] of TREES) add(y, at(x, y, tree(tp, kind, 0.9 + tp.rnd() * 0.35)));
  // scatter a few more in the margins so wide screens aren't bare
  const r = mulberry(77);
  for (let i = 0; i < 34; i++) {
    const left = i % 2 === 0;
    const x = left ? -420 + r() * 380 : 2040 + r() * 380, y = 270 + r() * 780;
    if (Math.abs(y - 838) < 40 && left) continue;
    add(y, at(x, y, tree(tp, ['round', 'tall', 'bush'][Math.floor(r() * 3)], 0.9 + r() * 0.4)));
  }

  const lp = pen('lamps', 0.8);
  const lamps = [...WHITEHALL_LAMPS, ...EMBANKMENT_LAMPS, ...EAST_LAMPS, ...BRIDGE_LAMPS];
  for (const [x, y] of lamps) add(y, at(x, y, `<g class="lamp">${lamp(lp)}</g>`));

  for (const c of CHARACTERS) add(c.y, character(c));

  items.sort((a, b) => a.y - b.y);

  // strings of bulbs between neighbouring lamps
  const bp = pen('bulbs');
  let bulbs = '';
  const top = ([x, y]) => [x, y - 76];
  for (const run of [WHITEHALL_LAMPS, EMBANKMENT_LAMPS, EAST_LAMPS]) {
    for (let i = 0; i < run.length - 1; i++) bulbs += bulbString(bp, top(run[i]), top(run[i + 1]), run === WHITEHALL_LAMPS ? 9 : 13);
  }

  return t.back +
    `<g id="things">${items.map((i) => i.svg).join('')}</g>` +
    `<g id="bulbs">${bulbs}</g>` + t.fog +
    `<g id="labels">${LOCATIONS.map(labelCard).join('')}</g>` +
    `<g id="flags"></g>`;
}

const DEFS = (() => {
  const r = mulberry(5);
  let dots = '';
  for (let i = 0; i < 26; i++) dots += `<circle cx="${(4 + r() * 72).toFixed(1)}" cy="${(4 + r() * 72).toFixed(1)}" r="${(0.7 + r() * 1.1).toFixed(1)}"/>`;
  return `<defs>
    <radialGradient id="lampGlow"><stop offset="0" stop-color="#ffe8a3" stop-opacity=".75"/><stop offset=".45" stop-color="#ffe8a3" stop-opacity=".28"/><stop offset="1" stop-color="#ffe8a3" stop-opacity="0"/></radialGradient>
    <pattern id="grain" width="80" height="80" patternUnits="userSpaceOnUse"><g fill="#2b2420" fill-opacity=".17" stroke="none">${dots}</g></pattern>
    <filter id="fogBlur" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="22"/></filter>
  </defs>`;
})();

export function mountMap(holder) {
  holder.innerHTML =
    `<svg id="map" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${MAP.w} ${MAP.h}" preserveAspectRatio="xMidYMid meet" role="group" aria-label="Illustrated map of the Westminster Village. Each building is a button.">` +
    `${DEFS}<g id="scene">${scene()}</g></svg>`;
  const svg = holder.querySelector('svg');
  if (document.fonts?.ready) document.fonts.ready.then(() => refitLabels(svg));
  return svg;
}
