// Whitehall: departments, Downing Street and the Opposition office.

import { person } from '../sprites.js';
import { at } from '../helpers.js';

const SKINS = ['skin1', 'skin2', 'skin3'];
const HAIRS = ['woodDark', 'iron', 'grey', 'brick', 'mustard'];

// One Portland-stone building, varied by `loc.v`:
//   roof: 'pediment' | 'flat' | 'dome' | 'mansard' | 'towers', accent: palette name,
//   w / h: size, globe / turbine: little rooftop extras.
export function department(p, loc) {
  const { roof = 'pediment', accent = 'teal', w = 132, h = 98, globe, turbine } = loc.v || {};
  const hw = w / 2;
  let s = '';
  // roofs that sit behind the body
  if (roof === 'dome') {
    s += p.blob([[-36, -h - 2], [-37, -h - 34], [-20, -h - 56], [0, -h - 62], [20, -h - 56], [37, -h - 34], [36, -h - 2]], { fill: 'teal' });
    s += p.line([[0, -h - 60], [0, -h - 74]], { sw: 2.6 }) + p.circ(0, -h - 76, 3.6, { fill: 'gold', sw: 1.6 });
  }
  if (roof === 'mansard') {
    s += p.poly([[-hw - 2, -h - 4], [hw + 2, -h - 4], [hw - 14, -h - 42], [-hw + 14, -h - 42]], { fill: 'roof' });
    for (const x of [-34, -7, 20]) s += p.rect(x, -h - 32, 14, 18, { fill: 'stone', sw: 2.2 }) + p.win(x + 3, -h - 28, 8, 11, { bar: false });
  }
  if (roof === 'towers') {
    for (const x of [-hw + 2, hw - 24]) {
      s += p.rect(x, -h - 30, 22, 40, { fill: 'stone' });
      s += p.poly([[x - 4, -h - 30], [x + 26, -h - 30], [x + 11, -h - 62]], { fill: accent });
      s += p.win(x + 6, -h - 22, 10, 14, { bar: false });
    }
    s += p.rect(-hw + 22, -h - 16, w - 44, 16, { fill: 'stone2' });
  }
  if (roof === 'flat') {
    s += p.rect(-hw + 6, -h - 20, w - 12, 18, { fill: 'stone' });
    for (let x = -hw + 16; x < hw - 10; x += 12) s += p.line([[x, -h - 18], [x, -h - 5]], { sw: 1.6, op: 0.5 });
    if (!turbine && !globe) {
      s += p.line([[0, -h - 20], [0, -h - 54]], { sw: 2.6 });
      s += `<g class="flag">${p.poly([[0, -h - 54], [24, -h - 48], [0, -h - 41]], { fill: accent, sw: 2 })}</g>`;
    }
  }
  if (globe) {
    s += p.line([[0, -h - 20], [0, -h - 30]], { sw: 2.6 }) + p.circ(0, -h - 44, 15, { fill: 'pond', sw: 2.4 });
    s += p.blob([[-8, -h - 50], [-2, -h - 54], [3, -h - 47], [-3, -h - 41]], { fill: 'leaf3', sw: 1.4 });
    s += p.blob([[5, -h - 42], [10, -h - 44], [9, -h - 36]], { fill: 'leaf3', sw: 1.4 });
  }
  if (turbine) {
    s += p.line([[30, -h - 20], [30, -h - 62]], { sw: 3 });
    s += `<g transform="translate(30 ${-h - 62})"><g class="spin">` +
      [0, 120, 240].map((a) => `<g transform="rotate(${a})">${p.poly([[0, 0], [4, -12], [0, -27], [-3, -12]], { fill: 'paper', sw: 1.8, wob: 0.3 })}</g>`).join('') +
      `</g></g>` + p.dot(30, -h - 62, 2.4);
    s += p.rect(-44, -h - 30, 30, 12, { fill: 'blue', sw: 2 }) + p.line([[-34, -h - 30], [-34, -h - 18]], { sw: 1.3, op: 0.6 }) + p.line([[-24, -h - 30], [-24, -h - 18]], { sw: 1.3, op: 0.6 });
  }
  // body
  s += p.rect(-hw - 5, -11, w + 10, 11, { fill: 'stone2' });
  s += p.rect(-hw, -h, w, h - 9, { fill: 'stone' });
  s += p.rect(-hw - 6, -h - 8, w + 12, 11, { fill: 'stone2' });
  if (roof === 'pediment') {
    s += p.poly([[-hw - 6, -h - 8], [hw + 6, -h - 8], [0, -h - 46]], { fill: 'stone' });
    s += p.circ(0, -h - 22, 7.5, { fill: accent, sw: 2.2 });
  }
  // windows
  const cols = Math.floor((hw - 30) / 22);
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < cols; i++) {
      const x = 30 + i * 22;
      const y = -h + 12 + r * 36;
      s += p.win(-x - 14, y, 14, 22) + p.win(x, y, 14, 22);
    }
  }
  // columns and door
  for (const x of [-22, 22]) {
    s += p.rect(x - 4.5, -h + 6, 9, h - 16, { fill: 'paper', sw: 2.2 });
    s += p.rect(x - 7, -h + 2, 14, 6, { fill: 'stone2', sw: 1.8 });
  }
  s += p.win(-12, -50, 24, 41, { arch: true, fill: accent, bar: false });
  s += p.rect(-19, -8, 38, 8, { fill: 'paper', sw: 2.2 });
  // the Secretary of State in the doorway
  const k = Math.floor(p.rnd() * 15);
  s += at(0, -7, `<g class="sos">${person(p, { coat: accent === 'redbox' ? 'roof' : accent, skin: SKINS[k % 3], hair: HAIRS[k % 5], box: accent === 'redbox' })}</g>`, 0, 'transform-origin="0 0"');
  return s;
}

