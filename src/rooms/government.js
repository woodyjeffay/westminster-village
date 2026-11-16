// Rooms for the government and those watching it: the Downing Street press
// briefing room, the Cabinet Room, the Opposition's mirror of it, and your office.

import { W, H, room, boards, panelling, sashWindow, chandelier, pendant, frame, bust, backOfHead, plant, wallClock, tag, books, pick } from './kit.js';
import { cat } from '../map/sprites.js';

const lerp = (a, b, t) => a + (b - a) * t;

export function downing(p, data = {}) {
  let s = room(p, { wall: 'blue', floor: 'roof', floorY: 560, skirting: 'iron' });
  // tall panelled backdrop
  s += panelling(p, 260, 940, 40, 538, { fill: 'blue', line: 'roof', step: 136 });
  for (const x of [110, 1090]) s += p.rect(x - 60, 40, 120, 498, { fill: 'roof', sw: 3 });
  for (const x of [60, 1040]) s += sashWindow(p, x, 120, 100, 200, { curtain: 'lords' });
  // stage lights and their beams
  for (const x of [380, 820]) {
    s += `<polygon points="${x - 20},40 ${x + 20},40 ${600 + (x - 600) * 0.15 + 110},560 ${600 + (x - 600) * 0.15 - 110},560" fill="url(#roomBeam)" stroke="none" opacity=".7"/>`;
    s += p.rect(x - 22, 8, 44, 34, { fill: 'iron', sw: 3 }) + p.ell(x, 42, 18, 6, { fill: 'lamp', sw: 2 });
  }
  s += p.line([[-20, 8], [W + 20, 8]], { sw: 5 });
  // the speaker, at the lectern
  s += bust(p, 600, 446, 2.5, { coat: 'iron', hair: 'grey' });
  s += `<g data-spot="lectern">`;
  s += p.poly([[530, 420], [670, 420], [650, 600], [550, 600]], { fill: 'woodDark', sw: 3.4 });
  s += p.rect(520, 404, 160, 22, { fill: 'wood', sw: 3 });
  s += p.circ(600, 490, 34, { fill: 'gold', sw: 3 }) + p.circ(600, 490, 22, { fill: 'woodDark', sw: 2 }) + p.text(600, 500, '10', { size: 26, fill: 'gold' });
  s += p.line([[586, 404], [570, 360]], { sw: 2.6 }) + p.ell(566, 352, 6, 9, { fill: 'iron', sw: 2 });
  s += p.line([[614, 404], [630, 360]], { sw: 2.6 }) + p.ell(634, 352, 6, 9, { fill: 'iron', sw: 2 });
  s += `</g>`;
  s += tag(p, 600, 140, data.statements?.[0]?.short || 'Statement', { size: 30, rot: -2 });
  // the cat has wandered in
  s += `<g transform="translate(740 600) scale(2.4)"><g class="breathe">${cat(p)}</g></g>`;
  s += plant(p, 300, 560, 1.1);
  // the press pack: a camera on legs, a boom mic, and the backs of heads
  s += p.line([[970, 760], [1010, 520], [1050, 760]], { sw: 4 }) + p.line([[1010, 520], [1010, 760]], { sw: 4 });
  s += p.rect(960, 460, 110, 66, { fill: 'iron', sw: 3 }) + p.circ(952, 492, 22, { fill: 'roof', sw: 3 }) + p.circ(952, 492, 11, { fill: 'lampglass', sw: 2 });
  s += p.circ(1058, 470, 6, { fill: 'coral', sw: 1.6 });
  s += p.line([[140, 760], [260, 330]], { sw: 5 }) + p.ell(268, 314, 30, 16, { fill: 'grey', sw: 3 });
  for (let i = 0; i < 7; i++) s += backOfHead(p, 120 + i * 160 + p.j(20), 720 + p.j(10), 1.9 + p.rnd() * 0.3);
  for (const x of [330, 860]) s += p.rect(x - 16, 640, 32, 22, { fill: 'paper', sw: 2.4, wob: 0.5 }) + p.line([[x, 640], [x + 8, 600]], { sw: 2 });
  return s;
}

