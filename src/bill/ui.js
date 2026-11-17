// Proposing a bill from your office, and following it on a calendar. Each
// stage is a day you can press: it opens a card with what happened, why the
// stage exists, the papers, and how any vote split.

import { loadBill, proposeBill, withdrawBill, reach, journey, cleanTitle } from './sim.js';
import { whitePaper, billPaper, actPaper } from './art.js';
import { pixelText } from '../ui/pixelui.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const longDay = (d) => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const shortDay = (d) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const HOUSE = { gov: 'Government', commons: 'House of Commons', lords: 'House of Lords', both: 'Both Houses', crown: 'The Crown' };

/** the heading for the explainer on each day */
function question(s) {
  if (s.id === 'white') return 'What is a white paper?';
  if (s.id === 'ra') return 'What is Royal Assent?';
  if (s.id === 'pp') return 'What is ping-pong?';
  const stage = s.name.replace(/^Lords /, '').toLowerCase();
  return `What happens at ${stage}${s.house === 'lords' ? ' in the Lords' : ''}?`;
}

export const billHtml = () => '<section id="bill" class="bill"></section>';

// ── the papers for a stage ──────────────────────────────────────────────

const TAGS = {
  c1: 'AS INTRODUCED', c2: 'SECOND READING', cc: 'AS AMENDED IN COMMITTEE', cr: 'AS AMENDED ON REPORT', c3: 'PASSED BY THE COMMONS',
  l1: 'BROUGHT FROM THE COMMONS', l2: 'SECOND READING', lc: 'IN COMMITTEE', lr: 'AS AMENDED ON REPORT', l3: 'PASSED BY THE LORDS', pp: 'AGREED BY BOTH HOUSES',
};
function paper(bill, j, s) {
  if (s.id === 'white') return whitePaper(bill.name, j.number);
  if (s.id === 'ra') return actPaper(j.act, j.chapter);
  return billPaper(bill.title, bill.name, j.number, { house: s.house === 'lords' ? 'lords' : 'commons', tag: TAGS[s.id], amended: !!s.amended });
}

// ── how a vote split ────────────────────────────────────────────────────

/** one square for every ten votes, in each party's colour */
function squares(rows, side, fallback) {
  if (!rows) return Array.from({ length: Math.round(fallback.n / 10) }, () => `<i style="background:${fallback.colour}"></i>`).join('');
  return rows.map((p) => Array.from({ length: Math.round(p[side] / 10) }, () => `<i style="background:${esc(p.colour)}" title="${esc(p.name)}"></i>`).join('')).join('');
}
function split(v) {
  const won = v.ayes > v.noes, by = Math.abs(v.ayes - v.noes);
  const good = v.wantNo ? !won : v.defeat ? false : won;
  const verdict = v.wantNo ? `Amendment defeated by ${by}` : v.defeat ? `Government defeated by ${by}` : `Passed by ${by}`;
  const lobby = (side, label, n, colour) => `<div class="lobby"><p class="lobby-head"><span>${label}</span><b>${n}</b></p><div class="squares">${squares(v.rows, side, { n, colour })}</div></div>`;
  const table = v.rows ? `<table class="party-votes"><thead><tr><th>Party</th><th>${v.yes}</th><th>${v.no}</th></tr></thead><tbody>${
    v.rows.map((p) => `<tr><td><i class="party-dot" style="background:${esc(p.colour)}"></i>${esc(p.name)}</td><td>${p.ayes}</td><td>${p.noes}</td></tr>`).join('')}</tbody></table>` : '';
  return `<div class="split-card">
    <p class="split-on">The vote${v.on ? ` on ${esc(v.on)}` : ''} <span class="sim-tag">simulated</span></p>
    <div class="split">${lobby('ayes', v.yes, v.ayes, '#4f9d6a')}${lobby('noes', v.no, v.noes, '#b23a3a')}</div>
    <p class="verdict ${good ? 'good' : 'bad'}">${verdict}</p>
    <p class="small">One square for every ten ${v.house === 'lords' ? 'peers' : 'MPs'}. ${v.house === 'lords' ? 'In the Lords, votes are “Content” or “Not content”.' : 'MPs vote by walking through the Aye lobby or the No lobby.'}</p>
    ${table}</div>`;
}

