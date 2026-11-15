import '@fontsource/patrick-hand/latin-400.css';
import '@fontsource/nunito/latin-400.css';
import '@fontsource/nunito/latin-700.css';
import './styles/main.css';

import { paletteCss } from './config/palette.js';
import { byId } from './config/locations.js';
import { CHARACTERS } from './config/characters.js';
import { mountMap } from './map/index.js';
import { createPanZoom } from './ui/panzoom.js';
import { initTime, startClock } from './ui/daynight.js';
import { initPanel, openPanel, placeholderHtml } from './ui/panel.js';
import { initBubble, showBubble, hideBubble } from './ui/bubble.js';
import { initHud } from './ui/hud.js';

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
  const open = () => openPanel({ title: loc.full || loc.name, accent: loc.accent, html: placeholderHtml(loc), id });
  const building = svg.querySelector(`#loc-${id}`);
  if (!building || calm.matches) return open();
  building.classList.remove('bounce');
  void building.getBoundingClientRect(); // restart the animation
  building.classList.add('bounce');
  setTimeout(open, 360);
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

svg.addEventListener('click', (e) => { if (!panzoom.wasDrag()) activate(e.target); });
svg.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    if (e.target.closest('[data-loc], [data-char]')) { e.preventDefault(); activate(e.target); }
  }
});
panzoom.onChange(() => {});

// handy for later phases and for poking about in the console
window.village = { openLocation, panzoom };
