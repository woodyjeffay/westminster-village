// Villagers find their own way home. Put one of the people down somewhere
// else and they stay there a while (20 seconds), then walk back to where
// they belong: round the buildings, and over Westminster Bridge if they've
// been put down across the river. Animals don't bother: a pigeon, a duck or
// the cat is happy wherever it lands.
//
// Pick someone up again on the way and they forget about going home until
// they're put down again.

import { toScreen, fromScreen, stepAlong, waddle, SPEED } from '../pixel/walk.js';
import { restack } from './depth.js';

export const WAIT = 20000;                            // ms before they set off home
const ANIMALS = new Set(['pigeon', 'duck', 'cat']);   // happy wherever they're put
const NEAR = 3;                                       // screen px: close enough to home not to bother

/** where a villager stands right now, mid-stroll, in screen units */
export function standing(holder) {
  const m = new DOMMatrixReadOnly(getComputedStyle(holder.firstElementChild).transform);
  return [Number(holder.dataset.x) + m.e, Number(holder.dataset.y) + m.f];
}

/**
 * `things` is the map's layer of things that stand up; `walker` finds the
 * way (see src/pixel/walk.js); `calm()` is true when motion should be kept
 * to a minimum (they're then simply back home when the time's up).
 */
export function createHoming(things, walker, { calm }) {
  const waiting = new Map(); // holder → timer
  const walking = new Map(); // holder → { at, path, facing, walked, rock, home }
  let frame = 0, last = 0;

  const homeOf = (holder) => holder.dataset.home.split(',').map(Number);
  const spriteOf = (holder) => holder.querySelector('.sprite');

  function put(holder, x, y) {
    holder.dataset.x = x.toFixed(1);
    holder.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    restack(things, holder, y);
  }

  /** stop walking where they are, and take the walk off the sprite */
  function halt(holder) {
    walking.delete(holder);
    spriteOf(holder)?.removeAttribute('transform');
  }

  /** home at last: back in their spot, strolling as before */
  function arrive(holder) {
    halt(holder);
    const [hx, hy] = homeOf(holder);
    put(holder, hx, hy);
    const stroll = holder.firstElementChild;
    stroll.style.animationDelay = '0s'; // the stroll starts and ends at home, so start it afresh
    stroll.classList.remove('held');
  }

  function setOff(holder) {
    waiting.delete(holder);
    if (!holder.isConnected || holder.classList.contains('carried')) return;
    const [hx, hy] = homeOf(holder);
    const [x, y] = standing(holder);
    holder.firstElementChild.classList.add('held'); // stop strolling: they're off
    put(holder, x, y);
    const from = fromScreen(x, y), home = fromScreen(hx, hy);
    const path = calm() ? [] : walker.route(from, home);
    if (!path.length) return arrive(holder); // no way there (or no walking wanted): they're simply back
    path.push(home); // the last step is onto their own spot, even if that's tucked up against a wall
    walking.set(holder, { at: from, path, facing: 1, walked: 0, rock: 0 });
    if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
  }

  function tick(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    for (const [holder, w] of walking) {
      if (!holder.isConnected) { walking.delete(holder); continue; }
      stepAlong(w, SPEED * dt);
      if (!w.path.length) { arrive(holder); continue; }
      const [sx, sy] = toScreen(...w.at);
      put(holder, sx, sy);
      // the sprite's feet are at its origin, so it rocks about them, and turns round on the spot
      spriteOf(holder).setAttribute('transform', `${w.facing < 0 ? 'scale(-1 1) ' : ''}${waddle(w, false)}`);
    }
    frame = walking.size ? requestAnimationFrame(tick) : 0;
  }

  return {
    /** they've been picked up: note where home is (the first time), and forget about going there for now */
    lift(holder) {
      holder.dataset.home ||= `${holder.dataset.x},${holder.dataset.y}`;
      clearTimeout(waiting.get(holder));
      waiting.delete(holder);
      halt(holder);
    },
    /** they've been put down: if they're a person, and not at home, they'll head back before long */
    putDown(holder, kind) {
      if (ANIMALS.has(kind) || !holder.dataset.home) return;
      const [hx, hy] = homeOf(holder), [x, y] = standing(holder);
      if (Math.hypot(x - hx, y - hy) <= NEAR) return;
      clearTimeout(waiting.get(holder));
      waiting.set(holder, setTimeout(() => setOff(holder), WAIT));
    },
  };
}
