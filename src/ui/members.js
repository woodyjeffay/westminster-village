// Members on the map: your character and everyone else's, walking where you
// click, and saying things. There's no logging in: you make a character
// (a username and a look) and this browser remembers you.
//
// Anyone can wander the map and go inside. Once you've made a character you
// can also propose bills and search (see `membersOnly` below), and you see,
// and are seen by, everyone else who's here.

import { initMembers, onMember, isMember, member, forgetMe, joinVillage } from '../auth/index.js';
import { createPlayers } from './players.js';
import { portrait, mountAvatarEditor } from './avatar-editor.js';
import { uvToWorld, riverU, BRIDGE_V } from '../pixel/world.js';
import { SAY_MAX, USERNAME, cleanLook } from '../config/avatar.js';
import { t } from '../copy/index.js';
import { openPanel, closePanel } from './panel.js';
import { isoFrame, pixelText, pixelIcon } from './pixelui.js';
import { showBubble } from './bubble.js';
import { esc } from './html.js';

const SPOT = 'wv:me:at';
const store = {
  get: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const okPoint = (p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);
// How many can be on the shared map at once. Whoever joined first stays; if
// you'd be one too many you're told the village is full, can carry on looking
// round on your own, and are let in when there's room (checked now and then).
// It keeps the map uncrowded, and the load on Supabase Realtime small.
export const MAX_IN_VILLAGE = 30;
const FULL_RETRY = 45000;     // ms between looks to see if there's room yet (plus a little at random, so everyone waiting doesn't knock at once)
const SAY_GAP = 1000;         // a message a second, at most, from anyone
/** a point someone else sent us, made safe: somewhere real you can stand, or null */
const placeFrom = (p) => (okPoint(p) && Math.abs(p[0]) < 5000 && Math.abs(p[1]) < 5000 ? (walker.free(...p) ? p : walker.nearest(...p)) : null);
/** what someone said, made safe: plain text on one line, not too long */
const cleanSay = (text) => (typeof text === 'string' ? text.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, SAY_MAX) : '');

let players, walker, village = null, panzoom, hud;
let full = false, told = false; // the village is full; you've been told so
let lastSaid = 0;

/** where you appear: where you last stood, or somewhere along Westminster Bridge (nobody else stands there) */
function startSpot() {
  const saved = store.get(SPOT);
  if (okPoint(saved) && walker.free(...saved)) return saved;
  const here = uvToWorld(riverU(BRIDGE_V) + (Math.random() - 0.5) * 3, BRIDGE_V + (Math.random() - 0.5) * 1.2);
  return walker.nearest(...here) || here;
}

