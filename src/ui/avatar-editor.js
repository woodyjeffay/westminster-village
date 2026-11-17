// Design your character: a username (when you're setting up), and a choice
// of skin, hair and t-shirt colour, with a big preview that updates as you go.
// Used when you first join, and in Your office afterwards.

import { person } from '../pixel/props.js';
import { toImage, upscale } from '../pixel/kit.js';
import { SKIN, HAIR, SHIRT, DEFAULT_LOOK, cleanLook, USERNAME } from '../config/avatar.js';
import { t } from '../copy/index.js';
import { usernameFree, saveProfile, member } from '../auth/index.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** a picture of a character, as a data URL, for previews */
export function portrait(look) {
  const l = cleanLook(look);
  const img = toImage(upscale(person({ coat: SHIRT[l.shirt], skin: SKIN[l.skin], hair: HAIR[l.hair] }), 2).pix, 'day');
  return img.href;
}

const swatches = (name, options, chosen) => `
  <fieldset class="swatches">
    <legend>${t(`members.look.${name}`)}</legend>
    ${Object.entries(options).map(([k, colour]) => `
      <label class="swatch" title="${esc(t(`members.colours.${k}`))}">
        <input type="radio" name="${name}" value="${k}" ${k === chosen ? 'checked' : ''}>
        <span style="background:${colour}"></span>
        <span class="visually-hidden">${esc(t(`members.colours.${k}`))}</span>
      </label>`).join('')}
  </fieldset>`;

/**
 * Fill `el` with the editor. `setup`: true when joining (asks for a username
 * too). Calls `onSaved(profile)` once saved.
 */
export function mountAvatarEditor(el, { setup = false, onSaved } = {}) {
  const now = member().profile;
  let look = cleanLook(now?.look || DEFAULT_LOOK);
  el.innerHTML = `
    <form class="avatar-editor" novalidate>
      <div class="avatar-preview"><img alt="" width="64" height="104"><p class="avatar-name"></p></div>
      ${setup ? `
        <label class="field"><span>${t('members.setup.username')}</span>
          <input name="username" type="text" autocomplete="nickname" maxlength="16" spellcheck="false" required
            pattern="[A-Za-z0-9][A-Za-z0-9\\-]{1,14}[A-Za-z0-9]" aria-describedby="username-hint">
        </label>
        <p class="small" id="username-hint">${t('members.setup.usernameHint')}</p>` : ''}
      ${swatches('skin', SKIN, look.skin)}
      ${swatches('hair', HAIR, look.hair)}
      ${swatches('shirt', SHIRT, look.shirt)}
      <p class="form-error" role="alert"></p>
      <div class="editor-actions">
        <button class="pill-btn" type="submit">${(setup ? t('members.setup.save') : t('members.look.save'))}</button>
        <button class="link-btn" type="button" data-reset>${t('members.look.reset')}</button>
      </div>
    </form>`;
  const form = el.querySelector('form'), img = el.querySelector('.avatar-preview img'), error = el.querySelector('.form-error');
  const nameEl = el.querySelector('.avatar-name'), input = form.username;
  const paint = () => {
    img.src = portrait(look);
    img.alt = t('members.look.previewAlt');
    nameEl.textContent = (input?.value.trim() || now?.username || '').toUpperCase();
  };
  form.addEventListener('change', (e) => {
    if (e.target.type !== 'radio') return;
    look = { ...look, [e.target.name]: e.target.value };
    paint();
  });
  input?.addEventListener('input', paint);
  form.querySelector('[data-reset]').addEventListener('click', () => {
    look = { ...DEFAULT_LOOK };
    for (const k of ['skin', 'hair', 'shirt']) form.querySelector(`input[name="${k}"][value="${look[k]}"]`).checked = true;
    paint();
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    error.textContent = '';
    const username = setup ? input.value.trim() : now.username;
    if (setup && !USERNAME.test(username)) { error.textContent = t('members.setup.usernameShape'); input.focus(); return; }
    const button = form.querySelector('[type=submit]');
    button.disabled = true;
    try {
      if (setup && !(await usernameFree(username))) { error.textContent = t('members.setup.usernameTaken'); input.focus(); return; }
      const saved = await saveProfile({ username, look });
      onSaved?.(saved);
    } catch (err) {
      error.textContent = /unique|duplicate/i.test(err.message) ? t('members.setup.usernameTaken') : t('members.errors.save');
    } finally { button.disabled = false; }
  });
  paint();
  input?.focus();
}
