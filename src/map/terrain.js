// Sky, ground, paths, the Thames and Westminster Bridge.

import { pen, at } from './helpers.js';
import { boat } from './buildings/river.js';
import { CENTRE, RIVER_D, SAIL_D, BRIDGE, NORTH_WALK, bank } from './geometry.js';

const NS = (inner, extra = '') => `<g stroke="none" ${extra}>${inner}</g>`;

// ── paths: centre lines, drawn as fat strokes so junctions merge neatly ──
export const ROADS = [
  { id: 'north-walk', w: 42, pts: NORTH_WALK },
  { id: 'south-walk', w: 46, pts: [[-1500, 1100], [-600, 1104], [200, 1108], [700, 1100], [1150, 1106], [1330, 1092], [1420, 1012], [1500, 954], [1700, 934], [1950, 938], [2500, 944], [3500, 940]] },
  { id: 'bridge-approach', w: 44, pts: [[1420, 1012], [1456, 900], BRIDGE.foot] },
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
  let s = p.poly([...top, [5000, 2200], [-3000, 2200]], { fill: 'ground' });
  // softer patches
  let patches = '';
  for (let i = 0; i < 14; i++) {
    const x = -380 + p.rnd() * 2760, y = 290 + p.rnd() * 1040;
    patches += p.ell(x, y, 50 + p.rnd() * 90, 16 + p.rnd() * 26, { fill: 'ground2', wob: 6 });
  }
  s += NS(patches);
  s += `<rect x="-600" y="222" width="3200" height="1400" fill="url(#grain)" stroke="none"/>`;
  // lawns
  const lawns = [[860, 302, 330, 62], [300, 440, 130, 150], [640, 1272, 620, 72], [1730, 1170, 300, 150], [1600, 340, 230, 64], [-190, 640, 150, 260], [2200, 1100, 160, 200]];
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
  s += p.ell(1740, 1160, 112, 44, { fill: 'pond', wob: 4 });
  s += p.curve([[1690, 1156], [1702, 1152], [1714, 1156]], { sw: 2, stroke: 'paper', cls: 'ripple' }) + p.curve([[1764, 1174], [1776, 1170], [1788, 1174]], { sw: 2, stroke: 'paper', cls: 'ripple' });
  return s;
}

const BOATS = [
  { kind: 'bill', colour: 'commons', off: -34, dur: 210, at: 0.34 },
  { kind: 'si', off: 30, dur: 170, at: 0.52 },
  { kind: 'bill', colour: 'lords', off: 8, dur: 230, at: 0.74 },
  { kind: 'petition', off: -22, dur: 190, at: 0.18 },
  { kind: 'big', off: 26, dur: 280, at: 0.42 },
  { kind: 'petition', off: 38, dur: 200, at: 0.9 },
  { kind: 'si', off: -40, dur: 180, at: 0.64 },
];