/** a long table seen from one end, with chairs down both sides; returns { s, seat(i) } */
function longTable(p, { top = 'wood', cloth, sitters = 0, mirror = false }) {
  const far = [[520, 430], [680, 430]], near = [[300, 740], [900, 740]];
  const at = (side, u) => [lerp(side ? far[1][0] : far[0][0], side ? near[1][0] : near[0][0], u), lerp(430, 740, u)];
  let s = '';
  // chairs behind the table edge, far ones first
  const n = 6;
  for (let i = 0; i < n; i++) {
    const u = 0.08 + (i / n) * 0.86;
    for (const side of [0, 1]) {
      const [x, y] = at(side, u), k = lerp(0.45, 1.6, u);
      const dx = (side ? 1 : -1) * 34 * k;
      s += p.rect(x + dx - 18 * k, y - 74 * k, 36 * k, 76 * k, { fill: 'woodDark', sw: 2.6 });
      s += p.rect(x + dx - 14 * k, y - 66 * k, 28 * k, 46 * k, { fill: mirror ? 'blue' : 'leaf2', sw: 2 });
      if (sitters && p.rnd() < sitters) s += bust(p, x + dx * 0.9, y + 2 * k, k * 1.05);
    }
  }
  s += p.poly([far[0], far[1], near[1], near[0]], { fill: cloth || top, sw: 3.4 });
  s += p.poly([near[0], near[1], [900, 780], [300, 780]], { fill: 'woodDark', sw: 3 });
  // red boxes and papers, one per place
  for (let i = 0; i < n; i++) {
    const u = 0.1 + (i / n) * 0.86;
    for (const side of [0, 1]) {
      const [x, y] = at(side, u), k = lerp(0.45, 1.6, u), inward = side ? -1 : 1;
      if (p.rnd() < 0.7) s += p.rect(x + inward * 38 * k - 14 * k, y - 10 * k, 28 * k, 16 * k, { fill: mirror ? 'blue' : 'redbox', sw: 2.2 });
      else s += p.rect(x + inward * 34 * k - 12 * k, y - 6 * k, 24 * k, 14 * k, { fill: 'paper', sw: 1.8 });
    }
  }
  // blotters and a couple of water jugs down the middle
  for (const u of [0.25, 0.6]) {
    const y = lerp(430, 740, u), k = lerp(0.45, 1.6, u);
    s += p.poly([[600 - 8 * k, y], [600 + 8 * k, y], [600 + 10 * k, y - 28 * k], [600 - 10 * k, y - 28 * k]], { fill: 'ripple', sw: 2, op: 0.9 });
  }
  return s;
}

export function cabinet(p, data = {}) {
  let s = room(p, { wall: 'paper2', floor: 'lords2', floorY: 430 });
  // columns, a fireplace with a portrait above it, tall windows
  for (const x of [250, 950]) {
    s += p.rect(x - 26, 40, 52, 380, { fill: 'stone', sw: 3 }) + p.rect(x - 36, 26, 72, 22, { fill: 'stone2', sw: 3 }) + p.rect(x - 34, 400, 68, 30, { fill: 'stone2', sw: 3 });
    for (const dx of [-12, 0, 12]) s += p.line([[x + dx, 56], [x + dx, 398]], { sw: 1.6, op: 0.4 });
  }
  for (const x of [40, 1060]) s += sashWindow(p, x, 70, 100, 250, { curtain: 'commons' });
  s += p.rect(500, 300, 200, 130, { fill: 'stone', sw: 3 }) + p.rect(530, 340, 140, 90, { fill: 'iron', sw: 3 }) + p.rect(486, 290, 228, 18, { fill: 'stone2', sw: 3 });
  s += frame(p, 530, 110, 140, 160, { inner: bust(p, 70, 160, 2.2, { coat: 'iron', hair: 'grey' }) });
  s += chandelier(p, 380, 140, 90) + chandelier(p, 820, 140, 90);
  s += wallClock(p, 400, 300, 26);
  s += longTable(p, { top: 'wood', sitters: data.cabinet ? 0.92 : 0 });
  s += tag(p, 600, 380, data.cabinet ? `${data.cabinet.length} round the table` : 'Seats waiting for ministers', { size: 17, rot: -1.5 });
  return s;
}

export function opposition(p) {
  let s = room(p, { wall: 'paper2', floor: 'roof', floorY: 430 });
  // the big mirror on the far wall shows the government across the river
  s += p.ell(600, 220, 190, 170, { fill: 'gold', sw: 4 });
  s += p.ell(600, 220, 166, 146, { fill: 'pond', sw: 3 });
  s += `<g opacity=".55">${p.rect(470, 210, 260, 100, { fill: 'stone', sw: 2 })}${p.poly([[460, 210], [740, 210], [600, 120]], { fill: 'stone', sw: 2 })}`;
  for (let i = 0; i < 5; i++) s += p.win(500 + i * 44, 236, 18, 30);
  s += `</g>`;
  s += p.line([[500, 120], [560, 80]], { sw: 4, stroke: 'paper', op: 0.7 }) + p.line([[490, 160], [590, 90]], { sw: 4, stroke: 'paper', op: 0.7 });
  for (const x of [40, 1060]) s += sashWindow(p, x, 70, 100, 250, { curtain: 'blue' });
  // stalls for the other parties along the side walls
  [['coral', 230], ['mustard', 330], ['leaf', 870], ['plum', 970]].forEach(([c, x], i) => {
    s += p.line([[x - 40, 420], [x - 40, 300]], { sw: 3 }) + p.line([[x + 40, 420], [x + 40, 300]], { sw: 3 });
    s += p.rect(x - 46, 360, 92, 60, { fill: 'wood', sw: 3 });
    s += p.poly([[x - 52, 300], [x + 52, 300], [x + 44, 262 - i * 4], [x - 44, 262 - i * 4]], { fill: c, sw: 3 });
    for (let k = 0; k < 3; k++) s += p.rect(x - 34 + k * 24, 344, 18, 14, { fill: 'paper', sw: 1.6 });
  });
  s += longTable(p, { top: 'wood', mirror: true, sitters: 0.6 });
  s += tag(p, 600, 410, 'The Shadow Cabinet', { size: 20, rot: 1.5 });
  return s;
}

