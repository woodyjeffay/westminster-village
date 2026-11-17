// Stepping inside a building. The map gives way to a full-screen room: a cosy
// isometric diorama in the same pixel art, opened with an iris from the
// building you clicked. Each room has its own address (#/commons) so the
// browser's back button takes you out again.

import { INTERIORS } from '../pixel/interiors.js';
import { toImage } from '../pixel/kit.js';
import { pigeonSign } from './panel.js';
import { pixelText } from './pixelui.js';
import { showBubble, hideBubble } from './bubble.js';
import { NOTES } from '../notes/index.js';
import { roomData } from '../data/index.js';
import { t } from '../copy/index.js';
import { member } from '../auth/index.js';

let el, stage, titleEl, tabEl, notesEl, current = null, onBack = () => {}, tidy = null, visit = 0;
let cast = [];           // whoever's in the room that you can talk to
let shown = {};          // the data the room was last drawn with
const said = {};
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** the room for a place, as SVG: one crisp image, with anyone who moves or talks layered on top */
function art(id, data = {}) {
  const draw = INTERIORS[id];
  if (!draw) return '';
  const room = draw(data, { me: member().profile });
  const img = toImage(room.pix, 'day');
  cast = room.actors;
  let s = `<image x="${img.x}" y="${img.y}" width="${img.w}" height="${img.h}" href="${img.href}"/>`;
  room.actors.forEach((a, i) => {
    const im = toImage(a.sprite.pix, 'day');
    const [ax, ay] = a.sprite.anchor;
    const walk = a.walk ? ` class="stroll" style="--dx:${a.walk[0]}px;--dy:${a.walk[1]}px;animation-duration:${a.dur || 18}s"` : '';
    const talks = a.lines ? ` class="actor talks" data-actor="${i}" tabindex="0" role="button" aria-label="${t('aria.roomActor', { name: a.name })}"` : ' class="actor"';
    s += `<g transform="translate(${a.sx} ${a.sy})"><g${walk}><g${talks}>` +
      `<rect x="${im.x - ax - 1}" y="${im.y - ay - 1}" width="${im.w + 2}" height="${im.h + 2}" fill="transparent"/>` +
      `<image class="${a.cls || ''}" x="${im.x - ax}" y="${im.y - ay}" width="${im.w}" height="${im.h}" href="${im.href}"/></g></g></g>`;
  });
  const pad = 6;
  return `<svg class="room-art pixel-room" viewBox="${img.x - pad} ${img.y - pad} ${img.w + pad * 2} ${img.h + pad * 2}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${t('aria.inside')}">${s}</svg>`;
}

function speak(target) {
  const who = cast[target.dataset.actor];
  if (!who?.lines) return;
  const i = (said[who.name] = ((said[who.name] ?? -1) + 1) % who.lines.length);
  showBubble(target, who.lines[i]);
}

const SOURCES = {
  live: (at) => `<p class="source">${t('rooms.everyRoom.liveSource', { time: at.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) })}</p>`,
  sample: () => '',
  static: () => '',
};

function load(loc, mine) {
  notesEl.innerHTML = `<p class="small loading">${t('rooms.everyRoom.fetchingThePapers')}</p>`;
  roomData(loc.id).then(({ data, source, at }) => {
    if (mine !== visit) return; // they've already gone somewhere else
    shown = data;
    stage.innerHTML = art(loc.id, data);
    const notes = NOTES[loc.id];
    notesEl.innerHTML = (source === 'sample' ? `<p class="sample-stamp">${t('rooms.everyRoom.sampleData')}</p>` : '') +
      (notes ? notes.html(data, loc) : `<p class="lede">${loc.blurb}</p>`) + SOURCES[source](at);
    tidy = notes?.wire?.(notesEl, data) || null;
  }).catch(() => {
    if (mine !== visit) return;
    notesEl.innerHTML = `<p class="lede">${loc.blurb}</p><div class="coming-soon">${pigeonSign(t('errors.backSoon'))}
      <p>${t('errors.couldntReachParliament')}</p>
      <button class="pill-btn" type="button" id="room-retry">${t('errors.tryAgain')}</button></div>`;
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
      <button type="button" class="back-btn" aria-label="${t('aria.backToTheMap')}"><span aria-hidden="true">←</span> ${t('rooms.everyRoom.back')}</button>
      <h2 id="room-title" class="room-title" tabindex="-1"><span class="room-tab" aria-hidden="true"></span><span class="room-name"></span></h2>
    </header>
    <aside class="room-notes"></aside>`;
  parent.appendChild(el);
  stage = el.querySelector('.room-stage');
  stage.addEventListener('click', (e) => { const t = e.target.closest('.talks'); if (t) speak(t); else hideBubble(); });
  stage.addEventListener('keydown', (e) => { const t = e.target.closest('.talks'); if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); speak(t); } });
  titleEl = el.querySelector('#room-title');
  tabEl = el.querySelector('.room-tab');
  notesEl = el.querySelector('.room-notes');
  el.querySelector('.back-btn').addEventListener('click', () => onBack());
  // a link from one room to another swaps rooms without adding to the history,
  // so "Village" (and the browser's back button) always goes straight to the map
  notesEl.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#/"]');
    if (!a) return;
    e.preventDefault();
    location.replace(a.getAttribute('href'));
  });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && current && !e.defaultPrevented) onBack(); });
}

export const roomOpen = () => current;

/** redraw just the picture of the room you're in (when your character changes, say) */
export function redrawRoomArt() {
  if (current && !el.hidden) stage.innerHTML = art(current, shown);
}

/** draw the room you're in again (when you log in or out, say, so members-only parts appear) */
export function refreshRoom(byId) {
  if (!current || el.hidden) return;
  tidy?.(); tidy = null;
  load(byId[current], ++visit);
}

/** open the room for `loc`, irising out from `from` = {x, y} in screen pixels */
export function enterRoom(loc, from) {
  const o = from || { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  el.style.setProperty('--ox', `${Math.round(o.x)}px`);
  el.style.setProperty('--oy', `${Math.round(o.y)}px`);
  if (current !== loc.id) {
    const mine = ++visit;
    tidy?.(); tidy = null;
    el.querySelector('.room-name').innerHTML = pixelText(loc.full || loc.name, { scale: 2 });
    tabEl.style.background = `var(--c-${loc.accent || 'gold'})`;
    el.dataset.room = loc.id;
    shown = {};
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
  hideBubble();
  visit++;
  tidy?.(); tidy = null;
  el.classList.remove('open');
  document.documentElement.classList.remove('in-room');
  const done = () => { if (!current) el.hidden = true; };
  if (calm()) done(); else setTimeout(done, 560);
}
