// Street furniture, boats and villagers, as small hand-placed pixel grids.
// Each returns { pix, anchor } with the anchor where it touches the ground.

import { Pix } from './kit.js';
import { B } from './buildings.js';

export { tree, pigeon } from './sprites.js';

const SKIN = { a: '#f6d2b0', b: '#d9a27a', c: '#9a6646' };
const HAIR = { a: '#5a3a2a', b: '#2f2a33', c: '#b8b4c4', d: '#c0703c', e: '#e8d07a' };

export function lamp() {
  // a tall, slim lamp post
  const pix = new Pix().stamp([
    '.k.',
    'kgk',
    'kgk',
    '.k.',
    '.k.', '.k.', '.k.', '.k.', '.k.', '.k.', '.k.', '.k.', '.k.', '.k.', '.k.', '.k.', '.k.',
    'kkk',
  ], { k: B.black, g: '#fff6d0' });
  return { pix: pix.shadow(1, 18, 2, 1), anchor: [1, 17], glow: [1, 2] };
}

export function bush() {
  const pix = new Pix().stamp([
    '...LLL...',
    '.LLlllLL.',
    'LLllhlLLM',
    'LLlllLLMM',
    '.MLLLLMM.',
  ], { h: B.leafHi, l: B.leaf, L: B.leafMid, M: B.leafLo });
  pix.outline().shadow(4, 5, 5, 1);
  return { pix, anchor: [4, 5] };
}

export function flowers(colour = B.coral) {
  const pix = new Pix().stamp(['.f.g.', 'gfg.f', '.g.fg'], { f: colour, g: B.leafMid });
  return { pix, anchor: [2, 2] };
}

export function bench() {
  const pix = new Pix().stamp([
    'wwwwwwww',
    'WWWWWWWW',
    '........',
    'wwwwwwww',
    'k......k',
    'k......k',
  ], { w: B.wood, W: B.woodLo, k: B.black });
  pix.outline().shadow(4, 6, 5, 1);
  return { pix, anchor: [4, 6] };
}

// ── boats, all facing right ─────────────────────────────────────────────

const BOATS = {
  // a sailing boat carrying a new bill, with a pennant in the House's colour
  bill: ['......f......', '......fff....', '......m......', '.....smS.....', '....ssmSS....', '...sssmSSS...', '..ssssmSSSS..', '......m......', 'hhhhhhhhhhhhh', '.hHHHHHHHHHh.', '..hhhhhhhhh..'],
  // a busy little tug pulling statutory instruments
  si: ['..c..........', '.ccc.........', '..t..........', '..t..wwww....', '..t..wPPw....', 'yyyyyyyyyyyy.', '.yYYYYYYYYy..', '..yyyyyyyy...'],
  // a rowing boat with a rolled-up petition
  petition: ['.....pp......', '....pppp.....', '.r..pppp...r.', '..r.......r..', 'oooooooooooo.', '.oOOOOOOOOo..', '..oooooooo...'],
  // a big steamer, for petitions with lots of signatures
  big: ['.....c.c.......', '....rr.rr......', '....rr.rr......', '..wwwwwwwwww...', '..wPwPwPwPww...', 'RRRRRRRRRRRRRRR', '.RgggggggggggR.', '..RRRRRRRRRRR..'],
};

export function boat(kind = 'bill', flag = B.commons) {
  const pix = new Pix().stamp(BOATS[kind], {
    f: flag, m: B.woodLo, s: B.paper, S: '#e8e1cf', h: B.wood, H: B.woodLo,
    c: '#f4f4f4', t: B.black, w: B.paper, P: B.window, y: B.mustard, Y: B.goldLo,
    p: B.paper, r: B.woodLo, o: B.coral, O: '#c4654e', R: B.lords, g: B.gold,
  });
  pix.outline();
  const b = pix.bounds();
  return { pix, anchor: [Math.round((b.x0 + b.x1) / 2), b.y1 - 1] };
}

// ── villagers ───────────────────────────────────────────────────────────

/**
 * A little person, three-quarters on. o: { coat, skin, hair, hat, carry }
 * carry: 'box' (a red box), 'folder', 'bow' (a doorkeeper's bow tie)
 */
