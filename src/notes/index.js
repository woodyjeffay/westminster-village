// What you read beside each room: the notes column on the right (or below,
// on a phone). Each entry turns a room's data into HTML, and may `wire` up
// anything interactive, returning a function that tidies up when you leave.
// Everything from an API goes through `esc` before it reaches the page.
// The words are in src/copy/en-GB.json, under rooms.<id> (and rooms.everyRoom
// for the ones every room shares).

import { byId } from '../config/locations.js';
import { membersOnly, wireMembersOnly, isMember } from '../ui/members.js';
import { mountAvatarEditor } from '../ui/avatar-editor.js';
import { billHtml, wireBill } from '../bill/ui.js';
import { t, tList } from '../copy/index.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const day = (d) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const longDay = (d) => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const time = (d) => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const num = (n) => Number(n).toLocaleString('en-GB');
function ago(d) {
  const a = new Date(); a.setHours(0, 0, 0, 0);
  const b = new Date(d); b.setHours(0, 0, 0, 0);
  const n = Math.round((a - b) / 864e5);
  return n === 0 ? t('rooms.everyRoom.today') : n === 1 ? t('rooms.everyRoom.yesterday') : n === -1 ? t('rooms.everyRoom.tomorrow') : n > 0 ? t('rooms.everyRoom.daysAgo', { n }) : t('rooms.everyRoom.inDays', { n: -n });
}
const store = {
  get: (k, f) => { try { return JSON.parse(localStorage.getItem(k)) ?? f; } catch { return f; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  raw: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
};
const debounce = (fn, ms = 300) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

const pill = (text, colour = 'paper2') => `<span class="pill" style="--pill:${colour.startsWith('#') ? colour : `var(--c-${colour})`}">${esc(text)}</span>`;
const link = (url, text) => (url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${text}</a>` : text);
const h3 = (t) => `<h3>${t}</h3>`;
// every room opens with what the place is for, and how it works with the others
const lede = (loc) => `<p class="lede">${esc(loc.blurb)}</p>` + (loc.does ? `<div class="card learn">
  <p class="card-title">${t('rooms.everyRoom.whatHappensHere')}</p><p>${esc(loc.does)}</p>
  ${loc.links?.length ? `<p class="card-title">${t('rooms.everyRoom.worksWith')}</p><ul class="links">${loc.links.map(([id, why]) => `<li><a href="#/${id}">${esc(byId[id]?.name || id)}</a>: ${esc(why)}</li>`).join('')}</ul>` : ''}</div>` : '');
const busy = (text = t('rooms.everyRoom.fetching')) => `<p class="small busy">${text}</p>`;
const oops = (text = t('errors.couldntFetch')) => `<p class="small">${text}</p>`;

// a little yes/no bar for a vote
function voteBar(yes, no, yesLabel = t('rooms.everyRoom.ayes'), noLabel = t('rooms.everyRoom.noes')) {
  const all = yes + no || 1;
  return `<div class="vote-bar" role="img" aria-label="${t('aria.voteBar', { yesLabel, yes, noLabel, no })}">
    <span class="yes" style="width:${(yes / all) * 100}%"></span><span class="no" style="width:${(no / all) * 100}%"></span></div>
    <div class="vote-nums"><span>${yesLabel} <b>${num(yes)}</b></span><span>${noLabel} <b>${num(no)}</b></span></div>`;
}

// the seats, as dots in a horseshoe: one dot for every ten MPs
function hemicycle(parties) {
  const dots = [];
  for (const p of parties) for (let i = 0; i < Math.round(p.seats / 10); i++) dots.push(p.colour);
  const rows = 5, per = [];
  let left = dots.length;
  for (let r = 0; r < rows; r++) { const n = r === rows - 1 ? left : Math.round(dots.length * (0.12 + r * 0.04)); per.push(n); left -= n; }
  const pos = [];
  per.forEach((n, r) => { const rad = 40 + r * 15; for (let i = 0; i < n; i++) { const a = Math.PI * (1 - i / Math.max(1, n - 1)); pos.push([a, rad]); } });
  pos.sort((a, b) => b[0] - a[0]);
  const c = pos.map(([a, rad], i) => `<circle cx="${(110 + Math.cos(a) * rad).toFixed(1)}" cy="${(112 - Math.sin(a) * rad).toFixed(1)}" r="5.4" style="fill:${dots[i]}"/>`).join('');
  return `<svg class="hemicycle" viewBox="0 0 220 120" role="img" aria-label="${t('aria.seats')}">${c}</svg>`;
}

function business(s, house) {
  if (s.failed) return oops(t('rooms.everyRoom.businessFailed'));
  if (!s.date) return `<p>${t('rooms.everyRoom.noBusiness')}</p>`;
  const when = s.isToday ? '' : `<p class="small">${t('rooms.everyRoom.notSittingToday', { house, date: `<b>${longDay(s.date)}</b>` })}</p>`;
  return when + `<ol class="agenda">${s.items.map((it) => `<li class="${it.main ? 'main' : ''}"><span class="when">${esc(it.time)}</span><span class="what">${esc(it.what)}</span></li>`).join('')}</ol>`;
}

// ── the Palace ──────────────────────────────────────────────────────────

const votesUrl = (id) => `https://votes.parliament.uk/votes/commons/division/${id}`;

function mpCard(mp) {
  return `<p class="mp-head"><i style="background:${esc(mp.colour)}"></i><b>${esc(mp.name)}</b><br><span class="small">${esc(mp.party)} · ${esc(mp.seat)}</span></p>`;
}
function votesList(votes) {
  if (!votes.length) return `<p class="small">${t('rooms.commons.noRecentVotes')}</p>`;
  return `<ul class="votes">${votes.map((v) => `<li><span>${esc(v.title)} <span class="small">${day(v.date)}</span></span>${v.how === 'aye' ? pill(t('rooms.everyRoom.aye'), 'commons') : v.how === 'no' ? pill(t('rooms.everyRoom.no'), 'lords') : pill(t('rooms.everyRoom.teller'))}</li>`).join('')}</ul>`;
}

const commons = {
  html: (d, loc) => `${lede(loc)}
    ${h3(d.sitting.isToday ? t('rooms.commons.todayInTheChamber') : t('rooms.commons.nextInTheChamber'))}${business(d.sitting, t('rooms.commons.house'))}
    ${h3(t('rooms.everyRoom.recentVotes'))}
    ${d.divisions.length ? '' : oops()}${d.divisions.map((v) => `<div class="card"><p class="card-title">${link(votesUrl(v.id), esc(v.title))}</p><p class="small">${day(v.date)} · ${v.passed ? pill(t('rooms.everyRoom.passed'), 'commons') : pill(t('rooms.everyRoom.notPassed'), 'lords')}</p>${voteBar(v.ayes, v.noes)}</div>`).join('')}
    ${h3(t('rooms.commons.howDidMyMpVote'))}
    ${membersOnly(`${store.raw('wv:postcode') ? `<button class="pill-btn" id="mp-mine" type="button">${t('rooms.commons.myMp', { postcode: esc(store.raw('wv:postcode')) })}</button><p class="small or">${t('rooms.commons.orSearchByName')}</p>` : ''}
    <label class="field"><span>${t('rooms.commons.mpsName')}</span><input id="mp-q" type="search" autocomplete="off" placeholder="${t('rooms.commons.mpsNamePlaceholder')}"></label>
    <div id="mp-results"></div><div id="mp-votes" aria-live="polite"></div>`, t('members.only.mpSearch'))}
    ${h3(t('rooms.commons.theSeats'))}
    ${hemicycle(d.parties)}
    <ul class="legend">${d.parties.slice(0, 7).map((p) => `<li><i style="background:${esc(p.colour)}"></i>${esc(p.name)} <b>${p.seats}</b></li>`).join('')}
    ${d.parties.length > 7 ? `<li><i style="background:#ccc"></i>${t('rooms.commons.others')} <b>${d.parties.slice(7).reduce((a, p) => a + p.seats, 0)}</b></li>` : ''}</ul>`,
  wire(el, d) {
    wireMembersOnly(el);
    if (!isMember()) return;
    const results = el.querySelector('#mp-results'), out = el.querySelector('#mp-votes');
    const show = async (mp) => {
      results.innerHTML = '';
      out.innerHTML = mpCard(mp) + busy(t('rooms.commons.fetchingTheirVotes'));
      try { out.innerHTML = mpCard(mp) + votesList(await d.mpVotes(mp.id)); } catch { out.innerHTML = mpCard(mp) + oops(); }
    };
    let found = [];
    el.querySelector('#mp-q').addEventListener('input', debounce(async (e) => {
      const q = e.target.value;
      if (q.trim().length < 2) { results.innerHTML = ''; return; }
      results.innerHTML = busy(t('rooms.everyRoom.looking'));
      try {
        found = await d.searchMPs(q);
        results.innerHTML = found.length ? `<ul class="picks">${found.map((m, i) => `<li><button type="button" data-i="${i}"><i style="background:${esc(m.colour)}"></i>${esc(m.name)} <span class="small">${esc(m.seat)}</span></button></li>`).join('')}</ul>` : `<p class="small">${t('rooms.commons.noSuchMp')}</p>`;
      } catch { results.innerHTML = oops(); }
    }));
    results.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) show(found[b.dataset.i]); });
    el.querySelector('#mp-mine')?.addEventListener('click', async () => {
      out.innerHTML = busy(t('rooms.commons.findingYourMp'));
      try { const mp = await d.mpForPostcode(store.raw('wv:postcode')); if (mp) show(mp); else out.innerHTML = oops(t('rooms.commons.noMpForPostcode')); } catch { out.innerHTML = oops(); }
    });
  },
};

