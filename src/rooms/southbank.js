// Rooms on the south bank: Think-tank Square, the Library, Quango Quarter,
// the Planning Office, and the signpost at the start of the guided walk.

import { W, H, room, boards, sashWindow, pendant, bust, backOfHead, books, plant, wallClock, tag, turning, pick } from './kit.js';
import { stall } from '../map/buildings/market.js';
import { person, pigeon } from '../map/sprites.js';

function sky(p, horizon = 420) {
  let s = `<rect x="-20" y="-20" width="${W + 40}" height="${horizon + 40}" style="fill:var(--c-sky)" stroke="none"/>`;
  for (const [x, y, k] of [[200, 90, 1.2], [760, 60, 0.9], [1080, 130, 1.1]]) {
    s += `<g class="cloud" style="animation-duration:${180 + x / 10}s"><g transform="translate(${x} ${y}) scale(${k})">${p.blob([[-60, 8], [-64, -10], [-40, -22], [-22, -18], [-6, -36], [22, -34], [34, -18], [58, -16], [66, 2], [50, 12], [0, 14]], { fill: 'cloud', sw: 3 })}</g></g>`;
  }
  return s;
}

const walker = (p, x, y, k, o) => `<g transform="translate(${x} ${y}) scale(${k})"><g class="breathe" style="animation-delay:-${(p.rnd() * 3).toFixed(1)}s">${person(p, o)}</g></g>`;

export function thinktanks(p) {
  let s = sky(p, 380);
  // the houses round the square
  const fronts = ['paper2', 'sand', 'pink', 'stone', 'ripple', 'sand'];
  for (let i = 0; i < 6; i++) {
    const x = -40 + i * 210, h = 200 + p.rnd() * 60, top = 380 - h;
    s += p.rect(x, top, 200, h + 10, { fill: fronts[i], sw: 3 });
    s += p.poly([[x - 6, top], [x + 206, top], [x + 180, top - 40], [x + 20, top - 40]], { fill: 'roof', sw: 3 });
    for (const wx of [x + 30, x + 120]) s += p.win(wx, top + 30, 44, 54) + p.win(wx, top + 110, 44, 54);
  }
  s += `<rect x="-20" y="370" width="${W + 40}" height="${H}" style="fill:var(--c-path)" stroke="none"/>`;
  s += `<rect x="-20" y="370" width="${W + 40}" height="${H}" fill="url(#roomGrain)" stroke="none"/>`;
  s += p.line([[-20, 372], [W + 20, 372]], { sw: 4 });
  for (let i = 0; i < 14; i++) s += p.line([[-40 + i * 100, 372], [-200 + i * 130, H + 10]], { sw: 1.6, op: 0.3 });
  // bunting from one side of the square to the other
  for (const [y0, sag] of [[120, 70], [170, 50]]) {
    s += p.curve([[-20, y0], [600, y0 + sag * 2], [W + 20, y0]], { sw: 2 });
    for (let i = 1; i < 24; i++) {
      const t = i / 24, x = -20 + t * (W + 40), y = y0 + 4 * sag * t * (1 - t);
      s += p.poly([[x - 12, y], [x + 12, y], [x, y + 24]], { fill: pick(p, ['coral', 'mustard', 'teal', 'blue', 'plum', 'paper']), sw: 1.8, wob: 0.3 });
    }
  }
  // three big stalls with pamphlets piled up
  const stalls = [['blue', 330], ['coral', 600], ['teal', 870]];
  stalls.forEach(([c, x], i) => {
    s += `<g transform="translate(${x} 560) scale(3.4)">${stall(p, 0, c, i)}</g>`;
    s += tag(p, x, 330, ['Big Ideas', 'Fresh Thinking', 'Policy Papers'][i], { size: 18, rot: [-3, 2, -1][i] });
  });
  // a person on a soapbox, and a browsing crowd
  s += p.rect(1020, 560, 90, 56, { fill: 'wood', sw: 3 }) + p.text(1065, 596, 'IDEAS', { size: 18 });
  s += walker(p, 1065, 560, 2.6, { coat: 'mustard', hair: 'brick' });
  s += p.poly([[1088, 470], [1130, 450], [1130, 490]], { fill: 'paper', sw: 2.4 });
  for (let i = 0; i < 6; i++) s += walker(p, 140 + i * 180 + p.j(30), 690 + p.j(20), 2.8 + p.rnd() * 0.4, { coat: pick(p, ['plum', 'teal', 'roof', 'coral', 'blue']), skin: pick(p, ['skin1', 'skin2', 'skin3']), hair: pick(p, ['woodDark', 'iron', 'grey', 'brick']), folder: p.rnd() < 0.5 ? 'paper' : undefined });
  s += `<g transform="translate(470 720) scale(2)"><g class="hop">${pigeon(p)}</g></g>`;
  return s;
}

