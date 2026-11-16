// The inside of every building: a cosy isometric room each, built from the
// kit in interior.js. Each function takes the room's data (which may be
// missing) and returns { pix, actors }: the room, and anyone in it who moves
// or talks. Keyed by location id at the bottom.

import { Pix, darken } from './kit.js';
import { makeRoom, dot, B, WOOD, WOOD_LO, window_, picture, doorway, wallBooks, rug, fireplace, table, roundTable, chair, armchair, desk, bookcase, plant, lamp, stack, sitter, seatRow } from './interior.js';
import { person, cat, pigeon } from './props.js';

const GRASS = ['#9fd672', '#7cbd57'];
const pick = (list, i) => list[((i % list.length) + list.length) % list.length];
const COATS = ['#5f6a7d', '#9a6ea6', '#5aa7a0', '#e3b54d', '#7ab8e0', '#b5654e', '#4f9d6a', '#d0564f'];

/** a small dog with big ears, for the Palace */
function corgi() {
  const pix = new Pix().stamp(['o......o.', 'oo....ooo', 'oeowwwooe', 'owwooooow', '.wwoooow.', '.w.w.o.o.'], { o: '#e0a050', w: B.paper, e: B.black });
  pix.outline();
  return { pix, anchor: [4, 5] };
}

/** a little steam train or carriage, standing on a track that runs along x */
function carriage(R, x, y, colour, engine = false) {
  R.box(x + 1, y, 0, 12, 5, 1, B.black);
  R.box(x, y, 1, 14, 5, 6, colour, (f) => {
    for (let u = 0; u < 14; u++) f.left(u, 1, B.cream);
    for (let u = 2; u < 13; u += 3) for (const v of [3, 4]) { f.left(u, v, B.window); f.left(u + 1, v, B.window); }
  });
  R.box(x, y, 7, 14, 5, 1, '#d8d2c4');
  if (engine) { R.box(x + 15, y, 0, 9, 5, 1, B.black); R.box(x + 15, y, 1, 4, 5, 8, colour); R.box(x + 19, y, 1, 6, 5, 5, colour); R.box(x + 22, y + 1.5, 6, 2, 2, 4, B.black); R.box(x + 20, y + 1.5, 6, 1, 2, 2, B.gold); }
}

/** a market stall with a striped awning */
function stall(R, x, y, colour) {
  for (const [px, py] of [[0, 0], [7, 0], [0, 5], [7, 5]]) R.box(x + px, y + py, 0, 1, 1, 9, WOOD_LO);
  R.box(x, y + 3, 0, 8, 3, 3, WOOD);
  for (let k = 0; k < 3; k++) R.box(x + 1 + k * 2, y + 4, 3, 1, 1, 1, k === 1 ? colour : B.paper);
  R.box(x - 1, y - 1, 9, 10, 8, 2, colour, (f) => { for (let u = 0; u < 10; u += 2) { for (let v = 0; v < 8; v++) f.top(u, v, B.paper); f.left(u, 0, B.paper); f.left(u, 1, B.paper); } });
}

// ── the two chambers ────────────────────────────────────────────────────

function chamber({ carpet, bench, farCoat, nearCoat, dress }) {
  const R = makeRoom({ w: 62, d: 54, h: 32, floor: [carpet, carpet], pattern: 'plain', wall: '#e2c595', dado: WOOD });
  for (const x of [8, 22, 36, 50]) window_(R, 'y', x, { z: 13, w: 7, h: 13, curtain: null, sky: '#d6e8f4' });
  for (const y of [8, 40]) picture(R, 'x', y, { z: 14, w: 7, h: 9, colours: [WOOD_LO, WOOD] });
  // the far benches rise in tiers towards the wall
  for (let k = 2; k >= 0; k--) {
    const y = 12 - k * 5, z = 3 + k * 2;
    R.box(14, y, 0, 44, 4, z, bench);
    R.box(14, y, z, 44, 1, 2, darken(bench, 0.18));
    seatRow(R, 17, y + 3, z, 7, 6, 0, farCoat);
  }
  // the near benches, seen from behind
  for (let k = 0; k < 2; k++) {
    const y = 38 + k * 5, z = 3 + k * 2;
    R.box(14, y, 0, 44, 4, z, bench);
    seatRow(R, 17, y + 2, z, 7, 6, 0, nearCoat);
    R.box(14, y + 3, z, 44, 1, 2, darken(bench, 0.18));
  }
  dress(R);
  return R;
}

