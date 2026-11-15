// Little chunky characters: big heads, tiny bodies, dot eyes.
// All are drawn with their feet at (0,0).

export function person(p, o = {}) {
  const { coat = 'blue', skin = 'skin1', hair = 'woodDark', hat, box, folder, bow, badge } = o;
  let s = '';
  s += p.line([[-4, -1], [-4, -9]], { sw: 3 }) + p.line([[4, -1], [4, -9]], { sw: 3 });
  s += p.poly([[-10, -7], [10, -7], [7.5, -25], [-7.5, -25]], { fill: coat, sw: 2.6, wob: 0.8 });
  if (bow) s += p.poly([[-4, -24], [0, -22], [4, -24], [4, -19], [0, -21], [-4, -19]], { fill: 'paper', sw: 1.4, wob: 0.3 });
  if (badge) s += p.circ(4, -15, 2.2, { fill: 'gold', sw: 1.2 });
  if (box) {
    s += p.rect(8, -19, 14, 10, { fill: 'redbox', sw: 2.2, wob: 0.6 });
    s += p.line([[12, -19], [15, -22.5], [18, -19]], { sw: 1.8, wob: 0.3 }) + p.dot(15, -14, 1.2, 'gold');
  }
  if (folder) s += p.rect(-20, -20, 11, 13, { fill: folder, sw: 2, wob: 0.6 });
  s += p.circ(0, -35, 12.5, { fill: skin, sw: 2.6, wob: 0.8 });
  if (hat === 'top') {
    s += p.rect(-8, -62, 16, 16, { fill: 'iron', sw: 2.2, wob: 0.5 }) + p.line([[-13, -46], [13, -46]], { sw: 3.4, wob: 0.4 });
  } else if (hat === 'bobble') {
    s += p.blob([[-12, -39], [-9, -50], [0, -53], [9, -50], [12, -39]], { fill: hair, sw: 2.2 }) + p.circ(0, -54, 3.4, { fill: 'paper', sw: 1.6 });
  } else {
    s += p.blob([[-12.5, -37], [-10, -47], [0, -50], [10, -47], [12.5, -37], [5, -42], [-5, -42]], { fill: hair, sw: 2.2 });
  }
  s += p.dot(-4.2, -33.5, 1.7) + p.dot(4.2, -33.5, 1.7);
  s += p.curve([[-2.5, -28.5], [0, -27.3], [2.5, -28.5]], { sw: 1.4 });
  return s;
}

export function pigeon(p) {
  let s = '';
  s += p.line([[-2, 0], [-2, -5]], { sw: 1.8, stroke: 'coral' }) + p.line([[3, 0], [3, -5]], { sw: 1.8, stroke: 'coral' });
  s += p.blob([[-14, -9], [-9, -16], [1, -18], [9, -14], [12, -7], [4, -4], [-6, -4]], { fill: 'grey', sw: 2.4 });
  s += p.circ(8, -19, 6.2, { fill: 'grey', sw: 2.4, wob: 0.4 });
  s += p.poly([[13.5, -20], [19, -18], [13.5, -16.5]], { fill: 'mustard', sw: 1.5, wob: 0.2 });
  s += p.curve([[-7, -10], [-1, -13.5], [5, -9.5]], { sw: 1.8 });
  s += p.dot(9.6, -20.4, 1.4);
  return s;
}

export function cat(p) {
  let s = '';
  s += p.curve([[-13, -5], [-22, -8], [-24, -18], [-18, -24]], { sw: 5 });
  s += p.curve([[-13, -5], [-22, -8], [-24, -18], [-18, -24]], { sw: 2, stroke: 'wood' });
  s += p.blob([[-15, 0], [-15, -13], [-5, -19], [6, -14], [9, 0]], { fill: 'paper', sw: 2.5 });
  s += p.blob([[-12, -12], [-6, -17], [0, -14], [-5, -9]], { fill: 'wood', sw: 1.6 });
  s += p.poly([[-3, -27], [-1, -37], [5, -31]], { fill: 'wood', sw: 2.2, wob: 0.3 });
  s += p.poly([[8, -31], [14, -37], [15, -27]], { fill: 'wood', sw: 2.2, wob: 0.3 });
  s += p.circ(6, -22, 10.5, { fill: 'paper', sw: 2.5, wob: 0.5 });
  s += p.dot(2.4, -22.5, 1.6) + p.dot(9.8, -22.5, 1.6);
  s += p.poly([[5, -19.4], [7.2, -19.4], [6.1, -17.8]], { fill: 'pink', sw: 1, wob: 0.1 });
  s += p.line([[-1, -18.5], [-7, -19.5]], { sw: 1, wob: 0.2 }) + p.line([[13, -18.5], [19, -19.5]], { sw: 1, wob: 0.2 });
  return s;
}

export function duck(p) {
  let s = '';
  s += p.blob([[-11, -2], [-12, -9], [-3, -11], [8, -9], [11, -3], [0, 0]], { fill: 'paper', sw: 2.2 });
  s += p.circ(8, -13, 5.2, { fill: 'leaf2', sw: 2.2, wob: 0.3 });
  s += p.poly([[12.5, -14], [18, -12.5], [12.5, -11]], { fill: 'mustard', sw: 1.4, wob: 0.2 });
  s += p.dot(9.2, -14.2, 1.2);
  return s;
}

const DRAW = {
  pigeon: (p) => pigeon(p),
  cat: (p) => cat(p),
  duck: (p) => duck(p),
  doorkeeper: (p) => person(p, { coat: 'iron', skin: 'skin2', hair: 'grey', bow: true, badge: true }),
  servant: (p, c) => person(p, { coat: c.coat || 'roof', skin: c.skin || 'skin1', hair: c.hair || 'woodDark', box: true }),
  witness: (p, c) => person(p, { coat: c.coat || 'plum', skin: c.skin || 'skin1', hair: c.hair || 'woodDark', folder: c.folder || 'paper', hat: c.hat }),
  walker: (p, c) => person(p, c),
};

export function drawCharacter(p, c) {
  return (DRAW[c.kind] || DRAW.walker)(p, c);
}
