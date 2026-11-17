// Your own bill, and its made-up journey through Parliament.
//
// Nothing here is real legislation: you give the bill a name, and the village
// plays out the stages every bill goes through, with invented debates and
// votes. The journey is worked out from the bill's `seed`, so it's the same
// every time you look at it. It's kept in this browser only.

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
    .map((p) => ({ name: String(p.name || 'Other parties').slice(0, 40), seats: Math.round(p.seats), colour: HEX.test(p.colour) ? p.colour : '#9a97a8' })) : [];
  return {
    name, title: `${name} Bill`, start: b.start,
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
  { name: 'Government', seats: 370, colour: '#7a5fa8' },
  { name: 'Opposition', seats: 160, colour: '#e3b54d' },
  { name: 'Other parties', seats: 115, colour: '#9a97a8' },
];

/** the parties as they'll vote: the biggest few by name, the rest together */
function blocs(parties) {
  const real = (parties || []).filter((p) => p && p.seats > 0 && p.short !== 'Spk' && !/speaker/i.test(p.name));
  if (real.length < 2) return BLOCS;
  const top = real.slice(0, 5).map((p) => ({ name: String(p.name).slice(0, 40), seats: p.seats, colour: HEX.test(p.colour) ? p.colour : '#9a97a8' }));
  const rest = real.slice(5).reduce((n, p) => n + p.seats, 0);
  if (rest) top.push({ name: 'Other parties', seats: rest, colour: '#9a97a8' });
  return top;
}

/** propose a bill: `name` is its short title without "Bill"; `parties` are the Commons seats, if known */
export function proposeBill(name, parties) {
  const bill = { name, title: `${name} Bill`, seed: hash(name + Date.now()), start: new Date().toISOString().slice(0, 10), reached: -1, parties: blocs(parties) };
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
  { id: 'white', house: 'gov', name: 'White paper', gap: 0, where: 'Whitehall',
    learn: 'A white paper sets out what the government plans to do, and why, before a bill is written. (A green paper comes even earlier, and asks for ideas.) People and campaign groups send in their views, and the plan often changes.' },
  { id: 'c1', house: 'commons', name: 'First reading', gap: 9, where: 'House of Commons',
    learn: 'The bill’s title is read out and the bill is printed for the first time. There is no debate and no vote: it takes a few seconds. Most bills that become law are government bills like this one.' },
  { id: 'c2', house: 'commons', name: 'Second reading', gap: 14, where: 'House of Commons', vote: true,
    learn: 'The first real debate. MPs argue about the main idea of the bill, not the detail, and then vote. A bill that loses here is dead. Government bills almost never lose, because the government has the most MPs.' },
  { id: 'cc', house: 'commons', name: 'Committee stage', gap: 21, where: 'Committee Corridor',
    learn: 'A small group of MPs, picked to match each party’s share of seats, goes through the bill line by line. They hear from experts and campaigners, and vote on changes, which are called amendments.' },
  { id: 'cr', house: 'commons', name: 'Report stage', gap: 21, where: 'House of Commons', vote: true,
    learn: 'The bill comes back to the whole House, and any MP can propose amendments. This is where backbench rebellions happen, and where the whips work hardest to keep their MPs on side.' },
  { id: 'c3', house: 'commons', name: 'Third reading', gap: 1, where: 'House of Commons', vote: true,
    learn: 'A last, usually short debate on the bill as it now stands, then a vote. No more changes can be made in the Commons. If it passes, the bill goes to the House of Lords.' },
  { id: 'l1', house: 'lords', name: 'Lords first reading', gap: 2, where: 'House of Lords',
    learn: 'The bill arrives in the Lords: “the other place”, as MPs call it. Just as in the Commons, the first reading is a formality with no debate.' },
  { id: 'l2', house: 'lords', name: 'Lords second reading', gap: 16, where: 'House of Lords',
    learn: 'Peers debate the main idea of the bill. By convention the Lords does not block a bill the government promised in its election manifesto (the Salisbury convention), so there is usually no vote.' },
  { id: 'lc', house: 'lords', name: 'Lords committee stage', gap: 21, where: 'House of Lords',
    learn: 'In the Lords any peer can take part, and debate isn’t cut short. Peers include former judges, doctors, scientists and bishops, so the detail gets a hard look. Votes are rare at this stage.' },
  { id: 'lr', house: 'lords', name: 'Lords report stage', gap: 20, where: 'House of Lords', vote: true,
    learn: 'Peers vote on amendments. No party has a majority in the Lords, and crossbench peers belong to no party at all, so the government quite often loses votes here.' },
  { id: 'l3', house: 'lords', name: 'Lords third reading', gap: 8, where: 'House of Lords',
    learn: 'A last tidy-up. Unlike in the Commons, small amendments are still allowed. The bill then goes back to the Commons with the Lords’ changes.' },
  { id: 'pp', house: 'both', name: 'Ping-pong', gap: 7, where: 'Both Houses', vote: true,
    learn: 'Both Houses must agree on exactly the same words, so the bill bounces between them until they do. Its proper name is “consideration of amendments”. MPs are elected and peers are not, so in the end the Lords almost always gives way.' },
  { id: 'ra', house: 'crown', name: 'Royal Assent', gap: 6, where: 'Buckingham Palace',
    learn: 'The King agrees to the bill and it becomes an Act of Parliament: the law. This is a formality. No monarch has refused since 1708. It is announced in both Houses with the Norman French words “Le Roy le veult”: the King wills it.' },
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
  return { house: 'commons', yes: 'Ayes', no: 'Noes', ayes, noes, rows };
}