export function downing(p) {
  let s = '';
  // chimneys and roof
  for (const x of [-60, 34]) {
    s += p.rect(x, -196, 26, 34, { fill: 'brick' });
    s += p.rect(x + 3, -206, 7, 11, { fill: 'coral', sw: 2 }) + p.rect(x + 15, -206, 7, 11, { fill: 'coral', sw: 2 });
  }
  s += p.poly([[-90, -150], [90, -150], [76, -182], [-76, -182]], { fill: 'roof' });
  s += p.rect(-85, -152, 170, 152, { fill: 'no10' });
  // a few bricks
  for (let i = 0; i < 16; i++) {
    const x = -76 + p.rnd() * 146, y = -142 + p.rnd() * 130;
    s += p.line([[x, y], [x + 9, y]], { sw: 1.6, stroke: 'no10b', wob: 0.3 });
  }
  // sash windows with white frames
  const sash = (x, y, w = 26, h = 34) => p.rect(x - 3, y - 3, w + 6, h + 6, { fill: 'paper', sw: 2.2 }) + p.win(x, y, w, h) + p.line([[x, y + h / 2], [x + w, y + h / 2]], { sw: 1.5, op: 0.55 });
  for (const x of [-66, -13, 40]) s += sash(x, -138);
  for (const x of [-13, 40]) s += sash(x, -78, 26, 40);
  // the door
  s += p.rect(-70, -80, 44, 80, { fill: 'paper', sw: 2.6 });
  s += p.blob([[-63, -62], [-60, -74], [-48, -78], [-36, -74], [-33, -62]], { fill: 'win', sw: 2, cls: 'win' });
  s += p.rect(-62, -62, 28, 62, { fill: '#1d1a1c', sw: 2.4 });
  s += p.text(-48, -45, '10', { size: 13, fill: 'paper' });
  s += p.circ(-48, -34, 2.6, { fill: 'gold', sw: 1.2 }) + p.line([[-54, -24], [-42, -24]], { sw: 2.4, stroke: 'gold' });
  s += p.rect(-76, -6, 56, 6, { fill: 'paper', sw: 2.2 });
  // lamp over the door
  s += p.curve([[-72, -80], [-70, -100], [-48, -108], [-26, -100], [-24, -80]], { sw: 2.6 });
  s += p.poly([[-53, -108], [-43, -108], [-45, -96], [-51, -96]], { fill: 'lampglass', sw: 2 });
  s += `<circle class="glow" cx="-48" cy="-100" r="36" fill="url(#lampGlow)" stroke="none"/>`;
  // railings
  for (let x = -12; x <= 84; x += 8) s += p.line([[x, -1], [x, -24]], { sw: 2.2, wob: 0.3 });
  s += p.line([[-14, -20], [86, -20]], { sw: 2.6 });
  return s;
}