function commons(data = {}) {
  const parties = (data.parties || []).filter((p) => p.short !== 'Spk');
  const gov = parties[0]?.colour || B.lords, rest = parties.slice(1);
  const total = rest.reduce((a, p) => a + p.seats, 0) || 1;
  // the opposition benches hold every other party, in proportion to its seats
  const other = (i) => { let r = ((i * 37 + 11) % 100) / 100 * total; for (const p of rest) { if ((r -= p.seats) < 0) return p.colour; } return rest[0]?.colour || B.sky; };
  const R = chamber({
    carpet: '#5fa877', bench: '#3f7d55', farCoat: () => gov, nearCoat: other,
    dress(R) {
      // the two red lines you mustn't step over
      for (let x = 12; x < 60; x++) for (const y of [20, 34]) R.floor(x, y, B.lords);
      // the Speaker's chair under its canopy
      R.box(2, 23, 0, 6, 8, 4, WOOD_LO);
      R.box(2, 23, 4, 2, 8, 15, WOOD_LO, (f) => { for (let u = 1; u < 7; u++) for (let v = 1; v < 10; v++) f.right(u, v, '#3f7d55'); });
      R.box(2, 22, 19, 5, 10, 2, WOOD);
      R.sprite(sitter(B.black, 2), 6, 27, 4);
      // the Table of the House: clerks, despatch boxes and the mace
      R.sprite(sitter(B.black, 5), 15, 25, 2); R.sprite(sitter(B.black, 8), 15, 29, 2);
      R.box(18, 23, 0, 20, 8, 6, WOOD);
      for (const y of [23, 29]) R.box(33, y, 6, 4, 2, 2, WOOD_LO, (f) => f.left(1, 1, B.gold));
      R.box(21, 26.5, 6, 9, 1, 1, B.gold);
      for (const [x, y] of [[20, 24], [25, 29], [28, 24]]) R.box(x, y, 6, 2, 1.5, 0.5, B.paper);
    },
  });
  return R.finish();
}

function lords() {
  const robes = ['#c94a44', '#b23a3a', '#d86a5c', '#a83440'];
  const R = chamber({
    carpet: '#c8605a', bench: '#a8383a', farCoat: (i) => pick(robes, i), nearCoat: (i) => pick(robes, i + 2),
    dress(R) {
      // the throne, under a golden canopy
      R.box(1, 21, 0, 8, 12, 2, B.gold);
      R.box(1, 21, 2, 2, 12, 20, B.gold, (f) => { for (let u = 2; u < 10; u++) for (let v = 1; v < 17; v++) f.right(u, v, u % 3 ? '#b23a3a' : '#c94a44'); });
      R.box(4, 25, 2, 4, 4, 4, B.gold); R.box(4, 25, 6, 1, 4, 6, B.gold);
      R.box(1, 20, 22, 6, 14, 2, B.goldMid);
      // the Woolsack: a big red cushion, where the Lord Speaker sits
      R.box(14, 23, 0, 9, 8, 3, '#d0453f');
      R.sprite(sitter(B.black, 3), 19, 27, 3);
      // the table, and the clerks
      R.box(28, 23, 0, 18, 8, 6, WOOD);
      R.sprite(sitter(B.black, 6), 26, 27, 2);
      for (const [x, y] of [[30, 24], [36, 29], [40, 24]]) R.box(x, y, 6, 2, 1.5, 0.5, B.paper);
    },
  });
  return R.finish();
}

// ── the rest of the Palace ──────────────────────────────────────────────

function bigBen(data = {}) {
  const R = makeRoom({ w: 40, d: 40, h: 36, wall: '#ead7a8', dado: '#cdb07a' });
  // the back of the great clock face
  for (let u = -11; u <= 11; u++) for (let v = -11; v <= 11; v++) {
    const q = u * u + v * v;
    if (q > 121) continue;
    R.wallY(20 + u, 20 + v, q > 90 ? B.goldMid : (Math.abs(u) < 1 && v > 0) || (Math.abs(v) < 1 && u > 0 && u < 7) ? B.ink : q > 72 && (u === 0 || v === 0) ? B.ink : B.glass);
  }
  // the departures board
  for (let u = 6; u < 30; u++) for (let v = 10; v < 26; v++) R.wallX(u, v, u === 6 || u === 29 || v === 10 || v === 25 ? WOOD_LO : (v - 12) % 4 === 0 && v < 24 && u > 8 && u < 8 + 6 + (((data.events?.length || 3) * 7 + v) % 12) ? '#ffd56b' : '#2f2a33');
  // the bell, hanging in its frame
  for (const x of [12, 27]) R.box(x, 20, 0, 1, 1, 24, WOOD_LO);
  R.box(12, 20, 24, 16, 1, 1, WOOD_LO);
  R.box(19, 20, 19, 2, 1, 5, B.black);
  R.box(18, 18.5, 16, 4, 4, 3, B.gold); R.box(17, 17.5, 12, 6, 6, 4, B.gold); R.box(16, 16.5, 10, 8, 8, 2, B.goldMid);
  // the clockwork
  R.box(4, 5, 0, 10, 5, 7, WOOD_LO, (f) => { for (const [u, c] of [[3, B.gold], [7, B.goldMid]]) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (a * a + b * b < 6) f.left(u + a, 3 + b, a === 0 && b === 0 ? B.ink : c); });
  R.box(30, 4, 0, 6, 6, 10, B.goldMid);
  stack(R, 34, 30, 3, WOOD, { w: 4, d: 4, h: 2 });
  lamp(R, 4, 32);
  R.sprite(person({ coat: '#5f6a7d', hair: 'c', skin: 'b' }), 26, 30);
  R.actor({ sprite: pigeon(0), x: 12, y: 32, walk: [8, 4], name: 'A pigeon', lines: ['Coo. It’s loud up here on the hour.', 'Coo. The bell is called Big Ben. The tower is the Elizabeth Tower.'] });
  return R.finish();
}

