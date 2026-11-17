// Pixel-art bits for the UI round the map: text in the map's 5×7 pixel font,
// and little pixel icons for the buttons. Both are crisp inline SVG.

import { textPixels, GLYPH_H } from '../pixel/font.js';

const INK = '#2a2433';

/** a line of text in the pixel font (capitals), `scale` screen pixels per font pixel */
export function pixelText(text, { scale = 3, colour = INK, label = text } = {}) {
  const { pixels, width } = textPixels(text);
  const rects = pixels.map(([x, y]) => `<rect x="${x}" y="${y}" width="1" height="1"/>`).join('');
  return `<svg class="px-text" viewBox="0 0 ${width} ${GLYPH_H}" width="${width * scale}" height="${GLYPH_H * scale}" fill="${colour}" shape-rendering="crispEdges" role="img" aria-label="${label}">${rects}</svg>`;
}

// k = ink, y = gold, w = white
const ICONS = {
  sun: [
    '.....k.....', '.k...k...k.', '..k.....k..', '....kkk....', '...kyyyk...', 'kk.kyyyk.kk',
    '...kyyyk...', '....kkk....', '..k.....k..', '.k...k...k.', '.....k.....',
  ],
  moon: [
    '....kkk....', '..kkyyk....', '.kyyyk.....', '.kyyk......', 'kyyyk......', 'kyyyk......',
    'kyyyyk.....', '.kyyyykkk..', '.kyyyyyyyk.', '..kkyyyykk.', '....kkkk...',
  ],
  soundOff: [
    '....k......', '...kk......', 'kkkwk.k...k', 'kwwwk..k.k.', 'kwwwk...k..',
    'kwwwk..k.k.', 'kkkwk.k...k', '...kk......', '....k......',
  ],
  soundOn: [
    '....k....k.', '...kk..k..k', 'kkkwk...k.k', 'kwwwk.k.k.k', 'kwwwk.k.k.k',
    'kwwwk.k.k.k', 'kkkwk...k.k', '...kk..k..k', '....k....k.',
  ],
  help: [
    '..kkkkk..', '.kk...kk.', '.......kk', '......kk.', '....kkk..', '....kk...', '.........', '....kk...', '....kk...',
  ],
};
const FILL = { k: INK, y: '#ffd56b', w: '#fffaf0' };

/** one of the pixel icons, `scale` screen pixels per icon pixel */
export function pixelIcon(name, scale = 3) {
  const rows = ICONS[name];
  const w = rows[0].length, h = rows.length;
  let rects = '';
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (FILL[ch]) rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${FILL[ch]}"/>`; }));
  return `<svg class="px-icon" viewBox="0 0 ${w} ${h}" width="${w * scale}" height="${h * scale}" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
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
    svg.style.top = `${-h}px`;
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