export function gate(p) {
  let s = '';
  s += p.curve([[-30, -52], [-16, -76], [16, -76], [30, -52]], { sw: 3.2 });
  s += p.poly([[-6, -88], [6, -88], [4, -74], [-4, -74]], { fill: 'lampglass', sw: 2 });
  s += `<circle class="glow" cx="0" cy="-80" r="34" fill="url(#lampGlow)" stroke="none"/>`;
  for (let x = -24; x <= 24; x += 8) s += p.line([[x, -2], [x, -56 - (12 - Math.abs(x) / 2.4)]], { sw: 2.4, wob: 0.4 });
  s += p.line([[-28, -18], [28, -18]], { sw: 2.6 }) + p.line([[-28, -50], [28, -50]], { sw: 2.6 });
  for (const x of [-36, 28]) s += p.rect(x, -62, 9, 62, { fill: 'iron', sw: 2.4 }) + p.circ(x + 4.5, -66, 4.5, { fill: 'gold', sw: 1.8 });
  return s;
}

export function lectern(p) {
  let s = p.line([[0, 0], [0, -22]], { sw: 4 });
  s += p.line([[-8, 0], [8, 0]], { sw: 4 });
  s += p.poly([[-12, -22], [12, -22], [10, -40], [-10, -40]], { fill: 'woodDark', sw: 2.4 });
  s += p.rect(-5, -35, 10, 7, { fill: 'gold', sw: 1.4 });
  s += p.line([[4, -40], [8, -50]], { sw: 1.8 }) + p.dot(8.5, -51, 2);
  return s;
}

export function opposition(p) {
  let s = '';
  s += p.poly([[-90, -108], [90, -108], [0, -152]], { fill: 'paper2' });
  s += p.rect(-90, -11, 180, 11, { fill: 'stone2' });
  s += p.rect(-84, -108, 168, 99, { fill: 'paper2' });
  s += p.rect(-90, -114, 180, 10, { fill: 'stone2' });
  // the big mirror
  s += p.ell(0, -128, 13, 9, { fill: 'gold', sw: 2.2 }) + p.ell(0, -128, 8.5, 5.5, { fill: 'pond', sw: 1.6 });
  for (const x of [-68, 44]) s += p.win(x, -94, 24, 30) + p.win(x, -52, 24, 30);
  s += p.ell(0, -62, 30, 38, { fill: 'gold' });
  s += p.ell(0, -62, 23, 31, { fill: 'pond', sw: 2.2, cls: 'win' });
  s += p.line([[-10, -78], [-2, -86]], { sw: 2, stroke: 'paper' }) + p.line([[-12, -66], [2, -80]], { sw: 2, stroke: 'paper' });
  s += p.win(-11, -34, 22, 25, { arch: true, fill: 'blue', bar: false });
  s += p.rect(-18, -8, 36, 8, { fill: 'paper', sw: 2.2 });
  // stalls for the other parties
  [['coral', 112], ['mustard', 150], ['leaf', 188]].forEach(([c, x], i) => {
    s += p.line([[x - 14, -2], [x - 14, -40]], { sw: 2.6 }) + p.line([[x + 14, -2], [x + 14, -40]], { sw: 2.6 });
    s += p.rect(x - 16, -22, 32, 20, { fill: 'wood', sw: 2.2 });
    s += p.poly([[x - 19, -40], [x + 19, -40], [x + 16, -54 - i * 3], [x - 16, -54 - i * 3]], { fill: c, sw: 2.4 });
    s += p.rect(x - 7, -27, 9, 5, { fill: 'paper', sw: 1.4 });
  });
  return s;
}
