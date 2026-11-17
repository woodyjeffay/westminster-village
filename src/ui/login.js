// Logging in and joining. Enter your email: if we know you, we email you a
// six-digit code to type in; if you're new, we email you a link to finish
// signing up, which brings you back here to choose a username and design your
// character.

import { openPanel, closePanel } from './panel.js';
import { mountAvatarEditor } from './avatar-editor.js';
import { startLogin, verifyCode, usingDemo, member, available } from '../auth/index.js';
import { t } from '../copy/index.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** the "this is the stand-in, not a real email" note shown in demo mode */
const demoNote = (html) => (usingDemo() ? `<div class="demo-note"><b>${t('members.demo.title')}</b> ${html}</div>` : '');

export function openLogin({ reason } = {}) {
  if (!available()) {
    openPanel({ title: t('members.login.title'), accent: 'coral', id: 'login', html: `<p>${t('members.login.unavailable')}</p>` });
    return;
  }
  const body = openPanel({
    title: t('members.login.title'), accent: 'coral', id: 'login',
    html: `
      ${reason ? `<p class="lede">${esc(reason)}</p>` : ''}
      <p>${t('members.login.intro')}</p>
      <form class="login-form" novalidate>
        <label class="field"><span>${t('members.login.email')}</span>
          <input name="email" type="email" autocomplete="email" inputmode="email" required spellcheck="false"></label>
        <p class="form-error" role="alert"></p>
        <button class="pill-btn" type="submit">${t('members.login.send')}</button>
      </form>
      <p class="small">${t('members.login.privacy')}</p>`,
  });
  const form = body.querySelector('form');
  form.email.focus();
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = form.email.value.trim();
    const error = form.querySelector('.form-error');
    if (!EMAIL.test(email)) { error.textContent = t('members.login.badEmail'); return; }
    const button = form.querySelector('button');
    button.disabled = true;
    try {
      const sent = await startLogin(email);
      sent.kind === 'code' ? askForCode(body, email, sent) : checkEmail(body, email, sent);
    } catch (err) {
      const why = `${err.code || ''} ${err.message || ''}`;
      error.textContent = /rate|seconds|too many/i.test(why) ? t('members.errors.tooSoon')
        : /email_address_invalid/i.test(why) ? t('members.errors.badAddress')
        : /email_address_not_authorized|not authorized/i.test(why) ? t('members.errors.notAuthorised')
        : t('members.errors.send');
      button.disabled = false;
    }
  });
}

function askForCode(body, email, sent) {
  body.innerHTML = `
    <p>${t('members.code.intro', { email: `<b>${esc(email)}</b>` })}</p>
    ${demoNote(t('members.demo.code', { code: `<code>${esc(sent.demo?.code || '')}</code>` }))}
    <form class="code-form" novalidate>
      <label class="field"><span>${t('members.code.label')}</span>
        <input name="code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="10" required></label>
      <p class="form-error" role="alert"></p>
      <button class="pill-btn" type="submit">${t('members.code.submit')}</button>
      <button class="link-btn" type="button" data-again>${t('members.code.again')}</button>
    </form>`;
  const form = body.querySelector('form');
  form.code.focus();
  form.querySelector('[data-again]').addEventListener('click', () => openLogin());
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const error = form.querySelector('.form-error'), button = form.querySelector('[type=submit]');
    button.disabled = true;
    try {
      await verifyCode(email, form.code.value);
      // what happens next (welcome, or setting up a profile) follows from the login itself: see afterLogin
    } catch {
      error.textContent = t('members.code.wrong');
      button.disabled = false;
    }
  });
}

function checkEmail(body, email, sent) {
  body.innerHTML = `
    <p>${t('members.link.intro', { email: `<b>${esc(email)}</b>` })}</p>
    ${demoNote(`<a href="${esc(sent.demo?.link || '#')}">${t('members.demo.link')}</a>`)}
    <p class="small">${t('members.link.wrongAddress')} <button class="link-btn" type="button" data-again>${t('members.code.again')}</button></p>
    <details class="small"><summary>${t('members.link.gotCode')}</summary>
      <form class="code-form" novalidate>
        <label class="field"><span>${t('members.code.label')}</span>
          <input name="code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="10"></label>
        <p class="form-error" role="alert"></p>
        <button class="pill-btn" type="submit">${t('members.code.submit')}</button>
      </form>
    </details>`;
  body.querySelector('[data-again]').addEventListener('click', () => openLogin());
  const form = body.querySelector('form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    try { await verifyCode(email, form.code.value); } catch { form.querySelector('.form-error').textContent = t('members.code.wrong'); }
  });
}

/** once logged in: set up a profile if there isn't one yet */
export function setUpProfile() {
  const body = openPanel({ title: t('members.setup.title'), accent: 'coral', id: 'setup', html: `<p>${t('members.setup.intro')}</p><div class="editor-host"></div>` });
  mountAvatarEditor(body.querySelector('.editor-host'), {
    setup: true,
    onSaved: (p) => {
      body.innerHTML = `<p class="lede">${t('members.setup.done', { name: `<b>${esc(p.username)}</b>` })}</p><p>${t('members.setup.next')}</p><button class="pill-btn" type="button" data-close>${t('members.setup.explore')}</button>`;
      body.querySelector('[data-close]').addEventListener('click', closePanel);
    },
  });
}

export const loggedInName = () => member().profile?.username;
