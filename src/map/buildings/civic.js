// The Library, Committee Corridor, Planning Office, your office, and the signpost.

const BOOKS = ['plum', 'teal', 'mustard', 'coral', 'blue', 'commons', 'lords', 'paper2', 'roof'];

function shelf(p, x, y, w, h, rows = 3) {
  let s = p.rect(x, y, w, h, { fill: 'woodDark', sw: 2.4 });
  const rh = h / rows;
  for (let r = 0; r < rows; r++) {
    let bx = x + 3;
    const base = y + (r + 1) * rh - 1.5;
    while (bx < x + w - 6) {
      const bw = 4 + p.rnd() * 3.5, bh = rh * (0.55 + p.rnd() * 0.33);
      s += `<rect class="spine" x="${bx.toFixed(1)}" y="${(base - bh).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="1" style="fill:var(--c-${BOOKS[Math.floor(p.rnd() * BOOKS.length)]})" stroke-width="1.3"/>`;
      bx += bw + 0.8;
    }
    if (r < rows - 1) s += p.line([[x, base + 1.5], [x + w, base + 1.5]], { sw: 2, wob: 0.4 });
  }
  return s;
}

export function library(p) {
  let s = '';
  s += p.rect(48, -206, 24, 44, { fill: 'brick' }) + p.rect(44, -212, 32, 9, { fill: 'stone2', sw: 2.4 });
  s += `<g class="smoke">${p.circ(60, -226, 7, { fill: 'cloud', sw: 2 })}${p.circ(68, -244, 9.5, { fill: 'cloud', sw: 2 })}${p.circ(62, -266, 6, { fill: 'cloud', sw: 2 })}</g>`;
  s += p.poly([[-108, -122], [108, -122], [84, -178], [-84, -178]], { fill: 'roof2' });
  for (let x = -78; x <= 78; x += 26) s += p.curve([[x - 8, -150], [x, -144], [x + 8, -150]], { sw: 1.8, op: 0.35 });
  s += p.poly([[-30, -122], [30, -122], [0, -170]], { fill: 'paper2' });
  s += p.circ(0, -139, 10, { fill: 'win', sw: 2.2, cls: 'win' });
  s += p.rect(-102, -11, 204, 11, { fill: 'stone2' });
  s += p.rect(-96, -122, 192, 113, { fill: 'paper2' });
  s += `<g id="library-shelves">${shelf(p, -86, -104, 60, 78)}${shelf(p, 26, -104, 60, 78)}</g>`;
  s += p.rect(-90, -26, 68, 7, { fill: 'stone2', sw: 2 }) + p.rect(22, -26, 68, 7, { fill: 'stone2', sw: 2 });
  s += p.win(-15, -70, 30, 61, { arch: true, fill: 'plum', bar: true });
  s += p.dot(8, -36, 2.2, 'gold');
  // open-book sign
  s += p.line([[0, -96], [0, -84]], { sw: 2 });
  s += p.poly([[-17, -98], [0, -94], [0, -80], [-17, -84]], { fill: 'paper', sw: 2 }) + p.poly([[17, -98], [0, -94], [0, -80], [17, -84]], { fill: 'paper', sw: 2 });
  s += p.rect(-22, -8, 44, 8, { fill: 'paper', sw: 2.2 });
  // a stack of returns by the door
  s += p.rect(-54, -8, 22, 6, { fill: 'teal', sw: 1.8 }) + p.rect(-52, -14, 20, 6, { fill: 'coral', sw: 1.8 }) + p.rect(-55, -20, 21, 6, { fill: 'mustard', sw: 1.8 });
  return s;
}

export function committees(p) {
  let s = '';
  s += p.poly([[-174, -100], [174, -100], [160, -138], [-160, -138]], { fill: 'roof' });
  for (const x of [-116, -58, 0, 58, 116]) {
    s += p.poly([[x - 13, -108], [x + 13, -108], [x, -130]], { fill: 'sand', sw: 2.2 }) + p.win(x - 4, -119, 8, 9, { bar: false });
  }
  s += p.rect(-170, -11, 340, 11, { fill: 'sand2' });
  s += p.rect(-165, -102, 330, 93, { fill: 'sand' });
  s += p.rect(-170, -106, 340, 9, { fill: 'sand2', sw: 2.4 });
  for (let i = 0; i < 6; i++) {
    const x = -137.5 + i * 55;
    s += p.win(x - 16, -70, 32, 61, { arch: true, fill: i % 2 ? 'teal' : 'woodDark', bar: true });
    s += p.rect(x - 8, -88, 16, 12, { fill: 'paper', sw: 1.8 }) + p.text(x, -78.5, String(i + 1), { size: 11 });
    if (i < 5) s += p.rect(x + 24, -92, 7, 82, { fill: 'sand2', sw: 2 });
  }
  // the waiting bench
  s += p.rect(-200, -16, 26, 5, { fill: 'wood', sw: 2 }) + p.line([[-197, -11], [-197, -1]], { sw: 2.2 }) + p.line([[-177, -11], [-177, -1]], { sw: 2.2 });
  return s;
}

