// Live data for each room, from UK Parliament's and GOV.UK's open APIs.
// Each loader asks the APIs for what one room needs and returns it in the
// plain shape that room's drawing and notes expect.

import { get, qs, ymd, addDays } from './api.js';
import { KEY_DATES, PARLIAMENT_FIRST_MET } from '../config/dates.js';
import { REVIEWS } from '../config/reviews.js';
import { t } from '../copy/index.js';

// ── small helpers ───────────────────────────────────────────────────────

const ymdLong = (d) => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const at = (s) => new Date(s);
// colours from the API end up in style attributes, so only a plain hex colour gets through
const hex = (c) => (/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(String(c || '').trim()) ? `#${String(c).trim()}` : '#9a9aa8');
const plainName = (s) => s.replace(/^The (Rt |Right )?Hon\.? /, '').replace(/ (MP|KC|CBE|OBE|MBE)$/g, '').replace(/ (MP|KC)$/, '').trim();
const shorten = (s, n) => (s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n - 1) > n * 0.5 ? s.lastIndexOf(' ', n - 1) : n - 1) + '…');
const GOVUK = 'https://www.gov.uk';
const searchGovuk = (params, ttl = 10) => get('govsearch', '/api/search.json' + qs({ order: '-public_timestamp', fields: 'title,description,link,public_timestamp,display_type,format,end_date', ...params }), { ttl });
const govukItem = (r) => ({ title: r.title, text: r.description || '', date: at(r.public_timestamp), kind: r.display_type || (r.format || '').replace(/_/g, ' '), url: GOVUK + r.link, closes: r.end_date ? at(r.end_date) : null });

// ── the chambers ────────────────────────────────────────────────────────

/** the business in the main chamber on the next sitting day (today, if sitting) */
async function nextSitting(house) {
  const from = today();
  const list = await get('whatson', '/calendar/events/list.json' + qs({
    'queryParameters.startDate': ymd(from), 'queryParameters.endDate': ymd(addDays(from, 21)), 'queryParameters.house': house,
  }), { ttl: 10 });
  const chamber = list.filter((e) => e.Type === 'Main Chamber' && !e.CancelledDate);
  const days = {};
  for (const e of chamber) (days[e.StartDate.slice(0, 10)] ||= []).push(e);
  const first = Object.keys(days).sort()[0];
  if (!first) return { date: null, isToday: false, items: [] };
  const items = days[first].sort((a, b) => a.SortOrder - b.SortOrder).map((e) => ({
    time: e.StartTime ? e.StartTime.slice(0, 5) : '',
    what: e.Category === 'Legislation' || !e.Category ? e.Description : `${e.Category}: ${e.Description}`,
    main: e.Category === 'Legislation',
  }));
  return { date: new Date(first + 'T00:00'), isToday: first === ymd(from), items };
}

async function parties(house) {
  const d = await get('members', `/api/Parties/StateOfTheParties/${house}/${ymd(new Date())}`, { ttl: 60 });
  return d.items.map(({ value: v }) => ({ name: v.party.name, short: v.party.abbreviation, seats: Number(v.total) || 0, colour: hex(v.party.backgroundColour) }))
    .sort((a, b) => b.seats - a.seats);
}

async function commonsDivisions(take = 6, searchTerm) {
  const d = await get('commonsvotes', '/data/divisions.json/search' + qs({ 'queryParameters.take': take, 'queryParameters.searchTerm': searchTerm }), { ttl: 10 });
  return d.map((x) => ({ id: Number(x.DivisionId) || 0, title: x.Title, date: at(x.Date), ayes: Number(x.AyeCount) || 0, noes: Number(x.NoCount) || 0, passed: Number(x.AyeCount) > Number(x.NoCount) }));
}

/** MPs whose name matches */
export async function searchMPs(name) {
  if (name.trim().length < 2) return [];
  const d = await get('members', '/api/Members/Search' + qs({ Name: name.trim(), House: 1, IsCurrentMember: true, take: 8 }), { ttl: 60 });
  return d.items.map(({ value: m }) => ({ id: Number(m.id) || 0, name: m.nameDisplayAs, seat: m.latestHouseMembership?.membershipFrom, party: m.latestParty?.name, colour: hex(m.latestParty?.backgroundColour) }));
}