function river(p) {
  let s = '<g clip-path="url(#belowHorizon)">';
  // stone embankment all the way round, then the water
  s += `<path d="${RIVER_D}" stroke-width="25" fill="none"/>`;
  s += `<path d="${RIVER_D}" stroke-width="18" style="stroke:var(--c-stone2)" fill="none"/>`;
  s += `<path id="river-water" d="${RIVER_D}" style="fill:var(--c-thames)"/>`;
  s += `<path id="river-centre" d="${SAIL_D}" fill="none" stroke="none"/>`;
  // a darker thread down the middle, and ripples
  let bands = '';
  for (let i = 20; i < CENTRE.length - 14; i += 13) {
    const a = CENTRE[i], b = CENTRE[i + 4], c = CENTRE[i + 8], o = p.j(30);
    bands += p.curve([[a.x + a.nx * o, a.y + a.ny * o], [b.x + b.nx * o, b.y + b.ny * o], [c.x + c.nx * o, c.y + c.ny * o]], { sw: 8 + p.rnd() * 8, stroke: 'thames2' });
  }
  s += `<g opacity=".5">${bands}</g>`;
  let rip = '';
  for (let i = 0; i < 80; i++) {
    const c = CENTRE[10 + Math.floor(p.rnd() * (CENTRE.length - 24))], o = p.j(c.hw * 0.74), w = 10 + p.rnd() * 14;
    const x = c.x + c.nx * o - w / 2, y = c.y + c.ny * o;
    rip += `<path class="ripple" d="M${x.toFixed(0)} ${y.toFixed(0)}q${(w / 2).toFixed(0)} -5 ${w.toFixed(0)} 0${p.rnd() > 0.5 ? `q${(w / 2).toFixed(0)} -5 ${w.toFixed(0)} 0` : ''}" style="stroke:var(--c-ripple);animation-delay:-${(p.rnd() * 5).toFixed(1)}s" stroke-width="2.4" fill="none"/>`;
  }
  s += rip;
  // boats follow the river downstream
  let boats = '';
  BOATS.forEach((b, i) => {
    const bp = pen('boat' + i, 0.9);
    const begin = `-${(b.dur * b.at).toFixed(0)}s`;
    boats += `<g class="boat-lane" data-at="${b.at}">` +
      `<animateMotion dur="${b.dur}s" begin="${begin}" repeatCount="indefinite" path="${SAIL_D}"/>` +
      `<animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.05;0.95;1" dur="${b.dur}s" begin="${begin}" repeatCount="indefinite"/>` +
      `<g transform="translate(0 ${b.off + 8})${b.kind === 'big' ? ' scale(1.12)' : ''}"><g class="bob" style="animation-delay:-${i * 0.7}s">` +
      `<g class="boat" data-loc="thames" data-boat="${b.kind}">${boat(bp, b.kind, b.colour)}</g></g></g></g>`;
  });
  s += `<g id="boats">${boats}</g></g>`;
  return s;
}

function bridge(p) {
  const { head: H, foot: F, nx, ny } = BRIDGE;
  const ax = F[0] - H[0], ay = F[1] - H[1], len = Math.hypot(ax, ay);
  const ux = ax / len, uy = ay / len, px = -uy, py = ux; // along and across the deck
  const P = (t, o) => [H[0] + ax * t + px * o, H[1] + ay * t + py * o];
  let s = '';
  for (const t of [0.34, 0.66]) for (const o of [-38, 38]) { const [x, y] = P(t, o); s += p.circ(x, y, 17, { fill: 'sand2' }); }
  const deck = `M${P(-0.02, 0)}L${P(1.02, 0)}`.replace(/,/g, ' ');
  s += `<path d="${deck}" stroke-width="64" stroke-linecap="butt" fill="none"/>`;
  s += `<path d="${deck}" stroke-width="57" stroke-linecap="butt" style="stroke:var(--c-path)" fill="none"/><path d="${deck}" stroke-width="57" stroke-linecap="butt" stroke="url(#grain)" fill="none"/>`;
  for (let t = 0.12; t < 0.9; t += 0.16) s += p.line([P(t, 0), P(t + 0.07, 0)], { sw: 3, stroke: 'paper', op: 0.85, wob: 0.4 });
  for (const o of [-30, 30]) {
    s += p.line([P(0, o), P(1, o)], { sw: 13, wob: 0.8 }) + p.line([P(0, o), P(1, o)], { sw: 6.5, stroke: 'commons', wob: 0.8 });
    for (let t = 0.1; t < 1; t += 0.2) { const [x, y] = P(t, o); s += p.dot(x, y, 2, 'gold'); }
  }
  return `<g id="bridge">${s}</g>`;
}

function fog() {
  let s = '';
  [[300, 720, 420, 60], [1000, 740, 520, 70], [1700, 600, 460, 64], [700, 1040, 560, 70], [1500, 1200, 620, 60], [900, 380, 480, 50]].forEach(([x, y, rx, ry], i) => {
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
