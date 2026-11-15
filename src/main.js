import '@fontsource/patrick-hand/latin-400.css';
import '@fontsource/nunito/latin-400.css';
import '@fontsource/nunito/latin-700.css';
import './styles/main.css';

import { paletteCss } from './config/palette.js';
import { byId } from './config/locations.js';
import { CHARACTERS, DROP_LINES, SPLASH_LINES } from './config/characters.js';
import { mountMap } from './map/index.js';
import { createPanZoom } from './ui/panzoom.js';
import { initTime, startClock } from './ui/daynight.js';
import { initPanel, openPanel, placeholderHtml } from './ui/panel.js';
import { initBubble, showBubble, hideBubble } from './ui/bubble.js';
import { initHud } from './ui/hud.js';
import { initSpriteDrag } from './ui/dragsprites.js';

const style = document.createElement('style');
style.textContent = paletteCss();
document.head.appendChild(style);

initTime();

const app = document.getElementById('app');
const svg = mountMap(document.getElementById('map-holder'));
const panzoom = createPanZoom(svg);
startClock(svg);

initHud(document.getElementById('hud'));
initPanel(app);
initBubble(app);

const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

function openLocation(id) {
  const loc = byId[id];
  if (!loc) return;
  hideBubble();
  const building = svg.querySelector(`#loc-${id}`);
  const open = () => {
    openPanel({ title: loc.full || loc.name, accent: loc.accent, html: placeholderHtml(loc), id, onClose: () => panzoom.releasePad(!calm.matches) });
    if (building) keepInView(building);
  };
  if (!building || calm.matches) return open();
  building.classList.remove('bounce');
  void building.getBoundingClientRect(); // restart the animation
  building.classList.add('bounce');
  setTimeout(open, 360);
}

// When a panel opens, nudge the map so the building you clicked isn't hidden behind it.
function keepInView(building) {
  const b = building.getBoundingClientRect();
  const W = window.innerWidth, H = window.innerHeight;
  const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
  let dx = 0, dy = 0;
  if (W <= 700) {
    const clear = H * 0.28; // the sheet covers the rest
    if (b.bottom > clear) dy = Math.max(70, clear - b.height / 2 - 8) - cy;
  } else {
    const clear = W - 490; // the panel sits on the right
    if (b.right > clear - 10) dx = Math.min(clear - b.width / 2 - 24, clear * 0.62) - cx;
  }
  panzoom.setPad(W <= 700 ? { bottom: H * 0.72 } : { right: 490 });
  if (dx || dy) panzoom.panBy(dx, dy, !calm.matches);
}

const said = {};
function speak(el) {
  const c = CHARACTERS.find((x) => x.id === el.dataset.char);
  if (!c) return;
  const i = (said[c.id] = ((said[c.id] ?? -1) + 1) % c.lines.length);
  showBubble(el, c.lines[i]);
}

function activate(target) {
  const sprite = target.closest('[data-char]');
  if (sprite) return speak(sprite);
  const place = target.closest('[data-loc]');
  if (place) return openLocation(place.dataset.loc);
  hideBubble();
}

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const carry = initSpriteDrag(svg, panzoom, {
  calm: () => calm.matches,
  onDrop: (el) => showBubble(el, pick(DROP_LINES[el.dataset.kind] || DROP_LINES.default)),
  onSplash: (el) => showBubble(el, SPLASH_LINES[el.dataset.kind] || SPLASH_LINES.default),
});

svg.addEventListener('click', (e) => { if (!panzoom.wasDrag() && !carry.wasDrag()) activate(e.target); });
svg.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    if (e.target.closest('[data-loc], [data-char]')) { e.preventDefault(); activate(e.target); }
  }
});
panzoom.onChange(() => {});

// handy for later phases and for poking about in the console
window.village = { openLocation, panzoom };