function committees() {
  const R = makeRoom({ floor: ['#5fa877', '#5fa877'], pattern: 'plain', wall: '#eadfc6', dado: WOOD });
  window_(R, 'y', 8, { curtain: B.commons }); window_(R, 'y', 30, { curtain: B.commons });
  picture(R, 'x', 16, { w: 10, h: 7, colours: ['#7cbd57', '#8fc0dd'] });
  doorway(R, 'x', 34);
  // the committee sits round a horseshoe, facing the witnesses
  seatRow(R, 14, 10, 2, 4, 6.5, 0, (i) => pick(COATS, i), 0);
  R.box(11, 11, 0, 26, 3, 6, WOOD);
  seatRow(R, 10, 16, 2, 2, 0, 7, (i) => pick(COATS, i + 3), 0);
  R.box(11, 14, 0, 3, 14, 6, WOOD);
  R.box(34, 14, 0, 3, 14, 6, WOOD);
  seatRow(R, 38, 16, 2, 2, 0, 7, (i) => pick(COATS, i + 5), 0);
  for (let x = 14; x < 36; x += 4) R.box(x, 12, 6, 2, 1, 0.5, B.paper);
  R.box(22, 11.5, 6, 2, 1, 2, '#9fd6e8');
  // the witness table, with a jug of water
  R.box(18, 32, 0, 12, 3, 6, WOOD);
  R.box(27, 33, 6, 1, 1, 3, '#9fd6e8');
  seatRow(R, 20, 36, 2, 2, 7, 0, (i) => pick(COATS, i + 1), 0);
  plant(R, 3, 3, true);
  return R.finish();
}

// ── Whitehall ───────────────────────────────────────────────────────────

const LARRY = [
  'Another briefing. I’ve slept through better ones.',
  'They come and go. I stay. Chief Mouser is a job for life.',
  'Ask them a hard question. I’ll watch from the radiator.',
  'I’ve outlasted more Prime Ministers than you’ve had exams.',
  'Mrow. That’s “no comment” in cat.',
];

function downing() {
  const R = makeRoom({ floor: ['#6f86b5', '#5f79a8'], pattern: 'check', wall: '#f1e7d0', dado: '#c9b79a' });
  window_(R, 'x', 8, { curtain: '#4a5b8c' }); window_(R, 'x', 30, { curtain: '#4a5b8c' });
  picture(R, 'y', 6, { h: 8, portrait: true, colours: ['#6b5560', '#3d3134'] }); picture(R, 'y', 37, { h: 8, portrait: true, colours: ['#5a6b78', '#2f3a55'] });
  fireplace(R, 18);
  // the lectern, with the number on it, and a spokesperson behind
  R.sprite(person({ coat: '#3d4a6b', hair: 'b', skin: 'a' }), 9, 22);
  R.box(11, 20, 0, 4, 4, 9, WOOD_LO, (f) => { f.right(1, 6, B.gold); f.right(2, 6, B.gold); f.right(1, 5, B.gold); });
  R.box(10.5, 19.5, 9, 5, 5, 1, WOOD);
  // flags either side
  for (const y of [15, 28]) { R.box(8, y, 0, 1, 1, 16, B.gold); R.box(8, y, 9, 1, 3, 6, y < 20 ? '#2f4f9a' : B.redbox); }
  // the press pack, on rows of chairs
  for (let row = 0; row < 3; row++) {
    const x = 24 + row * 6;
    R.box(x, 13, 0, 3, 20, 3, '#3d3134');
    seatRow(R, x + 2, 15, 3, 3, 0, 7, (i) => pick(COATS, row * 3 + i), 0);
  }
  // a camera on a tripod, a desk with a typewriter, a pot plant
  R.box(38, 36, 0, 1, 1, 8, B.black); R.box(37, 35, 8, 4, 3, 3, '#5a5566', (f) => f.left(1, 1, B.glass));
  desk(R, 30, 4); R.box(33, 5, 6, 4, 3, 2, B.black); R.box(34, 5.5, 8, 2, 2, 0.5, B.paper);
  plant(R, 3, 38, true); lamp(R, 40, 3);
  R.actor({ sprite: cat(), x: 16, y: 30, walk: [14, 4], dur: 16, name: 'Larry the cat', lines: LARRY });
  return R.finish();
}

function cabinet(data = {}) {
  const R = makeRoom({ floor: ['#c8605a', '#c8605a'], pattern: 'plain', wall: '#e3ead6', dado: '#b9c7a6' });
  window_(R, 'x', 10, { curtain: B.commons }); window_(R, 'x', 30, { curtain: B.commons });
  picture(R, 'y', 4, { w: 7, h: 9, portrait: true, colours: ['#8a7a6a', '#3d3134'] }); picture(R, 'y', 36, { w: 7, h: 9, portrait: true, colours: ['#7a8a7a', '#5a3a3a'] });
  fireplace(R, 17);
  rug(R, 7, 7, 31, 31, '#d98a80', B.gold);
  // ministers all the way round the big round table, each with a red box
  const n = Math.min(12, data.cabinet?.length || 12);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.3, x = 22 + Math.cos(a) * 14, y = 22 + Math.sin(a) * 14;
    R.sprite(sitter(pick(COATS, i), i * 3), x, y, 3, x + y);
    R.box(22 + Math.cos(a) * 8 - 1, 22 + Math.sin(a) * 8 - 1, 8, 2, 2, 1, B.redbox);
  }
  roundTable(R, 22, 22, 11, { colour: '#4f9d6a' });
  R.box(21, 21, 8, 2, 2, 3, '#9fd6e8');
  plant(R, 2, 2, true); plant(R, 40, 2); lamp(R, 2, 40);
  return R.finish();
}