/** how an MP voted in their most recent divisions */
export async function mpVotes(id) {
  const d = await get('commonsvotes', '/data/divisions.json/membervoting' + qs({ 'queryParameters.memberId': id, 'queryParameters.take': 8 }), { ttl: 10 });
  return d.map((v) => ({ title: v.PublishedDivision.Title, date: at(v.PublishedDivision.Date), how: v.MemberWasTeller ? 'teller' : v.MemberVotedAye ? 'aye' : 'no' }));
}

/** the MP for a postcode */
export async function mpForPostcode(postcode) {
  const d = await get('members', '/api/Location/Constituency/Search' + qs({ searchText: postcode.replace(/\s+/g, ''), take: 1 }), { ttl: 60 * 24 });
  const c = d.items?.[0]?.value;
  const m = c?.currentRepresentation?.member?.value;
  if (!m) return null;
  return { id: Number(m.id) || 0, name: m.nameDisplayAs, seat: c.name, party: m.latestParty?.name, colour: hex(m.latestParty?.backgroundColour) };
}

async function commons() {
  const [sitting, seats, divisions] = await Promise.all([nextSitting('Commons'), parties(1), commonsDivisions(6)]);
  return { sitting, parties: seats, divisions, searchMPs, mpVotes, mpForPostcode };
}

// each part arrives on its own, so one slow API doesn't hold up the room; it fails only if all three do
async function lords() {
  const got = await Promise.allSettled([
    nextSitting('Lords'),
    get('lordsvotes', '/data/Divisions/search' + qs({ take: 5 }), { ttl: 10 }),
    get('bills', '/api/v1/Bills' + qs({ SortOrder: 'DateUpdatedDescending', take: 60 }), { ttl: 15 }),
  ]);
  if (got.every((g) => g.status === 'rejected')) throw got[0].reason;
  const [sitting, divs, bills] = [got[0].value || { failed: true }, Array.isArray(got[1].value) ? got[1].value : [], got[2].value || { items: [] }];
  const divisions = divs.map((x) => ({ title: x.title, date: at(x.date), contents: Number(x.authoritativeContentCount) || 0, notContents: Number(x.authoritativeNotContentCount) || 0, govWin: x.isGovernmentWin }));
  const pingPong = (bills.items || [])
    .filter((b) => /consideration of .*amendments/i.test(b.currentStage?.description || ''))
    .map((b) => ({ id: Number(b.billId) || 0, title: b.shortTitle, with: b.currentStage.house, stage: b.currentStage.description, url: `https://bills.parliament.uk/bills/${Number(b.billId) || 0}` }));
  return { sitting, divisions, pingPong };
}

async function committees() {
  const from = today();
  const d = await get('committees', '/api/Events' + qs({ StartDateFrom: ymd(from), StartDateTo: ymd(addDays(from, 10)), take: 150 }), { ttl: 15 });
  const sessions = d.items
    .filter((e) => e.eventType?.id === 6 && !e.cancelledDate && at(e.startDate) >= new Date(Date.now() - 2 * 3600e3))
    .sort((a, b) => at(a.startDate) - at(b.startDate))
    .map((e) => ({
      when: at(e.startDate),
      committee: e.committees.map((c) => c.name).join(' and '),
      room: e.location || '',
      topics: e.committeeBusinesses.map((b) => b.title),
      url: e.committees[0] ? `https://committees.parliament.uk/committee/${Number(e.committees[0].id) || 0}` : null,
    }));
  const seen = new Set(), inquiries = [];
  for (const e of d.items) for (const b of e.committeeBusinesses || []) {
    if (!b.type?.isInquiry || seen.has(b.id)) continue;
    seen.add(b.id);
    inquiries.push({ title: b.title, committee: e.committees.map((c) => c.name).join(' and '), since: b.openDate ? at(b.openDate) : null, url: `https://committees.parliament.uk/work/${Number(b.id) || 0}` });
  }
  return { sessions: sessions.slice(0, 8), inquiries: inquiries.slice(0, 10) };
}

