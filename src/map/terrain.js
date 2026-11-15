// Sky, ground, paths, the Thames and Westminster Bridge.

import { pen, at } from './helpers.js';
import { boat } from './buildings/river.js';

const NS = (inner, extra = '') => `<g stroke="none" ${extra}>${inner}</g>`;

// ── paths: centre lines, drawn as fat strokes so junctions merge neatly ──
const ring = [];
for (let i = 0; i < 14; i++) {
  const a = (i / 14) * Math.PI * 2;
  ring.push([925 + Math.cos(a) * 186, 782 + Math.sin(a) * 82]);
}
export const ROADS = [
  { id: 'embankment', w: 54, pts: [[-1500, 1104], [-460, 1104], [0, 1108], [300, 1101], [700, 1109], [1100, 1102], [1500, 1108], [1900, 1101], [2460, 1106], [3500, 1104]] },
  { id: 'whitehall', w: 78, pts: [[925, 702], [918, 600], [934, 470], [924, 340], [946, 226]] },
  { id: 'square', w: 50, pts: ring, closed: true },
  { id: 'bridge-street', w: 50, pts: [[1108, 790], [1280, 802], [1400, 824], [1450, 930], [1460, 1104]] },
  { id: 'west-road', w: 46, pts: [[742, 790], [650, 828], [420, 838], [180, 828], [-200, 842], [-1500, 838]] },
  { id: 'downing-street', w: 40, pts: [[925, 512], [760, 508], [692, 510], [664, 492], [660, 448]] },
  { id: 'quango-path', w: 34, pts: [[416, 838], [424, 730], [398, 672], [250, 668], [120, 660], [96, 570], [140, 500], [214, 484]] },
  { id: 'garden-path', w: 34, pts: [[445, 845], [440, 960], [448, 1100]] },
  { id: 'office-path', w: 34, pts: [[1405, 824], [1500, 772], [1590, 704], [1650, 656]] },
];

function roads(p) {
  const d = (r) => p.smoothD(r.pts, !!r.closed, 0);
  let s = '';
  for (const r of ROADS) s += `<path d="${d(r)}" stroke-width="${r.w + 7}" fill="none"/>`;
  for (const r of ROADS) s += `<path d="${d(r)}" stroke-width="${r.w}" style="stroke:var(--c-path)" fill="none"/>`;
  for (const r of ROADS) s += `<path d="${d(r)}" stroke-width="${r.w}" stroke="url(#grain)" fill="none"/>`;
  return `<g id="paths">${s}</g>`;
}

function sky(p) {
  let s = `<rect x="-3000" y="-3000" width="8000" height="3260" style="fill:var(--c-sky)" stroke="none"/>`;
  // stars
  let stars = '';
  for (let i = 0; i < 90; i++) {
    const x = -400 + p.rnd() * 2800, y = 8 + p.rnd() * 180, r = 1.2 + p.rnd() * 1.8;
    stars += `<circle class="star" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(1)}" style="animation-delay:-${(p.rnd() * 4).toFixed(1)}s"/>`;
  }
  s += NS(stars, 'id="stars" style="fill:var(--c-lamp)"');
  // sun and moon share a spot
  let sun = p.circ(0, 0, 30, { fill: 'mustard' });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 6.283;
    sun += p.line([[Math.cos(a) * 40, Math.sin(a) * 40], [Math.cos(a) * 52, Math.sin(a) * 52]], { sw: 3.2, wob: 0.5 });
  }
  s += at(1480, 92, sun, 0, 'id="sun"');
  const moon = `<path d="M10 -30A31 31 0 1 0 28 14A24 24 0 1 1 10 -30Z" style="fill:var(--c-lamp)"/>` +
    `<circle class="glow" cx="0" cy="0" r="90" fill="url(#lampGlow)" stroke="none" opacity=".5"/>`;
  s += at(1480, 92, moon, -12, 'id="moon"');
  // clouds
  let clouds = '';
  [[-200, 70, 1], [420, 118, 0.8], [1050, 60, 1.1], [1820, 120, 0.9], [2300, 80, 1]].forEach(([x, y, k], i) => {
    clouds += `<g class="cloud" style="animation-duration:${160 + i * 37}s;animation-delay:-${i * 31}s">` +
      `<g transform="translate(${x} ${y}) scale(${k})">` + p.blob([[-60, 8], [-64, -10], [-40, -22], [-22, -18], [-6, -36], [22, -34], [34, -18], [58, -16], [66, 2], [50, 12], [0, 14]], { fill: 'cloud', sw: 3 }) + `</g></g>`;
  });
  s += `<g id="clouds">${clouds}</g>`;
  return s;
}