export function library(p) {
  let s = room(p, { wall: 'paper2', floor: 'lords2', floorY: 560 });
  // a round window high up, and shelves floor to ceiling
  s += p.circ(600, 90, 64, { fill: 'stone2', sw: 3 }) + p.circ(600, 90, 50, { fill: 'sky', sw: 2.4 });
  s += p.line([[550, 90], [650, 90]], { sw: 2.4 }) + p.line([[600, 40], [600, 140]], { sw: 2.4 });
  for (const [x0, x1] of [[-20, 470], [730, W + 20]]) {
    s += p.rect(x0, 30, x1 - x0, 510, { fill: 'woodDark', sw: 3 });
    for (let y = 130; y <= 530; y += 100) {
      s += books(p, x0 + 16, x1 - 16, y, 82);
      s += p.rect(x0, y, x1 - x0, 12, { fill: 'wood', sw: 2.6 });
    }
  }
  s += p.rect(470, 160, 260, 380, { fill: 'wood', sw: 3 });
  for (let y = 250; y <= 530; y += 90) { s += books(p, 486, 714, y, 70); s += p.rect(470, y, 260, 10, { fill: 'woodDark', sw: 2.4 }); }
  // a rolling ladder
  s += p.line([[820, 40], [900, 560]], { sw: 6 }) + p.line([[880, 40], [960, 560]], { sw: 6 });
  for (let i = 1; i < 10; i++) { const t = i / 10; s += p.line([[820 + t * 80, 40 + t * 520], [880 + t * 80, 40 + t * 520]], { sw: 4 }); }
  s += pendant(p, 300, -20, 80) + pendant(p, 900, -20, 80);
  // the reading desk, with Hansard open on it
  s += p.rect(240, 600, 720, 30, { fill: 'wood', sw: 3.4 }) + p.rect(260, 630, 30, 150, { fill: 'woodDark', sw: 3 }) + p.rect(910, 630, 30, 150, { fill: 'woodDark', sw: 3 });
  s += `<g data-spot="hansard">`;
  s += p.poly([[400, 600], [600, 610], [600, 470], [410, 460]], { fill: 'paper', sw: 3 }) + p.poly([[800, 600], [600, 610], [600, 470], [790, 460]], { fill: 'paper', sw: 3 });
  s += p.text(505, 494, 'HANSARD', { size: 18 });
  for (let i = 0; i < 6; i++) {
    s += p.line([[432, 516 + i * 13], [580, 520 + i * 13]], { sw: 3, op: 0.2 });
    s += p.line([[620, 486 + i * 15], [772 - (i % 3) * 20, 482 + i * 15]], { sw: 3, op: 0.2 });
  }
  s += `</g>`;
  s += p.line([[880, 600], [880, 520], [840, 492]], { sw: 5 }) + p.poly([[800, 470], [880, 488], [866, 512], [800, 500]], { fill: 'commons', sw: 3 });
  s += `<circle class="glow" cx="840" cy="520" r="110" fill="url(#roomGlow)" stroke="none"/>`;
  s += tag(p, 320, 570, 'Search every word', { size: 18, rot: -3 });
  s += `<g transform="translate(740 600) scale(1.8)"><g class="hop">${pigeon(p)}</g></g>`;
  return s;
}

