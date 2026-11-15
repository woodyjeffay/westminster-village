// Government and Opposition: The Cabinet, Downing Street and the Opposition office.


// The Cabinet: every department under one roof. A cutaway shows the Cabinet
// table; later phases seat the real ministers round it.
export function cabinet(p) {
  let s = '';
  s += p.line([[0, -172], [0, -214]], { sw: 2.8 });
  s += `<g class="flag">${p.poly([[0, -214], [30, -207], [0, -198]], { fill: 'redbox', sw: 2 })}</g>`;
  s += p.poly([[-134, -118], [134, -118], [0, -174]], { fill: 'stone' });
  s += p.circ(0, -138, 10, { fill: 'gold', sw: 2.2 });
  s += p.rect(-128, -12, 256, 12, { fill: 'stone2' });
  s += p.rect(-120, -114, 240, 104, { fill: 'stone' });
  s += p.rect(-130, -122, 260, 11, { fill: 'stone2' });
  for (const x of [-84, 70]) s += p.win(x, -98, 14, 24) + p.win(x, -58, 14, 24);
  for (const x of [-106, -58, 58, 106]) {
    s += p.rect(x - 5, -108, 10, 98, { fill: 'paper', sw: 2.2 }) + p.rect(x - 8, -112, 16, 6, { fill: 'stone2', sw: 1.8 });
  }
  // the cutaway
  const arch = [[-44, -12], [-44, -78], [-34, -98], [0, -106], [34, -98], [44, -78], [44, -12]];
  s += p.poly(arch, { fill: 'interior', wob: 0.8, cls: 'win' });
  s += `<g id="cabinet-table">`;
  s += p.line([[0, -106], [0, -92]], { sw: 1.8 }) + p.circ(0, -88, 4.5, { fill: 'lampglass', sw: 1.6 });
  const skins = ['skin1', 'skin2', 'skin3'], coats = ['blue', 'plum', 'teal', 'coral', 'roof', 'leaf', 'mustard'];
  for (let i = 0; i < 5; i++) {
    const x = -28 + i * 14;
    s += p.rect(x - 5, -58, 10, 12, { fill: coats[i], sw: 1.5, wob: 0.4 });
    s += p.circ(x, -64, 5.6, { fill: skins[i % 3], sw: 1.6, wob: 0.3 }) + p.dot(x - 1.8, -64, 0.9) + p.dot(x + 1.8, -64, 0.9);
  }
  s += p.ell(0, -42, 36, 11, { fill: 'wood', sw: 2.2 });
  s += p.rect(-22, -47, 8, 5, { fill: 'redbox', sw: 1.2 }) + p.rect(2, -45, 7, 5, { fill: 'paper', sw: 1.2 }) + p.rect(16, -47, 8, 5, { fill: 'redbox', sw: 1.2 });
  for (let i = 0; i < 4; i++) {
    const x = -21 + i * 14;
    s += p.rect(x - 5, -30, 10, 14, { fill: coats[i + 3], sw: 1.5, wob: 0.4 });
    s += p.circ(x, -33, 5.6, { fill: ['woodDark', 'iron', 'brick', 'grey'][i], sw: 1.6, wob: 0.3 });
  }
  s += `</g>`;
  s += p.poly(arch, { sw: 4.2, wob: 0.8 });
  s += p.rect(-54, -9, 108, 9, { fill: 'paper', sw: 2.4 });
  // red boxes waiting on the step
  s += p.rect(84, -20, 20, 12, { fill: 'redbox', sw: 2 }) + p.rect(87, -31, 17, 11, { fill: 'redbox', sw: 2 }) + p.dot(94, -14, 1.3, 'gold') + p.dot(95, -26, 1.3, 'gold');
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
