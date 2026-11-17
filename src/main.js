import '@fontsource/nunito/latin-400.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-800.css';
import './styles/main.css';

import { paletteCss } from './config/palette.js';
import { byId } from './config/locations.js';
import { CHARACTERS, DROP_LINES, SPLASH_LINES } from './config/characters.js';
import { mountMap, homeView, ROAM, buildingFootprints, standsOnBuilding } from './pixel/map.js';
import { makeWalker } from './pixel/walk.js';
import { createPanZoom } from './ui/panzoom.js';
import { initTime, startClock } from './ui/daynight.js';
import { initPanel, closePanel } from './ui/panel.js';
import { initRoom, enterRoom, leaveRoom, roomOpen, refreshRoom, redrawRoomArt } from './ui/room.js';
import { initBubble, showBubble, hideBubble } from './ui/bubble.js';
import { initHud } from './ui/hud.js';
import { watchForBlanks } from './ui/prune.js';
import { initSpriteDrag } from './ui/dragsprites.js';
import { initVillageMembers, walkHere, onMember } from './ui/members.js';
import { loadBill, billLines } from './bill/sim.js';

const style = document.createElement('style');
style.textContent = paletteCss();
document.head.appendChild(style);

initTime();

const app = document.getElementById('app');
const svg = mountMap(document.getElementById('map-holder'));
const panzoom = createPanZoom(svg, { world: ROAM, minW: 140, startView: homeView });
// the way round the village on foot, for members' characters and villagers going home
const walker = makeWalker(buildingFootprints(), { avoid: standsOnBuilding });
startClock(svg);

initHud(document.getElementById('hud'));
// members: logging in, your character, and everyone else's
initVillageMembers(svg, panzoom, walker, document.getElementById('hud'));
let wasMember = null;
let lastLook = '';
onMember((m) => {
  const now = !!m.profile, look = JSON.stringify(m.profile ? [m.profile.username, m.profile.look] : null);
  if (wasMember !== null && now !== wasMember) refreshRoom(byId); // members-only parts appear or go
  else if (look !== lastLook) redrawRoomArt(); // your character changed: Your office shows the new you
  wasMember = now; lastLook = look;
});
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

// Set this to false to switch off going inside: a click then just gives the
// building a hop.
const ROOMS_OPEN = true;

function openLocation(id) {
  const loc = byId[id];
  if (!loc) return;
  hideBubble();
  closePanel();
  const building = svg.querySelector(`#loc-${id}`);
  const go = () => { if (ROOMS_OPEN) location.hash = `#/${id}`; };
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

// "Village" always goes to the map, whatever rooms came before: the room's
// entry in the history is swapped for the map's.
function goBack() {
  history.replaceState(null, '', location.pathname + location.search);
  route();
}

watchForBlanks(); // text left blank in the copy file takes its element with it

window.addEventListener('hashchange', route);
route();

// Once you've proposed a bill, the villagers talk about it (as well as their usual lines)
const said = {};
function linesFor(c) {
  const bill = loadBill();
  return bill ? [...billLines(bill, c), ...c.lines] : c.lines;
}
function speak(el) {
  const c = CHARACTERS.find((x) => x.id === el.dataset.char);
  if (!c) return;
  const lines = linesFor(c);
  const i = (said[c.id] = ((said[c.id] ?? -1) + 1) % lines.length);
  showBubble(el, lines[i]);
}

// now and then, while you're looking at the map, someone pipes up about your bill
setInterval(() => {
  const bill = loadBill();
  if (!bill || bill.reached < 0 || roomOpen() || document.hidden || document.querySelector('.bubble.show')) return;
  const view = svg.getBoundingClientRect();
  const near = [...svg.querySelectorAll('[data-char]')].filter((el) => {
    const r = el.getBoundingClientRect();
    return r.width && r.left > view.left + 40 && r.right < view.right - 40 && r.top > view.top + 120 && r.bottom < view.bottom - 40;
  });
  const el = near[Math.floor(Math.random() * near.length)];
  const c = el && CHARACTERS.find((x) => x.id === el.dataset.char);
  // out of the blue, only the lines that say which bill they mean
  const lines = c && billLines(bill, c).filter((l) => l.includes(bill.name));
  if (lines?.length) showBubble(el, lines[Math.floor(Math.random() * lines.length)]);
}, 14000);

function activate(target, e) {
  const sprite = target.closest('[data-char]');
  if (sprite) return speak(sprite);
  const place = target.closest('[data-loc]');
  if (place) return openLocation(place.dataset.loc);
  hideBubble();
  // a member clicking the ground (or another member) walks there
  if (e && !target.closest('.label')) walkHere(e.clientX, e.clientY);
}

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const carry = initSpriteDrag(svg, panzoom, walker, {
  calm: () => calm.matches,
  onDrop: (el) => showBubble(el, pick(DROP_LINES[el.dataset.kind] || DROP_LINES.default)),
  onSplash: (el) => showBubble(el, SPLASH_LINES[el.dataset.kind] || SPLASH_LINES.default),
});

svg.addEventListener('click', (e) => { if (!panzoom.wasDrag() && !carry.wasDrag()) activate(e.target, e); });
svg.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    if (e.target.closest('[data-loc], [data-char]')) { e.preventDefault(); activate(e.target); }
  }
});
// handy for poking about in the console while developing
if (import.meta.env.DEV) window.village = { openLocation, panzoom, walker };