function skyline(p) {
  let s = '';
  const o = { fill: 'skyline', stroke: 'roof', sw: 2.2 };
  // a big wheel, far away
  let wheel = p.circ(0, 0, 54, { stroke: 'roof', sw: 2.6 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.283, x = Math.cos(a) * 54, y = Math.sin(a) * 54;
    wheel += `<line x1="0" y1="0" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke-width="1.4" style="stroke:var(--c-roof)"/>`;
    wheel += p.circ(x, y, 4.5, { ...o, sw: 1.6, wob: 0.3 });
  }
  wheel += p.line([[0, 0], [-22, 70]], { stroke: 'roof', sw: 2.6 }) + p.line([[0, 0], [22, 70]], { stroke: 'roof', sw: 2.6 });
  s += at(1770, 150, wheel);
  let x = -470;
  while (x < 2470) {
    const w = 34 + p.rnd() * 50, h = 20 + p.rnd() * 48, k = p.rnd();
    const top = 214 - h;
    if (k < 0.14) s += p.poly([[x + w * 0.3, top], [x + w * 0.5, top - 34], [x + w * 0.7, top]], o);
    else if (k < 0.26) s += p.blob([[x + w * 0.2, top + 2], [x + w * 0.24, top - 16], [x + w * 0.5, top - 26], [x + w * 0.76, top - 16], [x + w * 0.8, top + 2]], o);
    else if (k < 0.4) s += p.rect(x + w * 0.6, top - 14, 8, 16, o);
    s += p.rect(x, top, w, h + 30, o);
    if (h > 34) for (let wx = x + 8; wx < x + w - 8; wx += 12) s += `<rect x="${wx.toFixed(0)}" y="${(top + 9).toFixed(0)}" width="5" height="7" style="fill:var(--c-win)" class="win" stroke="none" opacity=".6"/>`;
    x += w - 2;
  }
  return `<g id="skyline">${s}</g>`;
}

function ground(p) {
  const top = [];
  for (let x = -3000; x <= 5000; x += 160) top.push([x, 214 + p.j(4)]);
  let s = p.poly([...top, [5000, 1700], [-3000, 1700]], { fill: 'ground' });
  // softer patches
  let patches = '';
  for (let i = 0; i < 26; i++) {
    const x = -380 + p.rnd() * 2760, y = 290 + p.rnd() * 740;
    patches += p.ell(x, y, 50 + p.rnd() * 90, 16 + p.rnd() * 26, { fill: 'ground2', wob: 6 });
  }
  s += NS(patches);
  s += `<rect x="-600" y="222" width="3200" height="900" fill="url(#grain)" stroke="none"/>`;
  // lawns
  const lawns = [[925, 782, 146, 54], [262, 985, 160, 92], [1645, 424, 240, 118], [1730, 884, 180, 52], [1300, 420, 120, 150], [640, 905, 120, 36], [-170, 520, 150, 190], [2170, 640, 150, 230]];
  for (const [x, y, rx, ry] of lawns) s += p.ell(x, y, rx, ry, { fill: 'lawn', wob: 5 });
  let tufts = '';
  for (const [x, y, rx, ry] of lawns) {
    for (let i = 0; i < (rx * ry) / 1400; i++) {
      const a = p.rnd() * 6.283, r = Math.sqrt(p.rnd()) * 0.8;
      const tx = x + Math.cos(a) * rx * r, ty = y + Math.sin(a) * ry * r;
      tufts += p.line([[tx - 4, ty - 5], [tx, ty], [tx + 4, ty - 6]], { sw: 1.8, stroke: 'lawn2', wob: 0.6 });
    }
  }
  s += tufts;
  // duck pond
  s += p.ell(1668, 432, 100, 40, { fill: 'pond', wob: 4 });
  s += p.curve([[1620, 428], [1632, 424], [1644, 428]], { sw: 2, stroke: 'paper', cls: 'ripple' }) + p.curve([[1690, 446], [1702, 442], [1714, 446]], { sw: 2, stroke: 'paper', cls: 'ripple' });
  return s;
}

const BOATS = [
  { kind: 'bill', colour: 'commons', y: 1218, dur: 170, at: 0.12 },
  { kind: 'si', y: 1262, dur: 130, at: 0.55 },
  { kind: 'bill', colour: 'lords', y: 1296, dur: 190, at: 0.36 },
  { kind: 'petition', y: 1322, dur: 150, at: 0.82 },
  { kind: 'big', y: 1352, dur: 230, at: 0.62 },
  { kind: 'petition', y: 1380, dur: 160, at: 0.2 },
  { kind: 'si', y: 1240, dur: 140, at: 0.93 },
];

function river(p) {
  let s = '';
  // embankment wall
  const wallTop = [], bank = [];
  for (let x = -3000; x <= 5000; x += 170) { wallTop.push([x, 1133 + p.j(1.5)]); bank.push([x, 1148 + p.j(2)]); }
  s += p.poly([...wallTop, [5000, 1160], [-3000, 1160]], { fill: 'stone2' });
  for (let x = -440; x < 2440; x += 46) s += p.line([[x + p.j(6), 1136], [x + p.j(6), 1146]], { sw: 1.6, op: 0.4, wob: 0.3 });
  s += p.poly([...bank, [5000, 1800], [-3000, 1800]], { fill: 'thames' });
  // darker bands and ripples
  let bands = '';
  for (let i = 0; i < 9; i++) {
    const x = -400 + p.rnd() * 2500, y = 1180 + p.rnd() * 210, w = 120 + p.rnd() * 260;
    bands += p.curve([[x, y], [x + w * 0.3, y + 4], [x + w * 0.7, y - 3], [x + w, y + 2]], { sw: 9 + p.rnd() * 8, stroke: 'thames2' });
  }
  s += `<g opacity=".55">${bands}</g>`;
  let rip = '';
  for (let i = 0; i < 70; i++) {
    const x = -420 + p.rnd() * 2840, y = 1166 + p.rnd() * 226, w = 10 + p.rnd() * 16;
    rip += `<path class="ripple" d="M${x.toFixed(0)} ${y.toFixed(0)}q${(w / 2).toFixed(0)} -5 ${w.toFixed(0)} 0${p.rnd() > 0.5 ? `q${(w / 2).toFixed(0)} -5 ${w.toFixed(0)} 0` : ''}" style="stroke:var(--c-ripple);animation-delay:-${(p.rnd() * 5).toFixed(1)}s" stroke-width="2.4" fill="none"/>`;
  }
  s += rip;
  // boats, drifting downriver (left to right)
  let boats = '';
  BOATS.forEach((b, i) => {
    const bp = pen('boat' + i, 0.9);
    const scale = b.kind === 'big' ? 1.15 : 1;
    boats += `<g class="boat-lane" style="animation-duration:${b.dur}s;animation-delay:-${(b.dur * b.at).toFixed(0)}s;--x0:${(-560 + 3120 * b.at).toFixed(0)}px">` +
      `<g transform="translate(0 ${b.y}) scale(${scale})"><g class="bob" style="animation-delay:-${i * 0.7}s">` +
      `<g class="boat" data-loc="thames" data-boat="${b.kind}">${boat(bp, b.kind, b.colour)}</g></g></g></g>`;
  });
  s += `<g id="boats">${boats}</g>`;
  return s;
}

function bridge(p) {
  const L = (y) => 1414 + (y - 1120) * 0.13, R = (y) => 1502 + (y - 1120) * 0.21;
  let s = '';
  // piers poking out either side
  for (const y of [1208, 1300, 1392]) {
    s += p.blob([[L(y) - 26, y], [L(y) - 18, y - 20], [L(y) + 6, y - 22], [L(y) + 6, y + 22], [L(y) - 18, y + 20]], { fill: 'sand2' });
    s += p.blob([[R(y) + 26, y], [R(y) + 18, y - 20], [R(y) - 6, y - 22], [R(y) - 6, y + 22], [R(y) + 18, y + 20]], { fill: 'sand2' });
  }
  const deck = `M${L(1112)} 1112L${R(1112)} 1112L${R(1700)} 1700L${L(1700)} 1700Z`;
  s += `<path d="${deck}" style="fill:var(--c-path)" stroke="none"/><path d="${deck}" fill="url(#grain)" stroke="none"/>`;
  for (let y = 1150; y < 1420; y += 44) {
    const x = (L(y) + R(y)) / 2;
    s += p.line([[x, y], [x + 3, y + 20]], { sw: 3, stroke: 'paper', op: 0.8, wob: 0.4 });
  }
  // green parapets
  s += p.poly([[L(1124) - 5, 1124], [L(1124) + 8, 1124], [L(1700) + 8, 1700], [L(1700) - 7, 1700]], { fill: 'commons' });
  s += p.poly([[R(1124) - 8, 1124], [R(1124) + 5, 1124], [R(1700) + 7, 1700], [R(1700) - 8, 1700]], { fill: 'commons' });
  for (let y = 1150; y < 1420; y += 30) {
    s += p.dot(L(y) + 1.5, y, 2, 'gold') + p.dot(R(y) - 1.5, y, 2, 'gold');
  }
  return `<g id="bridge">${s}</g>`;
}

function fog() {
  let s = '';
  [[200, 700, 420, 60], [1100, 560, 520, 70], [1700, 900, 460, 64], [700, 1020, 560, 70], [1300, 1240, 620, 60], [300, 380, 380, 50]].forEach(([x, y, rx, ry], i) => {
    s += `<ellipse class="fog" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" style="animation-duration:${50 + i * 13}s;animation-delay:-${i * 9}s"/>`;
  });
  return `<g id="fog" stroke="none" filter="url(#fogBlur)" aria-hidden="true">${s}</g>`;
}

export function terrain() {
  const p = pen('terrain', 2);
  return {
    back: sky(p) + skyline(pen('skyline', 1.2)) + ground(pen('ground', 2)) + roads(p) + river(pen('river', 2)) + bridge(pen('bridge', 1.4)),
    fog: fog(),
  };
}
