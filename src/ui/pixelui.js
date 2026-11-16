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
 * Give a box isometric depth, like the buildings: a light top edge rising up
 * and to the right, and a darker right-hand side, both at the map's 2:1 slope
 * and outlined in ink. Drawn as an SVG behind the box; redrawn if it resizes.
 */
export function isoFrame(el, depth = 12) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.classList.add('iso-frame');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('shape-rendering', 'crispEdges');
  el.prepend(svg);
  const draw = () => {
    const W = el.offsetWidth, H = el.offsetHeight, d = depth, h = depth / 2;
    // the frame's origin is the box's outer top-left corner, shifted up by the rise
    svg.style.top = `${-4 - h - 1}px`; // the box's top-left corner, with room for the rise
    svg.setAttribute('width', W + d + 2);
    svg.setAttribute('height', H + h + 2);
    svg.setAttribute('viewBox', `0 ${-h - 1} ${W + d + 2} ${H + h + 2}`);
    svg.innerHTML =
      `<polygon points="0,0 ${d},${-h} ${W + d},${-h} ${W},0" fill="#fffdf6" stroke="${INK}" stroke-width="3" stroke-linejoin="miter"/>` +
      `<polygon points="${W},0 ${W + d},${-h} ${W + d},${H - h} ${W},${H}" fill="#cbbd99" stroke="${INK}" stroke-width="3" stroke-linejoin="miter"/>`;
  };
  draw();
  new ResizeObserver(draw).observe(el);
}
