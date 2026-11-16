import '@fontsource/patrick-hand/latin-400.css';
import '@fontsource/nunito/latin-400.css';
import '@fontsource/nunito/latin-700.css';
import './styles/main.css';

import { paletteCss } from './config/palette.js';
import { byId } from './config/locations.js';
import { CHARACTERS, DROP_LINES, SPLASH_LINES } from './config/characters.js';
import { mountMap, homeView, ROAM } from './pixel/map.js';
import { createPanZoom } from './ui/panzoom.js';
import { initTime, startClock } from './ui/daynight.js';
import { initPanel, closePanel } from './ui/panel.js';
import { initRoom, enterRoom, leaveRoom, roomOpen } from './ui/room.js';
import { initBubble, showBubble, hideBubble } from './ui/bubble.js';
import { initHud } from './ui/hud.js';
import { initSpriteDrag } from './ui/dragsprites.js';

const style = document.createElement('style');
style.textContent = paletteCss();
document.head.appendChild(style);

initTime();

const app = document.getElementById('app');
const svg = mountMap(document.getElementById('map-holder'));
const panzoom = createPanZoom(svg, { world: ROAM, minW: 140, startView: homeView });
startClock(svg);

initHud(document.getElementById('hud'));
initPanel(app);
initBubble(app);
initRoom(app, { back: goBack });

const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

// ── going inside ─────────────────────────────────────────────────────
// Each building is a room with its own address (#/commons), so links work
// and the browser's back button brings you out again.

const roomFromHash = () => (location.hash.match(/^#\/([\w-]+)/) || [])[1];
const centreOf = (el) => {
  const b = el?.getBoundingClientRect();
  return b && b.width ? { x: b.left + b.width / 2, y: b.top + b.height / 2 } : null;
};
let walkedIn = false; // did we get here by clicking on the map (so Back can just go back)?

// Going inside is switched off while the map is being redesigned: a click
// just gives the building a hop. Set this back to true to open the rooms again.
const ROOMS_OPEN = false;

function openLocation(id) {
  const loc = byId[id];
  if (!loc) return;
  hideBubble();
  closePanel();
  const building = svg.querySelector(`#loc-${id}`);
  const go = () => { if (!ROOMS_OPEN) return; walkedIn = true; location.hash = `#/${id}`; };
  if (!building || calm.matches) return go();
  building.classList.remove('bounce');
  void building.getBoundingClientRect(); // restart the animation
  building.classList.add('bounce');
  setTimeout(go, 360);
}

function route() {
  if (!ROOMS_OPEN) {
    if (roomFromHash()) history.replaceState(null, '', location.pathname + location.search);
    return;
  }
  const id = roomFromHash();
  const loc = id && byId[id];
  const was = roomOpen();
  if (loc) return enterRoom(loc, centreOf(svg.querySelector(`#loc-${id}`)));
  if (was) {
    const building = svg.querySelector(`#loc-${was}`);
    leaveRoom(centreOf(building));
    building?.focus({ preventScroll: true });
  }
}

function goBack() {
  if (walkedIn) { walkedIn = false; history.back(); return; }
  history.pushState(null, '', location.pathname + location.search);
  route();
}

window.addEventListener('hashchange', route);
route();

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
