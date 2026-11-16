// Bits of furniture shared between the rooms you step into from the map.
// Every room is drawn on a 1200×760 sheet. The sides get cropped on narrow
// screens, so anything that matters sits in the middle, between x 220 and 980.

export const W = 1200, H = 760;

const SKINS = ['skin1', 'skin2', 'skin3'];
const HAIRS = ['woodDark', 'iron', 'grey', 'brick', 'sand2', 'no10'];
const COATS = ['roof', 'iron', 'blue', 'plum', 'teal', 'woodDark', 'grey', 'coral', 'no10b'];
export const pick = (p, list) => list[Math.floor(p.rnd() * list.length)];

/** a plain back wall and floor */
export function room(p, { wall = 'stone', floor = 'wood', floorY = 540, skirting = 'woodDark' } = {}) {
  let s = `<rect x="-20" y="-20" width="${W + 40}" height="${floorY + 30}" style="fill:var(--c-${wall})" stroke="none"/>`;
  s += `<rect x="-20" y="${floorY}" width="${W + 40}" height="${H - floorY + 30}" style="fill:var(--c-${floor})" stroke="none"/>`;
  s += `<rect x="-20" y="-20" width="${W + 40}" height="${H + 40}" fill="url(#roomGrain)" stroke="none"/>`;
  s += p.line([[-20, floorY], [W + 20, floorY]], { sw: 4 });
  s += p.rect(-20, floorY - 22, W + 40, 22, { fill: skirting, sw: 3 });
  return s;
}

/** floorboards running away from you towards a vanishing point */
export function boards(p, floorY, vx = W / 2, n = 16, colour = 'woodDark') {
  let s = '';
  for (let i = 0; i <= n; i++) {
    const x = -200 + (i / n) * (W + 400);
    s += p.line([[vx + (x - vx) * 0.35, floorY], [x, H + 10]], { sw: 1.8, stroke: colour, op: 0.5, wob: 1 });
  }
  return s;
}

/** wooden wall panels between y0 and y1 */
export function panelling(p, x0, x1, y0, y1, { fill = 'wood', line = 'woodDark', step = 90 } = {}) {
  let s = p.rect(x0, y0, x1 - x0, y1 - y0, { fill, sw: 3 });
  for (let x = x0 + 12; x + step - 24 <= x1; x += step) {
    s += p.rect(x, y0 + 14, step - 24, y1 - y0 - 28, { sw: 2, stroke: line, wob: 0.8 });
  }
  return s;
}

/** a tall pointed window with simple tracery; lit when it's dark */
export function gothicWindow(p, x, y, w, h) {
  let s = p.win(x, y, w, h, { arch: true, bar: false });
  s += p.line([[x + w / 2, y + 6], [x + w / 2, y + h]], { sw: 2 });
  s += p.line([[x, y + h * 0.55], [x + w, y + h * 0.55]], { sw: 2 });
  s += p.circ(x + w / 2, y + w * 0.5, w * 0.16, { sw: 2 });
  return s;
}

/** a square sash window looking out at the sky */
export function sashWindow(p, x, y, w, h, { frame = 'paper', curtain } = {}) {
  let s = '';
  if (curtain) {
    s += p.blob([[x - 34, y - 14], [x + 6, y - 14], [x + 2, y + h / 2], [x + 10, y + h + 20], [x - 30, y + h + 20], [x - 24, y + h / 2]], { fill: curtain, sw: 3 });
    s += p.blob([[x + w - 6, y - 14], [x + w + 34, y - 14], [x + w + 24, y + h / 2], [x + w + 30, y + h + 20], [x + w - 10, y + h + 20], [x + w - 2, y + h / 2]], { fill: curtain, sw: 3 });
  }
  s += p.rect(x - 6, y - 6, w + 12, h + 12, { fill: frame, sw: 3 });
  s += p.rect(x, y, w, h, { fill: 'sky', sw: 2.4 });
  s += p.blob([[x + w * 0.15, y + h * 0.3], [x + w * 0.3, y + h * 0.18], [x + w * 0.5, y + h * 0.26], [x + w * 0.42, y + h * 0.36], [x + w * 0.2, y + h * 0.38]], { fill: 'cloud', sw: 1.6 });
  s += p.line([[x + w / 2, y], [x + w / 2, y + h]], { sw: 3, stroke: frame }) + p.line([[x, y + h / 2], [x + w, y + h / 2]], { sw: 3, stroke: frame });
  s += p.rect(x - 12, y + h + 4, w + 24, 10, { fill: frame, sw: 2.6 });
  return s;
}

