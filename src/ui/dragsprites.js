// Pick up a villager and put them down somewhere else.
// A tap still makes them talk; a drag carries them. Drop one in the river and
// they scramble back to where they came from (ducks are happy to stay). The
// people among them walk home after a while (see ./homing.js).

import { restack } from './depth.js';
import { createHoming, standing } from './homing.js';

const LIFT = 6; // px of movement before a press becomes a carry

export function initSpriteDrag(svg, panzoom, walker, { onDrop, onSplash, calm }) {
  const things = svg.querySelector('#things');
  const carried = svg.querySelector('#carried');
  const water = svg.querySelector('#river-water');
  const homing = createHoming(things, walker, { calm });
  let drag = null, dragged = false;

  const place = (holder, x, y) => {
    holder.dataset.x = x.toFixed(1); holder.dataset.y = Math.round(y);
    holder.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
  };

  // put the villager back among the buildings at the right depth
  function settle(holder, x, y) {
    place(holder, x, y);
    restack(things, holder, y);
    holder.classList.remove('carried');
    const stroll = holder.firstElementChild;
    stroll.style.animationDelay = '0s';
    stroll.classList.remove('held');
  }

  function begin(e) {
    const { holder } = drag;
    homing.lift(holder);
    const [x, y] = standing(holder); // where they actually are right now, mid-stroll
    holder.firstElementChild.classList.add('held');
    drag.from = [x, y];
    const [mx, my] = panzoom.toMap(e.clientX, e.clientY);
    drag.off = [mx - x, my - y];
    holder.classList.add('carried');
    carried.appendChild(holder);
    place(holder, x, y);
    svg.classList.add('carrying');
    try { svg.setPointerCapture(e.pointerId); } catch {}
    drag.moved = true;
    dragged = true;
  }

  function glideBack(holder, from, to, done) {
    if (calm()) return done();
    const t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / 520), e = 1 - Math.pow(1 - k, 3);
      const hop = Math.sin(k * Math.PI) * 46;
      place(holder, from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e - hop);
      k < 1 ? requestAnimationFrame(step) : done();
    };
    requestAnimationFrame(step);
  }

  svg.addEventListener('pointerdown', (e) => {
    dragged = false;
    const sprite = e.target.closest?.('.sprite');
    if (!sprite || drag || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (sprite.closest('.char').classList.contains('carried')) return; // still scrambling out of the river
    drag = { sprite, holder: sprite.closest('.char'), id: e.pointerId, x0: e.clientX, y0: e.clientY, moved: false };
  });

  svg.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved) {
      if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < LIFT) return;
      begin(e);
    }
    const [mx, my] = panzoom.toMap(e.clientX, e.clientY);
    place(drag.holder, mx - drag.off[0], my - drag.off[1]);
  });

  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    svg.classList.remove('carrying');
    if (!d.moved) return;
    const x = Number(d.holder.dataset.x), y = Number(d.holder.dataset.y);
    const kind = d.sprite.dataset.kind;
    const wet = water.isPointInFill(new DOMPoint(x, y));
    if (wet && kind !== 'duck') {
      onSplash?.(d.sprite);
      setTimeout(() => glideBack(d.holder, [x, y], d.from, () => {
        settle(d.holder, d.from[0], d.from[1]);
        homing.putDown(d.holder, kind); // back where they were picked up, which may not be home
      }), calm() ? 0 : 650);
    } else {
      settle(d.holder, x, y);
      homing.putDown(d.holder, kind);
      onDrop?.(d.sprite);
    }
  };
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', end);

  return { wasDrag: () => dragged };
}