const lords = {
  html: (d, loc) => `${lede(loc)}
    ${h3(d.sitting.isToday ? t('rooms.lords.todayInTheLords') : t('rooms.lords.nextInTheLords'))}${business(d.sitting, t('rooms.lords.house'))}
    ${h3(t('rooms.everyRoom.recentVotes'))}
    ${d.divisions.map((v) => `<div class="card"><p class="card-title">${esc(v.title)}</p><p class="small">${day(v.date)} · ${v.govWin ? pill(t('rooms.lords.governmentWon'), 'commons') : pill(t('rooms.lords.governmentLost'), 'lords')}</p>${voteBar(v.contents, v.notContents, t('rooms.lords.contents'), t('rooms.lords.notContents'))}</div>`).join('')}
    ${h3(t('rooms.lords.pingPong'))}
    ${d.pingPong.length ? d.pingPong.map((b) => `<div class="card pingpong"><p class="card-title">${link(b.url, esc(b.title))}</p>
      <div class="table-tennis" aria-hidden="true"><span>${t('rooms.lords.tableTennisCommons')}</span><i class="ball ${b.with === 'Lords' ? 'right' : 'left'}"></i><span>${t('rooms.lords.tableTennisLords')}</span></div>
      <p class="small">${t('rooms.lords.withThe', { house: esc(b.with), stage: esc(b.stage) })}</p></div>`).join('') : `<p class="small">${t('rooms.lords.noPingPong')}</p>`}`,
};