const INSULTS = ['rushed', 'half-baked', 'a missed opportunity', 'all headline and no plan', 'well-meant but unworkable'];
const WEAKEN = ['delay the bill by two years', 'cut the bill’s main clause', 'make the bill voluntary', 'exempt most of the country from the bill'];
const LORDS_ADD = ['a yearly report to Parliament on how the new law is working', 'an independent review after three years', 'a duty to consult the devolved governments', 'extra protection for small businesses and charities'];
const EXPERTS = ['a former judge', 'a bishop', 'a retired surgeon', 'a scientist', 'a former head teacher', 'a trade union leader', 'a former cabinet minister'];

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
        out.story = [`A minister liked your idea, and the government has taken it up. Today it published a white paper: “${about}”.`, 'Campaign groups, think tanks and the Opposition are all reading it closely. The next step is to turn the plan into a bill.'];
        break;
      case 'c1':
        out.story = [`The clerk read out the title: “${bill.title}”. A minister nodded. That was the whole event.`, `It is now Bill ${number}, printed for anyone to read. The real argument starts at second reading.`];
        break;
      case 'c2': {
        out.vote = commonsVote(r, parties, lean, { rebel: 0.01 + r() * 0.03, turnout: 0.88 });
        const hours = between(r, 4, 6);
        out.story = [`The minister opened the debate. The Opposition called the bill “${pickFrom(r, INSULTS)}”. ${between(r, 28, 61)} MPs spoke over ${hours} hours.`, `Then the division bells rang and MPs walked through the lobbies to vote. The bill passed its second reading by ${out.vote.ayes - out.vote.noes}.`];
        break;
      }
      case 'cc': {
        const tabled = between(r, 38, 140), made = between(r, 6, 22);
        facts.amendments = made;
        out.story = [`${between(r, 16, 19)} MPs went through the bill clause by clause over ${between(r, 6, 12)} sittings. A charity, a think tank and a trade body gave evidence.`, `${tabled} amendments were proposed. ${made} were made, mostly small fixes from the minister. The Opposition’s bigger changes were voted down.`];
        out.amended = true;
        break;
      }
      case 'cr': {
        // rebels back an amendment to weaken the bill; it fails, but it's close
        let v = commonsVote(r, parties, lean, { rebel: 0.06 + r() * 0.07, turnout: 0.93, flip: true });
        if (v.ayes >= v.noes - 5) { const shift = Math.ceil((v.ayes - v.noes + between(r, 9, 31)) / 2); v.rows[0].ayes -= shift; v.rows[0].noes += shift; v = { ...v, ayes: v.ayes - shift, noes: v.noes + shift }; }
        out.vote = { ...v, on: `an amendment to ${pickFrom(r, WEAKEN)}`, wantNo: true };
        facts.rebels = v.rows[0].ayes; facts.margin = v.noes - v.ayes;
        out.story = [`Trouble. ${facts.rebels} of the government’s own MPs rebelled and backed ${out.vote.on}.`, `The whips spent the afternoon in the corridors. The amendment was defeated by ${facts.margin}, so your bill survives intact.`];
        out.amended = true;
        break;
      }
      case 'c3':
        out.vote = commonsVote(r, parties, lean, { rebel: r() * 0.015, turnout: 0.84 });
        out.story = [`A short final debate. Most of the rebels came back on side, and the bill passed its third reading by ${out.vote.ayes - out.vote.noes}.`, 'The Commons has finished with it for now. A clerk carries the bill down the corridor to the House of Lords.'];
        out.amended = true;
        break;
      case 'l1':
        out.story = ['The bill was brought from the Commons and read a first time in the Lords. No debate, again.', 'Peers now have a couple of weeks to read it before they discuss it.'];
        break;
      case 'l2':
        out.story = [`${between(r, 24, 48)} peers spoke, among them ${pickFrom(r, EXPERTS)} and ${pickFrom(r, EXPERTS.slice().reverse())}. Several warned that parts of the bill were unclear.`, 'There was no vote. The bill was given its second reading and sent on for detailed scrutiny.'];
        break;
      case 'lc':
        out.story = [`The Lords spent ${between(r, 3, 6)} days going through the bill line by line. Any peer could join in, and many did.`, 'Ministers promised to think again on two points. Nothing was put to a vote: peers are saving that for report stage.'];
        out.amended = true;
        break;
      case 'lr': {
        const yes = between(r, 232, 291), no = yes - between(r, 14, 62);
        facts.lordsAdd = pickFrom(r, LORDS_ADD);
        out.vote = { house: 'lords', yes: 'Content', no: 'Not content', ayes: yes, noes: no, rows: null, on: `an amendment adding ${facts.lordsAdd}`, defeat: true };
        facts.lordsMargin = yes - no;
        out.story = [`A defeat for the government. Peers voted by ${yes} to ${no} to add ${facts.lordsAdd}.`, 'The bill isn’t in danger, but the Commons will now have to decide whether to accept the change.'];
        out.amended = true;
        break;
      }
      case 'l3':
        out.story = ['The Lords passed the bill at third reading without a vote, after a few last tidying amendments.', 'It now goes back to the Commons, with the Lords’ changes marked on it.'];
        out.amended = true;
        break;
      case 'pp': {
        out.vote = commonsVote(r, parties, lean, { rebel: 0.01 + r() * 0.02, turnout: 0.86 });
        const deal = r() < 0.5;
        facts.deal = deal;
        out.vote.on = deal ? 'the government’s compromise in place of the Lords amendment' : 'rejecting the Lords amendment';
        out.story = deal
          ? [`The minister offered a compromise (an “amendment in lieu”): a lighter version of what the Lords asked for. MPs approved it by ${out.vote.ayes - out.vote.noes}.`, 'The bill went back up the corridor the same evening. Peers accepted the compromise. Both Houses now agree on every word.']
          : [`MPs voted by ${out.vote.ayes - out.vote.noes} to reject the Lords’ change, and sent the bill back with their reasons.`, 'Peers debated whether to insist. They decided the elected House should have the last word, and backed down. Both Houses now agree on every word.'];
        out.amended = true;
        break;
      }
      case 'ra':
        out.story = [`The King has given Royal Assent. Your bill is now the ${about} Act ${date.getFullYear()}: the law of the land.`, 'Passing an Act isn’t the end. Ministers and civil servants now have to make it work, select committees will check on it, and the courts will decide what it means.'];
        break;
    }
    return out;
  });
  const assent = stages[stages.length - 1].date;
  return { stages, number, facts, act: `${about} Act ${assent.getFullYear()}`, chapter: between(r, 2, 48), law: bill.reached >= stages.length - 1 };
}

