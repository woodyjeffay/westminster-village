// The lie of the land, in tiles, seen corner-on (isometric).
//
// Positions use two handy measures instead of raw tile x/y:
//   u = tx − ty   runs left → right across the screen (16 px per step)
//   v = tx + ty   runs top → bottom down the screen (8 px per step)
// The Thames meanders down the middle of the screen, from top to bottom: its
// middle is at u = riverU(v). North is up, as in the real Westminster:
//   left bank, top to bottom: the train station, Whitehall (Downing Street
//   and the Cabinet Office, side by side), Westminster Bridge, then the Palace
//   (Big Ben, the Commons, the Lords and Victoria Tower in one range), with
//   Committee Corridor inland of it;
//   right bank: the Opposition, pressure groups, the Library, the quangos…
// The ground runs on past every edge, so the map fills the screen.


import { HIDDEN } from '../config/locations.js';
export const T = 16;          // world units per tile
export const LAND = 2;        // the top of a land tile (water sits lower)
export const WATER = -1;      // the top of the water
export const U_MAX = 26;      // how far the ground reaches left and right
export const V_MIN = -36, V_MAX = 86; // and up and down
export const BRIDGE_V = 24;   // where Westminster Bridge crosses

/** the middle of the river, as a u, for any v */
export const riverU = (v) => 6 * Math.sin(v / 13);
const RIVER_HALF = 2.3;
export const WALK = 3.8;      // the riverside walks reach this far from the middle

/**
 * The road over Westminster Bridge: straight across the river and its walks,
 * then wandering gently up and down as it heads off to each side of the map.
 */
export function roadV(u) {
  const d = Math.max(0, Math.abs(u - riverU(BRIDGE_V)) - 4);
  return BRIDGE_V + 2.2 * Math.sin(d / 4);
}

export const uvToWorld = (u, v) => [((u + v) / 2) * T, ((v - u) / 2) * T];
const worldToUV = (x, y) => [(x - y) / T, (x + y) / T];
const tileUV = (tx, ty) => [tx - ty, tx + ty + 1]; // the middle of a tile

// ── where everything stands ─────────────────────────────────────────────

// Two groups of buildings are joined end to end, so they're placed from one
// shared corner each (in world units; a building's drawing is twice its
// design size, so 2 world units per design unit).
const PALACE = uvToWorld(-2.75, 29.5);   // Big Ben's back corner, just below the bridge
const WHITEHALL = uvToWorld(-5, 1);      // the far end of Downing Street, far enough up that Big Ben doesn't hide it
// the station's platform edge sits on a row of tiles, so the track lines up
const RAIL_ROW = 1;
const STATION = [-272, RAIL_ROW * T - 32];

const joined = (corner, dx, dy) => { const [u, v] = worldToUV(corner[0] + dx, corner[1] + dy); return { u, v, side: -1, path: false }; };
/** on a bank (-1 left, +1 right), `dist` from the middle of the river */
const bank = (v, side, dist) => ({ u: riverU(v) + side * dist, v, side });

// Each place is the ground point under the middle of its building.
export const PLACES = {
  station: { ...joined(STATION, 30, 16), path: true },
  downing: joined(WHITEHALL, 12, 36),
  cabinet: joined(WHITEHALL, 12, 72 + 28),
  treasury: joined(WHITEHALL, 12, 128 + 32),
  palace: { u: -20, v: -1.5, side: -1, path: false },
  'supreme-court': { u: -22.5, v: 18, side: -1, path: false },
  'big-ben': joined(PALACE, 12, 12),
  commons: joined(PALACE, 12, 28 + 32),
  lords: joined(PALACE, 12, 92 + 30),
  committees: { u: -17.5, v: 28, side: -1, path: false },
  'your-office': bank(55, -1, 9),
  opposition: bank(1, 1, 9),
  pressure: bank(15, 1, 10),
  signpost: bank(30, 1, 5.6),
  library: bank(40, 1, 9),
  quangos: bank(52, 1, 9.5),
  planning: bank(68, 1, 11),
};

export const placeUV = (id) => [PLACES[id].u, PLACES[id].v];
/** a place's ground point in world units */
export const placeAt = (id) => uvToWorld(...placeUV(id));

// things on the map that aren't places you can visit
export const PIER = bank(47, -1, 1.4);
export const POND = { ...bank(68, -1, 13), r: 2.6 };
export const pondUV = () => [POND.u, POND.v];
/** where the train waits: the middle of the track, beside the platform */
export const TRAIN = [STATION[0] + 26, RAIL_ROW * T + 8];

/** every tile on the map, by "tx,ty": 'grass', 'path', 'water', 'bridge', 'pond' or 'rail' */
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
    if (Math.hypot((u - POND.u) * 1.1, v - POND.v) <= POND.r * 1.25) kind = 'pond';
    kinds.set(key(tx, ty), kind);
  }
  const pave = (x, y) => { const k = key(Math.floor(x / T), Math.floor(y / T)); if (kinds.get(k) === 'grass') kinds.set(k, 'path'); };
  /** a path straight across the screen at v, from u0 to u1 */
  const across = (v, u0, u1) => {
    for (let u = Math.min(u0, u1); u <= Math.max(u0, u1); u += 0.5) for (const dv of [-0.6, 0.6]) pave(...uvToWorld(u, v + dv));
  };
  /** a paved strip, given in world units from a corner */
  const strip = (corner, x0, y0, x1, y1) => {
    for (let x = corner[0] + x0; x <= corner[0] + x1; x += 8) for (let y = corner[1] + y0; y <= corner[1] + y1; y += 8) pave(x, y);
  };
  // a path from each building across to its riverside walk
  for (const [id, p] of Object.entries(PLACES)) {
    if (p.path === false || HIDDEN.has(id)) continue; // no path to a place that's off the map
    across(p.v, p.u, riverU(p.v) + p.side * (WALK - 0.5));
  }
  // forecourts along the fronts of the Palace and Whitehall, each joined to the walk
  strip(PALACE, 28, -8, 44, 184);
  across(31.5, -1, riverU(31.5) - WALK + 0.5);
  strip(WHITEHALL, 28, -8, 44, 200);
  across(3, -3, riverU(3) - WALK + 0.5);
  /** a path straight down the screen at u, from v0 to v1 */
  const down = (u, v0, v1) => { for (let v = Math.min(v0, v1); v <= Math.max(v0, v1); v += 0.5) for (const du of [-0.6, 0.6]) pave(...uvToWorld(u + du, v)); };
  // the Mall: from Buckingham Palace's gates across to Whitehall and the river
  across(-1, PLACES.palace.u + 2, riverU(-1) - WALK + 0.5);
  // the Supreme Court's steps lead down to the bridge road
  const sc = PLACES['supreme-court'];
  across(sc.v + 0.4, sc.u + 1.5, sc.u + 4);
  down(sc.u + 4, sc.v + 0.4, roadV(sc.u + 4));
  // Committee Corridor: a path along its front, and on towards the Palace
  const c = PLACES.committees;
  for (let i = -3.5; i <= 4.5; i += 0.5) pave(...uvToWorld(c.u + i - 1, c.v + i + 1));
  across(c.v + 4.6, c.u + 3.4, -8.6);
  // the railway: one straight row of tiles from the station off the edge of the map
  for (let tx = lo; tx * T < STATION[0] + 68; tx++) if (kinds.has(key(tx, RAIL_ROW))) kinds.set(key(tx, RAIL_ROW), 'rail');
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