function treasury() {
  const R = makeRoom({ floor: ['#d9d3c4', '#b9b2a2'], pattern: 'check', wall: '#cfe0d6', dado: '#9fbba8' });
  // the vault door
  for (let u = -10; u <= 10; u++) for (let v = -10; v <= 10; v++) {
    const q = u * u + v * v;
    if (q > 100) continue;
    R.wallY(24 + u, 13 + v, q > 72 ? '#5a5566' : q < 5 ? B.gold : (Math.abs(u) < 1 || Math.abs(v) < 1) && q < 40 ? B.gold : '#9a97a8');
  }
  window_(R, 'x', 30, { curtain: B.gold });
  picture(R, 'x', 8, { w: 8, h: 6, frame: WOOD_LO, colours: [B.paper, B.paper] });
  // stacks of gold coins, and a pile of gold bars
  for (const [x, y, n] of [[5, 6, 7], [9, 5, 4], [6, 11, 5], [11, 9, 9], [36, 6, 6], [39, 10, 3]]) stack(R, x, y, n, [B.gold, B.goldMid]);
  for (let k = 0; k < 3; k++) for (let i = 0; i < 3 - k; i++) R.box(34 + i * 3 + k * 1.5, 30, k * 2, 3, 5, 2, B.goldMid);
  // the Chancellor's desk, with the red Budget box and an abacus
  desk(R, 16, 24, 14, 6);
  R.box(18, 25, 6, 5, 3, 3, B.redbox, (f) => { f.left(2, 1, B.gold); });
  R.box(25, 25, 6, 4, 1, 4, WOOD_LO, (f) => { for (const v of [1, 2]) for (let u = 1; u < 3; u++) f.left(u, v, v === 1 ? B.coral : B.sky); });
  R.sprite(person({ coat: '#3d4a6b', hair: 'd', skin: 'a', carry: 'box' }), 22, 21);
  // a piggy bank
  R.box(8, 32, 1, 6, 4, 4, '#f0a0a8', (f) => { f.right(1, 2, B.ink); f.left(2, 3, B.goldLo); });
  for (const [x, y] of [[8, 32], [12, 32], [8, 35], [12, 35]]) R.box(x, y, 0, 1, 1, 1, '#d9838c');
  R.box(14, 33, 2, 1, 2, 2, '#f0a0a8');
  plant(R, 40, 40); lamp(R, 2, 22);
  return R.finish();
}

function palace() {
  const R = makeRoom({ w: 48, d: 44, h: 32, floor: ['#f3e8c9', '#e6d3a0'], pattern: 'check', wall: '#d9736e', dado: B.goldMid });
  window_(R, 'y', 14, { z: 12, h: 13, curtain: B.gold }); window_(R, 'y', 32, { z: 12, h: 13, curtain: B.gold });
  picture(R, 'x', 6, { w: 7, h: 10, portrait: true, colours: ['#8a7a6a', '#7a2f3a'] }); picture(R, 'x', 32, { w: 7, h: 10, portrait: true, colours: ['#7a8a9a', '#2f3a6b'] });
  // the red carpet up to the thrones
  for (let x = 8; x < 46; x++) for (let y = 19; y < 26; y++) R.floor(x, y, y === 19 || y === 25 ? B.gold : '#c94a44');
  R.box(1, 15, 0, 9, 14, 2, '#b23a3a');
  for (const y of [17, 23]) { R.box(3, y, 2, 4, 4, 4, B.gold, (f) => { for (let u = 1; u < 3; u++) f.top(u, 1, '#c94a44'); }); R.box(3, y, 6, 1, 4, 8, B.gold); }
  R.box(1, 15, 20, 5, 14, 2, B.goldMid);
  // a table with a bill awaiting Royal Assent: parchment, seal and quill
  table(R, 20, 8, 10, 6);
  R.box(22, 9.5, 6, 5, 3, 0.5, B.paper); R.box(26, 10, 6.5, 1, 1, 1, B.redbox); R.box(28, 9, 6, 1, 1, 4, B.paper);
  // chandeliers
  for (const [x, y] of [[18, 20], [34, 20]]) { R.box(x + 1.5, y + 1.5, 24, 1, 1, 8, B.gold); R.box(x, y, 22, 4, 4, 2, B.gold); R.box(x - 1, y - 1, 21, 6, 6, 1, '#fff6d0'); }
  // the King's Guard, either side
  for (const y of [14, 30]) R.sprite(person({ coat: '#d23c3c', hat: 'bearskin' }), 14, y);
  plant(R, 44, 3, true); plant(R, 44, 40, true);
  R.actor({ sprite: corgi(), x: 28, y: 30, walk: [10, -3], dur: 12, name: 'A royal corgi', lines: ['Woof. (That’s Royal Assent, in corgi.)', 'Woof. The King signs. I supervise.', 'Woof. No bill has been refused since 1708. I checked.'] });
  return R.finish();
}

