// Paper tags: off-white cards with a thick outline, a soft offset shadow and
// a slight tilt, like labels stuck onto the map.

import { pen } from './helpers.js';

const SIZES = { l: 31, m: 25, s: 19 };

function cardPaths(id, w, h) {
  const p = pen('label-' + id, 1.1);
  const d = p.polyD([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], true, 1.1);
  return d;
}

export function labelCard(loc) {
  const { x, y, rot = 0, size = 'm' } = loc.label;
  const fs = SIZES[size];
  const w = loc.name.length * fs * 0.47 + fs * 1.1, h = fs * 1.36;
  const d = cardPaths(loc.id, w, h);
  return `<g class="label label-${size}" data-loc="${loc.id}" data-fs="${fs}" transform="translate(${x} ${y}) rotate(${rot})" aria-hidden="true">` +
    `<path class="label-shadow" d="${d}" transform="translate(3.5 4.5)"/>` +
    `<path class="label-card" d="${d}" stroke-width="${size === 's' ? 2.6 : 3.2}"/>` +
    `<text class="hand" font-size="${fs}" text-anchor="middle" y="${(fs * 0.33).toFixed(1)}">${loc.name}</text></g>`;
}

// once the handwriting font has loaded, re-cut each card to fit its text
export function refitLabels(svg) {
  svg.querySelectorAll('.label').forEach((el) => {
    const text = el.querySelector('text');
    const fs = Number(el.dataset.fs);
    const w = text.getComputedTextLength() + fs * 1.0, h = fs * 1.36;
    const d = cardPaths(el.dataset.loc, w, h);
    el.querySelectorAll('path').forEach((path) => path.setAttribute('d', d));
  });
}
