// Getting about on foot: which tiles you can walk on, and the way from one
// point to another. Paths, grass and the bridge are walkable; water, the
// pond, the railway and every building's footprint aren't. So the way across
// the river is always over Westminster Bridge.
//
// Points are in world units (see world.js); `toScreen`/`fromScreen` convert.

import { T, LAND, TILES, kindAt, BRIDGE_V, riverU, uvToWorld } from './world.js';
import { project } from './kit.js';

const DECK = LAND + 7, STEP = LAND + 3; // the bridge's deck, and the steps up to it
const BRIDGE_REACH = 3.4; // from the middle of the river to the foot of the bridge's steps, along it (in u)
const tileOf = (wx, wy) => [Math.floor(wx / T), Math.floor(wy / T)];
const centre = (tx, ty) => [tx * T + T / 2, ty * T + T / 2];
const key = (tx, ty) => `${tx},${ty}`;
const EIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const nearBridge = (tx, ty) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => kindAt(tx + dx, ty + dy) === 'bridge');

/** how high the ground is here: up on the bridge, half-way on its steps, otherwise at ground level */
export function heightAt(wx, wy) {
  const [tx, ty] = tileOf(wx, wy);
  const k = kindAt(tx, ty);
  return k === 'bridge' ? DECK : nearBridge(tx, ty) ? STEP : LAND;
}
export const toScreen = (wx, wy) => project(wx, wy, heightAt(wx, wy));
/** the ground point under a screen point (assuming ground level) */
export const fromScreen = (sx, sy) => [(sx + 2 * (sy + LAND)) / 2, (2 * (sy + LAND) - sx) / 2];

// ── the walk itself, shared by members' characters and the villagers ─────

export const SPEED = 46;   // world units a second: a gentle waddle
const STRIDE = 8.3;        // world units walked per waddle, one way and back (about a third of a second)
const ROCK = 6;            // how far they rock from side to side, in degrees
const TURN = 0.5;          // how much of each step must head across the screen before turning to face that way

/**
 * Walk `w` ({ at, path, facing, walked }) `step` world units along its path,
 * changing it in place: `at` moves on, points reached come off `path`, and
 * `facing` (1 right, -1 left on screen) turns only when clearly heading the
 * other way, so walking straight up or down the screen doesn't flicker.
 * Returns true if they turned round.
 */
export function stepAlong(w, step) {
  const facing = w.facing;
  w.walked = (w.walked || 0) + step;
  while (step > 0 && w.path.length) {
    const [tx, ty] = w.path[0];
    const dx = tx - w.at[0], dy = ty - w.at[1], d = Math.hypot(dx, dy);
    const across = (dx - dy) / (d || 1); // screen x is world x − world y
    if (across < -TURN) w.facing = -1; else if (across > TURN) w.facing = 1;
    if (d <= step) { w.at = [tx, ty]; w.path.shift(); step -= d; }
    else { w.at = [w.at[0] + (dx / d) * step, w.at[1] + (dy / d) * step]; step = 0; }
  }
  return w.facing !== facing;
}

/**
 * The waddle: walking rocks them from side to side about their feet, in time
 * with how far they've walked, with a little bob at each end. Once `still`,
 * they ease back upright. Changes `w.rock`; returns the SVG transform for it
 * ('' when upright).
 */
export function waddle(w, still) {
  w.rock = still ? (w.rock || 0) * 0.6 : ROCK * Math.sin(((w.walked || 0) / STRIDE) * Math.PI);
  if (Math.abs(w.rock) < 0.2) w.rock = 0;
  return w.rock ? `translate(0 ${(-Math.abs(w.rock) / ROCK).toFixed(2)}) rotate(${w.rock.toFixed(2)})` : '';
}

/** a min-heap of [key, tile] by priority, for A* */
class Heap {
  constructor() { this.items = []; }
  get size() { return this.items.length; }
  push(f, k, tile) {
    const a = this.items;
    a.push({ f, k, tile });
    for (let i = a.length - 1; i > 0;) {
      const up = (i - 1) >> 1;
      if (a[up].f <= a[i].f) break;
      [a[up], a[i]] = [a[i], a[up]]; i = up;
    }
  }
  pop() {
    const a = this.items, top = a[0], end = a.pop();
    if (a.length) {
      a[0] = end;
      for (let i = 0; ;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < a.length && a[l].f < a[m].f) m = l;
        if (r < a.length && a[r].f < a[m].f) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]]; i = m;
      }
    }
    return [top.k, top.tile];
  }
}

/**
 * `footprints`: the world rectangles buildings stand on ([x0, y0, x1, y1]).
 * `avoid(wx, wy)`: anywhere else not to stand (somewhere you'd look as if
 * you were up a wall, say).
 */
