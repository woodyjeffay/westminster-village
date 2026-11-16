// The lie of the land, in tiles, seen corner-on (isometric).
//
// Positions use two handy measures instead of raw tile x/y:
//   u = tx − ty   runs left → right across the screen (16 px per step)
//   v = tx + ty   runs top → bottom down the screen (8 px per step)
// The Thames meanders down the middle of the screen, from top to bottom: its
// middle is at u = riverU(v). The Palace and Whitehall line the left bank;
// the south-bank buildings line the right. The ground runs on past every
// edge, so the map fills the screen however you pan.

export const T = 16;          // world units per tile
export const LAND = 2;        // the top of a land tile (water sits lower)
export const WATER = -1;      // the top of the water
export const U_MAX = 26;      // how far the ground reaches left and right
export const V_MIN = -26, V_MAX = 132; // and up and down
export const BRIDGE_V = 63;   // where Westminster Bridge crosses

/** the middle of the river, as a u, for any v */
export const riverU = (v) => 6 * Math.sin(v / 13);
const RIVER_HALF = 2.3;

/**
 * The road over Westminster Bridge: straight across the river and its walks,
 * then wandering gently up and down as it heads off to each side of the map.
 */
export function roadV(u) {
  const d = Math.max(0, Math.abs(u - riverU(BRIDGE_V)) - 4);
  return BRIDGE_V + 3 * Math.sin(d / 4);
}
export const WALK = 3.8;      // the riverside walks reach this far from the middle

// Where each building stands: v down the map, which bank (-1 left, +1 right)
// and how far from the middle of the river. Evenly spaced down each bank.
export const PLACES = {
  lords: { v: 12, side: -1, dist: 9 },
  commons: { v: 31, side: -1, dist: 9 },
  thames: { v: 37, side: -1, dist: 1.4 },
  committees: { v: 41, side: -1, dist: 15 },
  'big-ben': { v: 55, side: -1, dist: 5.6 },
  downing: { v: 78, side: -1, dist: 8.5 },
  cabinet: { v: 94, side: -1, dist: 9 },
  thinktanks: { v: 14, side: 1, dist: 9 },
  library: { v: 30, side: 1, dist: 9 },
  quangos: { v: 43, side: 1, dist: 9.5 },
  planning: { v: 57, side: 1, dist: 10 },
  signpost: { v: 69, side: 1, dist: 5.6 },
  opposition: { v: 80, side: 1, dist: 9 },
  'your-office': { v: 96, side: 1, dist: 9 },
};

export const uvToWorld = (u, v) => [((u + v) / 2) * T, ((v - u) / 2) * T];
const tileUV = (tx, ty) => [tx - ty, tx + ty + 1]; // the middle of a tile

export function placeUV(id) {
  const p = PLACES[id];
  return [riverU(p.v) + p.side * p.dist, p.v];
}
/** a place's ground point in world units */
export const placeAt = (id) => uvToWorld(...placeUV(id));

// a duck pond in a little park on the right bank, between Planning and the Opposition
export const POND = { v: 71, side: 1, dist: 16, r: 2.6 };
export const pondUV = () => [riverU(POND.v) + POND.side * POND.dist, POND.v];

/** every tile on the map, by "tx,ty": 'grass', 'path', 'water', 'bridge' or 'pond' */
export const TILES = (() => {
  const kinds = new Map();
  const key = (tx, ty) => `${tx},${ty}`;
  const lo = Math.floor((V_MIN - U_MAX - 2) / 2) - 1, hi = Math.ceil((V_MAX + U_MAX + 2) / 2) + 1;
  for (let tx = lo; tx <= hi; tx++) for (let ty = lo; ty <= hi; ty++) {
    const [u, v] = tileUV(tx, ty);
    if (Math.abs(u) > U_MAX + 2 || v < V_MIN || v > V_MAX) continue;
    const d = Math.abs(u - riverU(v));
    let kind = 'grass';
    if (d <= RIVER_HALF) kind = Math.abs(v - BRIDGE_V) <= 1.2 ? 'bridge' : 'water';
    else if (d <= WALK) kind = 'path';
    else if (Math.abs(v - roadV(u)) <= 1.2) kind = 'path'; // the road over the bridge, right across the map
    const [pu, pv] = pondUV();
    if (Math.hypot((u - pu) * 1.1, v - pv) <= POND.r * 1.25) kind = 'pond';
    kinds.set(key(tx, ty), kind);
  }
  // a path from each building down to the riverside walk
  for (const [id, p] of Object.entries(PLACES)) {
    if (id === 'thames') continue;
    for (let d = p.dist; d > WALK - 0.5; d -= 0.5) {
      for (const dv of [-0.6, 0.6]) {
        const u = riverU(p.v + dv) + p.side * d;
        const [x, y] = uvToWorld(u, p.v + dv);
        const k = key(Math.floor(x / T), Math.floor(y / T));
        if (kinds.get(k) === 'grass') kinds.set(k, 'path');
      }
    }
  }
  return kinds;
})();

export const kindAt = (tx, ty) => TILES.get(`${tx},${ty}`);
export const isWet = (kind) => kind === 'water' || kind === 'pond';

/** points down the middle of the river, for the boats to follow (world units) */
export function riverLine(step = 0.5) {
  const pts = [];
  for (let v = V_MIN + 4; v <= V_MAX - 4; v += step) pts.push(uvToWorld(riverU(v), v));
  return pts;
}
