// What you read beside each room: the notes column on the right (or below,
// on a phone). Each entry turns a room's data into HTML, and may `wire` up
// anything interactive, returning a function that tidies up when you leave.

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const day = (d) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const longDay = (d) => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const time = (d) => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const hm = ([h, m]) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
const num = (n) => n.toLocaleString('en-GB');
function ago(d) {
  const a = new Date(); a.setHours(0, 0, 0, 0);
  const b = new Date(d); b.setHours(0, 0, 0, 0);
  const n = Math.round((a - b) / 864e5);
  return n === 0 ? 'today' : n === 1 ? 'yesterday' : n === -1 ? 'tomorrow' : n > 0 ? `${n} days ago` : `in ${-n} days`;
}
const store = {
  get: (k, f) => { try { return JSON.parse(localStorage.getItem(k)) ?? f; } catch { return f; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};

const pill = (text, colour = 'paper2') => `<span class="pill" style="--pill:var(--c-${colour})">${esc(text)}</span>`;
const h3 = (t) => `<h3>${t}</h3>`;
const lede = (loc) => `<p class="lede">${esc(loc.blurb)}</p>`;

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
  const c = pos.map(([a, rad], i) => `<circle cx="${(110 + Math.cos(a) * rad).toFixed(1)}" cy="${(112 - Math.sin(a) * rad).toFixed(1)}" r="5.4" style="fill:var(--c-${dots[i]})"/>`).join('');
  return `<svg class="hemicycle" viewBox="0 0 220 120" role="img" aria-label="Seats by party">${c}</svg>`;
}

function business(items) {
  return `<ol class="agenda">${items.map((it) => `<li class="${it.now ? 'now' : ''}${it.main ? ' main' : ''}">
    <span class="when">${hm(it.at)}</span><span class="what">${esc(it.what)}${it.now ? ` ${pill('Now', 'lamp')}` : ''}</span></li>`).join('')}</ol>`;
}

// ── the Palace ──────────────────────────────────────────────────────────

const commons = {
  html: (d, loc) => `${lede(loc)}
    ${h3('Today in the chamber')}${business(d.today)}
    ${h3('Recent votes')}
    ${d.divisions.map((v) => `<div class="card"><p class="card-title">${esc(v.title)}</p><p class="small">${day(v.date)} · ${v.passed ? pill('Passed', 'commons') : pill('Not passed', 'lords')}</p>${voteBar(v.ayes, v.noes)}</div>`).join('')}
    ${h3('How did my MP vote?')}
    <label class="field"><span>Pick an MP</span><select id="mp-pick"><option value="">Choose…</option>${d.mps.map((m) => `<option value="${m.id}">${esc(m.name)} (${esc(m.seat)})</option>`).join('')}</select></label>
    <div id="mp-votes" aria-live="polite"></div>
    ${h3('The seats')}
    ${hemicycle(d.parties)}
    <ul class="legend">${d.parties.map((p) => `<li><i style="background:var(--c-${p.colour})"></i>${esc(p.name)} <b>${p.seats}</b></li>`).join('')}</ul>`,
  wire(el, d) {
    const out = el.querySelector('#mp-votes');
    el.querySelector('#mp-pick').addEventListener('change', (e) => {
      const mp = d.mps.find((m) => m.id === e.target.value);
      if (!mp) { out.innerHTML = ''; return; }
      const party = d.partyOf[mp.party];
      out.innerHTML = `<p class="small">${esc(mp.name)} · ${esc(party.name)} · ${esc(mp.seat)}</p><ul class="votes">${d.divisions.map((v) => {
        const how = v.votes[mp.id];
        return `<li><span>${esc(v.title)}</span>${how === 'aye' ? pill('Aye', 'commons') : how === 'no' ? pill('No', 'lords') : pill('Didn’t vote')}</li>`;
      }).join('')}</ul>`;
    });
  },
};

const lords = {
  html: (d, loc) => `${lede(loc)}
    ${h3('Today in the Lords')}${business(d.today)}
    ${h3('Recent votes')}
    ${d.divisions.map((v) => `<div class="card"><p class="card-title">${esc(v.title)}</p><p class="small">${day(v.date)}</p>${voteBar(v.contents, v.notContents, 'Contents', 'Not contents')}</div>`).join('')}
    ${h3('Ping-pong')}
    ${d.pingPong.map((b) => `<div class="card pingpong"><p class="card-title">${esc(b.bill)}</p>
      <div class="table-tennis" aria-hidden="true"><span>Commons</span><i class="ball ${b.with === 'Lords' ? 'right' : 'left'}"></i><span>Lords</span></div>
      <p class="small">With the ${b.with} · round ${b.rounds}. ${esc(b.note)}</p></div>`).join('')}`,
};

const committees = {
  html: (d, loc) => `${lede(loc)}
    ${h3('This week’s evidence sessions')}
    ${d.sessions.map((s) => `<div class="card"><p class="card-title">${esc(s.committee)}</p><p class="small">${day(s.when)}, ${time(s.when)} · ${esc(s.room)}</p>
      <ul class="pencil-list small">${s.witnesses.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></div>`).join('')}
    ${h3('Current inquiries')}
    <ul class="plain">${d.committees.map((c) => `<li><b>${esc(c.name)}</b><br>${esc(c.inquiry)}<br><span class="small">Chair: ${esc(c.chair)}</span></li>`).join('')}</ul>`,
};

const bigBen = {
  html: (d, loc) => {
    const next = d.events.find((e) => e.big) || d.events[0];
    return `${lede(loc)}
    <div class="countdown" data-when="${next.when.getTime()}">
      <p class="small">Counting down to</p><p class="count-what">${esc(next.what)}</p>
      <div class="count-nums"><span><b data-u="d">–</b>days</span><span><b data-u="h">–</b>hours</span><span><b data-u="m">–</b>mins</span><span><b data-u="s">–</b>secs</span></div>
      <p class="small">${longDay(next.when)}</p></div>
    ${h3('Departures')}
    <table class="departures"><thead><tr><th>When</th><th>What</th><th></th></tr></thead><tbody>
      ${d.events.map((e) => `<tr><td>${day(e.when)}</td><td>${esc(e.what)}</td><td>${pill(ago(e.when))}</td></tr>`).join('')}
    </tbody></table>
    ${h3('The next general election')}
    <p>Must happen by <b>${longDay(d.latestElection)}</b> at the latest.</p>`;
  },
  wire(el) {
    const box = el.querySelector('.countdown');
    const when = Number(box.dataset.when);
    const tick = () => {
      let s = Math.max(0, Math.floor((when - Date.now()) / 1000));
      const u = { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
      for (const k in u) box.querySelector(`[data-u="${k}"]`).textContent = String(u[k]).padStart(k === 'd' ? 1 : 2, '0');
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  },
};

const thames = {
  html: (d, loc) => {
    const label = { bill: ['New bill', 'commons'], si: ['Statutory instrument', 'mustard'], petition: ['Petition', 'coral'] };
    return `${lede(loc)}
    ${h3('Arriving today and lately')}
    ${d.arrivals.map((a) => {
      const big = a.signatures >= 100000 ? pill('Debate threshold passed', 'lords') : a.signatures >= 10000 ? pill('Government will respond', 'mustard') : '';
      return `<div class="card arrival"><p class="small">${pill(label[a.kind][0], label[a.kind][1])} ${ago(a.when)}</p><p class="card-title">${esc(a.title)}</p>
        ${a.signatures ? `<p class="small">${num(a.signatures)} signatures ${big}</p>` : a.from ? `<p class="small">Started in the ${a.from}</p>` : ''}</div>`;
    }).join('')}
    <p class="small">Petitions get a government response at 10,000 signatures and are considered for a debate at 100,000.</p>`;
  },
};

// ── Whitehall and the Opposition ────────────────────────────────────────

const downing = {
  html: (d, loc) => `${lede(loc)}
    ${h3('Latest statements')}
    ${d.statements.map((s, i) => `<div class="card${i ? '' : ' lead'}"><p class="small">${day(s.when)}</p><p class="card-title">${esc(s.title)}</p><p>${esc(s.text)}</p></div>`).join('')}
    ${h3('The reshuffle log')}
    <ul class="plain">${d.reshuffle.map((r) => `<li><b>${esc(r.who)}</b> <span class="small">${ago(r.when)}</span><br>${esc(r.from)} → ${esc(r.to)}</li>`).join('')}</ul>`,
};

function ministers(list, shadow) {
  return list.map((m) => `<details class="minister" style="--dept:var(--c-${m.colour})">
    <summary><i class="redbox"></i><span><b>${esc(shadow ? m.shadow : m.name)}</b><br><span class="small">${shadow ? 'Shadow ' : ''}${esc(m.role)}</span></span></summary>
    <div class="minister-body">
      <p class="small">${esc(m.dept)}${shadow ? ` · shadowing ${esc(m.name)}` : ''}</p>
      ${shadow ? '' : `<p><b>Latest</b></p><ul class="pencil-list small">${m.announcements.map((a) => `<li>${esc(a.title)} <span class="small">(${ago(a.when)})</span></li>`).join('')}</ul>
      ${m.consultation ? `<p class="small">Open consultation: ${esc(m.consultation.title)}. Closes ${day(m.consultation.closes)}.</p>` : ''}
      <p class="small">Ministerial team: ${m.team.map(esc).join(', ')}</p>`}
    </div></details>`).join('');
}

const cabinet = {
  html: (d, loc) => `${lede(loc)}${h3('Round the table')}<p class="small">Open a red box to see what each department has been up to.</p>${ministers(d.cabinet, false)}`,
};

const opposition = {
  html: (d, loc) => `${lede(loc)}
    ${h3('The Shadow Cabinet')}${ministers(d.cabinet, true)}
    ${h3('Opposition days')}
    <ul class="plain">${d.days.map((o) => `<li><b>${esc(o.title)}</b> <span class="small">${day(o.when)}</span><br>${esc(o.result)}</li>`).join('')}</ul>
    ${h3('Stalls for the other parties')}
    ${d.others.map((o) => `<div class="card" style="border-left:8px solid var(--c-${d.partyOf[o.party].colour})"><p class="card-title">${esc(d.partyOf[o.party].name)}</p><p class="small">Led by ${esc(o.leader)}</p><p>${esc(o.offer)}</p></div>`).join('')}`,
};

// ── the south bank ──────────────────────────────────────────────────────

const thinktanks = {
  html: (d, loc) => `${lede(loc)}${h3('Fresh off the stalls')}
    ${d.tanks.map((t) => `<div class="card" style="border-left:8px solid var(--c-${t.colour})"><p class="small">${esc(t.name)} · ${ago(t.when)}</p><p class="card-title">${esc(t.latest)}</p></div>`).join('')}
    <p class="small">The stall holders are listed in one file, so it’s easy to add or swap them and keep the square balanced.</p>`,
};

const library = {
  html: (d, loc) => `${lede(loc)}
    ${h3('Search Hansard')}
    <form id="hansard-form" class="search"><input id="hansard-q" type="search" placeholder="Try “pump” or “hedgerow”" autocomplete="off" aria-label="Word to search for"><button class="pill-btn" type="submit">Search</button></form>
    <div id="hansard-out" aria-live="polite"></div>
    ${h3('On this day')}
    <blockquote class="quote"><p>${esc(d.onThisDay.text)}</p><footer>${esc(d.onThisDay.speaker)}, House of ${d.onThisDay.house}, ${longDay(d.onThisDay.when)}</footer></blockquote>`,
  wire(el, d) {
    const out = el.querySelector('#hansard-out');
    el.querySelector('#hansard-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const res = d.search(el.querySelector('#hansard-q').value);
      if (!res) { out.innerHTML = ''; return; }
      const max = Math.max(...res.years.map((y) => y.count));
      const cols = ['lords', 'commons', 'blue', 'mustard', 'plum', 'teal', 'coral'];
      const mark = (t) => esc(t).replace(new RegExp(res.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), (m) => `<mark>${m}</mark>`);
      out.innerHTML = `<p class="small">How often “${esc(res.word)}” was said each year</p>
        <div class="spines" role="img" aria-label="Bar chart of mentions by year">${res.years.map((y, i) => `<div class="spine-col"><span class="spine" style="height:${Math.max(6, (y.count / max) * 100)}%;background:var(--c-${cols[i % cols.length]})" title="${y.year}: ${y.count}"></span><small>’${String(y.year).slice(2)}</small></div>`).join('')}</div>
        ${res.quotes.map((q) => `<blockquote class="quote"><p>${mark(q.text)}</p><footer>${esc(q.speaker)}, ${q.when.getFullYear()}</footer></blockquote>`).join('') || '<p class="small">No quotes in the sample shelf for that word.</p>'}`;
    });
  },
};

const quangos = {
  html: (d, loc) => `${lede(loc)}
    <div class="card lead"><p class="small">Quango of the day</p><p class="card-title">${esc(d.ofTheDay.name)} (${esc(d.ofTheDay.short)})</p><p class="small">${esc(d.ofTheDay.parent)}</p></div>
    ${h3('Every hut')}
    ${d.quangos.map((q) => `<div class="card"><p class="card-title">${esc(q.short)} <span class="small">${esc(q.name)}</span></p>
      <p>Latest: ${esc(q.latest)} <span class="small">(${ago(q.when)})</span></p><p class="small">Sponsor: ${esc(q.parent)} · Head: ${esc(q.head)}</p></div>`).join('')}`,
};

const planning = {
  html: (d, loc) => {
    const max = Math.max(...d.projects.map((p) => p.waiting));
    return `${lede(loc)}${h3('In the queue, longest wait first')}
    ${d.projects.map((p) => `<div class="card"><p class="card-title">${esc(p.name)}</p><p class="small">${esc(p.region)} · ${pill(p.stage)}</p>
      <div class="wait"><span style="width:${(p.waiting / max) * 100}%"></span></div><p class="small">Waiting ${num(p.waiting)} days</p></div>`).join('')}`;
  },
};

const signpost = {
  html: (d, loc) => `${lede(loc)}
    ${h3('A guided walk')}
    <ol class="tour">${d.tour.map(([id, line]) => `<li><a href="#/${id}">${esc(line)}</a></li>`).join('')}</ol>
    ${h3('How a bill becomes law')}
    <ol class="stages">${d.stages.map(([t, s]) => `<li><b>${esc(t)}</b><br><span class="small">${esc(s)}</span></li>`).join('')}</ol>`,
};

const FOLLOW = 'wv:following', STREAK = 'wv:streak';
const yourOffice = {
  html: (d, loc) => {
    const f = store.get(FOLLOW, []);
    const box = (id, label) => `<label class="check"><input type="checkbox" value="${id}" ${f.includes(id) ? 'checked' : ''}> ${esc(label)}</label>`;
    return `${lede(loc)}
    ${h3('The Division of the day')}
    <div class="card lead" id="dotd"><p class="card-title">${esc(d.dotd.question)}</p><p class="small">${esc(d.dotd.division.title)}</p>
      <p class="small">Guess how the Commons voted:</p>
      <div class="guess"><button class="pill-btn" data-guess="aye">They said yes</button><button class="pill-btn" data-guess="no">They said no</button></div>
      <div id="dotd-out" aria-live="polite"></div></div>
    ${h3('Things I’m following')}
    <p class="small">Tick anything to pin it to your board. (Saved in this browser only.)</p>
    <div class="follow"><p><b>Bills</b></p>${d.bills.map((b) => box('bill:' + b.id, b.title)).join('')}
    <p><b>MPs</b></p>${d.mps.slice(0, 8).map((m) => box('mp:' + m.id, `${m.name} (${m.seat})`)).join('')}
    <p><b>Committees</b></p>${d.committees.map((c, i) => box('com:' + i, c.name)).join('')}</div>`;
  },
  wire(el, d) {
    el.querySelectorAll('.follow input').forEach((i) => i.addEventListener('change', () => {
      store.set(FOLLOW, [...el.querySelectorAll('.follow input:checked')].map((x) => x.value));
    }));
    const out = el.querySelector('#dotd-out');
    const today = new Date().toDateString();
    const show = (guess) => {
      const v = d.dotd.division, right = (guess === 'aye') === v.passed;
      let s = store.get(STREAK, { last: null, count: 0, guessed: null });
      if (s.guessed !== today) {
        const yest = new Date(Date.now() - 864e5).toDateString();
        s = { last: today, guessed: today, count: right ? (s.last === yest ? s.count + 1 : 1) : 0, guess };
        store.set(STREAK, s);
      }
      el.querySelectorAll('[data-guess]').forEach((b) => (b.disabled = true));
      out.innerHTML = `<p>${right ? 'Right!' : 'Not this time.'} It ${v.passed ? 'passed' : 'fell'}, ${v.ayes} to ${v.noes}.</p>${voteBar(v.ayes, v.noes)}<p class="small">Streak: <b>${s.count}</b> day${s.count === 1 ? '' : 's'}</p>`;
    };
    const s = store.get(STREAK, {});
    if (s.guessed === today) show(s.guess);
    el.querySelectorAll('[data-guess]').forEach((b) => b.addEventListener('click', () => show(b.dataset.guess)));
  },
};

export const NOTES = {
  commons, lords, committees, 'big-ben': bigBen, thames,
  downing, cabinet, opposition, 'your-office': yourOffice,
  thinktanks, library, quangos, planning, signpost,
};
