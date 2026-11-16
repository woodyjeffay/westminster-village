// The furniture round the edge of the map: title card, My MP sticky note,
// round corner buttons and the footer.

import { toggleTime, getTime, onTimeChange } from './daynight.js';
import { openPanel } from './panel.js';
import { mpForPostcode } from '../data/index.js';
import { pixelText, pixelIcon, isoFrame } from './pixelui.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const SUN = pixelIcon('sun');
const MOON = pixelIcon('moon');
const SOUND_ON = pixelIcon('soundOn');
const SOUND_OFF = pixelIcon('soundOff');

const HELP = `
  <p class="lede">An unofficial pixel-art map of Westminster. Every building is a doorway into what Parliament and the government are doing today.</p>
  <h3>Getting about</h3>
  <ul class="pencil-list">
    <li>Drag to wander. Scroll, pinch or press + and − to zoom.</li>
    <li>Click a building to step inside and find out what happens there.</li>
    <li>Click a villager (or a pigeon) to hear what they know. You can also pick them up and put them down somewhere else.</li>
    <li>Tab moves between buildings; Enter goes in; Esc comes back out.</li>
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
      <h1>${pixelText('The Westminster Village', { scale: 3, label: 'The Westminster Village' })}</h1>
      <p>A pixel village on the Thames</p>
    </header>

    <section class="sticky" id="my-mp" aria-label="My MP">
      <button type="button" class="sticky-toggle" aria-label="Show or hide My MP"><h2>${pixelText('My MP', { scale: 3 })}</h2></button>
      <div class="sticky-body"></div>
    </section>

    <div class="corner bottom-left">
      <button class="round-btn" id="btn-time" aria-label="Switch between day and night"></button>
    </div>
    <div class="corner bottom-right">
      <button class="round-btn" id="btn-mute" aria-pressed="false" aria-label="Mute sound"></button>
      <button class="round-btn" id="btn-help" aria-label="Help and about">${pixelIcon('help')}</button>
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
  // every box gets isometric depth, to match the map
  root.querySelectorAll('.title-card, .sticky, .credit').forEach((el) => isoFrame(el, 14));
  root.querySelectorAll('.round-btn').forEach((el) => isoFrame(el, 8));
}
