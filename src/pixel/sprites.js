// The first sprites for the isometric redesign: a grass tile, a tree, a
// pigeon and Big Ben. Each returns { pix, anchor }, where `anchor` is the
// pixel that sits on the ground point the sprite stands on.

import { Pix, box, wallDisc, P, scale } from './kit.js';

// A small, sunny palette. Three shades per material: light, mid, dark.
export const C = {
  grass: '#9fd672', grassHi: '#c6ee90', grassLo: '#7cbd57',
  dirt: '#c48d59', dirtLo: '#956340',
  leafHi: '#d4f29a', leaf: '#86cc5c', leafMid: '#5ca84c', leafLo: '#3c7d45',
  bark: '#9a6440', barkLo: '#6b4230',
  stoneHi: '#fff1c4', stone: '#efd394', stoneLo: '#c3a061', stoneDeep: '#a17f4a',
  roof: '#7f93c4', roofMid: '#5d70a0', roofLo: '#3f4c78',
  gold: '#ffe27a', goldMid: '#f0bf3e', goldLo: '#c0902a',
  glass: '#fff9e0', ink: '#2a2433', window: '#4a5b8c',
  feather: '#c3c0d6', featherLo: '#8d89a8', neck: '#6cc2a8', beak: '#f2a04c', eye: '#2a2433', white: '#ffffff',
};

const STONE = { top: C.stoneHi, left: C.stone, right: C.stoneLo, corner: C.stoneHi };
const PLINTH = { top: C.stone, left: C.stoneLo, right: C.stoneDeep };
const ROOF = { top: C.roof, left: C.roofMid, right: C.roofLo };
const GOLD = { top: C.gold, left: C.goldMid, right: C.goldLo };

// a little seeded randomness, so tiles get the same tufts every time
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** one 16×16 block of ground: grass on top, a strip of earth down the sides */
export function grassTile(seed = 1) {
  const pix = new Pix();
  const r = rng(seed);
  const t = box(pix, 0, 0, 0, 16, 16, 4, { top: C.grass, left: C.dirt, right: C.dirtLo });
  // tufts: a light blade with a darker one beside it
  for (let i = 0; i < 7; i++) {
    const u = 2 + Math.floor(r() * 12), v = 2 + Math.floor(r() * 12);
    t.top(u, v, C.grassHi); t.top(u + 1, v, C.grassLo);
  }
  // a fringe of grass hanging over the earth
  for (let u = 0; u < 16; u += 2) { t.left(u, 3, C.grassLo); t.right(u + 1, 3, C.grassLo); }
  return { pix, anchor: [0, 8] };
}

/** a round, friendly tree */
export function tree() {
  const pix = new Pix().stamp([
    '......LLLLL.......',
    '....LLlllllLL.....',
    '...LlllhhllllL....',
    '..LllhhhllllLLL...',
    '..LlllhllllLLLLM..',
    '.LLlllllllLLLLLMM.',
    '.LLLlllllLLLLLLMM.',
    '.LLLLllLLLLLLLMMM.',
    '.LLLLLLLLLLLMMLMM.',
    '.MLLLLLLLLLLLLMMM.',
    '..MLLLLLLLLLLMMM..',
    '..MMLLLLLLLLMMMD..',
    '...MMMMLLLMMMMD...',
    '.....DDMMMMDD.....',
    '.......ttT........',
    '.......ttT........',
    '......tttTT.......',
  ], { h: C.leafHi, l: C.leaf, L: C.leafMid, M: C.leafMid, D: C.leafLo, t: C.bark, T: C.barkLo });
  // the shade side of the canopy, so it reads as a ball
  for (const [x, y, c] of pix.each()) if (c === C.leafMid && x > 11) pix.set(x, y, C.leafLo);
  pix.outline().shadow(8, 17, 6, 2);
  return { pix, anchor: [8, 17] };
}

