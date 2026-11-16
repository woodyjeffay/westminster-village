// Quango Quarter (oddly sized huts) and Think-tank Square (market stalls).

const tag = (p, x, y, t, w = t.length * 6.4 + 10) =>
  p.rect(x - w / 2, y - 8, w, 13, { fill: 'paper', sw: 1.8, wob: 0.5 }) + p.text(x, y + 2.5, t, { size: 11 });

export function quangos(p) {
  let s = '';
  // 1. tall and thin
  s += p.rect(-158, -96, 36, 96, { fill: 'stone' }) + p.poly([[-164, -96], [-116, -96], [-140, -136]], { fill: 'plum' });
  s += p.win(-147, -84, 14, 18) + p.win(-147, -56, 14, 18) + p.win(-148, -28, 16, 28, { arch: true, fill: 'woodDark', bar: false });
  s += tag(p, -140, -104, 'OBR');
  // 2. squat and wide, big chimney
  s += p.rect(-64, -64, 16, 30, { fill: 'brick' });
  s += p.poly([[-112, -36], [-36, -36], [-44, -52], [-104, -52]], { fill: 'roof' });
  s += p.rect(-108, -38, 68, 38, { fill: 'sand' });
  s += p.win(-100, -28, 16, 14) + p.win(-64, -28, 16, 14) + p.win(-80, -24, 12, 24, { fill: 'mustard', bar: false });
  s += tag(p, -76, -58, 'NAO');
  // 3. round, with a pointy hat
  s += p.ell(0, -32, 31, 34, { fill: 'paper2' });
  s += p.poly([[-38, -52], [38, -52], [0, -104]], { fill: 'teal' });
  s += p.circ(0, -40, 8, { fill: 'win', sw: 2.2, cls: 'win' }) + p.win(-8, -24, 16, 24, { arch: true, fill: 'woodDark', bar: false });
  s += tag(p, 0, -66, 'Ofgem', 40);
  // 4. lopsided
  s += p.poly([[44, 0], [50, -70], [92, -62], [88, 0]], { fill: 'stone' });
  s += p.poly([[42, -68], [98, -58], [76, -92]], { fill: 'coral' });
  s += p.win(58, -52, 14, 16) + p.win(60, -24, 14, 24, { fill: 'blue', bar: false });
  s += p.curve([[96, -30], [106, -34], [104, -46]], { sw: 3 }) + p.blob([[100, -46], [104, -54], [108, -46], [104, -42]], { fill: 'pond', sw: 1.6 });
  s += tag(p, 70, -76, 'Ofwat', 38);
  // 5. tiny, on stilts
  s += p.line([[118, 0], [122, -34]], { sw: 3 }) + p.line([[150, 0], [146, -34]], { sw: 3 });
  s += p.line([[158, 0], [152, -34]], { sw: 2 }) + p.line([[166, 0], [160, -34]], { sw: 2 });
  for (const y of [-8, -18, -28]) s += p.line([[157 - y * 0.18, y], [165 - y * 0.18, y]], { sw: 1.8 });
  s += p.rect(114, -70, 40, 36, { fill: 'sand' }) + p.poly([[108, -70], [160, -70], [134, -92]], { fill: 'lords' });
  s += p.win(126, -60, 16, 14);
  s += tag(p, 134, -42, 'EC', 22);
  return s;
}

export function stall(p, x, colour, i) {
  const h = 54 + (i % 2) * 6;
  let s = '';
  s += p.line([[x - 22, 0], [x - 22, -h]], { sw: 3 }) + p.line([[x + 22, 0], [x + 22, -h]], { sw: 3 });
  s += p.rect(x - 25, -26, 50, 22, { fill: 'wood', sw: 2.4 });
  // pamphlets
  s += p.rect(x - 19, -32, 11, 6, { fill: 'paper', sw: 1.5 }) + p.rect(x - 4, -34, 10, 8, { fill: 'paper', sw: 1.5 }) + p.rect(x + 9, -31, 10, 5, { fill: colour, sw: 1.5 });
  // striped, scalloped awning
  s += p.poly([[x - 30, -h], [x + 30, -h], [x + 24, -h - 22], [x - 24, -h - 22]], { fill: colour, sw: 2.6 });
  for (const dx of [-12, 12]) s += p.poly([[x + dx - 6, -h], [x + dx + 6, -h], [x + dx + 5, -h - 22], [x + dx - 5, -h - 22]], { fill: 'paper', sw: 1.6 });
  for (let k = 0; k < 5; k++) {
    const cx = x - 24 + k * 12;
    s += p.blob([[cx - 6, -h], [cx - 5, -h + 8], [cx, -h + 10], [cx + 5, -h + 8], [cx + 6, -h]], { fill: k % 2 ? 'paper' : colour, sw: 2 });
  }
  return s;
}

// the stalls step down the hill when the walk in front of them slopes
export function thinktanks(p, loc = {}) {
  const k = loc.slope || 0;
  const down = (x, inner) => (k ? `<g transform="translate(0 ${(x * k).toFixed(1)})">${inner}</g>` : inner);
  let s = '';
  ['blue', 'coral', 'mustard', 'teal', 'plum'].forEach((c, i) => { const x = -116 + i * 58; s += down(x, stall(p, x, c, i)); });
  // a bright idea
  let idea = p.line([[-150, 0], [-150, -70]], { sw: 3 });
  idea += `<circle class="glow" cx="-150" cy="-82" r="30" fill="url(#lampGlow)" stroke="none"/>`;
  idea += p.circ(-150, -82, 11, { fill: 'lampglass', sw: 2.4 }) + p.rect(-154, -72, 8, 6, { fill: 'grey', sw: 1.6 });
  return down(-150, idea) + s;
}
