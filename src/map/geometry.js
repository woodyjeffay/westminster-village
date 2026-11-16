// The shape of the Thames. Everything that follows the river (its banks, the
// north-bank walk, lamps, boats, the bridge) is worked out from this one line.
// Each point is [x, y, half-width]; the river flows from the first to the last.

export const RIVER = [
  [60, 176, 40], [62, 300, 56], [112, 462, 74], [228, 606, 84], [388, 712, 88],
  [640, 748, 90], [1100, 746, 90], [1290, 704, 88], [1430, 640, 86],
  [1620, 600, 86], [1850, 590, 86], [2100, 628, 88], [2400, 660, 90], [3000, 664, 90],
];

const mid = (a, b) => a.map((v, i) => (v + b[i]) / 2);

// sample the same smooth curve the pen draws (quadratics through midpoints)
function dense(P, k = 12) {
  const out = [];
  const n = P.length;
  for (let i = 1; i < n - 1; i++) {
    const a = i === 1 ? P[0] : mid(P[i - 1], P[i]);
    const b = i === n - 2 ? P[n - 1] : mid(P[i], P[i + 1]);
    for (let j = 0; j < k; j++) {
      const t = j / k, u = 1 - t;
      out.push(a.map((v, d) => u * u * v + 2 * u * t * P[i][d] + t * t * b[d]));
    }
  }
  out.push(P[n - 1]);
  return out;
}

/** dense centre line: { x, y, hw, nx, ny (unit normal pointing to the north bank), s (distance along) } */
export const CENTRE = (() => {
  const pts = dense(RIVER);
  let s = 0;
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    if (i) s += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
    return { x: p[0], y: p[1], hw: p[2], nx: dy / len, ny: -dx / len, s };
  });
})();

/** a point beside the river: side +1 = north bank, -1 = south bank; `extra` px beyond the water's edge */
export const bank = (c, side = 1, extra = 0) => [c.x + c.nx * side * (c.hw + extra), c.y + c.ny * side * (c.hw + extra)];

/** index of the centre-line point nearest to x (searching downstream of `from`) */
export function nearX(x, from = 0) {
  let best = from;
  for (let i = from; i < CENTRE.length; i++) if (Math.abs(CENTRE[i].x - x) < Math.abs(CENTRE[best].x - x)) best = i;
  return best;
}

const r1 = (n) => Math.round(n * 10) / 10;
export const lineD = (pts) => 'M' + pts.map((p) => `${r1(p[0])} ${r1(p[1])}`).join('L');

export const RIVER_D = lineD([...CENTRE.map((c) => bank(c, 1)), ...CENTRE.map((c) => bank(c, -1)).reverse()]) + 'Z';

// boats sail from just below the horizon to off the right-hand edge
const sail = CENTRE.filter((c) => c.y > 236 && c.x < 2600);
export const SAIL_D = lineD(sail.map((c) => [c.x, c.y]));

// where the Palace's riverside begins, and where the bridge crosses
export const TROUGH = nearX(470, 30);
export const BRIDGE_AT = nearX(1372, TROUGH);
export const BRIDGE = (() => {
  const c = CENTRE[BRIDGE_AT];
  return { head: bank(c, 1, 44), foot: bank(c, -1, 44), nx: c.nx, ny: c.ny };
})();

/** points along the north bank, every `gap` px, from the Palace to the right-hand edge */
export function northBankEvery(gap, extra, maxX = 2360) {
  const out = [];
  let next = CENTRE[TROUGH].s + 30;
  for (let i = TROUGH; i < CENTRE.length && CENTRE[i].x < maxX; i++) {
    if (CENTRE[i].s >= next) { out.push(bank(CENTRE[i], 1, extra)); next += gap; }
  }
  return out;
}

// the walk along the north bank
export const NORTH_WALK = [
  [560, 322], [420, 326], [336, 400], [372, 520], [430, 590],
  ...CENTRE.filter((c, i) => i >= TROUGH && i % 4 === 0).map((c) => bank(c, 1, 31)),
];

// ── the south-bank walk: runs parallel to the river, SOUTH_OFF px from the water ──
export const SOUTH_OFF = 260;
const southPts = CENTRE.filter((c, i) => i % 4 === 0 || i === CENTRE.length - 1)
  .map((c) => bank(c, -1, SOUTH_OFF))
  .filter((p) => p[1] > 236);
export const SOUTH_WALK = [...southPts, [3600, southPts[southPts.length - 1][1]]];

const SOUTH_DENSE = CENTRE.map((c) => bank(c, -1, SOUTH_OFF));

/** where the south walk is at a given x: { y, slope } (slope = dy/dx) */
export function southWalkAt(x) {
  let i = 1;
  while (i < SOUTH_DENSE.length - 1 && SOUTH_DENSE[i][0] < x) i++;
  const [x0, y0] = SOUTH_DENSE[i - 1], [x1, y1] = SOUTH_DENSE[i];
  const slope = (y1 - y0) / (x1 - x0 || 1);
  return { y: y0 + (x - x0) * slope, slope };
}

/** points every `gap` px along the south walk, `extra` px further from the river than its centre line */
export function southWalkEvery(gap, extra, minX = -400, maxX = 2300) {
  const out = [];
  let walked = 0, next = 0, prev = null;
  for (const c of CENTRE) {
    const w = bank(c, -1, SOUTH_OFF);
    if (prev) walked += Math.hypot(w[0] - prev[0], w[1] - prev[1]);
    prev = w;
    const p = bank(c, -1, SOUTH_OFF + extra);
    if (p[0] < minX || p[0] > maxX || p[1] < 260) { next = walked; continue; }
    if (walked >= next) { out.push(p); next = walked + gap; }
  }
  return out;
}

// the road from the south walk up onto the bridge
export const BRIDGE_APPROACH = (() => {
  const c = CENTRE[BRIDGE_AT];
  return [bank(c, -1, SOUTH_OFF), bank(c, -1, 150), BRIDGE.foot];
})();
