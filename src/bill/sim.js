// Your own bill, and its made-up journey through Parliament.
//
// Nothing here is real legislation: you give the bill a name, and the village
// plays out the stages every bill goes through, with invented debates and
// votes. The journey is worked out from the bill's `seed`, so it's the same
// every time you look at it. It's kept in this browser only.
// The words are in src/copy/en-GB.json, under bill (and characters.billTalk
// for what the villagers say about it).

import { t, tList, tGroup, fill } from '../copy/index.js';

const KEY = 'wv:bill';
const EVENT = 'wv:bill';

// ── a little seeded randomness ──────────────────────────────────────────

function mulberry(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const between = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const pickFrom = (r, list) => list[Math.floor(r() * list.length)];

// ── keeping the bill ────────────────────────────────────────────────────

const HEX = /^#[0-9a-f]{3}([0-9a-f]{3})?$/i;
/** the bill kept in this browser, if there is one and it makes sense; anything odd is dropped */
export function loadBill() {
  let b;
  try { b = JSON.parse(localStorage.getItem(KEY)); } catch { return null; }
  if (!b || typeof b !== 'object') return null;
  const name = typeof b.name === 'string' && /^[\p{L}\p{N} '’&,()-]{3,40}$/u.test(b.name) ? b.name.trim() : null;
  if (!name || !/^\d{4}-\d{2}-\d{2}$/.test(b.start) || Number.isNaN(Date.parse(b.start))) return null;
  const parties = Array.isArray(b.parties) ? b.parties.slice(0, 8).filter((p) => p && Number.isFinite(p.seats) && p.seats > 0 && p.seats <= 650)
    .map((p) => ({ name: String(p.name || t('bill.parties.otherParties')).slice(0, 40), seats: Math.round(p.seats), colour: HEX.test(p.colour) ? p.colour : '#9a97a8' })) : [];
  return {
    name, title: t('bill.billTitle', { name }), start: b.start,
    seed: Number.isFinite(b.seed) ? b.seed >>> 0 : hash(name),
    reached: Number.isInteger(b.reached) ? Math.max(-1, Math.min(STAGES.length - 1, b.reached)) : -1,
    parties: parties.length >= 2 ? parties : BLOCS,
  };
}
function save(bill) {
  try { bill ? localStorage.setItem(KEY, JSON.stringify(bill)) : localStorage.removeItem(KEY); } catch {}
  window.dispatchEvent(new CustomEvent(EVENT));
}
export const onBillChange = (fn) => window.addEventListener(EVENT, fn);

/** tidy what was typed into a bill's short title, or null if there's nothing usable */
export function cleanTitle(raw) {
  let t = String(raw || '').replace(/[^\p{L}\p{N} '’&,()-]/gu, ' ').replace(/\s+/g, ' ').trim();
  t = t.replace(/^the\s+/i, '').replace(/\s+(bill|act)$/i, '').trim();
  if (t.length > 40) { const cut = t.lastIndexOf(' ', 40); t = t.slice(0, cut > 20 ? cut : 40).trim(); }
  for (let was = ''; was !== t;) { was = t; t = t.replace(/\s+(bill|act|and|of|for|the|in|on|at|by|to|a|with|from|&|,)$/i, '').trim(); }
  if (t.replace(/[^\p{L}\p{N}]/gu, '').length < 3 || /^(bill|act)$/i.test(t)) return null;
  return t.split(' ').map((w) => (/^(and|of|for|the|in|on|at|by|to|a|with|from)$/i.test(w) ? w.toLowerCase() : w.replace(/\p{L}/u, (c) => c.toUpperCase()))).join(' ').replace(/^./, (c) => c.toUpperCase());
}

// if the real seats can't be fetched, three plain blocs stand in
const BLOCS = [
  { name: t('bill.parties.government'), seats: 370, colour: '#7a5fa8' },
  { name: t('bill.parties.opposition'), seats: 160, colour: '#e3b54d' },
  { name: t('bill.parties.otherParties'), seats: 115, colour: '#9a97a8' },
];

/** the parties as they'll vote: the biggest few by name, the rest together */
function blocs(parties) {
  const real = (parties || []).filter((p) => p && p.seats > 0 && p.short !== 'Spk' && !/speaker/i.test(p.name));
  if (real.length < 2) return BLOCS;
  const top = real.slice(0, 5).map((p) => ({ name: String(p.name).slice(0, 40), seats: p.seats, colour: HEX.test(p.colour) ? p.colour : '#9a97a8' }));
  const rest = real.slice(5).reduce((n, p) => n + p.seats, 0);
  if (rest) top.push({ name: t('bill.parties.otherParties'), seats: rest, colour: '#9a97a8' });
  return top;
}

/** propose a bill: `name` is its short title without "Bill"; `parties` are the Commons seats, if known */
export function proposeBill(name, parties) {
  const bill = { name, title: t('bill.billTitle', { name }), seed: hash(name + Date.now()), start: new Date().toISOString().slice(0, 10), reached: -1, parties: blocs(parties) };
  save(bill);
  return bill;
}
export function withdrawBill() { save(null); }
/** mark a stage as having happened (stages happen in order) */
export function reach(i) {
  const bill = loadBill();
  if (!bill || i <= bill.reached) return bill;
  bill.reached = i;
  save(bill);
  return bill;
}

// ── the stages every bill goes through ──────────────────────────────────
// `gap` is the days since the stage before; `house` colours the calendar.

export const STAGES = [
  { id: 'white', house: 'gov', name: t('bill.stages.white.name'), gap: 0, where: t('bill.stages.white.where'),
    question: t('bill.stages.white.question'), learn: t('bill.stages.white.learn') },
  { id: 'c1', house: 'commons', name: t('bill.stages.c1.name'), gap: 9, where: t('bill.stages.c1.where'),
    question: t('bill.stages.c1.question'), learn: t('bill.stages.c1.learn') },
  { id: 'c2', house: 'commons', name: t('bill.stages.c2.name'), gap: 14, where: t('bill.stages.c2.where'), vote: true,
    question: t('bill.stages.c2.question'), learn: t('bill.stages.c2.learn') },
  { id: 'cc', house: 'commons', name: t('bill.stages.cc.name'), gap: 21, where: t('bill.stages.cc.where'),
    question: t('bill.stages.cc.question'), learn: t('bill.stages.cc.learn') },
  { id: 'cr', house: 'commons', name: t('bill.stages.cr.name'), gap: 21, where: t('bill.stages.cr.where'), vote: true,
    question: t('bill.stages.cr.question'), learn: t('bill.stages.cr.learn') },
  { id: 'c3', house: 'commons', name: t('bill.stages.c3.name'), gap: 1, where: t('bill.stages.c3.where'), vote: true,
    question: t('bill.stages.c3.question'), learn: t('bill.stages.c3.learn') },
  { id: 'l1', house: 'lords', name: t('bill.stages.l1.name'), gap: 2, where: t('bill.stages.l1.where'),
    question: t('bill.stages.l1.question'), learn: t('bill.stages.l1.learn') },
  { id: 'l2', house: 'lords', name: t('bill.stages.l2.name'), gap: 16, where: t('bill.stages.l2.where'),
    question: t('bill.stages.l2.question'), learn: t('bill.stages.l2.learn') },
  { id: 'lc', house: 'lords', name: t('bill.stages.lc.name'), gap: 21, where: t('bill.stages.lc.where'),
    question: t('bill.stages.lc.question'), learn: t('bill.stages.lc.learn') },
  { id: 'lr', house: 'lords', name: t('bill.stages.lr.name'), gap: 20, where: t('bill.stages.lr.where'), vote: true,
    question: t('bill.stages.lr.question'), learn: t('bill.stages.lr.learn') },
  { id: 'l3', house: 'lords', name: t('bill.stages.l3.name'), gap: 8, where: t('bill.stages.l3.where'),
    question: t('bill.stages.l3.question'), learn: t('bill.stages.l3.learn') },
  { id: 'pp', house: 'both', name: t('bill.stages.pp.name'), gap: 7, where: t('bill.stages.pp.where'), vote: true,
    question: t('bill.stages.pp.question'), learn: t('bill.stages.pp.learn') },
  { id: 'ra', house: 'crown', name: t('bill.stages.ra.name'), gap: 6, where: t('bill.stages.ra.where'),
    question: t('bill.stages.ra.question'), learn: t('bill.stages.ra.learn') },
];

/** the next day Parliament would sit: Monday to Thursday, for simplicity */
function sittingDay(d) {
  const day = new Date(d);
  while ([0, 5, 6].includes(day.getDay())) day.setDate(day.getDate() + 1);
  return day;
}

/** how the Commons splits. `rebel` is the share of government MPs who break ranks; `flip` is a vote the government wants to lose */
function commonsVote(r, parties, lean, { rebel, turnout, flip = false }) {
  const rows = parties.map((p, i) => {
    const voting = Math.round(p.seats * Math.min(0.98, turnout + (r() - 0.5) * 0.06));
    const forBill = Math.round(voting * (i === 0 ? 1 - rebel : lean[i]));
    const [ayes, noes] = flip ? [voting - forBill, forBill] : [forBill, voting - forBill];
    return { name: p.name, colour: p.colour, ayes, noes };
  });
  const ayes = rows.reduce((n, x) => n + x.ayes, 0), noes = rows.reduce((n, x) => n + x.noes, 0);
  return { house: 'commons', yes: t('bill.vote.ayes'), no: t('bill.vote.noes'), ayes, noes, rows };
}

const INSULTS = tList('bill.debate.insults');
const WEAKEN = tList('bill.debate.weakeningAmendments');
const LORDS_ADD = tList('bill.debate.lordsAdditions');
const EXPERTS = tList('bill.debate.expertPeers');
/** a stage's two paragraphs of what happened, with the numbers filled in */
const story = (paragraphs, vars) => paragraphs.map((p) => fill(p, vars));

/**
 * The bill's whole journey: every stage with its date, what happened, and how
 * any vote went. `done` stages have happened; the `next` one is ready to play.
 */
export function journey(bill) {
  const r = mulberry(bill.seed);
  const parties = bill.parties?.length ? bill.parties : BLOCS;
  // how warmly each party feels about the bill (the share of its MPs who'll back it)
  const lean = parties.map((p, i) => (i === 0 ? 1 : i === 1 ? 0.02 : pickFrom(r, [0.95, 0.9, 0.5, 0.06, 0.04])));
  const number = between(r, 12, 240);
  const about = bill.name;
  let date = new Date(bill.start + 'T12:00:00');
  const facts = {};

  const stages = STAGES.map((s, i) => {
    date = sittingDay(new Date(date.getFullYear(), date.getMonth(), date.getDate() + s.gap, 12));
    const out = { ...s, i, date: new Date(date), done: i <= bill.reached, next: i === bill.reached + 1, locked: i > bill.reached + 1, vote: null };
    switch (s.id) {
      case 'white':
        out.story = story(tList('bill.stages.white.story'), { name: about });
        break;
      case 'c1':
        out.story = story(tList('bill.stages.c1.story'), { bill: bill.title, number });
        break;
      case 'c2': {
        out.vote = commonsVote(r, parties, lean, { rebel: 0.01 + r() * 0.03, turnout: 0.88 });
        const hours = between(r, 4, 6);
        out.story = story(tList('bill.stages.c2.story'), { insult: pickFrom(r, INSULTS), speakers: between(r, 28, 61), hours, by: out.vote.ayes - out.vote.noes });
        break;
      }
      case 'cc': {
        const tabled = between(r, 38, 140), made = between(r, 6, 22);
        facts.amendments = made;
        out.story = story(tList('bill.stages.cc.story'), { members: between(r, 16, 19), sittings: between(r, 6, 12), tabled, made });
        out.amended = true;
        break;
      }
      case 'cr': {
        // rebels back an amendment to weaken the bill; it fails, but it's close
        let v = commonsVote(r, parties, lean, { rebel: 0.06 + r() * 0.07, turnout: 0.93, flip: true });
        if (v.ayes >= v.noes - 5) { const shift = Math.ceil((v.ayes - v.noes + between(r, 9, 31)) / 2); v.rows[0].ayes -= shift; v.rows[0].noes += shift; v = { ...v, ayes: v.ayes - shift, noes: v.noes + shift }; }
        out.vote = { ...v, on: t('bill.stages.cr.motion', { change: pickFrom(r, WEAKEN) }), wantNo: true };
        facts.rebels = v.rows[0].ayes; facts.margin = v.noes - v.ayes;
        out.story = story(tList('bill.stages.cr.story'), { rebels: facts.rebels, motion: out.vote.on, margin: facts.margin });
        out.amended = true;
        break;
      }
      case 'c3':
        out.vote = commonsVote(r, parties, lean, { rebel: r() * 0.015, turnout: 0.84 });
        out.story = story(tList('bill.stages.c3.story'), { by: out.vote.ayes - out.vote.noes });
        out.amended = true;
        break;
      case 'l1':
        out.story = story(tList('bill.stages.l1.story'));
        break;
      case 'l2':
        out.story = story(tList('bill.stages.l2.story'), { speakers: between(r, 24, 48), expert: pickFrom(r, EXPERTS), anotherExpert: pickFrom(r, EXPERTS.slice().reverse()) });
        break;
      case 'lc':
        out.story = story(tList('bill.stages.lc.story'), { days: between(r, 3, 6) });
        out.amended = true;
        break;
      case 'lr': {
        const yes = between(r, 232, 291), no = yes - between(r, 14, 62);
        facts.lordsAdd = pickFrom(r, LORDS_ADD);
        out.vote = { house: 'lords', yes: t('bill.vote.content'), no: t('bill.vote.notContent'), ayes: yes, noes: no, rows: null, on: t('bill.stages.lr.motion', { addition: facts.lordsAdd }), defeat: true };
        facts.lordsMargin = yes - no;
        out.story = story(tList('bill.stages.lr.story'), { yes, no, addition: facts.lordsAdd });
        out.amended = true;
        break;
      }
      case 'l3':
        out.story = story(tList('bill.stages.l3.story'));
        out.amended = true;
        break;
      case 'pp': {
        out.vote = commonsVote(r, parties, lean, { rebel: 0.01 + r() * 0.02, turnout: 0.86 });
        const deal = r() < 0.5;
        facts.deal = deal;
        out.vote.on = deal ? t('bill.stages.pp.motionCompromise') : t('bill.stages.pp.motionReject');
        out.story = deal
          ? story(tList('bill.stages.pp.storyCompromise'), { by: out.vote.ayes - out.vote.noes })
          : story(tList('bill.stages.pp.storyReject'), { by: out.vote.ayes - out.vote.noes });
        out.amended = true;
        break;
      }
      case 'ra':
        out.story = story(tList('bill.stages.ra.story'), { act: t('bill.actTitle', { name: about, year: date.getFullYear() }) });
        break;
    }
    return out;
  });
  const assent = stages[stages.length - 1].date;
  return { stages, number, facts, act: t('bill.actTitle', { name: about, year: assent.getFullYear() }), chapter: between(r, 2, 48), law: bill.reached >= stages.length - 1 };
}

// ── what the village says about it ──────────────────────────────────────

// by the stage the bill has reached; {bill} is its title, others come from the votes
const NEWS = tGroup('characters.billTalk.news');
const VIEWS = tGroup('characters.billTalk.views');
const AFTER = tGroup('characters.billTalk.afterwards');
// some villagers see it from where they stand
const KIND = tGroup('characters.billTalk.byKind');
const stanceOf = (bill, id) => ['for', 'against', 'unsure'][hash(bill.seed + id) % 3];

/** what a villager has to say about the bill just now: a few lines, or [] if it hasn't begun */
export function billLines(bill, who, j = journey(bill)) {
  if (bill.reached < 0) return [];
  const stage = j.stages[bill.reached];
  const last = [...j.stages].reverse().find((s) => s.done && s.vote?.rows)?.vote || null;
  const fill = (t) => t.replace(/\{(\w+)\}/g, (_, k) => ({
    bill: bill.title, BILL: bill.title.toUpperCase(), name: bill.name, act: j.act,
    ayes: last?.ayes, noes: last?.noes, by: last ? Math.abs(last.ayes - last.noes) : '', ...j.facts,
  })[k] ?? '');
  const r = mulberry(hash(bill.seed + who.id + stage.id));
  const kind = KIND[who.kind], law = stage.id === 'ra';
  const lines = [];
  const animal = ['pigeon', 'duck', 'cat'].includes(who.kind), silent = who.kind === 'guard';
  if (kind) lines.push(pickFrom(r, law ? kind.law : kind.any));
  if (!animal && !silent) {
    lines.push(pickFrom(r, NEWS[stage.id]));
    lines.push(pickFrom(r, (law ? AFTER : VIEWS)[stanceOf(bill, who.id)]));
  }
  return lines.map(fill);
}