/** slide the map so your character is in view */
function lookAt(p) {
  // finding someone from inside a room goes back out to the map first
  if (document.documentElement.classList.contains('in-room')) {
    history.replaceState(null, '', location.pathname + location.search);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  }
  const r = p.el.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight;
  if (!r.width) return;
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  if (cx > 80 && cx < W - 80 && cy > 140 && cy < H - 120) return;
  panzoom.panBy(W / 2 - cx, H / 2 - cy, !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

export function initVillageMembers(svg, pz, w, hudEl) {
  panzoom = pz; hud = hudEl; walker = w;
  players = createPlayers(svg, walker);
  buildHud();
  onMember(changed);
  initMembers();
}

let joinedAs = null;
async function changed(state) {
  paintHud();
  if (state.loading) return;
  if (!isMember()) { leave(); return; }
  const id = state.id, p = state.profile;
  if (joinedAs === id) { players.restyle(id, p); village?.look(p.username, p.look); return; }
  leave();
  joinedAs = id;
  const at = startSpot();
  lookAt(players.add(id, { username: p.username, look: p.look, at }, true));
  connect(id, 0);
}

// Joining the shared map can fail now and then (Supabase is busy, or the
// connection drops), so keep trying, waiting a little longer each time.
// Each try has a number; anything that arrives for an earlier one is ignored.
let retry = 0, tries = 0;
async function connect(id, attempt) {
  clearTimeout(retry);
  if (joinedAs !== id) return; // they've started again, or gone
  const me = players.get(id), p = member().profile, ticket = ++tries;
  try {
    const v = await joinVillage({ id, username: p.username, look: p.look, at: me.at, to: null }, { update: (list) => others(id, ticket, list), say: heard, lost: () => reconnect(id, ticket) });
    if (joinedAs !== id || ticket !== tries) { v?.leave(); return; } // gone, or already stepped out (the village was full)
    village = v;
  } catch (e) {
    if (attempt === 0) console.warn('Couldn’t join the shared map yet; trying again', e);
    retry = setTimeout(() => connect(id, attempt + 1), Math.min(60000, 2000 * 2 ** attempt));
  }
}
/** drop out of the shared map, and come back after `wait` ms */
function stepOut(id, wait) {
  tries++;
  village?.leave();
  village = null;
  for (const o of players.all()) if (!o.mine) players.remove(o.id);
  clearTimeout(retry);
  retry = setTimeout(() => connect(id, 1), wait);
}
function reconnect(id, ticket) {
  if (joinedAs === id && ticket === tries) stepOut(id, 2000);
}

function leave() {
  clearTimeout(retry);
  tries++;
  village?.leave();
  village = null;
  joinedAs = null;
  full = told = false;
  players?.clear();
  paintLobby();
}

/** a visitor on the shared channel, if well formed (anyone can send anything on a public key, so trust nothing) */
const visitor = (o) => typeof o?.id === 'string' && o.id.length <= 64 && typeof o.username === 'string' && USERNAME.test(o.username);
/** the order people came in: by when they joined, then by id (so everyone agrees, even if two join at once) */
const since = (o) => (Number.isFinite(o.since) && o.since > 0 ? o.since : Infinity);
const firstCome = (a, b) => since(a) - since(b) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/** everyone on the map now, from the shared channel */
function others(myId, ticket, list) {
  if (joinedAs !== myId || ticket !== tries) return;
  // one entry each, the first MAX_IN_VILLAGE to arrive
  const seen = new Set();
  const everyone = list.filter((o) => visitor(o) && !seen.has(o.id) && seen.add(o.id)).sort(firstCome);
  const people = everyone.slice(0, MAX_IN_VILLAGE);
  // (until your own arrival has come back round, you can't tell where you are in the queue)
  full = seen.has(myId) && !people.some((o) => o.id === myId);
  if (full) {
    // one too many: step out, so as not to crowd the others, and look again later
    stepOut(myId, FULL_RETRY + Math.random() * 15000);
    const me = players.get(myId);
    if (!told && me) { told = true; showBubble(me.el.querySelector('.player-art'), t('members.lobby.full', { max: MAX_IN_VILLAGE })); }
    paintLobby();
    return;
  }
  told = false;
  const here = new Set();
  for (const o of people) {
    if (o.id === myId) continue;
    here.add(o.id);
    const look = cleanLook(o.look);
    let p = players.get(o.id);
    if (!p) p = players.add(o.id, { username: o.username, look, at: placeFrom(o.at) || startSpot() });
    else if (p.name !== o.username || p.look.skin !== look.skin || p.look.hair !== look.hair || p.look.shirt !== look.shirt) players.restyle(o.id, { username: o.username, look });
    // a new move: walk there from wherever we last saw them
    const to = placeFrom(o.to);
    if (to && Number.isFinite(o.t) && o.t !== p.lastMove) { p.lastMove = o.t; players.walk(o.id, to); }
  }
  for (const p of players.all()) if (!p.mine && !here.has(p.id)) players.remove(p.id);
  paintLobby();
}

// ── the lobby: who's here ─────────────────────────────────────────────

let lobbyBody = null;
function openLobby() {
  lobbyBody = openPanel({ title: t('members.lobby.title'), accent: 'teal', id: 'lobby', html: '', onClose: () => { lobbyBody = null; } });
  paintLobby();
}

/** the count on the lobby button, and the list in the lobby if it's open */
function paintLobby() {
  const others = players ? players.all().filter((p) => !p.mine).length : 0;
  const count = lobbyBtn?.querySelector('.lobby-count');
  if (count) { count.hidden = !others; count.textContent = others > 99 ? '99+' : String(others); }
  if (lobbyBtn) lobbyBtn.setAttribute('aria-label', others ? t('members.lobby.buttonCount', { count: others }) : t('members.lobby.button'));
  if (!lobbyBody?.isConnected) return;
  if (!isMember()) {
    lobbyBody.innerHTML = `<p>${t('members.lobby.joinFirst')}</p><button class="pill-btn" type="button" data-join>${t('members.only.button')}</button>`;
    lobbyBody.querySelector('[data-join]').addEventListener('click', makeCharacter);
    return;
  }
  const people = players.all().sort((a, b) => (b.mine - a.mine) || a.name.localeCompare(b.name));
  lobbyBody.innerHTML = `
    <p class="lede">${others ? t('members.lobby.count', { count: people.length }) : t('members.lobby.alone')}</p>
    ${full ? `<p class="small">${t('members.lobby.full', { max: MAX_IN_VILLAGE })}</p>` : village ? '' : `<p class="small">${t('members.setup.offline')}</p>`}
    <ul class="lobby-list">${people.map((p) => `<li><button type="button" data-who="${esc(p.id)}">
      <img src="${portrait(p.look)}" alt=""><b>${esc(p.name)}</b>${p.mine ? ` <span class="small">${t('members.lobby.you')}</span>` : ''}</button></li>`).join('')}</ul>
    <p class="small">${t('members.lobby.tapToFind')}</p>`;
  lobbyBody.querySelectorAll('[data-who]').forEach((b) => b.addEventListener('click', () => {
    const p = players.get(b.dataset.who);
    closePanel();
    if (p) lookAt(p);
  }));
}

function heard(id, text) {
  const p = typeof id === 'string' && players.get(id);
  const clean = cleanSay(text);
  if (!p || p.mine || !clean || Date.now() - (p.saidAt || 0) < SAY_GAP) return; // only people we can see, and not too fast
  p.saidAt = Date.now();
  players.say(id, clean);
}

/** you clicked the ground at this point on the screen: walk there */
export function walkHere(clientX, clientY) {
  if (!isMember()) return false;
  const me = players.get(member().id);
  if (!me) return false;
  const to = players.groundAt(...panzoom.toMap(clientX, clientY));
  const path = players.walk(me.id, to);
  if (!path.length) return true;
  const dest = path[path.length - 1];
  village?.move(me.at, dest);
  me.onArrive = () => store.set(SPOT, me.at.map((n) => Math.round(n)));
  return true;
}

function sayIt(text) {
  const clean = cleanSay(text);
  if (!clean || !isMember()) return;
  if (Date.now() - lastSaid < 1500) return; // a moment between messages
  lastSaid = Date.now();
  players.say(member().id, clean);
  village?.say(clean);
}

// ── the buttons ───────────────────────────────────────────────────────

let accountBtn, sayBtn, sayForm, menu, lobbyBtn;
function buildHud() {
  const corner = hud.querySelector('.bottom-right') || hud;
  accountBtn = document.createElement('button');
  accountBtn.className = 'round-btn account-btn';
  accountBtn.type = 'button';
  accountBtn.innerHTML = '<span class="btn-face"></span>';
  accountBtn.addEventListener('click', () => (isMember() ? toggleMenu() : makeCharacter()));
  corner.prepend(accountBtn);

  sayBtn = document.createElement('button');
  sayBtn.className = 'round-btn say-btn';
  sayBtn.type = 'button';
  sayBtn.innerHTML = `<span class="btn-face">${pixelIcon('say')}</span>`;
  sayBtn.setAttribute('aria-label', t('members.say.button'));
  sayBtn.title = t('members.say.button');
  sayBtn.addEventListener('click', () => toggleSay(true));
  corner.prepend(sayBtn);

  lobbyBtn = document.createElement('button');
  lobbyBtn.className = 'round-btn lobby-btn';
  lobbyBtn.type = 'button';
  lobbyBtn.innerHTML = `<span class="btn-face">${pixelIcon('people')}</span><span class="lobby-count" hidden></span>`;
  lobbyBtn.setAttribute('aria-label', t('members.lobby.button'));
  lobbyBtn.title = t('members.lobby.button');
  lobbyBtn.addEventListener('click', openLobby);
  corner.prepend(lobbyBtn);
  // the same isometric slabs as the other buttons (drawn once they're all in place)
  requestAnimationFrame(() => { isoFrame(accountBtn, 8); isoFrame(sayBtn, 8); isoFrame(lobbyBtn, 8); });

  sayForm = document.createElement('form');
  sayForm.className = 'say-form';
  sayForm.hidden = true;
  sayForm.innerHTML = `<label class="visually-hidden" for="say-input">${t('members.say.label')}</label>
    <input id="say-input" type="text" maxlength="${SAY_MAX}" autocomplete="off" placeholder="${esc(t('members.say.placeholder'))}">
    <button class="pill-btn" type="submit">${t('members.say.send')}</button>`;
  sayForm.addEventListener('submit', (e) => { e.preventDefault(); sayIt(sayForm.querySelector('input').value); sayForm.querySelector('input').value = ''; toggleSay(false); });
  sayForm.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); toggleSay(false); } });
  hud.appendChild(sayForm);
  isoFrame(sayForm, 12);

  menu = document.createElement('div');
  menu.className = 'account-menu';
  menu.hidden = true;
  menu.setAttribute('role', 'menu');
  hud.appendChild(menu);
  isoFrame(menu, 12);
  document.addEventListener('click', (e) => { if (!menu.hidden && !menu.contains(e.target) && e.target !== accountBtn && !accountBtn.contains(e.target)) menu.hidden = true; });

  // press Enter on the map to start talking
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || !isMember() || !sayForm.hidden || e.target.closest?.('input, textarea, button, [role=button], [role=dialog], a')) return;
    if (document.documentElement.classList.contains('in-room')) return;
    e.preventDefault(); toggleSay(true);
  });
}