function supremeCourt() {
  const R = makeRoom({ floor: ['#5aa7a0', '#4f958f'], pattern: 'check', wall: '#ece6d8', dado: WOOD });
  wallBooks(R, 'x', 4, 40, { z0: 9, rows: 3 });
  // the court's emblem above the bench
  for (let u = -5; u <= 5; u++) for (let v = -5; v <= 5; v++) if (u * u + v * v <= 25) R.wallY(22 + u, 20 + v, u * u + v * v > 16 ? B.gold : (u + v) % 3 === 0 ? B.commons : '#3d6fa0');
  window_(R, 'y', 4, { curtain: B.teal }); window_(R, 'y', 34, { curtain: B.teal });
  // the justices, behind a long curved bench (no wigs, no gavels: this isn't that kind of court)
  seatRow(R, 10, 7, 4, 5, 6, 0, () => B.black, 0);
  R.box(7, 8, 0, 32, 4, 7, WOOD);
  for (let x = 10; x < 38; x += 6) R.box(x, 9.5, 7, 2, 1.5, 0.5, B.paper);
  // counsel at their desks, facing the bench
  for (const x of [10, 28]) { R.box(x, 24, 0, 10, 3, 6, WOOD); R.box(x + 2, 25, 6, 3, 1.5, 1, B.paper); seatRow(R, x + 2, 29, 2, 2, 6, 0, () => B.black, 0); }
  R.box(21, 23, 0, 4, 3, 8, WOOD_LO);
  // the public benches
  for (const x of [8, 26]) { R.box(x, 36, 0, 14, 3, 3, WOOD_LO); seatRow(R, x + 3, 38, 3, 2, 7, 0, (i) => pick(COATS, i + x), 0); }
  plant(R, 2, 40, true);
  return R.finish();
}

function opposition() {
  const R = makeRoom({ wall: '#d5dff0', dado: '#a9bbdc' });
  // the campaign board: notes, and string between them
  for (let u = 4; u < 26; u++) for (let v = 10; v < 24; v++) R.wallY(u, v, u === 4 || u === 25 || v === 10 || v === 23 ? WOOD_LO : (u * 7 + v * 3) % 23 < 3 ? B.paper : (u + v) % 11 === 0 ? B.redbox : '#d9b98a');
  window_(R, 'x', 8, { curtain: B.sky }); window_(R, 'y', 32, { curtain: B.sky });
  for (let u = 26; u < 40; u++) for (let v = 11; v < 22; v++) R.wallX(u, v, u === 26 || u === 39 || v === 11 || v === 21 ? '#9a97a8' : v - 12 < (u - 27) * 0.6 && (u % 3 === 0) ? B.coral : B.paper);
  rug(R, 12, 14, 22, 16, '#7a93c4', B.paper);
  // the shadow cabinet round a long table
  seatRow(R, 17, 17, 2, 3, 6, 0, (i) => pick(COATS, i), 0);
  R.box(14, 19, 0, 18, 6, 6, WOOD);
  seatRow(R, 17, 27, 2, 3, 6, 0, (i) => pick(COATS, i + 4), 0);
  for (const x of [16, 21, 26]) R.box(x, 21, 6, 3, 2, 0.5, B.paper);
  // a megaphone on the table, placards stacked by the door, and a kettle on the go
  for (let i = 0; i < 3; i++) R.box(29 - i * 0.5, 20 + i * 1, 6, 1.5 + i, 1, 1.5 + i, i === 2 ? B.paper : B.coral);
  for (let i = 0; i < 3; i++) { R.box(38 + i, 36 - i * 2, 0, 1, 1, 9, WOOD_LO); R.box(36.5 + i, 36 - i * 2, 9, 4, 1, 4, pick([B.paper, B.mustard, B.coral], i)); }
  desk(R, 4, 34); R.box(6, 35, 6, 2, 2, 3, '#9a97a8'); R.box(10, 35, 6, 2, 2, 2, B.paper);
  armchair(R, 34, 4, B.sky); plant(R, 2, 2, true); lamp(R, 40, 12);
  R.actor({ sprite: person({ coat: '#52659a', hair: 'd', skin: 'c', carry: 'folder' }), x: 8, y: 26, walk: [6, 6], dur: 18, name: 'A shadow minister', lines: ['Our job is to ask the awkward questions.', 'Every minister has a shadow. I’m one of them.', 'Opposition days are when we choose the debate.'] });
  return R.finish();
}

// ── the right bank ──────────────────────────────────────────────────────