// ── the calendar ────────────────────────────────────────────────────────

function calendar(j) {
  const first = j.stages[0].date, last = j.stages[j.stages.length - 1].date;
  const byDay = new Map(j.stages.map((s) => [s.date.toDateString(), s]));
  let html = '';
  for (let m = new Date(first.getFullYear(), first.getMonth(), 1); m <= last; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) {
    const days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    const lead = (m.getDay() + 6) % 7; // Monday first
    let cells = '<i></i>'.repeat(lead);
    for (let d = 1; d <= days; d++) {
      const s = byDay.get(new Date(m.getFullYear(), m.getMonth(), d).toDateString());
      cells += s
        ? `<button type="button" class="cal-day stage ${s.house} ${s.done ? 'done' : s.next ? 'next' : 'locked'}" data-stage="${s.i}" ${s.locked ? 'disabled' : ''} title="${esc(s.name)}${s.locked ? ' (not yet)' : ''}" aria-label="${esc(`${s.name}, ${longDay(s.date)}${s.done ? '' : s.next ? ', ready to play' : ', not yet'}`)}">${d}</button>`
        : `<span class="cal-day">${d}</span>`;
    }
    html += `<div class="cal-month"><p class="cal-name">${m.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</p>
      <div class="cal-grid"><b>M</b><b>T</b><b>W</b><b>T</b><b>F</b><b>S</b><b>S</b>${cells}</div></div>`;
  }
  return `<div class="cal">${html}</div>
    <p class="cal-key"><span class="key gov"></span>Government <span class="key commons"></span>Commons <span class="key lords"></span>Lords <span class="key both"></span>Both <span class="key crown"></span>The King</p>`;
}

// ── putting it on the page ──────────────────────────────────────────────