export function quangos(p, data = {}) {
  let s = room(p, { wall: 'mustard', floor: 'paper2', floorY: 560 });
  // a chequered floor
  for (let r = 0; r < 6; r++) for (let c = -2; c < 14; c++) {
    if ((r + c) % 2) continue;
    const y0 = 560 + r * 34 + r * r * 2, y1 = y0 + 34 + r * 4, sk = (c - 6) * 6;
    s += p.poly([[c * 100 + sk * r, y0], [c * 100 + 100 + sk * r, y0], [c * 100 + 100 + sk * (r + 1), y1], [c * 100 + sk * (r + 1), y1]], { fill: 'roof', sw: 0, op: 0.45 });
  }
  s += p.rect(-20, 30, W + 40, 16, { fill: 'woodDark', sw: 3 });
  // a corridor of doors, every one a different size
  const doors = [
    ['OBR', 262, 96, 380, 'plum'], ['NAO', 432, 160, 170, 'teal'], ['Ofgem', 590, 96, 300, 'blue'],
    ['Ofwat', 712, 84, 230, 'pond'], ['EC', 820, 56, 120, 'lords'], ['?', 930, 90, 260, 'coral'],
  ];
  const names = (data.quangos || []).map((q) => q.short);
  doors.forEach((d, i) => { if (names[i]) d[0] = names[i]; });
  for (const [name, x, w, h, c] of doors) {
    const top = 540 - h;
    s += p.rect(x - w / 2 - 12, top - 12, w + 24, h + 12, { fill: 'stone', sw: 3 });
    s += p.rect(x - w / 2, top, w, h, { fill: c, sw: 3 });
    s += p.rect(x - w / 2 + 10, top + 12, w - 20, h * 0.36, { sw: 2, op: 0.5 }) + p.rect(x - w / 2 + 10, top + h * 0.52, w - 20, h * 0.4, { sw: 2, op: 0.5 });
    s += p.circ(x + w / 2 - 16, top + h * 0.55, Math.max(4, w * 0.05), { fill: 'gold', sw: 2 });
    s += tag(p, x, top - 34, name, { size: 18 });
  }
  // the EC door is up on stilts, so it gets a ladder
  s += p.line([[796, 540], [804, 420]], { sw: 4 }) + p.line([[844, 540], [836, 420]], { sw: 4 });
  for (let y = 440; y < 540; y += 24) s += p.line([[800, y], [840, y]], { sw: 3 });
  // a long ruler: exactly one arm's length
  s += `<g transform="rotate(-4 600 640)">${p.rect(300, 620, 600, 40, { fill: 'mustard', sw: 3 })}`;
  for (let i = 0; i <= 30; i++) s += p.line([[310 + i * 19.4, 620], [310 + i * 19.4, i % 5 ? 632 : 642]], { sw: 2 });
  s += p.text(600, 654, 'one arm’s length', { size: 18 }) + `</g>`;
  s += walker(p, 290, 720, 2.6, { coat: 'roof', box: true });
  s += walker(p, 930, 730, 2.5, { coat: 'teal', folder: 'paper', hair: 'grey' });
  s += tag(p, 600, 90, 'Quango of the day', { size: 22, rot: -1.5, fill: 'lamp' });
  return s;
}

export function planning(p) {
  let s = room(p, { wall: 'stone', floor: 'roof', floorY: 560 });
  s += boards(p, 560, 600, 14, 'iron');
  // a big map with routes pinned out in string
  s += `<g data-spot="projects">${p.rect(330, 50, 540, 330, { fill: 'paper2', sw: 3.4 })}`;
  s += p.blob([[420, 100], [520, 80], [600, 120], [700, 90], [800, 140], [820, 260], [760, 340], [620, 330], [500, 350], [380, 300], [370, 180]], { fill: 'lawn', sw: 2.4 });
  s += p.blob([[640, 200], [690, 190], [700, 230], [650, 240]], { fill: 'pond', sw: 2 });
  const pins = [[430, 150], [560, 230], [720, 140], [780, 300], [480, 310], [650, 290]];
  s += p.line([pins[0], pins[1], pins[3]], { sw: 2.4, stroke: 'lords' }) + p.line([pins[2], pins[5], pins[4]], { sw: 2.4, stroke: 'blue', wob: 2 });
  for (const [x, y] of pins) s += p.circ(x, y, 9, { fill: pick(p, ['lords', 'mustard', 'blue', 'teal']), sw: 2.2 });
  s += `</g>`;
  s += wallClock(p, 200, 120, 34);
  // a calendar with a great many crossed-off days
  s += p.rect(960, 70, 160, 200, { fill: 'paper', sw: 3 }) + p.rect(960, 70, 160, 34, { fill: 'lords', sw: 3 });
  for (let i = 0; i < 20; i++) {
    const x = 974 + (i % 5) * 28, y = 116 + Math.floor(i / 5) * 36;
    s += p.line([[x, y], [x + 20, y + 24]], { sw: 2.4 }) + p.line([[x + 20, y], [x, y + 24]], { sw: 2.4 });
  }
  // models on a shelf: a wind turbine (turning), a pylon, a reservoir and a train
  s += p.rect(40, 420, 300, 16, { fill: 'wood', sw: 3 });
  s += p.line([[100, 420], [100, 300]], { sw: 5 });
  let blades = '';
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 - Math.PI / 2; blades += p.poly([[100, 300], [100 + Math.cos(a - 0.12) * 70, 300 + Math.sin(a - 0.12) * 70], [100 + Math.cos(a) * 76, 300 + Math.sin(a) * 76]], { fill: 'paper', sw: 2.4 }); }
  s += turning(blades + p.circ(100, 300, 7, { fill: 'grey', sw: 2 }), 100, 300, 6);
  s += p.line([[200, 420], [225, 320], [250, 420]], { sw: 3 }) + p.line([[210, 380], [240, 380]], { sw: 2.4 }) + p.line([[195, 336], [255, 336]], { sw: 3 }) + p.line([[215, 360], [235, 360]], { sw: 2 });
  s += p.ell(300, 408, 32, 12, { fill: 'pond', sw: 2.4 });
  s += p.rect(900, 520, 250, 16, { fill: 'wood', sw: 3 }) + p.rect(930, 480, 80, 40, { fill: 'teal', sw: 3 }) + p.rect(1010, 488, 70, 32, { fill: 'teal', sw: 3 }) + p.circ(950, 524, 8, { fill: 'iron', sw: 2 }) + p.circ(1050, 524, 8, { fill: 'iron', sw: 2 });
  // the desk and the in-tray that never ends
  s += p.rect(240, 580, 720, 30, { fill: 'wood', sw: 3.4 }) + p.rect(260, 610, 30, 170, { fill: 'woodDark', sw: 3 }) + p.rect(910, 610, 30, 170, { fill: 'woodDark', sw: 3 });
  let pile = '';
  for (let i = 0; i < 22; i++) pile += p.rect(370 + p.j(8), 560 - i * 18, 150, 16, { fill: i % 4 ? 'paper' : 'paper2', sw: 2, wob: 0.5 });
  s += `<g class="sway" style="animation-duration:6s;transform-origin:50% 100%">${pile}</g>`;
  s += tag(p, 445, 150, 'IN', { size: 22, rot: -6 });
  s += bust(p, 700, 580, 1.6, { coat: 'roof', hair: 'grey', paper: true });
  s += p.rect(800, 540, 40, 40, { fill: 'woodDark', sw: 3 }) + p.rect(790, 572, 60, 10, { fill: 'lords', sw: 2.4 });
  s += tag(p, 860, 640, 'Waiting for a yes', { size: 18, rot: 2 });
  return s;
}