/** a pigeon: two frames, standing and pecking */
export function pigeon(frame = 0) {
  const rows = frame === 0 ? [
    '........pp...',
    '.......pppp..',
    '.......ppeob.',
    '........nnp..',
    '...PPpppnnp..',
    '..PPPpppppp..',
    'PPPPpPPPppp..',
    '..PPpPPPPpp..',
    '...ppppppp...',
    '.....o..o....',
  ] : [
    '.............',
    '.............',
    '.............',
    '...PPppp.....',
    '..PPPppppn...',
    'PPPPpPPPpnpp.',
    '..PPpPPPPppep',
    '...ppppppp.ob',
    '....ppppp....',
    '.....o..o....',
  ];
  const pix = new Pix().stamp(rows, { p: C.feather, P: C.featherLo, n: C.neck, e: C.eye, o: C.beak, b: C.beak });
  pix.outline();
  // the eye keeps a twinkle once the outline's on
  const [ex, ey] = frame === 0 ? [9, 2] : [11, 6];
  pix.set(ex, ey - 1, C.feather);
  pix.shadow(6, 10, 5, 1);
  return { pix, anchor: [6, 10] };
}

/** Big Ben: a stone tower, a clock on each wall, a gold-trimmed spire */
export function bigBen() {
  const pix = new Pix();
  box(pix, -1, -1, 0, 14, 14, 3, PLINTH);

  // a short, stout shaft (cute proportions), two storeys of slit windows
  const SHAFT = 30;
  const shaft = box(pix, 0, 0, 3, 12, 12, SHAFT, STONE);
  for (const wall of [shaft.left, shaft.right]) {
    for (let v = 0; v < SHAFT; v++) wall(0, v, C.stoneHi);
    for (const v of [4, 17]) {
      for (const u of [3, 4, 7, 8]) for (let k = 0; k < 7; k++) wall(u, v + k, C.window);
      for (let u = 0; u < 12; u++) wall(u, v + 10, C.stoneLo);
    }
  }

  // the clock stage, a little wider than the shaft, a clock on each wall
  let z = 3 + SHAFT;
  const stage = box(pix, -1, -1, z, 14, 14, 15, STONE);
  for (const wall of [stage.left, stage.right]) {
    for (let u = 0; u < 14; u++) { wall(u, 0, C.stoneLo); wall(u, 14, C.goldMid); }
    wallDisc(wall, 7, 7, 5, C.glass, C.goldMid);
    for (let k = 1; k <= 3; k++) wall(7, 7 + k, C.ink); // minute hand, up
    for (let k = 1; k <= 2; k++) wall(7 + k, 7, C.ink); // hour hand, across
    wall(7, 7, C.ink);
  }
  z += 15;

  // the belfry, with dark arches and a gold rim
  const belfry = box(pix, 0, 0, z, 12, 12, 7, STONE);
  for (const wall of [belfry.left, belfry.right]) {
    for (const u of [2, 3, 5, 6, 8, 9]) for (let v = 1; v < 5; v++) wall(u, v, C.window);
    for (let u = 0; u < 12; u++) wall(u, 6, C.goldMid);
  }

  // gold pinnacles on the front corners, then a slim stepped spire
  for (const [x, y] of [[-1, 11], [11, -1], [11, 11]]) box(pix, x, y, z, 2, 2, 5, GOLD);
  z += 7;
  for (const [s, h] of [[8, 6], [6, 6], [4, 6], [2, 5]]) { const o = (12 - s) / 2; box(pix, o, o, z, s, s, h, ROOF); z += h; }
  box(pix, 5, 5, z, 2, 2, 3, GOLD);

  const [sx, sy] = P(7, 7, 0);
  pix.outline().shadow(sx, sy + 3, 17 * scale(), 7 * scale());
  // anchor: the screen point of the middle of its footprint, on the ground
  return { pix, anchor: P(6, 6, 0) };
}