// ── what the village says about it ──────────────────────────────────────

// by the stage the bill has reached; {bill} is its title, others come from the votes
const NEWS = {
  white: ['Have you read the white paper on {name}? Everyone’s talking about it.', 'There’s a new white paper out: {name}. Whitehall is buzzing.'],
  c1: ['The {bill} had its first reading. Blink and you’d have missed it.', 'They’ve printed the {bill}. Now the arguing starts.'],
  c2: ['{ayes} to {noes}! The {bill} is through second reading.', 'Did you hear the debate on the {bill}? It passed by {by}.'],
  cc: ['The {bill} is in committee. Line by line. It takes for ever.', 'They’ve made {amendments} amendments to the {bill} in committee.'],
  cr: ['{rebels} rebels on the {bill}! It scraped through by {margin}.', 'The whips looked terrified. The {bill} survived by {margin} votes.'],
  c3: ['The {bill} has cleared the Commons. Off to the Lords with it.', 'Third reading done. The {bill} is the Lords’ problem now.'],
  l1: ['The {bill} has arrived in the other place.', 'The Lords have the {bill} now. They do like to take their time.'],
  l2: ['The peers have been debating the {bill}. Very politely.', 'A bishop and a judge both had views on the {bill}.'],
  lc: ['The Lords are picking the {bill} apart, clause by clause.', 'They say ministers may give ground on the {bill}.'],
  lr: ['The government lost a vote on the {bill} in the Lords! By {lordsMargin}.', 'The Lords have changed the {bill}. The minister is not pleased.'],
  l3: ['The {bill} is heading back to the Commons, with changes.', 'The Lords have finished with the {bill}. Ping-pong next.'],
  pp: ['Ping-pong is over. Both Houses agree on the {bill}.', 'The Lords backed down on the {bill}. Only the King to go.'],
  ra: ['It’s the law! The {act}.', 'Royal Assent! The {bill} is an Act now.', 'Le Roy le veult. The {act} is on the statute book.'],
};
const VIEWS = {
  for: ['Good idea, if you ask me. I hope it passes.', 'About time somebody did something about that.', 'I think it’ll pass. The numbers are there.'],
  against: ['I’m not convinced. Who’s paying for it?', 'It’ll never work. Mark my words.', 'I give it even odds. The Lords won’t like it.'],
  unsure: ['Will it pass? Hard to say. Ask me after the next vote.', 'I can see both sides, to be honest.', 'It depends what the committee does to it.'],
};
const AFTER = {
  for: ['I said it would pass, didn’t I?', 'A good law, that. Well done.'],
  against: ['Well, it passed. We’ll see if it works.', 'I still have my doubts. But the law’s the law.'],
  unsure: ['So it passed after all. Now for the hard part: making it work.'],
};
// some villagers see it from where they stand
const KIND = {
  doorkeeper: { any: ['I’ve never seen the lobbies so busy as for the {bill}.'], ra: ['From my door to the statute book. The {act}!'] },
  servant: { any: ['I’ve got the briefing on the {bill} in this box. All of it.', 'The minister wants the {bill} through by summer. No pressure.'], ra: ['The {act} passed. Now we have to make it actually happen.'] },
  judge: { any: ['If the {bill} becomes law, we’ll be the ones saying what it means.'], ra: ['The {act}. I expect we’ll see it in court before long.'] },
  police: { any: ['Lots of cameras outside Number 10 today. It’s that {bill}.'], ra: ['The {act}? If it’s the law, we’ll uphold it.'] },
  witness: { any: ['I’m here to give evidence on the {bill}. I have notes.', 'The committee wants to hear from us about the {bill}.'], ra: ['They listened to our evidence on the {act}. Some of it.'] },
  guard: { any: ['… (The guard says nothing, but there’s a newspaper under the bearskin: “{BILL}: WILL IT PASS?”)'], ra: ['… (The guard says nothing, but stands a little taller. The {act} was signed in there.)'] },
  cat: { any: ['Mrow. The {bill}? I slept through the briefing.', 'Purr. Does the {bill} mention fish? No? Then no comment.'], ra: ['Mrow. The {act}. I take full credit.'] },
  pigeon: { any: ['Coo. They’re all talking about the {bill}.', 'Coo. I heard a whip say the {bill} is “fine, probably”.'], ra: ['Coo! The {act}! Crumbs for everyone.'] },
  duck: { any: ['Quack. The {bill}? Strictly no comment.'], ra: ['Quack. An Act. Well, well.'] },
};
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
  if (kind) lines.push(pickFrom(r, law ? kind.ra : kind.any));
  if (!animal && !silent) {
    lines.push(pickFrom(r, NEWS[stage.id]));
    lines.push(pickFrom(r, (law ? AFTER : VIEWS)[stanceOf(bill, who.id)]));
  }
  return lines.map(fill);
}