export function person(o = {}) {
  // skin and hair are a key (a, b…) or, for members' characters, a colour
  const hex = (c) => (typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c) ? c : null);
  const coat = o.coat || B.sky, skin = SKIN[o.skin] || hex(o.skin) || SKIN.a, hair = HAIR[o.hair] || hex(o.hair) || HAIR.a;
  const rows = [
    '..hhh..',
    '.hhhhh.',
    '.hssss.',
    '.sesess',
    '.sssss.',
    '..sss..',
    '.cccccc',
    'cccccccc',
    'scccccs.',
    '.ccccc.',
    '.ll.ll.',
    '.ll.ll.',
    '.kk.kk.',
  ];
  // mid-stride (for walking): legs apart, feet out
  if (o.step) rows.splice(-3, 3, '.ll.ll.', 'll...ll', 'kk...kk');
  if (o.hat === 'top') rows.unshift('.kkkkk.', '..kkk..');
  // a bearskin: a tall, furry black hat
  if (o.hat === 'bearskin') { rows.unshift('.kkkkk.', '.kkkkk.', '.kkkkk.', '.kkkkk.'); rows[4] = '.kkkkk.'; rows[5] = '.kkkkk.'; }
  // a custodian helmet: a tall dark dome with a silver badge
  if (o.hat === 'helmet') { rows.unshift('...H...', '..HHH..', '.HHHHH.'); rows[3] = 'HHHHHHH'; rows[4] = '.hhhhh.'; }
  const pix = new Pix().stamp(rows, { h: hair, s: skin, e: B.black, c: coat, l: '#3d3a4a', k: B.black, H: '#26304f' });
  const dy = o.hat === 'top' ? 2 : o.hat === 'helmet' ? 3 : o.hat === 'bearskin' ? 4 : 0;
  if (o.hat === 'helmet') pix.set(3, 1, '#dfe3ea'); // the badge
  if (o.carry === 'box') for (let x = 7; x < 10; x++) for (let y = 7 + dy; y < 10 + dy; y++) pix.set(x, y, y === 7 + dy ? '#ff6b5e' : B.redbox);
  if (o.carry === 'folder') for (let x = -2; x < 0; x++) for (let y = 7 + dy; y < 11 + dy; y++) pix.set(x, y, o.folder || B.paper);
  if (o.carry === 'bow') { pix.set(3, 6 + dy, B.paper); pix.set(4, 6 + dy, B.paper); }
  pix.outline().shadow(3, 13 + dy, 4, 1);
  return { pix, anchor: [3, 13 + dy] };
}

export function cat() {
  const pix = new Pix().stamp([
    '.......o.o',
    '.......ooo',
    't......wew',
    't.....wwww',
    '.twwwwwwp.',
    '..wwowwww.',
    '..wwwwwww.',
    '..w.w.w.w.',
  ], { o: B.coral, w: B.paper, e: B.black, t: B.coral, p: '#f0a0a8' });
  pix.outline().shadow(5, 8, 5, 1);
  return { pix, anchor: [5, 8] };
}

export function duck() {
  const pix = new Pix().stamp([
    '....gg.',
    '....gey',
    '.wwwgg.',
    'wwwwww.',
    '.wwww..',
  ], { g: '#3f8a5a', e: B.black, y: B.orange, w: B.paper });
  pix.outline();
  return { pix, anchor: [3, 5] };
}

/** what to draw for each kind of villager in src/config/characters.js */
export function villager(c) {
  switch (c.kind) {
    case 'pigeon': return null; // drawn with its own two frames
    case 'cat': return cat();
    case 'duck': return duck();
    case 'doorkeeper': return person({ coat: B.black, hair: 'c', carry: 'bow', skin: 'b' });
    case 'guard': return person({ coat: '#d23c3c', hat: 'bearskin', skin: c.skin || 'a' });
    case 'judge': return person({ coat: '#2f2a33', hair: 'c', skin: c.skin || 'b', carry: 'bow' });
    case 'police': return person({ coat: '#26304f', hat: 'helmet', skin: c.skin || 'a', hair: 'b' });
    case 'servant': return person({ coat: c.coat, skin: c.skin, hair: c.hair, carry: 'box' });
    case 'witness': return person({ coat: c.coat, skin: c.skin, hair: c.hair, carry: 'folder', folder: c.folder });
    default: return person(c);
  }
}
