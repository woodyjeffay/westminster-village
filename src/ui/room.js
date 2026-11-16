// Stepping inside a building. The map gives way to a full-screen room drawn
// in the same felt-tip style, opened with a storybook iris from the building
// you clicked. Each room has its own address (#/commons) so the browser's
// back button takes you out again.

import { pen } from '../map/helpers.js';
import { ROOMS } from '../rooms/index.js';
import { W, H } from '../rooms/kit.js';
import { placeholderHtml, pigeonSign } from './panel.js';
import { NOTES } from '../notes/index.js';
import { roomData } from '../data/index.js';

let el, stage, titleEl, tabEl, notesEl, current = null, onBack = () => {}, tidy = null, visit = 0;
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const DEFS = `<defs>
  <radialGradient id="roomGlow"><stop offset="0" stop-color="#ffe8a3" stop-opacity=".7"/><stop offset=".5" stop-color="#ffe8a3" stop-opacity=".22"/><stop offset="1" stop-color="#ffe8a3" stop-opacity="0"/></radialGradient>
  <linearGradient id="roomBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6d6" stop-opacity=".55"/><stop offset="1" stop-color="#fff6d6" stop-opacity="0"/></linearGradient>
  <pattern id="roomGrain" width="80" height="80" patternUnits="userSpaceOnUse"><g fill="#2b2420" fill-opacity=".12" stroke="none">
    <circle cx="12" cy="9" r="1.2"/><circle cx="51" cy="22" r="1"/><circle cx="33" cy="47" r="1.4"/><circle cx="70" cy="63" r="1"/><circle cx="8" cy="71" r="1.1"/><circle cx="62" cy="38" r=".8"/><circle cx="24" cy="28" r=".9"/></g></pattern>
</defs>`;

// the same seed every time, so a room looks the same whenever you visit
function art(id, data = {}) {
  const draw = ROOMS[id];
  const inner = draw ? draw(pen('room-' + id, 1.6), data) : '';
  return `<svg class="room-art" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${DEFS}${inner}</svg>`;
}

const SOURCES = {
  live: (at) => `<p class="source">Live from UK Parliament and GOV.UK, fetched at ${at.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}. Contains Parliamentary information licensed under the Open Parliament Licence v3.0 and public sector information licensed under the Open Government Licence v3.0.</p>`,
  sample: () => '',
  static: () => '',
};

function load(loc, mine) {
  notesEl.innerHTML = '<p class="small loading">Fetching the papers…</p>';
  roomData(loc.id).then(({ data, source, at }) => {
    if (mine !== visit) return; // they've already gone somewhere else
    stage.innerHTML = art(loc.id, data);
    const notes = NOTES[loc.id];
    notesEl.innerHTML = (source === 'sample' ? '<p class="sample-stamp">Sample data</p>' : '') +
      (notes ? notes.html(data, loc) : placeholderHtml(loc)) + SOURCES[source](at);
    tidy = notes?.wire?.(notesEl, data) || null;
  }).catch(() => {
    if (mine !== visit) return;
    notesEl.innerHTML = `<p class="lede">${loc.blurb}</p><div class="coming-soon">${pigeonSign('Back soon!')}
      <p>The pigeons couldn’t reach Parliament just now. It might be busy, or you might be offline.</p>
      <button class="pill-btn" type="button" id="room-retry">Try again</button></div>`;
    notesEl.querySelector('#room-retry').addEventListener('click', () => load(loc, mine));
  });
}

export function initRoom(parent, { back }) {
  onBack = back;
  el = document.createElement('section');
  el.id = 'room';
  el.className = 'room indoors';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-labelledby', 'room-title');
  el.hidden = true;
  el.innerHTML = `
    <div class="room-stage"></div>
    <header class="room-head">
      <button type="button" class="back-btn" aria-label="Back to the village map"><span aria-hidden="true">←</span> Village</button>
      <h2 id="room-title" class="room-title" tabindex="-1"><span class="room-tab" aria-hidden="true"></span><span class="room-name"></span></h2>
    </header>
    <aside class="room-notes"></aside>`;
  parent.appendChild(el);
  stage = el.querySelector('.room-stage');
  titleEl = el.querySelector('#room-title');
  tabEl = el.querySelector('.room-tab');
  notesEl = el.querySelector('.room-notes');
  el.querySelector('.back-btn').addEventListener('click', () => onBack());
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && current) onBack(); });
}

export const roomOpen = () => current;

/** open the room for `loc`, irising out from `from` = {x, y} in screen pixels */
export function enterRoom(loc, from) {
  const o = from || { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  el.style.setProperty('--ox', `${Math.round(o.x)}px`);
  el.style.setProperty('--oy', `${Math.round(o.y)}px`);
  if (current !== loc.id) {
    const mine = ++visit;
    tidy?.(); tidy = null;
    el.querySelector('.room-name').textContent = loc.full || loc.name;
    tabEl.style.background = `var(--c-${loc.accent || 'gold'})`;
    el.dataset.room = loc.id;
    stage.innerHTML = art(loc.id); // the room straight away; its details fill in when the data arrives
    el.scrollTop = 0;
    notesEl.scrollTop = 0;
    load(loc, mine);
  }
  current = loc.id;
  el.hidden = false;
  document.documentElement.classList.add('in-room');
  void el.offsetWidth; // let the closed iris paint before opening it
  el.classList.add('open');
  titleEl.focus({ preventScroll: true });
}

/** close the room, irising back down towards `to` if given */
export function leaveRoom(to) {
  if (!current) return;
  if (to) {
    el.style.setProperty('--ox', `${Math.round(to.x)}px`);
    el.style.setProperty('--oy', `${Math.round(to.y)}px`);
  }
  current = null;
  visit++;
  tidy?.(); tidy = null;
  el.classList.remove('open');
  document.documentElement.classList.remove('in-room');
  const done = () => { if (!current) el.hidden = true; };
  if (calm()) done(); else setTimeout(done, 560);
}