export function makeWalker(footprints, { avoid = () => false } = {}) {
  const blocked = new Set();
  for (const [k, kind] of TILES) {
    const [tx, ty] = k.split(',').map(Number);
    const ok = kind === 'grass' || kind === 'path' || kind === 'bridge';
    const [cx, cy] = centre(tx, ty);
    const built = footprints.some(([x0, y0, x1, y1]) => cx > x0 - 2 && cx < x1 + 2 && cy > y0 - 2 && cy < y1 + 2);
    if (!ok || built || avoid(cx, cy)) blocked.add(k);
  }
  const free = (tx, ty) => TILES.has(key(tx, ty)) && !blocked.has(key(tx, ty));

  /** the nearest walkable tile to (tx, ty) */
  function nearestFree(tx, ty) {
    if (free(tx, ty)) return [tx, ty];
    for (let r = 1; r < 14; r++) {
      let best = null, bd = Infinity;
      for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !free(tx + dx, ty + dy)) continue;
        const d = dx * dx + dy * dy;
        if (d < bd) { bd = d; best = [tx + dx, ty + dy]; }
      }
      if (best) return best;
    }
    return null;
  }

  /** can you walk straight from a to b, keeping a little way off water and walls? */
  function clear(a, b) {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2);
    for (let i = 0; i <= n; i++) {
      const t = i / (n || 1), x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
      for (const [dx, dy] of [[0, 0], [3, 3], [-3, 3], [3, -3], [-3, -3]]) if (!free(...tileOf(x + dx, y + dy))) return false;
    }
    return true;
  }

  /**
   * The way from world point `from` to `to`, as a list of world points ending
   * at `to` (or as near to it as you can get). Empty if there's no way.
   */
  function route(from, to) {
    const start = nearestFree(...tileOf(...from)), goal = nearestFree(...tileOf(...to));
    if (!start || !goal) return [];
    const end = free(...tileOf(...to)) && !avoid(...to) ? to : centre(...goal); // never stop on a wall
    // A* over tiles, eight ways, without cutting corners, taking the most
    // promising tile next from a heap (so long walks stay quick)
    const gk = key(...goal), sk = key(...start);
    const g = new Map([[sk, 0]]), came = new Map(), done = new Set();
    const h = (x, y) => Math.hypot(x - goal[0], y - goal[1]);
    const heap = new Heap();
    heap.push(h(...start), sk, start);
    let found = false;
    while (heap.size) {
      const [ck, cur] = heap.pop();
      if (ck === gk) { found = true; break; }
      if (done.has(ck)) continue; // a stale entry: this tile was already reached a cheaper way
      done.add(ck);
      for (const [dx, dy] of EIGHT) {
        const nx = cur[0] + dx, ny = cur[1] + dy;
        if (!free(nx, ny)) continue;
        if (dx && dy && (!free(cur[0] + dx, cur[1]) || !free(cur[0], cur[1] + dy))) continue;
        const nk = key(nx, ny), cost = g.get(ck) + (dx && dy ? Math.SQRT2 : 1);
        if (cost < (g.get(nk) ?? Infinity)) { g.set(nk, cost); came.set(nk, ck); heap.push(cost + h(nx, ny), nk, [nx, ny]); }
      }
    }
    if (!found) return [];
    const tiles = [];
    for (let k2 = gk; k2; k2 = came.get(k2)) tiles.unshift(k2.split(',').map(Number));
    const pts = [from, ...tiles.slice(1, -1).map(([x, y]) => centre(x, y)), end];
    // Crossing the river: up the steps, straight over the middle of the bridge
    // and down the other side, rather than whatever corner the shortest way cuts.
    const onBridge = pts.map(([x, y]) => kindAt(...tileOf(x, y)) === 'bridge');
    const first = onBridge.indexOf(true), last = onBridge.lastIndexOf(true);
    if (first > 0 && last < pts.length - 1) {
      const ends = [-1, 1].map((side) => uvToWorld(riverU(BRIDGE_V) + side * BRIDGE_REACH, BRIDGE_V));
      // which end of the bridge do we get on at? the one nearer where we come from
      const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
      const [on, off] = d(ends[0], pts[first - 1]) < d(ends[1], pts[first - 1]) ? ends : [ends[1], ends[0]];
      return [...straighten([from, ...pts.slice(1, first), on]), off, ...straighten([off, ...pts.slice(last + 1)])];
    }
    return straighten(pts);
  }

  /** the same route with corners cut wherever there's a clear straight line (the first point is dropped) */
  function straighten(pts) {
    const out = [];
    let i = 0;
    while (i < pts.length - 1) {
      let j = pts.length - 1;
      while (j > i + 1 && !clear(pts[i], pts[j])) j--;
      out.push(pts[j]);
      i = j;
    }
    return out;
  }

  return { route, free: (wx, wy) => free(...tileOf(wx, wy)), nearest: (wx, wy) => { const t = nearestFree(...tileOf(wx, wy)); return t && centre(...t); } };
}