function pressure() {
  const R = makeRoom({ w: 48, d: 48, floor: GRASS, pattern: 'grass', wall: null });
  // a trodden path round the ring
  for (let x = 0; x < 48; x++) for (let y = 0; y < 48; y++) { const q = Math.hypot(x - 24, y - 24); if (q > 5 && q < 10) R.floor(x, y, (x * 3 + y) % 7 ? '#ecdcb4' : '#d8c493'); }
  const colours = [B.sky, B.coral, B.teal, B.mustard, B.plum, B.lords];
  colours.forEach((c, i) => { const a = (i / 6) * Math.PI * 2 + 0.5; stall(R, Math.round(24 + Math.cos(a) * 17 - 4), Math.round(24 + Math.sin(a) * 17 - 3), c); });
  // a soapbox in the middle, with someone holding forth
  R.box(21, 21, 0, 6, 6, 2, WOOD);
  R.sprite(person({ coat: B.mustard, hair: 'd', skin: 'b' }), 24, 24, 2);
  R.box(26, 23, 8, 1, 1, 2, B.coral); R.box(27, 22.5, 7.5, 1, 2, 3, B.coral);
  // people browsing, placards in hand
  for (const [x, y, i] of [[10, 28, 0], [34, 14, 1], [30, 36, 2], [15, 12, 3]]) {
    R.sprite(person({ coat: pick(COATS, i), skin: pick(['a', 'b', 'c'], i), hair: pick(['a', 'b', 'd', 'e'], i) }), x, y);
    R.box(x + 2, y, 8, 1, 1, 5, WOOD_LO); R.box(x + 0.5, y, 12, 4, 1, 3, pick([B.paper, B.coral, B.mustard, B.sky], i));
  }
  R.actor({ sprite: pigeon(0), x: 28, y: 30, walk: [8, 4], dur: 9, name: 'A pigeon', lines: ['Coo. Unions, charities, think tanks: all after the same crumbs.', 'Coo. They can’t make laws. They can make a lot of noise.'] });
  return R.finish();
}

function library() {
  const R = makeRoom({ wall: '#e9d7b4', dado: WOOD });
  wallBooks(R, 'x', 2, 42); wallBooks(R, 'y', 2, 15); wallBooks(R, 'y', 31, 42);
  fireplace(R, 17);
  rug(R, 14, 8, 18, 12, B.plum, B.gold);
  armchair(R, 16, 9, B.commons); armchair(R, 26, 9, B.lords);
  bookcase(R, 6, 24, 12, 16); bookcase(R, 6, 34, 12, 16); bookcase(R, 26, 30, 12, 14);
  // a reading table with green lamps, and an open volume of Hansard
  table(R, 24, 20, 14, 6);
  for (const x of [26, 34]) { R.box(x, 22, 6, 1, 1, 3, B.gold); R.box(x - 1, 21.5, 9, 3, 2, 1.5, B.commons); }
  R.box(29, 21.5, 6, 4, 3, 0.5, B.paper);
  // a ladder for the top shelves
  R.piece(4, (p) => { for (let z = 0; z < 22; z += 0.5) for (const y of [20, 23]) dot(p, 1 + z * 0.12, y, z, WOOD_LO); for (let z = 3; z < 22; z += 4) for (let y = 20; y <= 23; y += 0.5) dot(p, 1 + z * 0.12, y, z, WOOD); });
  lamp(R, 40, 14); plant(R, 40, 40, true);
  R.actor({ sprite: person({ coat: B.plum, hair: 'c', skin: 'a', carry: 'folder' }), x: 20, y: 28, walk: [4, 6], dur: 20, name: 'The librarian', lines: ['Shh. Every word ever said in Parliament is in here.', 'Hansard is the official record. It goes back centuries.'] });
  return R.finish();
}

function quangos() {
  const R = makeRoom({ w: 48, d: 46, floor: ['#d9d3c4', '#c9c1b2'], pattern: 'check', wall: null });
  // odd little huts, one for each arm's-length body
  const huts = [[4, 4, 8, 8, 14, B.cream, B.plum], [18, 3, 11, 8, 7, B.white, B.mustard], [35, 6, 8, 8, 10, B.paleBlue, B.teal], [6, 22, 7, 7, 6, B.pink, B.coral], [20, 24, 10, 8, 9, B.cream, B.lords], [36, 26, 7, 7, 12, B.white, B.commons]];
  for (const [x, y, w, d, h, wall, top] of huts) {
    R.box(x, y, 0, w, d, h, wall, (f) => { for (let v = 0; v < Math.min(5, h - 2); v++) for (const u of [Math.floor(w / 2) - 1, Math.floor(w / 2)]) f.left(u, v, darken(top, 0.25)); f.left(1, h - 3, B.window); });
    for (let i = 0; w - i * 2 >= 2 && d - i * 2 >= 2; i++) R.box(x + i, y + i, h + i * 1.5, w - i * 2, d - i * 2, 1.5, top);
    R.box(x + w / 2 - 2, y + d + 1, 0, 1, 1, 5, WOOD_LO); R.box(x + w / 2 - 3.5, y + d + 1, 5, 4, 1, 2, B.paper);
  }
  // a very long ruler: exactly one arm's length from the minister
  R.box(8, 40, 0, 30, 2, 1, B.mustard, (f) => { for (let u = 1; u < 30; u += 2) f.top(u, 0, B.ink); });
  plant(R, 44, 2, true); plant(R, 2, 42, true);
  R.sprite(person({ coat: '#5aa7a0', hair: 'b', skin: 'c', carry: 'box' }), 31, 20);
  R.actor({ sprite: person({ coat: '#5f6a7d', hair: 'c', skin: 'a', carry: 'folder' }), x: 16, y: 18, walk: [10, 5], dur: 22, name: 'A regulator', lines: ['We’re funded by government but run at arm’s length from it.', 'Quango: quasi-autonomous non-governmental organisation. Catchy.'] });
  return R.finish();
}

