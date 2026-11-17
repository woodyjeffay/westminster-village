// What you read beside each room: the notes column on the right (or below,
// on a phone). Each entry turns a room's data into HTML, and may `wire` up
// anything interactive, returning a function that tidies up when you leave.
// Everything from an API goes through `esc` before it reaches the page.

import { byId } from '../config/locations.js';
import { billHtml, wireBill } from '../bill/ui.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const day = (d) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const longDay = (d) => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const time = (d) => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const num = (n) => Number(n).toLocaleString('en-GB');
function ago(d) {
  const a = new Date(); a.setHours(0, 0, 0, 0);
  const b = new Date(d); b.setHours(0, 0, 0, 0);
  const n = Math.round((a - b) / 864e5);
  return n === 0 ? 'today' : n === 1 ? 'yesterday' : n === -1 ? 'tomorrow' : n > 0 ? `${n} days ago` : `in ${-n} days`;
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
  <p class="card-title">What happens here</p><p>${esc(loc.does)}</p>
  ${loc.links?.length ? `<p class="card-title">Works with</p><ul class="links">${loc.links.map(([id, why]) => `<li><a href="#/${id}">${esc(byId[id]?.name || id)}</a>: ${esc(why)}</li>`).join('')}</ul>` : ''}</div>` : '');
const busy = (t = 'Fetching…') => `<p class="small busy">${t}</p>`;
const oops = (t = 'Couldn’t fetch that just now.') => `<p class="small">${t}</p>`;

// a little yes/no bar for a vote
function voteBar(yes, no, yesLabel = 'Ayes', noLabel = 'Noes') {
  const t = yes + no || 1;
  return `<div class="vote-bar" role="img" aria-label="${yesLabel} ${yes}, ${noLabel} ${no}">
    <span class="yes" style="width:${(yes / t) * 100}%"></span><span class="no" style="width:${(no / t) * 100}%"></span></div>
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
  return `<svg class="hemicycle" viewBox="0 0 220 120" role="img" aria-label="Seats by party, one dot for every ten MPs">${c}</svg>`;
}

function business(s, house) {
  if (s.failed) return oops('Couldn’t fetch the day’s business just now.');
  if (!s.date) return `<p>No business has been published for the next few weeks. The House may be in recess.</p>`;
  const when = s.isToday ? '' : `<p class="small">The ${house} isn’t sitting today. Next sitting: <b>${longDay(s.date)}</b>.</p>`;
  return when + `<ol class="agenda">${s.items.map((it) => `<li class="${it.main ? 'main' : ''}"><span class="when">${esc(it.time)}</span><span class="what">${esc(it.what)}</span></li>`).join('')}</ol>`;
}

// ── the Palace ──────────────────────────────────────────────────────────

const votesUrl = (id) => `https://votes.parliament.uk/votes/commons/division/${id}`;

function mpCard(mp) {
  return `<p class="mp-head"><i style="background:${esc(mp.colour)}"></i><b>${esc(mp.name)}</b><br><span class="small">${esc(mp.party)} · ${esc(mp.seat)}</span></p>`;
}
function votesList(votes) {
  if (!votes.length) return '<p class="small">No recent votes on record.</p>';
  return `<ul class="votes">${votes.map((v) => `<li><span>${esc(v.title)} <span class="small">${day(v.date)}</span></span>${v.how === 'aye' ? pill('Aye', 'commons') : v.how === 'no' ? pill('No', 'lords') : pill('Teller')}</li>`).join('')}</ul>`;
}