function toggleSay(open) {
  sayForm.hidden = !open;
  if (open) sayForm.querySelector('input').focus(); else sayBtn.focus();
}

function toggleMenu() {
  const p = member().profile;
  let body = menu.querySelector('.menu-body');
  if (!body) { body = document.createElement('div'); body.className = 'menu-body'; menu.appendChild(body); }
  body.innerHTML = `<p class="account-name">${t('members.menu.signedIn', { name: `<b>${esc(p.username)}</b>` })}</p>
    <a role="menuitem" class="pill-btn" href="#/your-office">${t('members.menu.edit')}</a>
    <button role="menuitem" class="link-btn" type="button" data-out>${t('members.menu.startAgain')}</button>`;
  body.querySelector('[data-out]').addEventListener('click', async () => {
    if (!window.confirm(t('members.menu.startAgainCheck'))) return;
    menu.hidden = true;
    await forgetMe();
  });
  body.querySelector('a').addEventListener('click', () => { menu.hidden = true; });
  menu.hidden = !menu.hidden;
  if (!menu.hidden) menu.querySelector('a').focus();
}

function paintHud() {
  const state = member();
  const on = isMember();
  sayBtn.hidden = !on;
  if (!on) { sayForm.hidden = true; menu.hidden = true; }
  const face = accountBtn.querySelector('.btn-face');
  accountBtn.classList.toggle('wide-btn', !on);
  if (on) {
    face.innerHTML = `<img src="${portrait(state.profile.look)}" alt="" class="account-face">`;
    accountBtn.setAttribute('aria-label', t('members.menu.button', { name: state.profile.username }));
    accountBtn.title = state.profile.username;
  } else {
    face.innerHTML = pixelText(t('members.join.button'), { scale: 2 });
    accountBtn.setAttribute('aria-label', t('members.join.label'));
    accountBtn.title = t('members.join.label');
  }
}