export function signpost(p) {
  let s = sky(p, 380);
  // rolling hills and a dotted path winding off into the distance
  s += p.blob([[-100, 400], [200, 330], [500, 380], [800, 320], [1100, 360], [1400, 400], [1400, 800], [-100, 800]], { fill: 'lawn', sw: 3 });
  s += p.blob([[-100, 520], [300, 470], [700, 520], [1000, 460], [1400, 520], [1400, 800], [-100, 800]], { fill: 'leaf3', sw: 3 });
  const path = [[840, 780], [760, 680], [880, 600], [800, 520], [900, 450], [840, 400], [900, 360]];
  s += p.curve(path, { sw: 70, stroke: 'ink' }) + p.curve(path, { sw: 62, stroke: 'path' }) + p.curve(path, { sw: 4, stroke: 'ink', extra: 'stroke-dasharray="4 18"' });
  // milestones along the way
  for (const [x, y, k] of [[690, 640, 1.2], [960, 540, 0.9], [740, 470, 0.7], [960, 400, 0.55]]) {
    s += `<g transform="translate(${x} ${y}) scale(${k})">${p.blob([[-20, 0], [-20, -40], [0, -54], [20, -40], [20, 0]], { fill: 'stone', sw: 3 })}${p.dot(0, -28, 4)}</g>`;
  }
  // the signpost itself, an arm for each stage of a bill
  s += p.rect(476, 210, 24, 560, { fill: 'wood', sw: 3.4 }) + p.poly([[470, 210], [506, 210], [488, 188]], { fill: 'woodDark', sw: 3 });
  const arms = ['First reading', 'Second reading', 'Committee', 'Report', 'Third reading', 'Other House', 'Royal Assent'];
  arms.forEach((t, i) => {
    const right = i % 2 === 0, y = 240 + i * 62, w = t.length * 12 + 50, r = right ? -4 + i : 4 - i;
    const pts = right ? [[488, y], [488 + w, y], [488 + w + 24, y + 22], [488 + w, y + 44], [488, y + 44]] : [[488, y], [488 - w, y], [488 - w - 24, y + 22], [488 - w, y + 44], [488, y + 44]];
    s += `<g transform="rotate(${r} 488 ${y + 22})">${p.poly(pts, { fill: i === arms.length - 1 ? 'gold' : 'paper', sw: 3 })}${p.text(right ? 488 + w / 2 + 6 : 488 - w / 2 - 6, y + 30, t, { size: 21 })}</g>`;
  });
  s += `<g transform="translate(488 188) scale(2.4)"><g class="hop">${pigeon(p)}</g></g>`;
  s += walker(p, 800, 740, 2.8, { coat: 'coral', hair: 'woodDark', hat: 'bobble' });
  s += walker(p, 870, 620, 2.1, { coat: 'blue', hair: 'grey' });
  s += plant(p, 1120, 760, 0.9);
  return s;
}