// ── Big Ben: the parliamentary year ─────────────────────────────────────

/** the 25th working day after `d` (weekends skipped; bank holidays aren't) */
function workingDaysAfter(d, n) {
  const x = new Date(d);
  while (n > 0) { x.setDate(x.getDate() + 1); if (x.getDay() > 0 && x.getDay() < 6) n--; }
  return x;
}

// Big reviews (src/config/reviews.js), each looked up among GOV.UK's
// independent reports: out (with its date and a link) or not yet. And any
// review published in the last week, watched or not.
const REPORTS = { filter_content_store_document_type: 'independent_report' };
const REVIEWISH = /\b(review|commission|inquiry|audit)\b/i;
const reviewWords = (id) => ({
  name: t(`rooms.big-ben.reviews.watch.${id}.name`), who: t(`rooms.big-ben.reviews.watch.${id}.who`),
  about: t(`rooms.big-ben.reviews.watch.${id}.about`), due: t(`rooms.big-ben.reviews.watch.${id}.due`),
});

async function bigReviews() {
  const watched = await Promise.all(REVIEWS.map(async (r) => {
    const d = await searchGovuk({ ...REPORTS, q: r.q, count: 10 }, 30);
    const since = new Date(r.since);
    const hit = (d.results || []).find((x) => {
      const said = `${x.title} ${x.description || ''}`;
      return r.match.test(said) && !r.skip?.test(said) && at(x.public_timestamp) >= since;
    });
    return { ...reviewWords(r.id), expect: new Date(r.expect), out: hit ? govukItem(hit) : null };
  }));
  const week = addDays(today(), -7), twoMonths = addDays(today(), -60);
  const latest = await searchGovuk({ ...REPORTS, count: 40 }, 30);
  // just out: the watched ones from the last two months, by name, then anything else from the last week
  const mine = watched.filter((r) => r.out && r.out.date >= twoMonths).map((r) => ({ ...r.out, name: r.name }));
  const others = (latest.results || []).map(govukItem)
    .filter((x) => x.date >= week && REVIEWISH.test(x.title) && !/subsidy/i.test(x.title) && !mine.some((m) => m.url === x.url));
  return { waiting: watched.filter((r) => !r.out), justOut: [...mine, ...others].slice(0, 5) };
}

const UPCOMING = 10; // how many of the next big moments Big Ben lists

