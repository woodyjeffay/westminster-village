// The paper panel that slides up when you open a building.
// On small screens it becomes a bottom sheet.

import { pigeon } from '../pixel/sprites.js';
import { toImage, upscale } from '../pixel/kit.js';
import { pixelText, isoFrame } from './pixelui.js';
import { t } from '../copy/index.js';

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
      <button class="round-btn small" id="panel-close" aria-label="${t('aria.closePanel')}">×</button>
    </header>
    <div class="panel-body"></div>`;
  parent.appendChild(el);
  isoFrame(el, 14);
  titleEl = el.querySelector('#panel-title');
  bodyEl = el.querySelector('.panel-body');
  tabEl = el.querySelector('.panel-tab');
  el.querySelector('#panel-close').addEventListener('click', closePanel);
  // Escape closes the panel (and only the panel: a room behind it stays open)
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen() && !e.defaultPrevented) { e.preventDefault(); closePanel(); } });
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

// A pixel pigeon beside a sign, for when something can't be fetched.
export function pigeonSign(text) {
  const bird = toImage(upscale(pigeon(0), 3).pix, 'day');
  return `<div class="pigeon-sign" role="img" aria-label="${t('aria.pigeonSign', { text })}">` +
    `<span class="sign">${pixelText(text.toUpperCase(), { scale: 2, label: '' })}</span>` +
    `<img src="${bird.href}" width="${bird.w}" height="${bird.h}" alt=""></div>`;
}