export function yourOffice(p) {
  let s = room(p, { wall: 'pink', floor: 'wood', floorY: 560 });
  for (let x = 20; x < W; x += 60) s += p.line([[x, 0], [x, 538]], { sw: 10, stroke: 'paper', op: 0.25, wob: 0.4 });
  s += boards(p, 560);
  s += sashWindow(p, 760, 90, 260, 240, { curtain: 'mustard' });
  s += plant(p, 1100, 560, 1.3);
  // the pinboard of things you follow
  s += `<g data-spot="following">${p.rect(140, 80, 360, 260, { fill: 'sand2', sw: 3.4 })}`;
  const cards = [['paper', 180, 110, -3], ['ripple', 320, 104, 2], ['pink', 200, 214, 3], ['mustard', 344, 220, -2]];
  for (const [c, x, y, r] of cards) {
    s += `<g transform="rotate(${r} ${x + 60} ${y + 45})">${p.rect(x, y, 120, 90, { fill: c, sw: 2.6 })}`;
    for (let i = 0; i < 3; i++) s += p.line([[x + 14, y + 30 + i * 18], [x + 106 - i * 16, y + 30 + i * 18]], { sw: 4, op: 0.18 });
    s += p.circ(x + 60, y + 8, 6, { fill: 'lords', sw: 2 }) + `</g>`;
  }
  s += p.text(320, 330, 'Things I’m following', { size: 18 }) + `</g>`;
  // a calendar for your streak
  s += p.rect(560, 120, 140, 160, { fill: 'paper', sw: 3 }) + p.rect(560, 120, 140, 34, { fill: 'coral', sw: 3 });
  for (let i = 0; i < 15; i++) {
    const x = 574 + (i % 5) * 24, y = 170 + Math.floor(i / 5) * 32;
    s += p.rect(x, y, 18, 22, { sw: 1.4, op: 0.5 });
    if (i < 9) s += p.line([[x + 3, y + 12], [x + 8, y + 18], [x + 16, y + 3]], { sw: 2.4, stroke: 'commons' });
  }
  s += wallClock(p, 620, 60, 26);
  // the desk
  s += p.rect(80, 520, 1040, 34, { fill: 'wood', sw: 3.4 }) + p.rect(110, 554, 30, 200, { fill: 'woodDark', sw: 3 }) + p.rect(1060, 554, 30, 200, { fill: 'woodDark', sw: 3 });
  s += p.rect(140, 554, 260, 120, { fill: 'wood', sw: 3 }) + p.rect(240, 600, 60, 10, { fill: 'gold', sw: 2 });
  // laptop, notebook, mug, lamp, little flag
  s += p.poly([[480, 520], [760, 520], [740, 500], [500, 500]], { fill: 'grey', sw: 3 });
  s += p.rect(500, 330, 240, 170, { fill: 'iron', sw: 3.4 }) + p.rect(514, 344, 212, 142, { fill: 'paper', sw: 2.4 });
  s += p.text(620, 378, 'My Westminster', { size: 20 });
  for (let i = 0; i < 3; i++) s += p.rect(530, 396 + i * 28, 180, 18, { fill: ['ripple', 'pink', 'mustard'][i], sw: 1.8 });
  s += p.poly([[820, 520], [940, 512], [944, 470], [826, 478]], { fill: 'commons', sw: 3 }) + p.line([[880, 476], [882, 516]], { sw: 2 });
  s += p.rect(960, 452, 50, 66, { fill: 'paper', sw: 3 }) + p.curve([[1010, 468], [1030, 480], [1010, 500]], { sw: 4 });
  s += `<g class="smoke">${p.curve([[976, 440], [968, 420], [980, 400]], { sw: 2.4, op: 0.5 })}${p.curve([[994, 440], [1002, 418], [992, 396]], { sw: 2.4, op: 0.5 })}</g>`;
  s += p.line([[300, 520], [300, 440], [360, 400]], { sw: 5 }) + p.poly([[340, 380], [400, 410], [384, 432], [330, 402]], { fill: 'commons', sw: 3 });
  s += `<circle class="glow" cx="370" cy="440" r="90" fill="url(#roomGlow)" stroke="none"/>`;
  s += p.line([[220, 520], [220, 440]], { sw: 2.6 }) + `<g class="flag">${p.poly([[220, 440], [262, 452], [220, 466]], { fill: 'coral', sw: 2.2 })}</g>`;
  s += books(p, 140, 230, 518, 40);
  return s;
}