export function wireBill(root, data = {}) {
  const el = root.querySelector('#bill');
  if (!el) return () => {};
  const host = root.closest('.room') || document.body;
  let card = null, shown = -1;

  let opener = null;
  function closeCard() {
    if (!card) return;
    card.remove(); card = null; shown = -1;
    (opener?.isConnected ? opener : el.querySelector('.bill-card .pill-btn'))?.focus({ preventScroll: true });
  }
  function openCard(i) {
    let bill = loadBill();
    if (!bill) return;
    if (!Number.isInteger(i) || i < 0 || i > bill.reached + 1) return;
    if (!card) opener = document.activeElement;
    const fresh = i > bill.reached;
    if (fresh) bill = reach(i);
    const j = journey(bill), s = j.stages[i], next = j.stages[i + 1];
    card?.remove();
    shown = i;
    card = document.createElement('div');
    card.className = `bill-day ${s.house}${fresh ? ' fresh' : ''}`;
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    card.setAttribute('aria-label', `${s.name}, ${longDay(s.date)}`);
    card.innerHTML = `<div class="bill-sheet">
      <button type="button" class="bill-close" aria-label="Close">×</button>
      <p class="bill-date">${esc(longDay(s.date))} · ${esc(s.where)}</p>
      <h3 class="bill-stage">${pixelText(s.name, { scale: 3 })}</h3>
      <p class="bill-step"><span class="key ${s.house}"></span>${HOUSE[s.house]} · stage ${i + 1} of ${j.stages.length} · ${esc(bill.title)}</p>
      <div class="bill-cols">
        <div class="bill-art">${paper(bill, j, s)}</div>
        <div class="bill-words">
          <h4>What happened</h4>${s.story.map((p) => `<p>${esc(p)}</p>`).join('')}
          ${s.vote ? split(s.vote) : ''}
          <div class="card learn"><p class="card-title">${esc(question(s))}</p><p>${esc(s.learn)}</p></div>
        </div>
      </div>
      <div class="bill-nav">
        ${i > 0 ? `<button type="button" class="link-btn" data-go="${i - 1}">← ${esc(j.stages[i - 1].name)}</button>` : '<span></span>'}
        ${next ? `<button type="button" class="pill-btn" data-go="${i + 1}">${next.done ? '' : 'Next: '}${esc(next.name)} →</button>` : '<button type="button" class="pill-btn" data-close>It’s the law!</button>'}
      </div></div>`;
    host.appendChild(card);
    card.querySelector('.bill-sheet').scrollTop = 0;
    (card.querySelector('[data-go].pill-btn, [data-close]') || card.querySelector('.bill-close')).focus({ preventScroll: true });
    render();
  }

  function render() {
    const bill = loadBill();
    if (!bill) {
      el.innerHTML = `<h3>Propose a bill</h3>
        <div class="card lead">
          <p>Got an idea for a new law? Give it a name, and follow it through every stage in Parliament, all the way to Royal Assent.</p>
          <form id="bill-form" novalidate>
            <label class="field"><span>My bill is about…</span><input id="bill-name" type="text" maxlength="40" autocomplete="off" placeholder="e.g. Free School Breakfasts"></label>
            <button type="submit" class="pill-btn">Propose it</button>
            <p class="small" id="bill-error" role="alert"></p>
          </form>
        </div>`;
      return;
    }
    const j = journey(bill), next = j.stages[bill.reached + 1], now = j.stages[bill.reached];
    el.innerHTML = `<h3>My bill</h3>
      <div class="card lead bill-card">
        <p class="bill-title">${esc(j.law ? j.act : bill.title)}</p>
        <p class="small">${j.law ? `Law since ${shortDay(now.date)}. It took ${Math.round((now.date - j.stages[0].date) / 864e5)} days.` : now ? `Reached: <b>${esc(now.name)}</b> (stage ${bill.reached + 1} of ${j.stages.length})` : 'Proposed. The government is thinking it over.'}</p>
        <div class="bill-progress" aria-hidden="true">${j.stages.map((s) => `<i class="${s.house} ${s.done ? 'done' : ''}"></i>`).join('')}</div>
        ${next ? `<button type="button" class="pill-btn" data-stage="${next.i}">${bill.reached < 0 ? 'Start' : 'Next'}: ${esc(next.name)}, ${shortDay(next.date)}</button>` : `<button type="button" class="pill-btn" data-stage="${now.i}">See the Act</button>`}
      </div>
      <p class="small">Press a coloured day to see what happened. The stages happen in order. The dates are made up, but the gaps between stages are typical.</p>
      ${calendar(j)}
      <p class="small"><button type="button" class="link-btn" id="bill-withdraw">${j.law ? 'Propose another bill' : 'Withdraw this bill and start again'}</button></p>`;
  }

  const onClick = (e) => {
    const day = e.target.closest('[data-stage]');
    if (day && !day.disabled) return openCard(+day.dataset.stage);
    if (e.target.closest('#bill-withdraw')) {
      const bill = loadBill(), law = bill && bill.reached >= journey(bill).stages.length - 1;
      if (law || window.confirm('Withdraw your bill? Its journey so far will be lost.')) { withdrawBill(); render(); el.querySelector('#bill-name')?.focus(); }
    }
  };
  const onSubmit = (e) => {
    if (e.target.id !== 'bill-form') return;
    e.preventDefault();
    const name = cleanTitle(el.querySelector('#bill-name').value);
    if (!name) { el.querySelector('#bill-error').textContent = 'Give your bill a name: a few words about what it does.'; return; }
    proposeBill(name, data.parties);
    render();
    openCard(0);
  };
  const onCard = (e) => {
    if (!card) return;
    const go = e.target.closest('[data-go]');
    if (go) return openCard(+go.dataset.go);
    if (e.target.closest('.bill-close, [data-close]') || e.target === card) closeCard();
  };
  const onKey = (e) => {
    if (!card) return;
    if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); closeCard(); }
    if (e.key === 'ArrowRight' && shown >= 0) card.querySelector('.bill-nav .pill-btn[data-go]')?.click();
    if (e.key === 'ArrowLeft' && shown > 0) card.querySelector('.bill-nav .link-btn[data-go]')?.click();
  };
  el.addEventListener('click', onClick);
  el.addEventListener('submit', onSubmit);
  host.addEventListener('click', onCard);
  window.addEventListener('keydown', onKey, true);
  render();
  return () => {
    closeCard();
    host.removeEventListener('click', onCard);
    window.removeEventListener('keydown', onKey, true);
  };
}
