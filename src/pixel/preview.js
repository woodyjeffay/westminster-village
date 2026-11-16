// The sprite sheet page (sprites.html): each sprite on its own, then a
// little scene of them standing on grass tiles.

import { spriteSVG, toSVG, project } from './kit.js';
import { grassTile, tree, pigeon, bigBen, C } from './sprites.js';

const card = (inner, label) => `<figure class="card"><div class="stage">${inner}</div><figcaption>${label}</figcaption></figure>`;

document.getElementById('sprites').innerHTML = [
  card(spriteSVG(bigBen().pix, 4), 'Big Ben'),
  card(spriteSVG(tree().pix, 4), 'Tree'),
  card(`<div class="frames">${spriteSVG(pigeon(0).pix, 5)}${spriteSVG(pigeon(1).pix, 5)}</div>`, 'Pigeon (pecks now and then)'),
  card(spriteSVG(grassTile(3).pix, 4), 'Grass tile'),
].join('');

// ── a corner of the village ──────────────────────────────────────────────

const TILE = 16, COLS = 6, ROWS = 5, TOP = 3; // sprites stand on the tiles' top layer
const parts = [];
const place = (sprite, wx, wy, z = TOP) => {
  const [gx, gy] = project(wx, wy, z);
  const [ax, ay] = sprite.anchor;
  parts.push({ depth: wx + wy + (z === TOP ? 0.5 : 0), svg: `<g transform="translate(${gx - ax} ${gy - ay})">${toSVG(sprite.pix)}</g>` });
};

for (let i = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++) {
  const [x, y] = project(i * TILE, j * TILE, 0);
  parts.push({ depth: (i + j) * TILE - 100, svg: `<g transform="translate(${x} ${y})">${toSVG(grassTile(i * 31 + j * 7 + 1).pix)}</g>` });
}
place(bigBen(), 1.5 * TILE, 1.5 * TILE);
place(tree(), 4.5 * TILE, 0.6 * TILE);
place(tree(), 0.6 * TILE, 4.2 * TILE);
place(tree(), 5.4 * TILE, 3.4 * TILE);
place(pigeon(0), 3.4 * TILE, 3 * TILE);
place(pigeon(1), 4 * TILE, 3.6 * TILE);

parts.sort((a, b) => a.depth - b.depth);
const x0 = project(0, ROWS * TILE, 0)[0] - 8, x1 = project(COLS * TILE, 0, 0)[0] + 8;
const y0 = -110, y1 = project(COLS * TILE, ROWS * TILE, 0)[1] + 10;
document.getElementById('scene').innerHTML =
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${y0} ${x1 - x0} ${y1 - y0}" shape-rendering="crispEdges">${parts.map((p) => p.svg).join('')}</svg>`;

document.getElementById('swatches').innerHTML = Object.entries(C).map(([k, v]) => `<i title="${k} ${v}" style="background:${v}"></i>`).join('');
