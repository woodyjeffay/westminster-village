// The felt-tip pen. Everything on the map is drawn through these helpers so
// that every edge gets the same slightly wobbly, hand-drawn line.
// Wobble is seeded, so the map is identical on every load.

import { PALETTE } from '../config/palette.js';

export const col = (c) => (c in PALETTE ? `var(--c-${c})` : c);

export function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function mulberry(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (n) => Math.round(n * 10) / 10;
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

export function pen(seed, wob = 1.3) {
  const rnd = mulberry(hash(String(seed)));
  const j = (a) => (rnd() * 2 - 1) * a;

  // one hand-drawn edge from a to b (the path is already at a)
  const edge = (a, b, w, step = 30) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const n = Math.max(1, Math.round(len / step));
    const amp = Math.min(w, len * 0.07);
    const cs = [];
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, o = j(amp);
      cs.push([a[0] + dx * t + nx * o, a[1] + dy * t + ny * o]);
    }
    let d = '';
    for (let i = 0; i < n; i++) {
      const c = cs[i], e = i < n - 1 ? mid(c, cs[i + 1]) : b;
      d += `Q${f(c[0])} ${f(c[1])} ${f(e[0])} ${f(e[1])}`;
    }
    return d;
  };

  const polyD = (pts, closed = true, w = wob) => {
    const P = pts.map(([x, y]) => [x + j(w * 0.55), y + j(w * 0.55)]);
    let d = `M${f(P[0][0])} ${f(P[0][1])}`;
    for (let i = 0; i < P.length - 1; i++) d += edge(P[i], P[i + 1], w);
    if (closed) d += edge(P[P.length - 1], P[0], w) + 'Z';
    return d;
  };

  const smoothD = (pts, closed = true, w = 0) => {
    const P = w ? pts.map(([x, y]) => [x + j(w), y + j(w)]) : pts;
    const n = P.length;
    if (closed) {
      const s = mid(P[n - 1], P[0]);
      let d = `M${f(s[0])} ${f(s[1])}`;
      for (let i = 0; i < n; i++) {
        const e = mid(P[i], P[(i + 1) % n]);
        d += `Q${f(P[i][0])} ${f(P[i][1])} ${f(e[0])} ${f(e[1])}`;
      }
      return d + 'Z';
    }
    let d = `M${f(P[0][0])} ${f(P[0][1])}`;
    for (let i = 1; i < n - 1; i++) {
      const e = i === n - 2 ? P[n - 1] : mid(P[i], P[i + 1]);
      d += `Q${f(P[i][0])} ${f(P[i][1])} ${f(e[0])} ${f(e[1])}`;
    }
    if (n === 2) d += `L${f(P[1][0])} ${f(P[1][1])}`;
    return d;
  };

  const ring = (cx, cy, rx, ry, w) => {
    const n = Math.min(26, Math.max(8, Math.round((rx + ry) * 0.28) + 5));
    const a0 = rnd() * 6.28;
    const amp = Math.min(w, Math.min(rx, ry) * 0.09);
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / n) * Math.PI * 2;
      pts.push([cx + Math.cos(a) * (rx + j(amp)), cy + Math.sin(a) * (ry + j(amp))]);
    }
    return pts;
  };

  const path = (d, o = {}) => {
    const { fill = 'none', sw, stroke, cls, op, extra = '' } = o;
    return `<path d="${d}" style="fill:${col(fill)}${stroke ? `;stroke:${col(stroke)}` : ''}"` +
      `${sw != null ? ` stroke-width="${sw}"` : ''}${cls ? ` class="${cls}"` : ''}` +
      `${op != null ? ` opacity="${op}"` : ''}${extra ? ' ' + extra : ''}/>`;
  };

  const api = {
    rnd, j, path, polyD, smoothD,
    /** closed wobbly polygon */
    poly: (pts, o = {}) => path(polyD(pts, true, o.wob ?? wob), o),
    /** open wobbly polyline */
    line: (pts, o = {}) => path(polyD(pts, false, o.wob ?? wob), o),
    rect: (x, y, w, h, o = {}) => path(polyD([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], true, o.wob ?? wob), o),
    circ: (cx, cy, r, o = {}) => path(smoothD(ring(cx, cy, r, r, o.wob ?? wob), true), o),
    ell: (cx, cy, rx, ry, o = {}) => path(smoothD(ring(cx, cy, rx, ry, o.wob ?? wob), true), o),
    /** closed smooth blob through control points */
    blob: (pts, o = {}) => path(smoothD(pts, true, o.wob ?? 0), o),
    /** open smooth curve through control points */
    curve: (pts, o = {}) => path(smoothD(pts, false, o.wob ?? 0), o),
    dot: (cx, cy, r = 1.7, fill = 'ink') => `<circle cx="${f(cx)}" cy="${f(cy)}" r="${r}" style="fill:${col(fill)}" stroke="none"/>`,
    /** a window: lit at night. `arch` gives a pointed top. */
    win: (x, y, w, h, o = {}) => {
      const { arch = false, bar = true, fill = 'win' } = o;
      const pts = arch
        ? [[x, y + h], [x, y + w * 0.55], [x + w * 0.16, y + w * 0.16], [x + w / 2, y], [x + w * 0.84, y + w * 0.16], [x + w, y + w * 0.55], [x + w, y + h]]
        : [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
      let s = path(polyD(pts, true, 0.7), { fill, sw: 2.2, cls: 'win' });
      if (bar) s += path(polyD([[x + w / 2, y + (arch ? 3 : 0)], [x + w / 2, y + h]], false, 0.5), { sw: 1.5, op: 0.55 });
      return s;
    },
    text: (x, y, str, o = {}) => {
      const { size = 14, fill = 'ink', anchor = 'middle', rot = 0, cls = '' } = o;
      return `<text x="${x}" y="${y}" class="hand ${cls}" font-size="${size}" text-anchor="${anchor}" style="fill:${col(fill)}"${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}>${str}</text>`;
    },
  };
  return api;
}

export const g = (inner, attrs = '') => `<g ${attrs}>${inner}</g>`;
export const at = (x, y, inner, rot = 0, attrs = '') =>
  `<g transform="translate(${f(x)} ${f(y)})${rot ? ` rotate(${rot})` : ''}" ${attrs}>${inner}</g>`;