function planning() {
  const R = makeRoom({ wall: '#e6e1d4', dado: '#bdb6a6' });
  // a big map on the wall, with pins in it
  for (let u = 5; u < 30; u++) for (let v = 9; v < 25; v++) R.wallY(u, v, u === 5 || u === 29 || v === 9 || v === 24 ? WOOD_LO : Math.hypot(u - 14, (v - 17) * 1.4) < 7 || Math.hypot(u - 23, (v - 15) * 1.4) < 5 ? '#9fd672' : (u * 5 + v * 3) % 29 === 0 ? B.redbox : '#9fd6e8');
  window_(R, 'x', 28, { curtain: B.mustard });
  picture(R, 'x', 8, { w: 9, h: 7, frame: WOOD_LO, colours: ['#cfe0f2', '#cfe0f2'] });
  // the model table: hills, a wind turbine, pylons and a little railway
  R.box(12, 16, 0, 20, 12, 5, WOOD);
  R.box(13, 17, 5, 18, 10, 1, '#9fd672');
  R.box(15, 18, 6, 4, 4, 2, '#7cbd57'); R.box(26, 23, 6, 3, 3, 1, '#7cbd57');
  R.box(16.5, 19.5, 8, 1, 1, 8, B.paper); R.box(15, 19.5, 14, 4, 1, 1, B.paper); R.box(16.5, 19.5, 12, 1, 1, 5, '#d8d2c4');
  for (const x of [22, 27]) { R.box(x, 19, 6, 1, 1, 6, '#5a5566'); R.box(x - 1, 19, 10, 3, 1, 1, '#5a5566'); }
  R.box(14, 25, 6, 16, 1, 0.5, '#5a5566'); R.box(19, 24.5, 6.5, 4, 2, 2, B.coral);
  // the in-tray that never ends, and a drawing board
  stack(R, 36, 6, 16, [B.paper, '#e8dfc8'], { w: 5, d: 4 });
  R.box(4, 30, 0, 1, 1, 8, WOOD_LO); R.box(9, 30, 0, 1, 1, 8, WOOD_LO); R.box(3, 30, 8, 8, 1, 7, B.paper, (f) => { for (let u = 1; u < 7; u++) f.left(u, 2 + (u % 3), B.sky); });
  desk(R, 30, 34); R.box(33, 35, 6, 3, 2, 2, B.redbox);
  plant(R, 2, 2, true); lamp(R, 40, 26);
  R.actor({ sprite: person({ coat: B.mustard, hair: 'a', skin: 'b', carry: 'folder' }), x: 24, y: 34, walk: [-8, 2], dur: 18, name: 'A planning inspector', lines: ['Big projects need a yes from the minister. It can take years.', 'Railways, reservoirs, wind farms: they all come across this desk.'] });
  return R.finish();
}

function signpost() {
  const R = makeRoom({ floor: GRASS, pattern: 'grass', wall: null });
  // a crossroads
  for (let i = 0; i < 44; i++) for (let k = 19; k < 25; k++) { R.floor(i, k, (i + k) % 6 ? '#ecdcb4' : '#d8c493'); R.floor(k, i, (i * 2 + k) % 6 ? '#ecdcb4' : '#d8c493'); }
  // the signpost, an arm for every stage of a bill
  R.box(21, 21, 0, 2, 2, 24, WOOD);
  [[21, 1, 10, B.paper], [18, -1, 10, B.paper], [15, 1, 9, B.paper], [12, -1, 9, B.paper], [9, 1, 8, B.gold]].forEach(([z, dir, len, c]) => R.box(dir > 0 ? 22 : 21, dir < 0 ? 22 : 21, z, dir > 0 ? len : 1, dir < 0 ? len : 1, 2, c));
  for (const [x, y] of [[8, 16], [34, 16], [16, 36], [28, 6]]) R.box(x, y, 0, 3, 2, 4, '#c9c1b2', (f) => f.left(1, 2, B.ink));
  for (const [x, y] of [[5, 5], [38, 4], [4, 38], [38, 36], [32, 30]]) plant(R, x, y, true);
  R.box(30, 27, 0, 8, 2, 2, WOOD); R.box(30, 27, 2, 8, 1, 3, WOOD);
  R.sprite(person({ coat: B.coral, hair: 'a', skin: 'a' }), 14, 26);
  R.actor({ sprite: pigeon(0), x: 28, y: 18, walk: [6, 3], dur: 8, name: 'A pigeon', lines: ['Coo. Follow the arms: first reading to Royal Assent.', 'Coo. Lost? Everyone is, the first time.'] });
  return R.finish();
}

// ── the station and your office ─────────────────────────────────────────