/** a hanging lamp; the glow comes on at night */
export function pendant(p, x, y, drop = 60) {
  let s = p.line([[x, y], [x, y + drop]], { sw: 2.2 });
  s += `<circle class="glow" cx="${x}" cy="${y + drop + 14}" r="70" fill="url(#roomGlow)" stroke="none"/>`;
  s += p.poly([[x - 16, y + drop + 16], [x + 16, y + drop + 16], [x + 8, y + drop], [x - 8, y + drop]], { fill: 'gold', sw: 2.4 });
  s += p.circ(x, y + drop + 20, 6, { fill: 'lampglass', sw: 2 });
  return s;
}

/** a chandelier of little candles */
export function chandelier(p, x, y, w = 90) {
  let s = p.line([[x, y - 60], [x, y]], { sw: 2.4 });
  s += `<circle class="glow" cx="${x}" cy="${y}" r="${w * 1.2}" fill="url(#roomGlow)" stroke="none"/>`;
  s += p.curve([[x - w / 2, y - 6], [x, y + 14], [x + w / 2, y - 6]], { sw: 3.2, stroke: 'gold' });
  for (let i = 0; i < 5; i++) {
    const cx = x - w / 2 + (i * w) / 4, cy = y - 6 + Math.sin((i / 4) * Math.PI) * 10;
    s += p.rect(cx - 3, cy - 14, 6, 12, { fill: 'paper', sw: 1.6, wob: 0.3 }) + p.circ(cx, cy - 18, 3, { fill: 'lamp', sw: 1.2, wob: 0.2 });
  }
  return s;
}

/** a framed picture of hills, or of whatever `inner` draws in a 0..w, 0..h box */
export function frame(p, x, y, w, h, { fill = 'gold', inner } = {}) {
  let s = p.rect(x - 9, y - 9, w + 18, h + 18, { fill, sw: 3 });
  s += p.rect(x, y, w, h, { fill: 'sky', sw: 2.4 });
  if (inner) s += `<g transform="translate(${x} ${y})">${inner}</g>`;
  else {
    s += p.poly([[x, y + h * 0.7], [x + w * 0.35, y + h * 0.4], [x + w * 0.6, y + h * 0.62], [x + w * 0.8, y + h * 0.48], [x + w, y + h * 0.6], [x + w, y + h], [x, y + h]], { fill: 'lawn', sw: 2 });
    s += p.circ(x + w * 0.75, y + h * 0.25, Math.min(w, h) * 0.08, { fill: 'mustard', sw: 1.8 });
  }
  return s;
}

/**
 * Someone sitting down, seen from the waist up, at (x, y) = where they sit.
 * `k` is their size (things further away are smaller).
 */
export function bust(p, x, y, k = 1, o = {}) {
  const coat = o.coat || pick(p, COATS), skin = o.skin || pick(p, SKINS), hair = o.hair || pick(p, HAIRS);
  let s = '';
  s += p.poly([[-17, 0], [17, 0], [12, -26], [-12, -26]], { fill: coat, sw: 2.6, wob: 0.8 });
  if (o.paper) s += p.rect(4, -18, 13, 15, { fill: 'paper', sw: 1.8, wob: 0.5 });
  s += p.circ(0, -38, 13.5, { fill: skin, sw: 2.6, wob: 0.7 });
  if (p.rnd() < 0.8) s += p.blob([[-13.5, -40], [-11, -50], [0, -54], [11, -50], [13.5, -40], [5, -45], [-5, -45]], { fill: hair, sw: 2.2 });
  s += p.dot(-4.4, -36.5, 1.8) + p.dot(4.4, -36.5, 1.8);
  s += p.curve([[-2.5, -31], [0, -29.6], [2.5, -31]], { sw: 1.4 });
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(3)})"><g class="breathe" style="animation-delay:-${(p.rnd() * 3).toFixed(1)}s">${s}</g></g>`;
}

