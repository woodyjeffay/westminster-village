// The paper panel that slides up when you open a building.
// On small screens it becomes a bottom sheet.

import { pen } from '../map/helpers.js';
import { pigeon } from '../map/sprites.js';
import { pixelText } from './pixelui.js';

let el, titleEl, bodyEl, tabEl, lastFocus = null, onCloseFn = null;

export function initPanel(parent) {
  el = document.createElement('aside');
  el.id = 'panel';
  el.className = 'paper-panel';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-labelledby', 'panel-title');
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `
    <div class="panel-grip" aria-hidden="true"></div>
    <header class="panel-head">
      <span class="panel-tab" aria-hidden="true"></span>
      <h2 id="panel-title" tabindex="-1"></h2>
      <button class="round-btn small" id="panel-close" aria-label="Close panel">×</button>
    </header>
    <div class="panel-body"></div>`;
  parent.appendChild(el);
  titleEl = el.querySelector('#panel-title');
  bodyEl = el.querySelector('.panel-body');
  tabEl = el.querySelector('.panel-tab');
  el.querySelector('#panel-close').addEventListener('click', closePanel);
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) closePanel(); });
}

export const isOpen = () => el.classList.contains('open');

export function openPanel({ title, accent = 'gold', html, id, onClose }) {
  if (!isOpen()) lastFocus = document.activeElement;
  onCloseFn = onClose || null;
  titleEl.innerHTML = pixelText(title, { scale: 2, label: title });
  tabEl.style.background = `var(--c-${accent})`;
  bodyEl.innerHTML = html;
  bodyEl.scrollTop = 0;
  el.dataset.panel = id || '';
  el.classList.add('open');
  el.setAttribute('aria-hidden', 'false');
  titleEl.focus({ preventScroll: true });
  return bodyEl;
}

export function closePanel() {
  if (!isOpen()) return;
  el.classList.remove('open');
  el.setAttribute('aria-hidden', 'true');
  onCloseFn?.();
  if (lastFocus?.isConnected) lastFocus.focus({ preventScroll: true });
}

// A pigeon holding a sign. Used for "not yet", and later for loading and errors.
export function pigeonSign(text) {
  const p = pen('sign-' + text, 0.8);
  const w = Math.max(96, text.length * 8.6 + 26);
  return `<svg class="pigeon-sign" viewBox="${-w / 2 - 6} -74 ${w + 44} 80" role="img" aria-label="A pigeon holding a sign that says: ${text}">
    <g stroke="var(--ink)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none">
      ${p.line([[w / 2 - 18, -30], [w / 2 + 4, -10]], { sw: 2.6 })}
      ${p.rect(-w / 2, -68, w, 34, { fill: 'paper', sw: 3 })}
      <text x="0" y="-45" text-anchor="middle" font-size="19" class="hand" stroke="none" fill="var(--ink)">${text}</text>
      <g transform="translate(${w / 2 + 10} 0) scale(1.25)">${pigeon(p)}</g>
    </g></svg>`;
}

export function placeholderHtml(loc) {
  return `
    <p class="lede">${loc.blurb}</p>
    <h3>What you’ll find here</h3>
    <ul class="pencil-list">${loc.shows.map((s) => `<li>${s}</li>`).join('')}</ul>
    <div class="coming-soon">
      ${pigeonSign('Back soon!')}
      <p>The pigeons are still fetching the live data for this corner of the village. For now, it’s just the doorway.</p>
      <div class="sketch-lines" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    </div>`;
}