const commons = {
  html: (d, loc) => `${lede(loc)}
    ${h3(d.sitting.isToday ? 'Today in the chamber' : 'Next in the chamber')}${business(d.sitting, 'Commons')}
    ${h3('Recent votes')}
    ${d.divisions.length ? '' : oops()}${d.divisions.map((v) => `<div class="card"><p class="card-title">${link(votesUrl(v.id), esc(v.title))}</p><p class="small">${day(v.date)} · ${v.passed ? pill('Passed', 'commons') : pill('Not passed', 'lords')}</p>${voteBar(v.ayes, v.noes)}</div>`).join('')}
    ${h3('How did my MP vote?')}
    ${store.raw('wv:postcode') ? `<button class="pill-btn" id="mp-mine" type="button">My MP (${esc(store.raw('wv:postcode'))})</button><p class="small or">or search by name</p>` : ''}
    <label class="field"><span>MP’s name</span><input id="mp-q" type="search" autocomplete="off" placeholder="e.g. Davey"></label>
    <div id="mp-results"></div><div id="mp-votes" aria-live="polite"></div>
    ${h3('The seats')}
    ${hemicycle(d.parties)}
    <ul class="legend">${d.parties.slice(0, 7).map((p) => `<li><i style="background:${esc(p.colour)}"></i>${esc(p.name)} <b>${p.seats}</b></li>`).join('')}
    ${d.parties.length > 7 ? `<li><i style="background:#ccc"></i>Others <b>${d.parties.slice(7).reduce((a, p) => a + p.seats, 0)}</b></li>` : ''}</ul>`,
  wire(el, d) {
    const results = el.querySelector('#mp-results'), out = el.querySelector('#mp-votes');
    const show = async (mp) => {
      results.innerHTML = '';
      out.innerHTML = mpCard(mp) + busy('Fetching their votes…');
      try { out.innerHTML = mpCard(mp) + votesList(await d.mpVotes(mp.id)); } catch { out.innerHTML = mpCard(mp) + oops(); }
    };
    let found = [];
    el.querySelector('#mp-q').addEventListener('input', debounce(async (e) => {
      const q = e.target.value;
      if (q.trim().length < 2) { results.innerHTML = ''; return; }
      results.innerHTML = busy('Looking…');
      try {
        found = await d.searchMPs(q);
        results.innerHTML = found.length ? `<ul class="picks">${found.map((m, i) => `<li><button type="button" data-i="${i}"><i style="background:${esc(m.colour)}"></i>${esc(m.name)} <span class="small">${esc(m.seat)}</span></button></li>`).join('')}</ul>` : '<p class="small">No current MP by that name.</p>';
      } catch { results.innerHTML = oops(); }
    }));
    results.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) show(found[b.dataset.i]); });
    el.querySelector('#mp-mine')?.addEventListener('click', async () => {
      out.innerHTML = busy('Finding your MP…');
      try { const mp = await d.mpForPostcode(store.raw('wv:postcode')); if (mp) show(mp); else out.innerHTML = oops('Couldn’t find an MP for that postcode.'); } catch { out.innerHTML = oops(); }
    });
  },
};

const lords = {
  html: (d, loc) => `${lede(loc)}
    ${h3(d.sitting.isToday ? 'Today in the Lords' : 'Next in the Lords')}${business(d.sitting, 'Lords')}
    ${h3('Recent votes')}
    ${d.divisions.map((v) => `<div class="card"><p class="card-title">${esc(v.title)}</p><p class="small">${day(v.date)} · ${v.govWin ? pill('Government won', 'commons') : pill('Government lost', 'lords')}</p>${voteBar(v.contents, v.notContents, 'Contents', 'Not contents')}</div>`).join('')}
    ${h3('Ping-pong')}
    ${d.pingPong.length ? d.pingPong.map((b) => `<div class="card pingpong"><p class="card-title">${link(b.url, esc(b.title))}</p>
      <div class="table-tennis" aria-hidden="true"><span>Commons</span><i class="ball ${b.with === 'Lords' ? 'right' : 'left'}"></i><span>Lords</span></div>
      <p class="small">With the ${esc(b.with)}: ${esc(b.stage)}.</p></div>`).join('') : '<p class="small">No bills are bouncing between the Houses right now.</p>'}`,
};