async function bigBen() {
  const reviews = bigReviews().catch(() => null); // the rest of the tower doesn't wait on GOV.UK
  const from = today(), now = new Date();
  const non = await get('whatson', '/calendar/events/nonsitting.json' + qs({
    'queryParameters.startDate': ymd(from), 'queryParameters.endDate': ymd(addDays(from, 400)), 'queryParameters.house': 'Commons',
  }), { ttl: 60 * 6 });
  const recesses = non.filter((e) => e.Category === 'Recess - Commons').map((e) => ({ start: new Date(e.StartDate.slice(0, 10) + 'T00:00'), end: new Date(e.EndDate.slice(0, 10) + 'T00:00') }));
  const inRecess = (d) => recesses.some((r) => d >= r.start && d <= addDays(r.end, 0.99));
  const off = new Set(non.map((e) => e.StartDate.slice(0, 10)));

  // PMQs: noon on the next sitting Wednesday (what the clock counts down to, if nothing bigger is near)
  let pmqs = new Date(from);
  pmqs.setHours(12, 0, 0, 0);
  for (let i = 0; i < 120; i++) {
    if (pmqs.getDay() === 3 && pmqs > now && !inRecess(pmqs) && !off.has(ymd(pmqs))) break;
    pmqs = addDays(pmqs, 1);
  }

  // what's coming up: the next recess, the big dates kept by hand, and the reviews not out yet
  const events = [];
  const recess = recesses.find((r) => r.start > now);
  if (recess) events.push({ kind: 'parliament', what: t('rooms.big-ben.events.recessBegins.what'), about: t('rooms.big-ben.events.recessBegins.about', { date: ymdLong(addDays(recess.end, 1)) }), when: recess.start, fixed: true });
  for (const k of KEY_DATES) {
    events.push({
      kind: 'date', what: t(`rooms.big-ben.upcoming.dates.${k.id}.what`), about: t(`rooms.big-ben.upcoming.dates.${k.id}.about`),
      when: new Date(k.when), fixed: !!k.fixed, roughly: k.fixed ? null : t(`rooms.big-ben.upcoming.dates.${k.id}.when`), big: !!(k.big && k.fixed),
    });
  }
  const got = await reviews;
  // a review that's late is still coming: it stays at the top until it's out
  for (const r of got?.waiting || []) events.push({ kind: 'review', what: r.name, who: r.who, about: r.about, when: r.expect < now ? addDays(from, 1) : r.expect, fixed: false, roughly: r.due });
  // (a rough date is kept a month past it, in case it's a little late; then someone should update src/config/dates.js)
  const upcoming = events.filter((e) => e.when > (e.fixed ? now : addDays(now, -30))).sort((a, b) => a.when - b.when).slice(0, UPCOMING);

  const met = new Date(PARLIAMENT_FIRST_MET + 'T00:00');
  const dissolves = new Date(met); dissolves.setFullYear(met.getFullYear() + 5);
  return {
    events: upcoming,
    justOut: got?.justOut || null,
    countdown: events.filter((e) => e.big && e.when > now && e.when - now < 60 * 864e5).sort((a, b) => a.when - b.when)[0] || { what: t('rooms.big-ben.events.pmqs.what'), when: pmqs },
    dissolves, latestPolling: workingDaysAfter(dissolves, 25),
  };
}

// ── Downing Street, the Cabinet and the Opposition ──────────────────────

async function downing() {
  const [news, posts] = await Promise.all([
    searchGovuk({ filter_organisations: 'prime-ministers-office-10-downing-street', count: 6 }),
    get('members', '/api/Posts/GovernmentPosts', { ttl: 60 }),
  ]);
  const statements = news.results.map(govukItem);
  const reshuffle = posts.flatMap(({ value: p }) => p.postHolders.map((h) => ({ who: h.member.value.nameDisplayAs, post: p.name, since: at(h.startDate) })))
    .sort((a, b) => b.since - a.since).slice(0, 8);
  return { statements, sign: shorten(statements[0]?.title.replace(/:.*$/, '') || 'Statement', 24), reshuffle };
}

/** the ministers page cut down to what the Cabinet room uses (the whole answer is a few megabytes) */
const ministersOnly = (d) => {
  const person = (m) => ({ title: m.title, content_id: m.content_id, base_path: m.base_path });
  const links = d?.links || {};
  return {
    links: {
      ordered_ministerial_departments: (links.ordered_ministerial_departments || []).map((x) => ({
        title: x.title, base_path: x.base_path, links: { ordered_ministers: (x.links?.ordered_ministers || []).map(person) },
      })),
      ordered_cabinet_ministers: (links.ordered_cabinet_ministers || []).map((m) => ({
        ...person(m),
        links: { role_appointments: (m.links?.role_appointments || []).filter((r) => r.details?.current).map((r) => ({
          details: { current: true }, links: { role: (r.links?.role || []).map((role) => ({ title: role.title, details: { seniority: role.details?.seniority } })) },
        })) },
      })),
    },
  };
};

