// The furniture round the edge of the map: title card, My MP sticky note,
// round corner buttons and the footer.

import { toggleTime, getTime, onTimeChange } from './daynight.js';
import { openPanel } from './panel.js';
import { mpForPostcode } from '../data/index.js';
import { pixelText, pixelIcon, isoFrame } from './pixelui.js';
import { t, tList } from '../copy/index.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const SUN = pixelIcon('sun');
const MOON = pixelIcon('moon');

/** who built the village: their name, linked to their page if the copy file gives one (help.builderLink) */
function builder() {
  const name = esc(t('help.builder')), url = t('help.builderLink');
  return /^https:\/\/[^\s"<>]+$/.test(url) ? `<a href="${esc(url)}" target="_blank" rel="noopener">${name}</a>` : name;
}

const HELP = `
  <p class="lede">${t('help.lede')}</p>
  <h3>${t('help.gettingAbout')}</h3>
  <ul class="pencil-list">
${tList('help.tips').map((tip) => `    <li>${tip}</li>`).join('\n')}
  </ul>
  <p class="small">${t('help.disclaimer')}</p>
  <p class="small">${t('footer.licence', {
    openParliamentLicence: `<a href="https://www.parliament.uk/site-information/copyright-parliament/open-parliament-licence/" target="_blank" rel="noopener">${t('footer.openParliamentLicence')}</a>`,
    openGovernmentLicence: `<a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/" target="_blank" rel="noopener">${t('footer.openGovernmentLicence')}</a>`,
  })}</p>
  <p class="small">${t('help.builtBy', { name: builder() })}</p>`;

const PC_KEY = 'wv:postcode';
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
         <p class="sticky-small"><i class="party-dot" style="background:${esc(mp.colour)}"></i>${esc(mp.party)}<br>${t('myMp.mpFor', { seat: esc(mp.seat) })}</p>
         <p class="sticky-small"><a href="#/commons">${t('myMp.seeVotes')}</a></p>`
      : `<p class="sticky-small">${t('myMp.notFound')}</p>`;
  } catch {
    if (slot()) slot().innerHTML = `<p class="sticky-small">${t('myMp.unreachable')}</p>`;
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
         <div id="mp-found"><p class="sticky-small">${t('myMp.lookingUp')}</p></div>
         <button type="button" class="link-btn" id="mp-change">${t('myMp.changePostcode')}</button>`
      : `<form id="mp-form" novalidate>
           <label for="mp-postcode">${t('myMp.prompt')}</label>
           <div class="sticky-row">
             <input id="mp-postcode" name="postcode" type="text" inputmode="text" autocomplete="postal-code" placeholder="${t('myMp.postcodePlaceholder')}" maxlength="8" spellcheck="false" />
             <button type="submit" class="pill-btn">${t('myMp.find')}</button>
           </div>
           <p class="sticky-small" id="mp-error" role="alert"></p>
         </form>`;
  };
  note.addEventListener('submit', (e) => {
    e.preventDefault();
    const raw = note.querySelector('#mp-postcode').value.trim().toUpperCase().replace(/\s+/g, '');
    if (!/^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/.test(raw)) {
      note.querySelector('#mp-error').textContent = t('myMp.notAPostcode');
      return;
    }
    store.set(PC_KEY, raw.slice(0, -3) + ' ' + raw.slice(-3));
    render();
  });
  // On a phone the note folds away to just its heading; open, it drops below the
  // title, and closes with its × button, a tap anywhere else, or Escape.
  const open = (on) => {
    note.classList.toggle('expanded', on);
    note.querySelector('.sticky-toggle').setAttribute('aria-expanded', String(on));
  };
  document.addEventListener('click', (e) => { if (note.classList.contains('expanded') && !note.contains(e.target)) open(false); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && note.classList.contains('expanded')) open(false); });
  note.addEventListener('click', (e) => {
    if (e.target.id === 'mp-change') { store.set(PC_KEY, null); render(); note.querySelector('#mp-postcode')?.focus(); }
    if (e.target.closest('.sticky-toggle')) open(!note.classList.contains('expanded'));
    if (e.target.closest('.sticky-close')) open(false);
  });
  render();
}

export function initHud(root) {
  root.innerHTML = `
    <header class="title-card">
      <h1>${pixelText(t('hud.title'), { scale: 3, label: t('hud.title') })}</h1>
    </header>

    <section class="sticky" id="my-mp" aria-label="${t('aria.myMp')}">
      <button type="button" class="sticky-toggle" aria-label="${t('aria.showOrHideMyMp')}" aria-expanded="false"><h2>${pixelText(t('myMp.heading'), { scale: 3 })}</h2></button>
      <button type="button" class="round-btn small sticky-close" aria-label="${t('aria.closeMyMp')}">×</button>
      <div class="sticky-body"></div>
    </section>

    <div class="corner bottom-left">
      <button class="round-btn" id="btn-time" aria-label="${t('aria.dayAndNight')}"></button>
    </div>
    <div class="corner bottom-right">
      <button class="round-btn" id="btn-help" aria-label="${t('aria.helpAndAbout')}"><span class="btn-face">${pixelIcon('help')}</span></button>
    </div>`;

  const timeBtn = root.querySelector('#btn-time');
  const paintTime = () => {
    const night = getTime() !== 'day';
    // just the face: the button's slab drawing lives alongside it and must survive
    (timeBtn.querySelector('.btn-face') || timeBtn.appendChild(Object.assign(document.createElement('span'), { className: 'btn-face' }))).innerHTML = night ? SUN : MOON;
    timeBtn.title = night ? t('hud.switchToDay') : t('hud.switchToNight');
  };
  timeBtn.addEventListener('click', toggleTime);
  onTimeChange(paintTime);
  paintTime();

  root.querySelector('#btn-help').addEventListener('click', () => openPanel({ title: t('help.title'), accent: 'mustard', html: HELP, id: 'help' }));

  stickyNote(root);
  // every box gets isometric depth, to match the map
  root.querySelectorAll('.title-card, .sticky').forEach((el) => isoFrame(el, 14));
  root.querySelectorAll('.round-btn').forEach((el) => isoFrame(el, 8));
}
