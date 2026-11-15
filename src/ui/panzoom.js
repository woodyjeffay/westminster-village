// Pan and zoom by moving the SVG viewBox (so the drawing always stays crisp).
// Drag or one finger to pan, wheel or pinch to zoom, +/−/arrows on the keyboard.

const WORLD = { x: -420, y: 0, w: 2840, h: 1400 }; // how far you can wander
const MIN_W = 420; // closest zoom, in map units across the screen

export function createPanZoom(svg) {
  let view = { x: 0, y: 0, w: 2000, h: 1400 };
  const pointers = new Map();
  let dragged = false, start = null, pinch = null;
  let pad = { right: 0, bottom: 0 };
  const listeners = new Set();

  const size = () => ({ w: svg.clientWidth || 1, h: svg.clientHeight || 1 });
  const clampN = (v, a, b) => Math.min(b, Math.max(a, v));

  function apply() {
    const { w, h } = size(), a = w / h;
    const maxW = Math.min(WORLD.w, WORLD.h * a);
    view.w = clampN(view.w, Math.min(MIN_W, maxW), maxW);
    view.h = view.w / a;
    // `pad` lets the map slide a little further while a panel covers part of the screen
    const px = (pad.right / w) * view.w, py = (pad.bottom / h) * view.h;
    view.x = clampN(view.x, WORLD.x, WORLD.x + WORLD.w - view.w + px);
    view.y = clampN(view.y, WORLD.y, WORLD.y + WORLD.h - view.h + py);
    svg.setAttribute('viewBox', `${view.x.toFixed(1)} ${view.y.toFixed(1)} ${view.w.toFixed(1)} ${view.h.toFixed(1)}`);
    listeners.forEach((fn) => fn(view));
  }

  function home() {
    const { w, h } = size(), a = w / h;
    if (a < 0.8) {
      // tall phones: start closer in, on the Palace and the river
      const vw = 640;
      view = { w: vw, h: vw / a, x: 860 - vw / 2, y: 40 };
    } else {
      // otherwise show the whole height of the map
      const vw = 1400 * a;
      view = { w: vw, h: 1400, x: 1000 - vw / 2, y: 0 };
    }
    apply();
  }

  // slide the map by a number of screen pixels (used to keep an opened building in view)
  let anim = 0;
  function panBy(dxPx, dyPx, animate = true, done) {
    const r = svg.getBoundingClientRect();
    const tx = view.x - (dxPx / r.width) * view.w, ty = view.y - (dyPx / r.height) * view.h;
    cancelAnimationFrame(anim);
    if (!animate) { view.x = tx; view.y = ty; done?.(); return apply(); }
    const sx = view.x, sy = view.y, t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / 380), e = 1 - Math.pow(1 - k, 3);
      view.x = sx + (tx - sx) * e; view.y = sy + (ty - sy) * e;
      apply();
      if (k < 1) anim = requestAnimationFrame(step);
      else if (done) { done(); apply(); }
    };
    anim = requestAnimationFrame(step);
  }

  function setPad(p) { pad = { right: p.right || 0, bottom: p.bottom || 0 }; }

  // drop the extra room and glide back inside the normal bounds
  function releasePad(animate = true) {
    if (!pad.right && !pad.bottom) return;
    const { w, h } = size();
    const overX = Math.max(0, view.x - (WORLD.x + WORLD.w - view.w)), overY = Math.max(0, view.y - (WORLD.y + WORLD.h - view.h));
    panBy((overX / view.w) * w, (overY / view.h) * h, animate, () => { pad = { right: 0, bottom: 0 }; });
  }

  const toMap = (cx, cy) => {
    const r = svg.getBoundingClientRect();
    return [view.x + ((cx - r.left) / r.width) * view.w, view.y + ((cy - r.top) / r.height) * view.h];
  };

  function zoomAt(cx, cy, factor) {
    const [mx, my] = toMap(cx, cy);
    const before = view.w;
    view.w = view.w * factor;
    apply();
    const k = view.w / before;
    view.x = mx - (mx - view.x) * k; view.y = my - (my - view.y) * k;
    apply();
  }

  svg.addEventListener('wheel', (e) => {
    e.preventDefault();
    zoomAt(e.clientX, e.clientY, Math.exp(clampN(e.deltaY, -80, 80) * 0.0022));
  }, { passive: false });

  svg.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragged = false;
    if (e.target.closest?.('.sprite')) return; // villagers are picked up, not used to pan
    cancelAnimationFrame(anim);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) { dragged = false; start = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y }; }
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), w: view.w };
      dragged = true;
    }
  });

  svg.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const r = svg.getBoundingClientRect();
    if (pointers.size === 1 && start) {
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (!dragged && Math.hypot(dx, dy) > 6) {
        dragged = true;
        svg.classList.add('dragging');
        try { svg.setPointerCapture(e.pointerId); } catch {}
      }
      if (dragged) {
        view.x = start.vx - (dx / r.width) * view.w; view.y = start.vy - (dy / r.height) * view.h;
        apply();
      }
    } else if (pointers.size === 2 && pinch) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const target = pinch.w * (pinch.d / d);
      zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, target / view.w);
    }
  });

  const end = (e) => {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = null;
    if (pointers.size === 1) {
      const [p] = [...pointers.values()];
      start = { x: p.x, y: p.y, vx: view.x, vy: view.y };
    }
    if (pointers.size === 0) { start = null; svg.classList.remove('dragging'); }
  };
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', end);

  window.addEventListener('keydown', (e) => {
    if (e.target.closest?.('input, textarea, [role="dialog"]')) return;
    const step = view.w * 0.12;
    const r = svg.getBoundingClientRect();
    const keys = {
      ArrowLeft: () => (view.x -= step), ArrowRight: () => (view.x += step),
      ArrowUp: () => (view.y -= step), ArrowDown: () => (view.y += step),
      '+': () => zoomAt(r.left + r.width / 2, r.top + r.height / 2, 0.8),
      '=': () => zoomAt(r.left + r.width / 2, r.top + r.height / 2, 0.8),
      '-': () => zoomAt(r.left + r.width / 2, r.top + r.height / 2, 1.25),
      0: home,
    };
    if (keys[e.key]) { keys[e.key](); apply(); e.preventDefault(); }
  });

  window.addEventListener('resize', apply);
  home();

  return {
    home, zoomAt, panBy, setPad, releasePad, toMap,
    /** true if the pointer gesture that just ended was a drag, not a tap */
    wasDrag: () => dragged,
    onChange: (fn) => listeners.add(fn),
  };
}
