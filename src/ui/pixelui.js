// Pixel-art bits for the UI round the map: text in the map's 5×7 pixel font,
// and little pixel icons for the buttons. Both are crisp inline SVG.

import { textPixels, GLYPH_H } from '../pixel/font.js';

const INK = '#2a2433';
const attr = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** a line of text in the pixel font (capitals), `scale` screen pixels per font pixel */
export function pixelText(text, { scale = 3, colour = INK, label = text } = {}) {
  const { pixels, width } = textPixels(text);
  const rects = pixels.map(([x, y]) => `<rect x="${x}" y="${y}" width="1" height="1"/>`).join('');
  return `<svg class="px-text" viewBox="0 0 ${width} ${GLYPH_H}" width="${width * scale}" height="${GLYPH_H * scale}" fill="${colour}" shape-rendering="crispEdges" role="img" aria-label="${attr(label)}">${rects}</svg>`;
}

// k = ink, y = gold
const ICONS = {
  sun: [
    '.....k.....', '.k...k...k.', '..k.....k..', '....kkk....', '...kyyyk...', 'kk.kyyyk.kk',
    '...kyyyk...', '....kkk....', '..k.....k..', '.k...k...k.', '.....k.....',
  ],
  moon: [
    '....kkk....', '..kkyyk....', '.kyyyk.....', '.kyyk......', 'kyyyk......', 'kyyyk......',
    'kyyyyk.....', '.kyyyykkk..', '.kyyyyyyyk.', '..kkyyyykk.', '....kkkk...',
  ],
  help: [
    '..kkkkk..', '.kk...kk.', '.......kk', '......kk.', '....kkk..', '....kk...', '.........', '....kk...', '....kk...',
  ],
  // w = white
  people: [
    '..kkk...kkk..', '.kwwwk.kwwwk.', '.kwwwk.kwwwk.', '..kkk...kkk..', '.............', 'kkkkkk.kkkkkk', 'kwwwwk.kwwwwk', 'kwwwwk.kwwwwk', 'kkkkkk.kkkkkk',
  ],
  say: [
    'kkkkkkkkkkk', 'kwwwwwwwwwk', 'kwkkkkkkkwk', 'kwwwwwwwwwk', 'kwkkkkkwwwk', 'kwwwwwwwwwk', 'kkkkwkkkkkk', '...kwk.....', '...kk......',
  ],
};
const FILL = { k: INK, y: '#ffd56b', w: '#fffaf0' };

/**
 * One of the pixel icons, `scale` screen pixels per icon pixel. It's trimmed
 * to the pixels actually drawn, so centring the icon centres what you see.
 */
export function pixelIcon(name, scale = 3) {
  const rows = ICONS[name];
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1, rects = '';
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (!FILL[ch]) return;
    rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${FILL[ch]}"/>`;
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }));
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  return `<svg class="px-icon" viewBox="${x0} ${y0} ${w} ${h}" width="${w * scale}" height="${h * scale}" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
}

/**
 * Draw a box as an isometric slab, like the buildings: its front, a light top
 * face rising up and to the right, and a darker right-hand side, all in one
 * drawing with one outline so every corner meets. The element itself supplies
 * only the space (its border and background are switched off in the CSS);
 * the drawing sits behind its contents and is redrawn if it resizes.
 * The front's colour is the CSS variable --face, so hover states can change it.
 */
export function isoFrame(el, depth = 12) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.classList.add('iso-frame');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('shape-rendering', 'crispEdges');
  el.classList.add('iso-box');
  el.prepend(svg);
  const draw = () => {
    const W = el.offsetWidth, H = el.offsetHeight, d = depth, h = depth / 2;
    if (!W || !H) return;
    // an absolutely placed child starts inside the element's border, so step back over it:
    // the slab must line up with the element's outer edge, where its contents are centred
    svg.style.left = `${-el.clientLeft}px`;
    svg.style.top = `${-h - el.clientTop}px`;
    svg.setAttribute('width', W + d);
    svg.setAttribute('height', H + h);
    svg.setAttribute('viewBox', `0 ${-h} ${W + d} ${H + h}`);
    // every edge is drawn 2px in from the element's edge, so the 4px outline lies exactly inside it
    const l = 2, t = 2, r = W - 2, b = H - 2;
    const line = `stroke="${INK}" stroke-width="4" stroke-linejoin="miter"`;
    svg.innerHTML =
      `<polygon points="${l},${t} ${l + d - 4},${t - h + 2} ${r + d - 4},${t - h + 2} ${r},${t}" fill="#fffdf6" ${line}/>` +
      `<polygon points="${r},${t} ${r + d - 4},${t - h + 2} ${r + d - 4},${b - h + 2} ${r},${b}" fill="#cbbd99" ${line}/>` +
      `<rect x="${l}" y="${t}" width="${r - l}" height="${b - t}" style="fill:var(--face, #fffaf0)" ${line}/>` +
      `<rect x="${l + 2}" y="${b - 6}" width="${r - l - 4}" height="4" style="fill:var(--face-lo, #e8dfc8)"/>`;
  };
  draw();
  new ResizeObserver(draw).observe(el);
}