const committees = {
  html: (d, loc) => `${lede(loc)}
    ${h3(t('rooms.committees.comingUp'))}
    ${d.sessions.length ? d.sessions.map((s) => `<div class="card"><p class="card-title">${link(s.url, esc(s.committee))}</p><p class="small">${day(s.when)}, ${time(s.when)} · ${esc(s.room)}</p>
      ${s.topics.length ? `<ul class="pencil-list small">${s.topics.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}</div>`).join('') : `<p>${t('rooms.committees.noSessions')}</p>`}
    ${h3(t('rooms.committees.inquiries'))}
    <ul class="plain">${d.inquiries.map((c) => `<li>${link(c.url, `<b>${esc(c.title)}</b>`)}<br><span class="small">${esc(c.committee)}${c.since ? ` · ${t('rooms.committees.openSince', { date: c.since.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) })}` : ''}</span></li>`).join('')}</ul>`,
};

const bigBen = {
  html: (d, loc) => {
    const next = d.countdown;
    return `${lede(loc)}
    ${next ? `<div class="countdown" data-when="${next.when.getTime()}">
      <p class="small">${t('rooms.big-ben.countingDownTo')}</p><p class="count-what">${esc(next.what)}</p>
      <div class="count-nums"><span><b data-u="d">–</b>${t('rooms.big-ben.days')}</span><span><b data-u="h">–</b>${t('rooms.big-ben.hours')}</span><span><b data-u="m">–</b>${t('rooms.big-ben.mins')}</span><span><b data-u="s">–</b>${t('rooms.big-ben.secs')}</span></div>
      <p class="small">${longDay(next.when)}</p></div>` : ''}
    ${h3(t('rooms.big-ben.departures'))}
    <table class="departures"><thead><tr><th>${t('rooms.big-ben.when')}</th><th>${t('rooms.big-ben.what')}</th><th></th></tr></thead><tbody>
      ${d.events.map((e) => `<tr><td>${day(e.when)}</td><td>${esc(e.what)}</td><td>${pill(ago(e.when))}</td></tr>`).join('')}
    </tbody></table>
    ${h3(t('rooms.big-ben.nextElection'))}
    <p>${t('rooms.big-ben.dissolves', { dissolves: `<b>${longDay(d.dissolves)}</b>`, polling: `<b>${d.latestPolling.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</b>` })}</p>
    <p class="small">${t('rooms.big-ben.addedByHand')}</p>`;
  },
  wire(el) {
    const box = el.querySelector('.countdown');
    if (!box) return;
    const when = Number(box.dataset.when);
    const tick = () => {
      const s = Math.max(0, Math.floor((when - Date.now()) / 1000));
      const u = { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
      for (const k in u) box.querySelector(`[data-u="${k}"]`).textContent = String(u[k]).padStart(k === 'd' ? 1 : 2, '0');
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  },
};

const KIND = { bill: [t('rooms.thames.newBill'), 'commons'], si: [t('rooms.thames.statutoryInstrument'), 'mustard'], petition: [t('rooms.thames.petition'), 'coral'] };
function threshold(n) {
  return n >= 100000 ? pill(t('rooms.thames.consideredForDebate'), 'lords') : n >= 10000 ? pill(t('rooms.thames.getsAResponse'), 'mustard') : '';
}
const thames = {
  html: (d, loc) => `${lede(loc)}
    ${h3(t('rooms.thames.justArrived'))}
    ${d.arrivals.map((a) => `<div class="card arrival"><p class="small">${pill(KIND[a.kind][0], KIND[a.kind][1])} ${ago(a.date)}</p><p class="card-title">${link(a.url, esc(a.title))}</p>
      ${a.signatures != null ? `<p class="small">${t('rooms.thames.signatures', { count: num(a.signatures) })} ${threshold(a.signatures)}</p>` : a.house ? `<p class="small">${t('rooms.thames.inThe', { house: esc(a.house) })}</p>` : ''}</div>`).join('')}
    ${h3(t('rooms.thames.biggestPetitions'))}
    ${d.bigPetitions.map((p) => `<div class="card"><p class="card-title">${link(p.url, esc(p.title))}</p><p class="small">${t('rooms.thames.signatures', { count: num(p.signatures) })} ${threshold(p.signatures)}</p></div>`).join('')}
    <p class="small">${t('rooms.thames.thresholds')}</p>`,
};

// ── Whitehall and the Opposition ────────────────────────────────────────

const downing = {
  html: (d, loc) => `${lede(loc)}
    ${h3(t('rooms.downing.latest'))}
    ${d.statements.map((s, i) => `<div class="card${i ? '' : ' lead'}"><p class="small">${pill(s.kind)} ${day(s.date)}</p><p class="card-title">${link(s.url, esc(s.title))}</p>${s.text ? `<p>${esc(s.text)}</p>` : ''}</div>`).join('')}
    ${h3(t('rooms.downing.appointments'))}
    <ul class="plain">${d.reshuffle.map((r) => `<li><b>${esc(r.who)}</b> <span class="small">${t('rooms.downing.since', { date: r.since.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) })}</span><br>${esc(r.post)}</li>`).join('')}</ul>`,
};

const DEPT_COLOURS = ['redbox', 'commons', 'blue', 'plum', 'roof', 'teal', 'mustard', 'coral', 'leaf', 'sand2', 'pond', 'pink', 'brick', 'lords2'];
const cabinet = {
  html: (d, loc) => `${lede(loc)}${h3(t('rooms.cabinet.roundTheTable'))}<p class="small">${t('rooms.cabinet.openARedBox')}</p>
    ${d.cabinet.map((m, i) => `<details class="minister" style="--dept:var(--c-${DEPT_COLOURS[i % DEPT_COLOURS.length]})" data-slug="${esc(m.slug || '')}">
      <summary><i class="redbox"></i><span><b>${esc(m.name)}</b><br><span class="small">${esc(m.role)}</span></span></summary>
      <div class="minister-body">
        ${m.dept ? `<p class="small">${esc(m.dept)}</p>` : ''}
        ${m.roles.length > 1 ? `<p class="small">${t('rooms.cabinet.also', { roles: m.roles.slice(1).map(esc).join(', ') })}</p>` : ''}
        <div class="dept-news">${m.slug ? '' : ''}</div>
        ${m.team.length ? `<p class="small">${t('rooms.cabinet.ministerialTeam', { names: m.team.map(esc).join(', ') })}</p>` : ''}
        <p class="small">${link(m.url, t('rooms.cabinet.profile'))}</p>
      </div></details>`).join('')}`,
  wire(el, d) {
    el.querySelectorAll('.minister').forEach((box) => box.addEventListener('toggle', async () => {
      const slot = box.querySelector('.dept-news');
      if (!box.open || !box.dataset.slug || slot.dataset.done) return;
      slot.dataset.done = '1';
      slot.innerHTML = busy(t('rooms.cabinet.openingTheBox'));
      try {
        const n = await d.deptNews(box.dataset.slug);
        slot.innerHTML = `<p><b>${t('rooms.cabinet.latest')}</b></p><ul class="pencil-list small">${n.news.map((a) => `<li>${link(a.url, esc(a.title))} <span class="small">(${ago(a.date)})</span></li>`).join('')}</ul>
          ${n.consultations.map((c) => `<p class="small">${t('rooms.cabinet.openConsultation', { link: link(c.url, esc(c.title)) })}${c.closes ? t('rooms.cabinet.closes', { date: day(c.closes) }) : ''}</p>`).join('')}`;
      } catch { slot.innerHTML = oops(); }
    }));
  },
};

const opposition = {
  html: (d, loc) => `${lede(loc)}
    ${h3(t('rooms.opposition.shadowCabinet'))}
    <ul class="plain shadow">${d.shadow.map((s) => `<li><b>${esc(s.who)}</b><br><span class="small">${esc(s.role)}</span></li>`).join('')}</ul>
    ${h3(t('rooms.opposition.oppositionDayVotes'))}
    ${d.days.map((v) => `<div class="card"><p class="card-title">${link(votesUrl(v.id), esc(v.title))}</p><p class="small">${day(v.date)} · ${v.passed ? pill(t('rooms.everyRoom.passed'), 'commons') : pill(t('rooms.everyRoom.notPassed'), 'lords')}</p>${voteBar(v.ayes, v.noes)}</div>`).join('')}
    ${h3(t('rooms.opposition.otherParties'))}
    <ul class="legend">${d.others.map((p) => `<li><i style="background:${esc(p.colour)}"></i>${esc(p.name)} <b>${p.seats}</b></li>`).join('')}</ul>`,
};

// ── the south bank ──────────────────────────────────────────────────────

const thinktanks = {
  html: (d, loc) => `${lede(loc)}${h3(t('rooms.pressure.freshOffTheStalls'))}
    ${d.tanks.map((t) => `<div class="card" style="border-left:8px solid var(--c-${t.colour})"><p class="small">${esc(t.name)} · ${ago(t.when)}</p><p class="card-title">${esc(t.latest)}</p></div>`).join('')}
    <p class="small">${t('rooms.pressure.madeUp')}</p>`,
};

const library = {
  html: (d, loc) => `${lede(loc)}
    ${h3(t('rooms.library.searchHansard'))}
    ${membersOnly(`<form id="hansard-form" class="search"><input id="hansard-q" type="search" placeholder="${t('rooms.library.searchPlaceholder')}" autocomplete="off" aria-label="${t('aria.wordToSearchFor')}"><button class="pill-btn" type="submit">${t('rooms.library.search')}</button></form>
    <div id="hansard-out" aria-live="polite"></div>`, t('members.only.hansard'))}`,
  wire(el, d) {
    wireMembersOnly(el);
    if (!isMember()) return;
    const out = el.querySelector('#hansard-out');
    el.querySelector('#hansard-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const q = el.querySelector('#hansard-q').value.trim();
      if (!q) { out.innerHTML = ''; return; }
      out.innerHTML = busy(t('rooms.library.pullingVolumes'));
      let res;
      try { res = await d.search(q); } catch { out.innerHTML = oops(t('rooms.library.outOfReach')); return; }
      const max = Math.max(1, ...res.years.map((y) => y.count));
      const cols = ['lords', 'commons', 'blue', 'mustard', 'plum', 'teal', 'coral'];
      const re = new RegExp(res.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
      out.innerHTML = `<p class="small">${t('rooms.library.howOften', { word: esc(res.word) })}</p>
        <div class="spines" role="img" aria-label="${t('aria.mentionsByYear')}">${res.years.map((y, i) => `<div class="spine-col"><span class="spine-bar" style="height:${Math.max(4, (y.count / max) * 100)}%;background:var(--c-${cols[i % cols.length]})" title="${y.year}: ${num(y.count)}"></span><small>’${String(y.year).slice(2)}</small></div>`).join('')}</div>
        ${res.quotes.map((q) => `<blockquote class="quote"><p>${esc(q.text).replace(re, (m) => `<mark>${m}</mark>`)}</p><footer>${esc(q.who)}, ${link(q.url, esc(q.debate))}, ${day(q.date)} ${q.date.getFullYear()}</footer></blockquote>`).join('') || `<p class="small">${t('rooms.library.nobodySaidIt')}</p>`}`;
    });
  },
};

const quangos = {
  html: (d, loc) => `${lede(loc)}
    <div class="card lead"><p class="small">${t('rooms.quangos.quangoOfTheDay')}</p><p class="card-title">${link(d.ofTheDay.url, `${esc(d.ofTheDay.name)} (${esc(d.ofTheDay.short)})`)}</p><p>${esc(d.ofTheDay.does)}</p><p class="small">${t('rooms.quangos.sponsoredBy', { parent: esc(d.ofTheDay.parent) })}</p></div>
    ${h3(t('rooms.quangos.everyHut'))}
    ${d.quangos.map((q) => `<div class="card"><p class="card-title">${link(q.url, esc(q.short))} <span class="small">${esc(q.name)}</span></p><p>${esc(q.does)}</p>
      ${q.latest ? `<p>${t('rooms.quangos.latest', { link: link(q.latest.url, esc(q.latest.title)) })} <span class="small">(${ago(q.latest.date)})</span></p>` : ''}<p class="small">${t('rooms.quangos.sponsor', { parent: esc(q.parent) })}</p></div>`).join('')}`,
};

const planning = {
  html: (d, loc) => {
    const max = Math.max(...d.projects.map((p) => p.waiting));
    return `${lede(loc)}${h3(t('rooms.planning.inTheQueue'))}
    ${d.projects.map((p) => `<div class="card"><p class="card-title">${esc(p.name)}</p><p class="small">${esc(p.region)} · ${pill(p.stage)}</p>
      <div class="wait"><span style="width:${(p.waiting / max) * 100}%"></span></div><p class="small">${t('rooms.planning.waiting', { days: num(p.waiting) })}</p></div>`).join('')}
    <p class="small">${t('rooms.planning.madeUp')}</p>`;
  },
};

const signpost = {
  html: (d, loc) => `${lede(loc)}
    ${h3(t('rooms.signpost.aGuidedWalk'))}
    <ol class="tour">${d.tour.map(([id, line]) => `<li><a href="#/${id}">${esc(line)}</a></li>`).join('')}</ol>
    ${h3(t('rooms.signpost.howABillBecomesLaw'))}
    <ol class="stages">${d.stages.map(([t, s]) => `<li><b>${esc(t)}</b><br><span class="small">${esc(s)}</span></li>`).join('')}</ol>`,
};

// ── your office ─────────────────────────────────────────────────────────

const FOLLOW = 'wv:following', STREAK = 'wv:streak';
const yourOffice = {
  html: (d, loc) => `${lede(loc)}
    ${isMember() ? `${h3(t('members.look.heading'))}<div id="my-look"></div>` : ''}
    ${membersOnly(billHtml(), t('members.only.proposeBill'))}
    ${d.dotd ? `${h3(t('rooms.your-office.divisionOfTheDay'))}
    <div class="card" id="dotd"><p class="card-title">${esc(d.dotd.title)}</p><p class="small">${t('rooms.your-office.mostRecentVote', { date: day(d.dotd.date) })}</p>
      <p class="small">${t('rooms.your-office.makeYourGuess')}</p>
      <div class="guess"><button class="pill-btn" data-guess="aye">${t('rooms.your-office.itPassed')}</button><button class="pill-btn" data-guess="no">${t('rooms.your-office.itFell')}</button></div>
      <div id="dotd-out" aria-live="polite"></div></div>` : ''}
    ${h3(t('rooms.your-office.following'))}
    <div id="following"></div>
    ${membersOnly(`<p class="small">${t('rooms.your-office.addABillOrMp')}</p>
    <label class="field"><span>${t('rooms.your-office.findABillOrMp')}</span><input id="follow-q" type="search" autocomplete="off" placeholder="${t('rooms.your-office.findPlaceholder')}"></label>
    <div id="follow-results"></div>`, t('members.only.follow'))}`,
  wire(el, d) {
    wireMembersOnly(el);
    const look = el.querySelector('#my-look');
    if (look) mountAvatarEditor(look, { onSaved: () => { look.insertAdjacentHTML('beforeend', `<p class="small saved-note" role="status">${t('members.look.saved')}</p>`); } });
    const tidyBill = wireBill(el, d);
    // the division of the day
    const out = el.querySelector('#dotd-out');
    const today = new Date().toDateString();
    const v = d.dotd;
    const show = (guess) => {
      const right = (guess === 'aye') === v.passed;
      let s = store.get(STREAK, { last: null, count: 0, guessed: null, id: null });
      if (s.id !== v.id || s.guessed !== today) {
        const yest = new Date(Date.now() - 864e5).toDateString();
        s = { id: v.id, last: today, guessed: today, guess, count: right ? (s.last === yest ? s.count + 1 : 1) : 0 };
        store.set(STREAK, s);
      }
      el.querySelectorAll('[data-guess]').forEach((b) => (b.disabled = true));
      out.innerHTML = `<p>${t('rooms.your-office.result', { verdict: right ? t('rooms.your-office.right') : t('rooms.your-office.notThisTime'), outcome: v.passed ? t('rooms.your-office.passed') : t('rooms.your-office.fell'), ayes: v.ayes, noes: v.noes })}</p>${voteBar(v.ayes, v.noes)}<p class="small">${t('rooms.your-office.streak', { count: `<b>${s.count}</b>`, days: s.count === 1 ? t('rooms.your-office.day') : t('rooms.your-office.days'), link: link(votesUrl(v.id), t('rooms.your-office.theFullDivision')) })}</p>`;
    };
    const s = store.get(STREAK, {});
    if (v && s.id === v.id && s.guessed === today) show(s.guess);
    el.querySelectorAll('[data-guess]').forEach((b) => b.addEventListener('click', () => show(b.dataset.guess)));

    // things you follow, each with its latest news
    const list = el.querySelector('#following'), results = el.querySelector('#follow-results');
    const render = () => {
      const f = store.get(FOLLOW, []).filter((x) => x && x.type && x.id);
      if (!f.length) { list.innerHTML = `<p class="small">${t('rooms.your-office.nothingYet')}</p>`; return; }
      list.innerHTML = f.map((x, i) => `<div class="card follow-card" data-i="${i}"><button class="unfollow" type="button" aria-label="${t('aria.stopFollowing', { label: esc(x.label) })}" data-drop="${i}">×</button>
        <p class="card-title">${esc(x.label)}</p><div class="follow-news">${busy()}</div></div>`).join('');
      f.forEach(async (x, i) => {
        const slot = list.querySelector(`[data-i="${i}"] .follow-news`);
        try {
          if (x.type === 'bill') {
            const b = await d.billStage(x.id);
            slot.innerHTML = `<p class="small">${pill(b.stage || t('rooms.your-office.noStageYet'))} ${b.house && b.house !== 'Unassigned' ? t('rooms.your-office.inThe', { house: esc(b.house) }) : ''} · ${t('rooms.your-office.updated', { ago: ago(b.updated) })} · ${link(`https://bills.parliament.uk/bills/${x.id}`, t('rooms.your-office.billPage'))}</p>`;
          } else {
            const [last] = await d.mpVotes(x.id);
            slot.innerHTML = last ? `<p class="small">${t('rooms.your-office.lastVote', { title: esc(last.title), how: last.how === 'aye' ? pill(t('rooms.everyRoom.aye'), 'commons') : last.how === 'no' ? pill(t('rooms.everyRoom.no'), 'lords') : pill(t('rooms.everyRoom.teller')) })}</p>` : `<p class="small">${t('rooms.your-office.noRecentVotes')}</p>`;
          }
        } catch { slot.innerHTML = oops(); }
      });
    };
    list.addEventListener('click', (e) => {
      const b = e.target.closest('[data-drop]');
      if (!b) return;
      const f = store.get(FOLLOW, []); f.splice(Number(b.dataset.drop), 1); store.set(FOLLOW, f); render();
    });
    let found = [];
    el.querySelector('#follow-q')?.addEventListener('input', debounce(async (e) => {
      const q = e.target.value;
      if (q.trim().length < 2) { results.innerHTML = ''; return; }
      results.innerHTML = busy(t('rooms.everyRoom.looking'));
      try {
        const [bills, mps] = await Promise.all([d.searchBills(q), d.searchMPs(q)]);
        found = [...bills.map((b) => ({ type: 'bill', id: b.id, label: b.title, note: b.stage })), ...mps.map((m) => ({ type: 'mp', id: m.id, label: m.name, note: m.seat }))];
        results.innerHTML = found.length ? `<ul class="picks">${found.map((x, i) => `<li><button type="button" data-i="${i}">${pill(x.type === 'bill' ? t('rooms.your-office.bill') : t('rooms.your-office.mp'))} ${esc(x.label)} <span class="small">${esc(x.note || '')}</span></button></li>`).join('')}</ul>` : `<p class="small">${t('rooms.your-office.nothingByThatName')}</p>`;
      } catch { results.innerHTML = oops(); }
    }));
    results?.addEventListener('click', (e) => {
      const b = e.target.closest('[data-i]');
      if (!b) return;
      const x = found[b.dataset.i], f = store.get(FOLLOW, []);
      if (!x) return;
      if (!f.some((y) => y.type === x.type && y.id === x.id)) f.push({ type: x.type, id: x.id, label: x.label });
      store.set(FOLLOW, f);
      results.innerHTML = '';
      el.querySelector('#follow-q').value = '';
      render();
    });
    render();
    return tidyBill;
  },
};

// ── the newer places ───────────────────────────────────────────────────

const station = {
  html: (d, loc) => `${lede(loc)}${h3(t('rooms.station.departures'))}
    ${d.devolved.map((p) => `<div class="card" style="border-left:8px solid ${esc(p.colour)}"><p class="card-title">${esc(p.name)}</p><p class="small">${esc(p.where)} · ${esc(p.members)}</p><p>${esc(p.runs)}</p></div>`).join('')}
    ${h3(t('rooms.station.whatStays'))}<p>${esc(d.reserved)}</p>`,
};

const treasury = {
  html: (d, loc) => `${lede(loc)}${h3(t('rooms.treasury.latest'))}
    ${d.news.map((a) => `<div class="card"><p class="small">${ago(a.date)}</p><p class="card-title">${link(a.url, esc(a.title))}</p></div>`).join('')}
    ${d.consultations.length ? h3(t('rooms.treasury.haveYourSay')) + d.consultations.map((c) => `<p>${link(c.url, esc(c.title))}${c.closes ? ` <span class="small">${t('rooms.treasury.closes', { date: day(c.closes) })}</span>` : ''}</p>`).join('') : ''}
    ${h3(t('rooms.treasury.theBudget'))}<p>${t('rooms.treasury.aboutTheBudget')}</p>`,
};

const palace = {
  html: (d, loc) => `${lede(loc)}${h3(t('rooms.palace.whatTheKingDoes'))}
    <ul class="pencil-list">
${tList('rooms.palace.duties').map((x) => `      <li><b>${x.title}</b> ${x.text}</li>`).join('\n')}
    </ul>`,
};

const supremeCourt = {
  html: (d, loc) => `${lede(loc)}${h3(t('rooms.supreme-court.howTheCourtChecksPower'))}
    <ul class="pencil-list">
${tList('rooms.supreme-court.checks').map((x) => `      <li><b>${x.title}</b> ${x.text}</li>`).join('\n')}
    </ul>
    <p class="small">${t('rooms.supreme-court.readJudgments', { link: link('https://www.supremecourt.uk/', t('rooms.supreme-court.courtWebsite')) })}</p>`,
};

export const NOTES = {
  station, treasury, palace, 'supreme-court': supremeCourt,
  commons, lords, committees, 'big-ben': bigBen, thames,
  downing, cabinet, opposition, 'your-office': yourOffice,
  thinktanks, pressure: thinktanks, library, quangos, planning, signpost,
};