function station() {
  const R = makeRoom({ w: 56, d: 44, h: 30, floor: ['#d9d3c4', '#c4bcae'], pattern: 'check', wall: '#d08a72', dado: '#b56a55' });
  for (const x of [6, 22, 38]) window_(R, 'y', x, { z: 12, w: 8, h: 12, curtain: null, sky: '#d6e8f4' });
  // the departures board, and the station clock
  for (let u = 6; u < 34; u++) for (let v = 12; v < 26; v++) R.wallX(u, v, u === 6 || u === 33 || v === 12 || v === 25 ? WOOD_LO : (v - 14) % 4 === 0 && u > 8 && u < 30 ? ['#7ab8e0', '#e86a5c', '#6fc48a'][((v - 14) / 4) % 3] : '#2f2a33');
  for (let u = -3; u <= 3; u++) for (let v = -3; v <= 3; v++) if (u * u + v * v <= 9) R.wallX(40 + u, 20 + v, u * u + v * v > 5 ? B.gold : (u === 0 && v >= 0) || (v === 0 && u >= 0) ? B.ink : B.glass);
  // three tracks, three trains: one for each devolved parliament
  const trains = [[8, '#4f7fc4', 'Edinburgh'], [21, '#d0564f', 'Cardiff'], [34, '#4f9d6a', 'Belfast']];
  for (const [y, colour] of trains) {
    for (let x = 0; x < 56; x++) for (let k = 0; k < 6; k++) R.floor(x, y + k, x % 4 < 2 && k > 0 && k < 5 ? WOOD_LO : k === 1 || k === 4 ? '#5a5566' : '#b7ad9d');
    carriage(R, 6, y + 0.5, colour); carriage(R, 21, y + 0.5, colour, true);
    // a platform sign in the train's colour
    R.box(49, y + 7, 0, 1, 1, 8, B.black); R.box(47, y + 7, 8, 5, 1, 3, colour, (f) => { for (let u = 1; u < 4; u++) f.left(u, 1, B.paper); });
  }
  // benches, luggage and passengers on the platforms
  for (const [x, y] of [[10, 16], [30, 29]]) { R.box(x, y, 0, 8, 2, 2, WOOD); R.box(x, y, 2, 8, 1, 3, WOOD); }
  stack(R, 22, 16, 2, [B.lords, WOOD], { w: 4, d: 3, h: 2 }); stack(R, 42, 29, 3, [B.teal, B.mustard, WOOD], { w: 4, d: 3, h: 2 });
  R.sprite(person({ coat: '#9a6ea6', hair: 'e', skin: 'a', carry: 'folder' }), 38, 17); R.sprite(person({ coat: '#5aa7a0', hair: 'b', skin: 'c' }), 16, 30);
  R.actor({ sprite: person({ coat: '#26304f', hat: 'top', skin: 'b' }), x: 44, y: 42, walk: [-10, 0], dur: 20, name: 'The station master', lines: ['All aboard for Edinburgh, Cardiff and Belfast!', 'Scotland, Wales and Northern Ireland each run a lot of their own affairs. That’s devolution.', 'Mind the gap between Westminster and the devolved parliaments.'] });
  return R.finish();
}

function yourOffice() {
  const R = makeRoom({ w: 40, d: 40, wall: '#f3d9d2', dado: '#e0b8ae' });
  window_(R, 'x', 22, { curtain: B.coral });
  // a pinboard of the things you follow
  for (let u = 4; u < 20; u++) for (let v = 11; v < 23; v++) R.wallX(u, v, u === 4 || u === 19 || v === 11 || v === 22 ? WOOD_LO : (u > 5 && u < 10 && v > 16 && v < 21) ? B.paper : (u > 11 && u < 17 && v > 13 && v < 18) ? '#9fd6e8' : (u > 12 && u < 17 && v > 18) ? B.mustard : '#d9b98a');
  wallBooks(R, 'y', 26, 38, { z0: 9, rows: 3 });
  fireplace(R, 8);
  rug(R, 8, 10, 22, 16, B.coral, B.paper);
  armchair(R, 10, 12, B.teal);
  // your desk: a computer, a mug, and a bill you're drafting
  desk(R, 20, 28, 14, 6);
  R.box(24, 29, 6, 6, 1, 5, '#5a5566', (f) => { for (let u = 1; u < 5; u++) for (let v = 1; v < 4; v++) f.left(u, v, v === 3 ? '#9fd6e8' : B.paper); });
  R.box(21, 31, 6, 2, 2, 2, B.paper); R.box(30, 30.5, 6, 3, 2, 0.5, B.paper); R.box(32, 30, 6.5, 1, 1, 1, B.redbox);
  chair(R, 25, 35, B.coral);
  bookcase(R, 28, 12, 10, 14);
  lamp(R, 4, 34); plant(R, 34, 3, true); plant(R, 2, 26);
  // a cat asleep on the rug... no, wide awake
  R.actor({ sprite: cat(), x: 20, y: 20, walk: [6, 2], dur: 14, name: 'Your cat', lines: ['Mrow. Propose a bill. I’ll sit on it.', 'Purr. This is the comfiest office in Westminster.'] });
  return R.finish();
}

export const INTERIORS = {
  commons, lords, 'big-ben': bigBen, committees,
  downing, cabinet, treasury, palace, 'supreme-court': supremeCourt, opposition,
  pressure, library, quangos, planning, signpost, station, 'your-office': yourOffice,
};