async function cabinet() {
  const d = await get('govcontent', '/api/content/government/ministers', { ttl: 60, keepOnly: ministersOnly });
  const depts = d.links.ordered_ministerial_departments || [];
  const deptOf = (id) => depts.find((x) => (x.links?.ordered_ministers || []).some((m) => m.content_id === id));
  const list = (d.links.ordered_cabinet_ministers || []).map((m) => {
    const roles = (m.links.role_appointments || []).filter((r) => r.details?.current)
      .flatMap((r) => (r.links.role || []).map((role) => ({ title: role.title, rank: role.details?.seniority ?? 99 })))
      .sort((a, b) => a.rank - b.rank);
    const dept = deptOf(m.content_id);
    return {
      name: plainName(m.title),
      role: roles[0]?.title || '',
      roles: roles.map((r) => r.title),
      dept: dept?.title || '',
      slug: dept?.base_path?.split('/').pop() || null,
      url: GOVUK + m.base_path,
      team: dept ? (dept.links.ordered_ministers || []).filter((x) => x.content_id !== m.content_id).map((x) => plainName(x.title)).slice(0, 5) : [],
    };
  });
  return { cabinet: list, deptNews };
}

/** a department's latest news and open consultations, fetched when its red box is opened */
export async function deptNews(slug) {
  const [news, open] = await Promise.all([
    searchGovuk({ filter_organisations: slug, filter_content_purpose_supergroup: 'news_and_communications', count: 3 }),
    searchGovuk({ filter_organisations: slug, filter_content_store_document_type: 'open_consultation', count: 2 }),
  ]);
  return { news: news.results.map(govukItem), consultations: open.results.map(govukItem) };
}

async function opposition() {
  const [posts, seats, days] = await Promise.all([
    get('members', '/api/Posts/OppositionPosts', { ttl: 60 }),
    parties(1),
    commonsDivisions(6, 'Opposition day'),
  ]);
  const shadow = posts.map(({ value: p }) => ({ role: p.name, who: p.postHolders.map((h) => h.member.value.nameDisplayAs).join(', ') })).filter((x) => x.who);
  const others = seats.slice(2).filter((p) => p.short !== 'Spk');
  return { shadow, days, others, leader: shadow[0]?.who };
}

// ── the river ───────────────────────────────────────────────────────────

// ── the Library ─────────────────────────────────────────────────────────

const hansardUrl = (house, date, extId, title) =>
  `https://hansard.parliament.uk/${house}/${ymd(date)}/debates/${extId}/${encodeURIComponent((title || 'debate').replace(/[^\w ]+/g, '').trim().replace(/\s+/g, ''))}`;

function snippet(text, word, n = 140) {
  const plain = text.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  const i = plain.toLowerCase().indexOf(word.toLowerCase());
  if (i < 0) return shorten(plain, n * 2);
  const a = Math.max(0, i - n), b = Math.min(plain.length, i + word.length + n);
  return (a ? '…' : '') + plain.slice(a, b).trim() + (b < plain.length ? '…' : '');
}

/** how often a word was said in each of the last eleven years, and a few recent quotes */
export async function searchHansard(word) {
  const w = word.trim();
  if (!w) return null;
  const thisYear = new Date().getFullYear();
  const years = [];
  for (let y = thisYear - 10; y <= thisYear; y++) years.push(y);
  const counts = await Promise.all(years.map((y) => get('hansard', '/search.json' + qs({
    'queryParameters.searchTerm': w, 'queryParameters.startDate': `${y}-01-01`, 'queryParameters.endDate': `${y}-12-31`, 'queryParameters.take': 1,
  }), { ttl: 60 * 24 }).then((d) => d.TotalContributions)));
  const recent = await get('hansard', '/search.json' + qs({ 'queryParameters.searchTerm': w, 'queryParameters.take': 4, 'queryParameters.orderBy': 'SittingDateDesc' }), { ttl: 60 });
  const quotes = (recent.Contributions || []).map((c) => ({
    who: c.MemberName || c.AttributedTo || t('rooms.library.aMember'), house: c.House, date: at(c.SittingDate), debate: c.DebateSection,
    text: snippet(c.ContributionTextFull || c.ContributionText || '', w),
    url: hansardUrl(c.House, at(c.SittingDate), c.DebateSectionExtId, c.DebateSection),
  }));
  return { word: w, years: years.map((year, i) => ({ year, count: counts[i] || 0 })), quotes };
}

async function library() {
  return { search: searchHansard };
}

// ── Quango Quarter ──────────────────────────────────────────────────────