const committees = {
  html: (d, loc) => `${lede(loc)}
    ${h3('Coming up: evidence sessions')}
    ${d.sessions.length ? d.sessions.map((s) => `<div class="card"><p class="card-title">${link(s.url, esc(s.committee))}</p><p class="small">${day(s.when)}, ${time(s.when)} · ${esc(s.room)}</p>
      ${s.topics.length ? `<ul class="pencil-list small">${s.topics.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}</div>`).join('') : '<p>No public evidence sessions in the next ten days.</p>'}
    ${h3('Inquiries taking evidence')}
    <ul class="plain">${d.inquiries.map((c) => `<li>${link(c.url, `<b>${esc(c.title)}</b>`)}<br><span class="small">${esc(c.committee)}${c.since ? ` · open since ${c.since.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}` : ''}</span></li>`).join('')}</ul>`,
};

const bigBen = {
  html: (d, loc) => {
    const next = d.countdown;
    return `${lede(loc)}
    ${next ? `<div class="countdown" data-when="${next.when.getTime()}">
      <p class="small">Counting down to</p><p class="count-what">${esc(next.what)}</p>
      <div class="count-nums"><span><b data-u="d">–</b>days</span><span><b data-u="h">–</b>hours</span><span><b data-u="m">–</b>mins</span><span><b data-u="s">–</b>secs</span></div>
      <p class="small">${longDay(next.when)}</p></div>` : ''}
    ${h3('Departures')}
    <table class="departures"><thead><tr><th>When</th><th>What</th><th></th></tr></thead><tbody>
      ${d.events.map((e) => `<tr><td>${day(e.when)}</td><td>${esc(e.what)}</td><td>${pill(ago(e.when))}</td></tr>`).join('')}
    </tbody></table>
    ${h3('The next general election')}
    <p>This Parliament dissolves automatically by <b>${longDay(d.dissolves)}</b> at the latest. Polling day follows 25 working days after that, so around <b>${d.latestPolling.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</b>.</p>
    <p class="small">The Budget, the King’s Speech and by-elections are added by hand as they’re announced.</p>`;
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

const KIND = { bill: ['New bill', 'commons'], si: ['Statutory instrument', 'mustard'], petition: ['Petition', 'coral'] };
function threshold(n) {
  return n >= 100000 ? pill('Considered for debate', 'lords') : n >= 10000 ? pill('Gets a government response', 'mustard') : '';
}
const thames = {
  html: (d, loc) => `${lede(loc)}
    ${h3('Just arrived')}
    ${d.arrivals.map((a) => `<div class="card arrival"><p class="small">${pill(KIND[a.kind][0], KIND[a.kind][1])} ${ago(a.date)}</p><p class="card-title">${link(a.url, esc(a.title))}</p>
      ${a.signatures != null ? `<p class="small">${num(a.signatures)} signatures ${threshold(a.signatures)}</p>` : a.house ? `<p class="small">In the ${esc(a.house)}</p>` : ''}</div>`).join('')}
    ${h3('The biggest petitions')}
    ${d.bigPetitions.map((p) => `<div class="card"><p class="card-title">${link(p.url, esc(p.title))}</p><p class="small">${num(p.signatures)} signatures ${threshold(p.signatures)}</p></div>`).join('')}
    <p class="small">A petition gets a government response at 10,000 signatures and is considered for a debate at 100,000.</p>`,
};

// ── Whitehall and the Opposition ────────────────────────────────────────

const downing = {
  html: (d, loc) => `${lede(loc)}
    ${h3('Latest from Number 10')}
    ${d.statements.map((s, i) => `<div class="card${i ? '' : ' lead'}"><p class="small">${pill(s.kind)} ${day(s.date)}</p><p class="card-title">${link(s.url, esc(s.title))}</p>${s.text ? `<p>${esc(s.text)}</p>` : ''}</div>`).join('')}
    ${h3('Who’s in: the latest appointments')}
    <ul class="plain">${d.reshuffle.map((r) => `<li><b>${esc(r.who)}</b> <span class="small">since ${r.since.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span><br>${esc(r.post)}</li>`).join('')}</ul>`,
};

const DEPT_COLOURS = ['redbox', 'commons', 'blue', 'plum', 'roof', 'teal', 'mustard', 'coral', 'leaf', 'sand2', 'pond', 'pink', 'brick', 'lords2'];
const cabinet = {
  html: (d, loc) => `${lede(loc)}${h3('Round the table')}<p class="small">Open a red box to see what each department has been up to.</p>
    ${d.cabinet.map((m, i) => `<details class="minister" style="--dept:var(--c-${DEPT_COLOURS[i % DEPT_COLOURS.length]})" data-slug="${esc(m.slug || '')}">
      <summary><i class="redbox"></i><span><b>${esc(m.name)}</b><br><span class="small">${esc(m.role)}</span></span></summary>
      <div class="minister-body">
        ${m.dept ? `<p class="small">${esc(m.dept)}</p>` : ''}
        ${m.roles.length > 1 ? `<p class="small">Also: ${m.roles.slice(1).map(esc).join(', ')}</p>` : ''}
        <div class="dept-news">${m.slug ? '' : ''}</div>
        ${m.team.length ? `<p class="small">Ministerial team: ${m.team.map(esc).join(', ')}</p>` : ''}
        <p class="small">${link(m.url, 'Profile on GOV.UK')}</p>
      </div></details>`).join('')}`,
  wire(el, d) {
    el.querySelectorAll('.minister').forEach((box) => box.addEventListener('toggle', async () => {
      const slot = box.querySelector('.dept-news');
      if (!box.open || !box.dataset.slug || slot.dataset.done) return;
      slot.dataset.done = '1';
      slot.innerHTML = busy('Opening the box…');
      try {
        const n = await d.deptNews(box.dataset.slug);
        slot.innerHTML = `<p><b>Latest</b></p><ul class="pencil-list small">${n.news.map((a) => `<li>${link(a.url, esc(a.title))} <span class="small">(${ago(a.date)})</span></li>`).join('')}</ul>
          ${n.consultations.map((c) => `<p class="small">Open consultation: ${link(c.url, esc(c.title))}${c.closes ? `. Closes ${day(c.closes)}.` : ''}</p>`).join('')}`;
      } catch { slot.innerHTML = oops(); }
    }));
  },
};

const opposition = {
  html: (d, loc) => `${lede(loc)}
    ${h3('The Shadow Cabinet')}
    <ul class="plain shadow">${d.shadow.map((s) => `<li><b>${esc(s.who)}</b><br><span class="small">${esc(s.role)}</span></li>`).join('')}</ul>
    ${h3('Opposition day votes')}
    ${d.days.map((v) => `<div class="card"><p class="card-title">${link(votesUrl(v.id), esc(v.title))}</p><p class="small">${day(v.date)} · ${v.passed ? pill('Passed', 'commons') : pill('Not passed', 'lords')}</p>${voteBar(v.ayes, v.noes)}</div>`).join('')}
    ${h3('The other parties')}
    <ul class="legend">${d.others.map((p) => `<li><i style="background:${esc(p.colour)}"></i>${esc(p.name)} <b>${p.seats}</b></li>`).join('')}</ul>`,
};

// ── the south bank ──────────────────────────────────────────────────────

const thinktanks = {
  html: (d, loc) => `${lede(loc)}${h3('Fresh off the stalls')}
    ${d.tanks.map((t) => `<div class="card" style="border-left:8px solid var(--c-${t.colour})"><p class="small">${esc(t.name)} · ${ago(t.when)}</p><p class="card-title">${esc(t.latest)}</p></div>`).join('')}
    <p class="small">Pressure groups don’t share one open feed, so these stalls hold made-up pamphlets for now. Real think tanks, unions and campaign groups will each get a stall.</p>`,
};

const library = {
  html: (d, loc) => `${lede(loc)}
    ${h3('Search Hansard')}
    <form id="hansard-form" class="search"><input id="hansard-q" type="search" placeholder="Try “pothole” or “hedgehog”" autocomplete="off" aria-label="Word to search for"><button class="pill-btn" type="submit">Search</button></form>
    <div id="hansard-out" aria-live="polite"></div>`,
  wire(el, d) {
    const out = el.querySelector('#hansard-out');
    el.querySelector('#hansard-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const q = el.querySelector('#hansard-q').value.trim();
      if (!q) { out.innerHTML = ''; return; }
      out.innerHTML = busy('Pulling volumes off the shelves…');
      let res;
      try { res = await d.search(q); } catch { out.innerHTML = oops('The shelves are out of reach just now. Try again in a moment.'); return; }
      const max = Math.max(1, ...res.years.map((y) => y.count));
      const cols = ['lords', 'commons', 'blue', 'mustard', 'plum', 'teal', 'coral'];
      const re = new RegExp(res.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
      out.innerHTML = `<p class="small">How often “${esc(res.word)}” was said each year</p>
        <div class="spines" role="img" aria-label="Bar chart of mentions by year">${res.years.map((y, i) => `<div class="spine-col"><span class="spine-bar" style="height:${Math.max(4, (y.count / max) * 100)}%;background:var(--c-${cols[i % cols.length]})" title="${y.year}: ${num(y.count)}"></span><small>’${String(y.year).slice(2)}</small></div>`).join('')}</div>
        ${res.quotes.map((q) => `<blockquote class="quote"><p>${esc(q.text).replace(re, (m) => `<mark>${m}</mark>`)}</p><footer>${esc(q.who)}, ${link(q.url, esc(q.debate))}, ${day(q.date)} ${q.date.getFullYear()}</footer></blockquote>`).join('') || '<p class="small">Nobody has said it recently.</p>'}`;
    });
  },
};

const quangos = {
  html: (d, loc) => `${lede(loc)}
    <div class="card lead"><p class="small">Quango of the day</p><p class="card-title">${link(d.ofTheDay.url, `${esc(d.ofTheDay.name)} (${esc(d.ofTheDay.short)})`)}</p><p>${esc(d.ofTheDay.does)}</p><p class="small">Sponsored by ${esc(d.ofTheDay.parent)}</p></div>
    ${h3('Every hut')}
    ${d.quangos.map((q) => `<div class="card"><p class="card-title">${link(q.url, esc(q.short))} <span class="small">${esc(q.name)}</span></p><p>${esc(q.does)}</p>
      ${q.latest ? `<p>Latest: ${link(q.latest.url, esc(q.latest.title))} <span class="small">(${ago(q.latest.date)})</span></p>` : ''}<p class="small">Sponsor: ${esc(q.parent)}</p></div>`).join('')}`,
};

const planning = {
  html: (d, loc) => {
    const max = Math.max(...d.projects.map((p) => p.waiting));
    return `${lede(loc)}${h3('In the queue, longest wait first')}
    ${d.projects.map((p) => `<div class="card"><p class="card-title">${esc(p.name)}</p><p class="small">${esc(p.region)} · ${pill(p.stage)}</p>
      <div class="wait"><span style="width:${(p.waiting / max) * 100}%"></span></div><p class="small">Waiting ${num(p.waiting)} days</p></div>`).join('')}
    <p class="small">The national infrastructure register has no open feed yet, so these projects are made up.</p>`;
  },
};

const signpost = {
  html: (d, loc) => `${lede(loc)}
    ${h3('A guided walk')}
    <ol class="tour">${d.tour.map(([id, line]) => `<li><a href="#/${id}">${esc(line)}</a></li>`).join('')}</ol>
    ${h3('How a bill becomes law')}
    <ol class="stages">${d.stages.map(([t, s]) => `<li><b>${esc(t)}</b><br><span class="small">${esc(s)}</span></li>`).join('')}</ol>`,
};

// ── your office ─────────────────────────────────────────────────────────

const FOLLOW = 'wv:following', STREAK = 'wv:streak';
const yourOffice = {
  html: (d, loc) => `${lede(loc)}
    ${billHtml()}
    ${d.dotd ? `${h3('The Division of the day')}
    <div class="card" id="dotd"><p class="card-title">${esc(d.dotd.title)}</p><p class="small">The most recent Commons vote, ${day(d.dotd.date)}</p>
      <p class="small">Did it pass? Make your guess:</p>
      <div class="guess"><button class="pill-btn" data-guess="aye">It passed</button><button class="pill-btn" data-guess="no">It fell</button></div>
      <div id="dotd-out" aria-live="polite"></div></div>` : ''}
    ${h3('Things I’m following')}
    <div id="following"></div>
    <p class="small">Add a bill or an MP. (Saved in this browser only.)</p>
    <label class="field"><span>Find a bill or an MP</span><input id="follow-q" type="search" autocomplete="off" placeholder="e.g. Railways, or Davey"></label>
    <div id="follow-results"></div>`,
  wire(el, d) {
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
      out.innerHTML = `<p>${right ? 'Right!' : 'Not this time.'} It ${v.passed ? 'passed' : 'fell'}, ${v.ayes} to ${v.noes}.</p>${voteBar(v.ayes, v.noes)}<p class="small">Streak: <b>${s.count}</b> day${s.count === 1 ? '' : 's'} · ${link(votesUrl(v.id), 'the full division')}</p>`;
    };
    const s = store.get(STREAK, {});
    if (v && s.id === v.id && s.guessed === today) show(s.guess);
    el.querySelectorAll('[data-guess]').forEach((b) => b.addEventListener('click', () => show(b.dataset.guess)));

    // things you follow, each with its latest news
    const list = el.querySelector('#following'), results = el.querySelector('#follow-results');
    const render = () => {
      const f = store.get(FOLLOW, []).filter((x) => x && x.type && x.id);
      if (!f.length) { list.innerHTML = '<p class="small">Nothing yet.</p>'; return; }
      list.innerHTML = f.map((x, i) => `<div class="card follow-card" data-i="${i}"><button class="unfollow" type="button" aria-label="Stop following ${esc(x.label)}" data-drop="${i}">×</button>
        <p class="card-title">${esc(x.label)}</p><div class="follow-news">${busy()}</div></div>`).join('');
      f.forEach(async (x, i) => {
        const slot = list.querySelector(`[data-i="${i}"] .follow-news`);
        try {
          if (x.type === 'bill') {
            const b = await d.billStage(x.id);
            slot.innerHTML = `<p class="small">${pill(b.stage || 'No stage yet')} ${b.house && b.house !== 'Unassigned' ? `in the ${esc(b.house)}` : ''} · updated ${ago(b.updated)} · ${link(`https://bills.parliament.uk/bills/${x.id}`, 'bill page')}</p>`;
          } else {
            const [last] = await d.mpVotes(x.id);
            slot.innerHTML = last ? `<p class="small">Last vote: ${esc(last.title)} ${last.how === 'aye' ? pill('Aye', 'commons') : last.how === 'no' ? pill('No', 'lords') : pill('Teller')}</p>` : '<p class="small">No recent votes.</p>';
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
    el.querySelector('#follow-q').addEventListener('input', debounce(async (e) => {
      const q = e.target.value;
      if (q.trim().length < 2) { results.innerHTML = ''; return; }
      results.innerHTML = busy('Looking…');
      try {
        const [bills, mps] = await Promise.all([d.searchBills(q), d.searchMPs(q)]);
        found = [...bills.map((b) => ({ type: 'bill', id: b.id, label: b.title, note: b.stage })), ...mps.map((m) => ({ type: 'mp', id: m.id, label: m.name, note: m.seat }))];
        results.innerHTML = found.length ? `<ul class="picks">${found.map((x, i) => `<li><button type="button" data-i="${i}">${pill(x.type === 'bill' ? 'Bill' : 'MP')} ${esc(x.label)} <span class="small">${esc(x.note || '')}</span></button></li>`).join('')}</ul>` : '<p class="small">Nothing by that name.</p>';
      } catch { results.innerHTML = oops(); }
    }));
    results.addEventListener('click', (e) => {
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
  html: (d, loc) => `${lede(loc)}${h3('Departures')}
    ${d.devolved.map((p) => `<div class="card" style="border-left:8px solid ${esc(p.colour)}"><p class="card-title">${esc(p.name)}</p><p class="small">${esc(p.where)} · ${esc(p.members)}</p><p>${esc(p.runs)}</p></div>`).join('')}
    ${h3('What stays at Westminster')}<p>${esc(d.reserved)}</p>`,
};

const treasury = {
  html: (d, loc) => `${lede(loc)}${h3('Latest from the Treasury')}
    ${d.news.map((a) => `<div class="card"><p class="small">${ago(a.date)}</p><p class="card-title">${link(a.url, esc(a.title))}</p></div>`).join('')}
    ${d.consultations.length ? h3('Have your say') + d.consultations.map((c) => `<p>${link(c.url, esc(c.title))}${c.closes ? ` <span class="small">closes ${day(c.closes)}</span>` : ''}</p>`).join('') : ''}
    ${h3('The Budget')}<p>Once or twice a year the Chancellor stands up in the Commons with a red box and announces the government’s plans for tax and spending. MPs then vote on them.</p>`,
};

const palace = {
  html: (d, loc) => `${lede(loc)}${h3('What the King does in Parliament')}
    <ul class="pencil-list">
      <li><b>Royal Assent.</b> The last step for every bill. No monarch has refused it since 1708.</li>
      <li><b>The King’s Speech.</b> At the State Opening, the King reads out the government’s plans for the year. The government writes it.</li>
      <li><b>Appointing the Prime Minister.</b> After an election, the King invites the leader who can command most MPs to form a government.</li>
      <li><b>A weekly meeting.</b> The Prime Minister briefs the King in private every week.</li>
    </ul>`,
};

const supremeCourt = {
  html: (d, loc) => `${lede(loc)}${h3('How the court checks power')}
    <ul class="pencil-list">
      <li><b>Judicial review.</b> Anyone can ask a court to decide whether the government acted within the law.</li>
      <li><b>Devolution cases.</b> It decides whether a devolved parliament has the power to pass a law.</li>
      <li><b>Independent.</b> Judges aren’t chosen by politicians and can’t be told how to rule. Until 2009 this job was done by judges sitting in the House of Lords.</li>
    </ul>
    <p class="small">You can read its judgments on ${link('https://www.supremecourt.uk/', 'the court’s website')}.</p>`,
};

export const NOTES = {
  station, treasury, palace, 'supreme-court': supremeCourt,
  commons, lords, committees, 'big-ben': bigBen, thames,
  downing, cabinet, opposition, 'your-office': yourOffice,
  thinktanks, pressure: thinktanks, library, quangos, planning, signpost,
};