/** the back of someone's head: an audience in the foreground */
export function backOfHead(p, x, y, k = 1, o = {}) {
  const coat = o.coat || pick(p, COATS), hair = o.hair || pick(p, HAIRS);
  let s = p.poly([[-26, 30], [26, 30], [20, 0], [-20, 0]], { fill: coat, sw: 3 });
  s += p.circ(0, -16, 20, { fill: hair, sw: 3 });
  s += p.blob([[-20, -14], [-21, -4], [-15, 2], [-17, -10]], { fill: o.skin || pick(p, SKINS), sw: 2 });
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(3)})">${s}</g>`;
}

/** a row of books on a shelf from x0 to x1, standing on y */
export function books(p, x0, x1, y, hMax = 64) {
  const cols = ['lords', 'commons', 'blue', 'mustard', 'plum', 'teal', 'coral', 'roof', 'brick', 'paper2', 'leaf2'];
  let s = '', x = x0;
  while (x < x1 - 8) {
    const w = 9 + p.rnd() * 13, h = hMax * (0.65 + p.rnd() * 0.35);
    if (x + w > x1) break;
    const lean = p.rnd() < 0.07 ? 6 : 0;
    s += p.poly([[x, y], [x + w, y], [x + w + lean, y - h], [x + lean, y - h]], { fill: pick(p, cols), sw: 2, wob: 0.5 });
    if (p.rnd() < 0.5) s += p.line([[x + 2, y - h * 0.8], [x + w - 2, y - h * 0.8]], { sw: 1.4, stroke: 'gold', wob: 0.2 });
    x += w + (p.rnd() < 0.1 ? 10 : 0.5);
  }
  return s;
}

/** a potted plant, standing at (x, y) */
export function plant(p, x, y, k = 1) {
  let s = p.poly([[-20, 0], [20, 0], [26, -38], [-26, -38]], { fill: 'coral', sw: 3 });
  s += p.rect(-29, -46, 58, 10, { fill: 'coral', sw: 2.6 });
  const leaves = [[-40, -110], [-14, -140], [12, -130], [40, -104], [-28, -80], [30, -78]];
  for (const [lx, ly] of leaves) s += p.blob([[0, -46], [lx * 0.5 - 8, ly * 0.6], [lx, ly], [lx * 0.5 + 8, ly * 0.6]], { fill: pick(p, ['leaf', 'leaf2', 'leaf3']), sw: 2.4 });
  return `<g transform="translate(${x} ${y}) scale(${k})"><g class="sway" style="animation-duration:7s">${s}</g></g>`;
}

/** a wall clock */
export function wallClock(p, x, y, r = 34) {
  let s = p.circ(x, y, r + 8, { fill: 'woodDark', sw: 3 }) + p.circ(x, y, r, { fill: 'paper', sw: 2.4 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    s += p.dot(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78, 2);
  }
  s += p.line([[x, y], [x, y - r * 0.6]], { sw: 3 }) + turning(p.line([[x, y], [x + r * 0.75, y]], { sw: 2 }), x, y, 60);
  return s;
}

/** wrap `inner` so it turns round (cx, cy) once every `secs` seconds */
export const turning = (inner, cx, cy, secs, reverse = false) =>
  `<g class="turn" style="transform-origin:${cx}px ${cy}px;animation-duration:${secs}s${reverse ? ';animation-direction:reverse' : ''}">${inner}</g>`;

/** a paper tag with handwriting on it */
export function tag(p, x, y, text, { size = 22, rot = 0, fill = 'paper' } = {}) {
  const w = text.length * size * 0.48 + size, h = size * 1.4;
  return `<g transform="translate(${x} ${y}) rotate(${rot})">` +
    p.rect(-w / 2 + 4, -h / 2 + 5, w, h, { fill: 'ink', sw: 0, op: 0.25 }) +
    p.rect(-w / 2, -h / 2, w, h, { fill, sw: 3 }) +
    p.text(0, size * 0.34, text, { size }) + `</g>`;
}
