// The furniture round the edge of the map: title card, My MP sticky note,
// round corner buttons and the footer.

import { toggleTime, getTime, onTimeChange } from './daynight.js';
import { openPanel } from './panel.js';
import { mpForPostcode } from '../data/index.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const ICON = (inner) => `<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
const SUN = ICON('<circle cx="16" cy="16" r="5.6" fill="#d6b25a"/><path d="M16 4.5v3M16 24.5v3M4.5 16h3M24.5 16h3M8 8l2.1 2.1M21.9 21.9L24 24M8 24l2.1-2.1M21.9 10.1L24 8"/>');
const MOON = ICON('<path d="M20.5 5.5a11 11 0 1 0 6 17.5a9 9 0 0 1-6-17.5z" fill="#ffe8a3"/><path d="M8 7.5v3M6.5 9h3"/>');
const SOUND_ON = ICON('<path d="M5 13v6h5l6 5V8l-6 5z" fill="#fbf9f1"/><path d="M20.5 12.5a5 5 0 0 1 0 7M23.5 9a9.5 9.5 0 0 1 0 14"/>');
const SOUND_OFF = ICON('<path d="M5 13v6h5l6 5V8l-6 5z" fill="#fbf9f1"/><path d="M21 13l6 6M27 13l-6 6"/>');

const HELP = `
  <p class="lede">An unofficial storybook map of Westminster. Every building is a doorway into what Parliament and the government are doing today.</p>
  <h3>Getting about</h3>
  <ul class="pencil-list">
    <li>Drag to wander. Scroll, pinch or press + and − to zoom.</li>
    <li>Click a building or its paper tag to go inside.</li>
    <li>Click a villager (or a pigeon) to hear what they know. You can also pick them up and put them down somewhere else.</li>
    <li>Tab moves between buildings; Enter opens one; Esc closes it.</li>
    <li>The sun and moon button switches between day and night.</li>
  </ul>
  <h3>About</h3>
  <p>This is an unofficial project. It isn’t affiliated with or endorsed by UK Parliament or the UK Government, and the drawings are our own.</p>
  <p class="small">Contains Parliamentary information licensed under the <a href="https://www.parliament.uk/site-information/copyright-parliament/open-parliament-licence/" target="_blank" rel="noopener">Open Parliament Licence v3.0</a>. Contains public sector information licensed under the <a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/" target="_blank" rel="noopener">Open Government Licence v3.0</a>.</p>`;

const PC_KEY = 'wv:postcode';
const MUTE_KEY = 'wv:muted';
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} },
};

// who represents a postcode, from the Members API
async function findMP(body, pc) {
  const slot = () => body.querySelector('#mp-found');
  try {
    const mp = await mpForPostcode(pc);
    if (!slot()) return;
    slot().innerHTML = mp
      ? `<p class="sticky-line"><strong>${esc(mp.name)}</strong></p>
         <p class="sticky-small"><i class="party-dot" style="background:${esc(mp.colour)}"></i>${esc(mp.party)}<br>MP for ${esc(mp.seat)}</p>
         <p class="sticky-small"><a href="#/commons">See how they vote</a></p>`
      : '<p class="sticky-small">Couldn’t find an MP for that postcode.</p>';
  } catch {
    if (slot()) slot().innerHTML = '<p class="sticky-small">Couldn’t reach Parliament just now.</p>';
  }
}

function stickyNote(root) {
  const note = root.querySelector('#my-mp');
  const render = () => {
    const pc = store.get(PC_KEY);
    const body = note.querySelector('.sticky-body');
    if (pc) findMP(body, pc);
    body.innerHTML = pc
      ? `<p class="sticky-line">${esc(pc)}</p>
         <div id="mp-found"><p class="sticky-small">Looking them up…</p></div>
         <button type="button" class="link-btn" id="mp-change">Change postcode</button>`
      : `<form id="mp-form" novalidate>
           <label for="mp-postcode">Who’s yours? Pop in your postcode.</label>
           <div class="sticky-row">
             <input id="mp-postcode" name="postcode" type="text" inputmode="text" autocomplete="postal-code" placeholder="SW1A 0AA" maxlength="8" spellcheck="false" />
             <button type="submit" class="pill-btn">Find</button>
           </div>
           <p class="sticky-small" id="mp-error" role="alert"></p>
         </form>`;
  };
  note.addEventListener('submit', (e) => {
    e.preventDefault();
    const raw = note.querySelector('#mp-postcode').value.trim().toUpperCase().replace(/\s+/g, '');
    if (!/^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/.test(raw)) {
      note.querySelector('#mp-error').textContent = 'That doesn’t look like a UK postcode.';
      return;
    }
    store.set(PC_KEY, raw.slice(0, -3) + ' ' + raw.slice(-3));
    render();
  });
  note.addEventListener('click', (e) => {
    if (e.target.id === 'mp-change') { store.set(PC_KEY, null); render(); note.querySelector('#mp-postcode')?.focus(); }
    if (e.target.closest('.sticky-toggle')) note.classList.toggle('expanded');
  });
  render();
}

export function initHud(root) {
  root.innerHTML = `
    <header class="title-card">
      <h1>The Westminster Village</h1>
      <p>Where do you want to go?</p>
    </header>

    <section class="sticky" id="my-mp" aria-label="My MP">
      <span class="tape" aria-hidden="true"></span>
      <button type="button" class="sticky-toggle" aria-label="Show or hide My MP"><h2>My MP</h2></button>
      <div class="sticky-body"></div>
    </section>

    <div class="corner bottom-left">
      <button class="round-btn" id="btn-time" aria-label="Switch between day and night"></button>
    </div>
    <div class="corner bottom-right">
      <button class="round-btn" id="btn-mute" aria-pressed="false" aria-label="Mute sound"></button>
      <button class="round-btn" id="btn-help" aria-label="Help and about"><span class="q">?</span></button>
    </div>

    <footer class="credit">
      Unofficial. Data from UK Parliament and GOV.UK open APIs.
      <span class="licences">Licensed under the
      <a href="https://www.parliament.uk/site-information/copyright-parliament/open-parliament-licence/" target="_blank" rel="noopener">Open Parliament Licence</a> and the
      <a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/" target="_blank" rel="noopener">Open Government Licence</a>.</span>
    </footer>`;

  const timeBtn = root.querySelector('#btn-time');
  const paintTime = () => {
    const night = getTime() !== 'day';
    timeBtn.innerHTML = night ? SUN : MOON;
    timeBtn.title = night ? 'Switch to day' : 'Switch to night';
  };
  timeBtn.addEventListener('click', toggleTime);
  onTimeChange(paintTime);
  paintTime();

  const muteBtn = root.querySelector('#btn-mute');
  const paintMute = () => {
    const muted = store.get(MUTE_KEY) !== 'false';
    muteBtn.innerHTML = muted ? SOUND_OFF : SOUND_ON;
    muteBtn.setAttribute('aria-pressed', String(muted));
    muteBtn.title = muted ? 'Sound is off' : 'Sound is on';
  };
  muteBtn.addEventListener('click', () => { store.set(MUTE_KEY, store.get(MUTE_KEY) === 'false' ? 'true' : 'false'); paintMute(); });
  paintMute();

  root.querySelector('#btn-help').addEventListener('click', () => openPanel({ title: 'How the village works', accent: 'mustard', html: HELP, id: 'help' }));

  stickyNote(root);
}
