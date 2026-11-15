// Street furniture and greenery: trees, lamps, strings of bulbs, the statue.

import { pigeon } from './sprites.js';
import { at } from './helpers.js';

export function tree(p, kind = 'round', s = 1) {
  let o = '';
  const leaf = ['leaf', 'leaf2', 'leaf3'][Math.floor(p.rnd() * 3)];
  if (kind === 'bush') {
    o += p.blob([[-20, 0], [-22, -12], [-12, -22], [0, -18], [10, -26], [22, -14], [20, 0]], { fill: leaf, sw: 2.8 });
    o += p.curve([[-8, -8], [-2, -13], [4, -8]], { sw: 1.8, op: 0.4 });
  } else if (kind === 'tall') {
    o += p.rect(-4, -22, 8, 22, { fill: 'woodDark', sw: 2.6 });
    o += p.blob([[-17, -18], [-21, -46], [-12, -76], [0, -90], [12, -76], [21, -46], [17, -18]], { fill: leaf });
    o += p.curve([[-7, -40], [0, -47], [7, -40]], { sw: 1.8, op: 0.4 }) + p.curve([[-5, -62], [0, -67], [5, -62]], { sw: 1.8, op: 0.4 });
  } else {
    o += p.rect(-5, -26, 10, 26, { fill: 'woodDark', sw: 2.6 });
    o += p.blob([[-26, -22], [-34, -42], [-24, -62], [-6, -72], [14, -70], [30, -56], [32, -36], [22, -22], [0, -18]], { fill: leaf, wob: 2 });
    o += p.curve([[-14, -40], [-6, -48], [2, -40]], { sw: 1.8, op: 0.4 }) + p.curve([[6, -52], [13, -58], [20, -51]], { sw: 1.8, op: 0.4 });
  }
  return s === 1 ? o : `<g transform="scale(${s})">${o}</g>`;
}

export function lamp(p) {
  let s = '';
  s += `<ellipse class="glow" cx="0" cy="2" rx="46" ry="15" fill="url(#lampGlow)" stroke="none" opacity=".7"/>`;
  s += p.line([[0, 0], [0, -58]], { sw: 4.2, wob: 0.6 });
  s += p.line([[-6, 0], [6, 0]], { sw: 4.2 });
  s += p.line([[-9, -58], [9, -58]], { sw: 3 });
  s += p.poly([[-8, -59], [8, -59], [6, -75], [-6, -75]], { fill: 'lampglass', sw: 2.4, wob: 0.5 });
  s += p.poly([[-9, -75], [9, -75], [0, -84]], { fill: 'iron', sw: 2.2, wob: 0.4 });
  s += `<circle class="glow" cx="0" cy="-67" r="50" fill="url(#lampGlow)" stroke="none"/>`;
  return s;
}

const BULBS = ['lamp', 'coral', 'paper', 'ripple', 'lamp', 'pink'];

// a sagging string of twinkling bulbs between two lamp tops
export function bulbString(p, a, b, sag = 20) {
  const [x1, y1] = a, [x2, y2] = b;
  const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2 + sag * 2;
  let s = `<path d="M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}" stroke-width="1.8" fill="none"/>`;
  const n = Math.max(3, Math.round(Math.hypot(x2 - x1, y2 - y1) / 21));
  for (let i = 1; i < n; i++) {
    const t = i / n, u = 1 - t;
    const x = u * u * x1 + 2 * u * t * cx + t * t * x2;
    const y = u * u * y1 + 2 * u * t * cy + t * t * y2 + 3.5;
    const c = BULBS[Math.floor(p.rnd() * BULBS.length)];
    s += `<circle class="bulb" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.6" style="fill:var(--c-${c});animation-delay:-${(p.rnd() * 3).toFixed(2)}s" stroke-width="1.5"/>`;
  }
  return s;
}

export function statue(p) {
  let s = p.rect(-17, -30, 34, 30, { fill: 'stone' }) + p.rect(-21, -36, 42, 8, { fill: 'stone2', sw: 2.6 }) + p.rect(-22, -6, 44, 6, { fill: 'stone2', sw: 2.4 });
  s += p.poly([[-10, -36], [10, -36], [7, -60], [-7, -60]], { fill: 'grey', sw: 2.6 });
  s += p.line([[7, -54], [17, -46]], { sw: 3 }) + p.line([[17, -46], [17, -30]], { sw: 2 });
  s += p.circ(0, -70, 11, { fill: 'grey', sw: 2.6 });
  s += p.dot(-3.5, -69, 1.5) + p.dot(3.5, -69, 1.5);
  s += at(-4, -80, pigeon(p), 0, 'class="hop"');
  return s;
}

export function bench(p) {
  return p.rect(-16, -12, 32, 5, { fill: 'wood', sw: 2 }) + p.rect(-16, -20, 32, 5, { fill: 'wood', sw: 2 }) +
    p.line([[-12, -7], [-12, 0]], { sw: 2.4 }) + p.line([[12, -7], [12, 0]], { sw: 2.4 });
}

// Nelson-ish column that caps the far end of Whitehall
export function column(p) {
  let s = p.rect(-20, -16, 40, 16, { fill: 'stone2' });
  s += p.rect(-7, -98, 14, 84, { fill: 'stone' }) + p.rect(-11, -104, 22, 8, { fill: 'stone2', sw: 2.4 });
  s += p.poly([[-5, -104], [5, -104], [4, -119], [-4, -119]], { fill: 'grey', sw: 2.2 }) + p.circ(0, -124, 5.5, { fill: 'grey', sw: 2.2 });
  return s;
}
