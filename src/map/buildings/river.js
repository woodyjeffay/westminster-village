// The pier (the clickable doorway to the Thames) and the boats.

export function pier(p) {
  let s = '';
  for (const x of [-26, 26]) for (const y of [8, 44]) s += p.line([[x, y - 12], [x, y + 12]], { sw: 5 });
  s += p.rect(-30, -14, 60, 62, { fill: 'wood' });
  for (const y of [-2, 10, 22, 34]) s += p.line([[-28, y], [28, y]], { sw: 1.8, op: 0.45 });
  // ticket hut
  s += p.rect(-22, -44, 34, 34, { fill: 'paper2' }) + p.poly([[-28, -44], [18, -44], [-5, -66]], { fill: 'thames' });
  s += p.win(-15, -36, 20, 14, { bar: false });
  // life ring
  s += p.circ(26, -22, 9, { fill: 'coral', sw: 2.2 }) + p.circ(26, -22, 3.6, { fill: 'paper2', sw: 1.6, wob: 0.2 });
  s += p.line([[20, -4], [20, -34]], { sw: 2.6 });
  return s;
}

// kind: 'bill' | 'si' | 'petition' | 'big'
export function boat(p, kind, colour = 'commons') {
  let s = '';
  if (kind === 'bill') {
    // a paper-boat sort of sailing boat with a flag in the House's colour
    s += p.line([[0, -10], [0, -58]], { sw: 2.8 });
    s += p.poly([[3, -54], [28, -18], [3, -18]], { fill: 'paper', sw: 2.4 });
    s += p.poly([[-3, -46], [-20, -18], [-3, -18]], { fill: 'paper2', sw: 2.4 });
    s += `<g class="flag">${p.poly([[0, -58], [-16, -63], [0, -68]], { fill: colour, sw: 1.8 })}</g>`;
    s += p.poly([[-34, -14], [36, -14], [26, 2], [-26, 2]], { fill: 'wood' });
    s += p.line([[-28, -6], [30, -6]], { sw: 1.8, stroke: colour });
  } else if (kind === 'si') {
    // a busy little tug
    s += p.rect(-8, -30, 20, 18, { fill: 'paper2', sw: 2.4 }) + p.win(-3, -26, 10, 8, { bar: false });
    s += p.rect(-22, -38, 9, 26, { fill: 'mustard', sw: 2.4 }) + p.line([[-22, -32], [-13, -32]], { sw: 2.4 });
    s += `<g class="smoke">${p.circ(-18, -47, 4.5, { fill: 'cloud', sw: 1.6 })}${p.circ(-24, -58, 6, { fill: 'cloud', sw: 1.6 })}</g>`;
    s += p.poly([[-30, -14], [30, -14], [22, 2], [-24, 2]], { fill: 'mustard' });
  } else if (kind === 'petition') {
    // a rowing boat carrying a rolled-up petition
    s += p.poly([[-26, -10], [26, -10], [18, 2], [-18, 2]], { fill: 'coral' });
    s += p.rect(-9, -18, 20, 8, { fill: 'paper', sw: 1.8 }) + p.circ(-9, -14, 4, { fill: 'paper', sw: 1.8, wob: 0.2 }) + p.line([[2, -18], [2, -10]], { sw: 2, stroke: 'lords' });
    s += p.line([[-14, -12], [-30, 2]], { sw: 2.4 }) + p.line([[14, -12], [30, 2]], { sw: 2.4 });
  } else {
    // a big steamer for petitions that pass a threshold
    s += p.rect(-30, -34, 60, 22, { fill: 'paper', sw: 2.6 });
    for (const x of [-22, -8, 6, 20]) s += p.circ(x, -23, 3.6, { fill: 'win', sw: 1.6, wob: 0.2, cls: 'win' });
    s += p.rect(-14, -58, 12, 24, { fill: 'coral', sw: 2.4 }) + p.rect(6, -52, 11, 18, { fill: 'coral', sw: 2.4 });
    s += `<g class="smoke">${p.circ(-8, -68, 6, { fill: 'cloud', sw: 1.6 })}${p.circ(-15, -82, 8, { fill: 'cloud', sw: 1.6 })}</g>`;
    s += p.poly([[-54, -14], [58, -14], [44, 4], [-44, 4]], { fill: 'lords' });
    s += p.line([[-46, -5], [50, -5]], { sw: 2, stroke: 'gold' });
    s += p.line([[34, -14], [34, -62]], { sw: 2.2 }) + `<g class="flag">${p.poly([[34, -62], [54, -56], [34, -50]], { fill: 'gold', sw: 1.8 })}</g>`;
  }
  // a little bow wave
  s += p.curve([[-36, 5], [-20, 9], [0, 6], [20, 9], [38, 5]], { sw: 2, stroke: 'ripple' });
  return s;
}