export function planning(p) {
  let s = '';
  // crane
  s += p.line([[72, -6], [72, -210]], { sw: 5 }) + p.line([[72, -6], [72, -210]], { sw: 2, stroke: 'mustard' });
  for (let y = -30; y > -200; y -= 26) s += p.line([[66, y], [78, y - 12]], { sw: 1.6, op: 0.6 });
  s += p.line([[-58, -198], [104, -198]], { sw: 5 }) + p.line([[-58, -198], [104, -198]], { sw: 2, stroke: 'mustard' });
  s += p.line([[72, -222], [-40, -198]], { sw: 1.8 }) + p.line([[72, -222], [100, -198]], { sw: 1.8 }) + p.line([[72, -210], [72, -224]], { sw: 3 });
  s += p.rect(86, -196, 16, 14, { fill: 'grey', sw: 2 });
  s += `<g class="sway" style="transform-origin:-34px -198px">${p.line([[-34, -198], [-34, -150]], { sw: 1.8 })}${p.rect(-47, -150, 26, 16, { fill: 'coral', sw: 2.2 })}</g>`;
  // office
  s += p.poly([[-92, -92], [58, -92], [46, -124], [-80, -124]], { fill: 'mustard' });
  s += p.rect(-90, -11, 150, 11, { fill: 'stone2' });
  s += p.rect(-86, -92, 142, 83, { fill: 'stone' });
  s += p.win(-74, -78, 22, 26) + p.win(22, -78, 22, 26);
  s += p.win(-10, -52, 22, 43, { arch: true, fill: 'roof', bar: false });
  // blueprint pinned up
  s += p.rect(-44, -82, 58, 26, { fill: 'blue', sw: 2.2 });
  s += p.line([[-38, -74], [-10, -74], [-10, -62], [6, -62]], { sw: 1.5, stroke: 'paper', wob: 0.4 }) + p.circ(-28, -66, 4, { sw: 1.3, stroke: 'paper', wob: 0.2 });
  // scaffolding
  for (const x of [-98, -68]) s += p.line([[x, 0], [x, -112]], { sw: 2.6, stroke: 'woodDark' });
  for (const y of [-36, -74, -108]) s += p.line([[-102, y], [-62, y]], { sw: 2.6, stroke: 'woodDark' });
  s += p.line([[-98, -36], [-68, -74]], { sw: 1.8, stroke: 'woodDark' });
  // cones and a pylon model
  for (const x of [-30, 34]) s += p.poly([[x - 6, 4], [x + 6, 4], [x, -13]], { fill: 'coral', sw: 2 }) + p.line([[x - 3, -3], [x + 3, -3]], { sw: 1.6, stroke: 'paper' });
  return s;
}

export function yourOffice(p) {
  let s = '';
  s += p.rect(26, -128, 18, 34, { fill: 'brick' });
  s += p.poly([[-68, -72], [68, -72], [0, -128]], { fill: 'coral' });
  s += p.rect(-62, -9, 124, 9, { fill: 'stone2' });
  s += p.rect(-58, -74, 116, 67, { fill: 'paper2' });
  s += p.circ(0, -93, 9, { fill: 'win', sw: 2.2, cls: 'win' });
  s += p.win(-12, -52, 24, 45, { arch: true, fill: 'blue', bar: false }) + p.dot(6, -26, 2, 'gold');
  s += p.win(-48, -56, 24, 24) + p.win(24, -56, 24, 24);
  s += p.rect(-50, -32, 28, 7, { fill: 'wood', sw: 1.8 }) + p.rect(22, -32, 28, 7, { fill: 'wood', sw: 1.8 });
  for (const x of [-44, -36, -28, 28, 36, 44]) s += p.circ(x, -35, 3, { fill: x % 3 ? 'pink' : 'mustard', sw: 1.3, wob: 0.3 });
  // letterbox and a flagpole for followed things
  s += p.line([[-84, 0], [-84, -18]], { sw: 3 }) + p.rect(-93, -32, 18, 15, { fill: 'redbox', sw: 2.2 }) + p.line([[-89, -26], [-79, -26]], { sw: 1.6 });
  s += p.line([[80, 0], [80, -100]], { sw: 2.8 });
  s += `<g class="flag">${p.poly([[80, -100], [108, -93], [80, -84]], { fill: 'mustard', sw: 2 })}</g>`;
  return s;
}

export function signpost(p) {
  let s = p.line([[0, 0], [0, -84]], { sw: 6 }) + p.line([[0, 0], [0, -84]], { sw: 2.4, stroke: 'wood' });
  s += p.circ(0, -88, 4.5, { fill: 'gold', sw: 2 });
  s += p.poly([[-4, -78], [34, -78], [44, -70], [34, -62], [-4, -62]], { fill: 'paper', sw: 2.4 });
  s += p.poly([[4, -56], [-32, -56], [-42, -48], [-32, -40], [4, -40]], { fill: 'paper2', sw: 2.4 });
  s += p.poly([[-4, -34], [28, -34], [38, -27], [28, -20], [-4, -20]], { fill: 'paper', sw: 2.4 });
  s += p.line([[4, -70], [30, -70]], { sw: 1.6, op: 0.6 }) + p.line([[-28, -48], [-4, -48]], { sw: 1.6, op: 0.6 }) + p.line([[3, -27], [24, -27]], { sw: 1.6, op: 0.6 });
  return s;
}