// One door each. To swap a body, change its GOV.UK organisation slug (and
// its name and what it does, in src/copy/en-GB.json under rooms.quangos.bodies).
export const BODIES = [
  { short: t('rooms.quangos.bodies.obr.short'), slug: 'office-for-budget-responsibility', does: t('rooms.quangos.bodies.obr.does') },
  { short: t('rooms.quangos.bodies.ofgem.short'), slug: 'ofgem', does: t('rooms.quangos.bodies.ofgem.does') },
  { short: t('rooms.quangos.bodies.ofwat.short'), slug: 'the-water-services-regulation-authority', does: t('rooms.quangos.bodies.ofwat.does') },
  { short: t('rooms.quangos.bodies.cma.short'), slug: 'competition-and-markets-authority', does: t('rooms.quangos.bodies.cma.does') },
  { short: t('rooms.quangos.bodies.ec.short'), slug: 'the-electoral-commission', does: t('rooms.quangos.bodies.ec.does') },
  { short: t('rooms.quangos.bodies.ofcom.short'), slug: 'ofcom', does: t('rooms.quangos.bodies.ofcom.does') },
];

async function quangos() {
  const list = await Promise.all(BODIES.map(async (b) => {
    const [org, pubs] = await Promise.all([
      get('govcontent', `/api/content/government/organisations/${b.slug}`, { ttl: 60 * 24 }),
      searchGovuk({ filter_organisations: b.slug, count: 1 }, 60),
    ]);
    const latest = pubs.results[0];
    return {
      short: b.short, does: b.does, name: org.title, url: GOVUK + '/government/organisations/' + b.slug,
      parent: (org.links?.ordered_parent_organisations || []).map((p) => p.title).join(', ') || t('rooms.quangos.reportsToParliament'),
      latest: latest ? govukItem(latest) : null,
    };
  }));
  return { quangos: list, ofTheDay: list[new Date().getDate() % list.length] };
}

// ── your office ─────────────────────────────────────────────────────────

/** bills whose title matches */
export async function searchBills(term) {
  if (term.trim().length < 2) return [];
  const d = await get('bills', '/api/v1/Bills' + qs({ SearchTerm: term.trim(), SortOrder: 'DateUpdatedDescending', take: 8 }), { ttl: 30 });
  return d.items.map((b) => ({ id: Number(b.billId) || 0, title: b.shortTitle, stage: b.currentStage?.description || (b.isAct ? t('rooms.your-office.act') : ''), house: b.currentHouse }));
}

/** a bill's current stage, for the things you follow */
export async function billStage(id) {
  const b = await get('bills', `/api/v1/Bills/${id}`, { ttl: 30 });
  return { title: b.shortTitle, stage: b.currentStage?.description || (b.isAct ? t('rooms.your-office.royalAssent') : ''), house: b.currentHouse, updated: at(b.lastUpdate) };
}

// your office still opens if Parliament can't be reached: the bill simulator needs nothing live
async function yourOffice() {
  const soon = (p) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('slow')), 8000))]);
  const [seats] = await Promise.allSettled([soon(parties(1))]);
  return { parties: seats.value || null, searchBills, searchMPs, billStage, mpVotes };
}

// the Treasury: its latest news, and the most recent Budget (its "in full" collection on GOV.UK)
const BUDGET_TITLE = /^(autumn |spring )?budget \d{4}( in full)?$/i;
async function treasury() {
  const [news, collections] = await Promise.all([
    searchGovuk({ filter_organisations: 'hm-treasury', filter_content_purpose_supergroup: 'news_and_communications', count: 3 }),
    searchGovuk({ filter_organisations: 'hm-treasury', filter_content_store_document_type: 'document_collection', q: 'budget in full', count: 20 }, 60).catch(() => null),
  ]);
  const budget = (collections?.results || []).map(govukItem).find((x) => BUDGET_TITLE.test(x.title.trim())) || null;
  return { news: news.results.map(govukItem), budget };
}

export const LIVE = {
  commons, lords, committees, 'big-ben': bigBen, downing, cabinet, treasury, opposition, library, quangos, 'your-office': yourOffice,
};