/** make your character: a username and a look. Once saved, you're on the map. */
export function makeCharacter() {
  const body = openPanel({ title: t('members.setup.title'), accent: 'coral', id: 'setup', html: `<p>${t('members.setup.intro')}</p><div class="editor-host"></div>` });
  mountAvatarEditor(body.querySelector('.editor-host'), {
    setup: true,
    onSaved: (p) => {
      body.innerHTML = `<p class="lede">${t('members.setup.done', { name: `<b>${esc(p.username)}</b>` })}</p><p>${t('members.setup.next')}</p>` +
        (member().online ? '' : `<p class="small">${t('members.setup.offline')}</p>`) +
        `<button class="pill-btn" type="button" data-close>${t('members.setup.explore')}</button>`;
      body.querySelector('[data-close]').addEventListener('click', closePanel);
    },
  });
}

/**
 * Wrap a members-only feature: if you've made a character you get `html`;
 * otherwise a note asking you to make one first (which opens the designer).
 */
export function membersOnly(html, what) {
  if (isMember()) return html;
  return `<div class="members-only"><p>${t('members.only.text', { what })}</p><button class="pill-btn" type="button" data-join>${t('members.only.button')}</button></div>`;
}
/** wire up any members-only notes inside `el` */
export function wireMembersOnly(el) {
  el.querySelectorAll('[data-join]').forEach((b) => b.addEventListener('click', () => makeCharacter()));
}
export { isMember, onMember };
