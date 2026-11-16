// Sample data, standing in for the live APIs until they're wired up.
//
// Everything here is made up: the people, the places they represent, the
// bills, the votes, the publications. Real institutions (the Houses, the
// departments, the regulators) appear by name only so the rooms have the
// right shape. Dates are worked out from today, so countdowns tick and
// "this week" is always this week.

import { mulberry } from '../map/helpers.js';

const DAY = 864e5;
const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const daysFrom = (n, h = 0, m = 0) => { const d = today(); d.setDate(d.getDate() + n); d.setHours(h, m, 0, 0); return d; };
// `n` sitting days ago: Parliament doesn't vote at weekends
const sittingDay = (n, h = 0, m = 0) => {
  const d = today(); let left = n;
  while (left > 0 || d.getDay() === 0 || d.getDay() === 6) { d.setDate(d.getDate() - 1); if (d.getDay() > 0 && d.getDay() < 6) left--; }
  d.setHours(h, m, 0, 0); return d;
};
// the first given weekday (0 = Sunday) at least `n` days from now
const onOrAfter = (n, wd, h = 0, m = 0) => { const d = daysFrom(n, h, m); d.setDate(d.getDate() + ((wd - d.getDay() + 7) % 7)); return d; };
const nextWeekday = (wd, h = 12, m = 0) => {
  const d = today(); const add = (wd - d.getDay() + 7) % 7 || 7;
  d.setDate(d.getDate() + add); d.setHours(h, m, 0, 0); return d;
};

// ── the people ───────────────────────────────────────────────────────────

export const PARTIES = [
  { key: 'gov', name: 'Government party', seats: 352, colour: 'teal' },
  { key: 'opp', name: 'Official Opposition', seats: 121, colour: 'plum' },
  { key: 'third', name: 'Third party', seats: 72, colour: 'mustard' },
  { key: 'small', name: 'Smaller parties', seats: 90, colour: 'coral' },
  { key: 'ind', name: 'Independents', seats: 15, colour: 'grey' },
];
export const partyOf = Object.fromEntries(PARTIES.map((p) => [p.key, p]));

const FIRST = ['Ada', 'Bernard', 'Cora', 'Dev', 'Eleanor', 'Fergus', 'Gita', 'Hamish', 'Imogen', 'Jonah', 'Kiran', 'Lorna', 'Marcus', 'Nadia', 'Owen', 'Priya', 'Quentin', 'Rosa', 'Sanjay', 'Tamsin', 'Umar', 'Verity', 'Wilf', 'Yasmin', 'Zac', 'Bea', 'Callum', 'Delphine', 'Emeka', 'Flora', 'Gareth', 'Hattie'];
const LAST = ['Applewhite', 'Brindle', 'Cobb', 'Dimmock', 'Ellery', 'Fairweather', 'Gosling', 'Hartnell', 'Ingleby', 'Jessop', 'Kettering', 'Lumley', 'Marchbank', 'Nettleship', 'Oddie', 'Pennyfeather', 'Quill', 'Rathbone', 'Sowerby', 'Thackeray', 'Underhill', 'Vane', 'Whitlock', 'Yarrow', 'Ashdown', 'Birtwhistle', 'Crane', 'Dunmore', 'Everett', 'Fenwick', 'Greaves', 'Holloway'];
const PLACES = ['Puddleby North', 'Lower Wallop', 'Mudford and Ashby', 'Saltmarsh', 'Kettlewell East', 'Upper Dimbury', 'Fenwick Vale', 'Northfold', 'Brambleton', 'Great Snoring', 'Little Tatling', 'Oxley Moor', 'Grimsdale', 'Hollowbrook', 'Westerby Sands', 'Quarrington', 'Cobbler’s End', 'Thistleton', 'Marrowby', 'Penhallow', 'Ashcombe Water', 'Larkfield', 'Bexworth', 'Redcliffe Bay'];

const r = mulberry(2026);
const name = (i) => `${FIRST[i % FIRST.length]} ${LAST[(i * 7 + 3) % LAST.length]}`;
// a second pool, for junior ministers, so they don't share names with the Cabinet
const junior = (i) => `${FIRST[(i * 5 + 11) % FIRST.length]} ${LAST[(i * 11 + 17) % LAST.length]}-${['Price', 'Hale', 'Moss', 'Wren'][i % 4]}`;
const MP_PARTIES = ['gov', 'gov', 'opp', 'gov', 'third', 'gov', 'opp', 'small', 'gov', 'opp', 'gov', 'third', 'gov', 'ind', 'opp', 'gov', 'small', 'gov', 'opp', 'third', 'gov', 'gov', 'opp', 'small'];
export const MPS = PLACES.map((seat, i) => ({ id: `mp-${i}`, name: name(i), party: MP_PARTIES[i], seat }));

// ── bills ────────────────────────────────────────────────────────────────

export const BILLS = [
  { id: 'pump', title: 'Village Pump (Maintenance) Bill', house: 'Commons', stage: 'Second reading', gov: true },
  { id: 'hedge', title: 'Hedgerows (Protection) Bill [HL]', house: 'Lords', stage: 'Report stage', gov: true },
  { id: 'shelter', title: 'Bus Shelters Bill', house: 'Commons', stage: 'Committee stage', gov: true },
  { id: 'allot', title: 'Allotments (Waiting Lists) Bill', house: 'Commons', stage: 'First reading', gov: false },
  { id: 'puddle', title: 'Highways (Puddle Drainage) Bill', house: 'Lords', stage: 'Consideration of Commons amendments', gov: true },
  { id: 'lamp', title: 'Lamplighters (Pensions) Bill', house: 'Commons', stage: 'Consideration of Lords amendments', gov: true },
  { id: 'bunting', title: 'Bunting (Safety Standards) Bill', house: 'Commons', stage: 'Third reading', gov: false },
  { id: 'ferry', title: 'Ferry Timetables Bill', house: 'Lords', stage: 'Second reading', gov: true },
];

// ── votes ────────────────────────────────────────────────────────────────

function division(id, house, title, n, ayes, noes, govFor = true) {
  const votes = {};
  for (const mp of MPS) {
    const loyal = r() < 0.92;
    const aye = mp.party === 'gov' ? govFor : mp.party === 'opp' ? !govFor : r() < 0.5;
    votes[mp.id] = r() < 0.08 ? 'absent' : (loyal ? aye : !aye) ? 'aye' : 'no';
  }
  return { id, house, title, date: sittingDay(n, 19, 0), ayes, noes, passed: ayes > noes, votes };
}

export const DIVISIONS = [
  division('d1', 'Commons', 'Village Pump (Maintenance) Bill: Second reading', 1, 334, 198),
  division('d2', 'Commons', 'Opposition day: Cost of village fetes', 2, 187, 341, false),
  division('d3', 'Commons', 'Bus Shelters Bill: Amendment 4 (benches)', 4, 301, 296),
  division('d4', 'Commons', 'Lamplighters (Pensions) Bill: Lords amendment 2', 6, 270, 312, false),
];

export const LORDS_DIVISIONS = [
  { id: 'l1', title: 'Hedgerows (Protection) Bill: Amendment 12 (berries)', date: sittingDay(1, 18), contents: 212, notContents: 188 },
  { id: 'l2', title: 'Highways (Puddle Drainage) Bill: Motion A', date: sittingDay(3, 17), contents: 164, notContents: 201 },
  { id: 'l3', title: 'Ferry Timetables Bill: Reasoned amendment', date: sittingDay(7, 20), contents: 98, notContents: 245 },
];

// ── a sitting day ────────────────────────────────────────────────────────

export const COMMONS_TODAY = [
  { at: [11, 30], until: [12, 30], what: 'Questions to the Secretary of State for Transport' },
  { at: [12, 30], until: [13, 15], what: 'Urgent question: Duck crossings on the A-road', kind: 'uq' },
  { at: [13, 15], until: [14, 0], what: 'Ministerial statement: Spring cleaning of the Thames' },
  { at: [14, 0], until: [19, 0], what: 'Village Pump (Maintenance) Bill: Second reading', bill: 'pump', main: true },
  { at: [19, 0], until: [19, 30], what: 'Adjournment debate: Bus services in Lower Wallop' },
];

export const LORDS_TODAY = [
  { at: [14, 30], until: [15, 10], what: 'Oral questions: Pigeon welfare in public squares' },
  { at: [15, 10], until: [19, 0], what: 'Hedgerows (Protection) Bill [HL]: Report stage (day 2)', bill: 'hedge', main: true },
  { at: [19, 0], until: [20, 0], what: 'Question for short debate: Lighthouse keepers' },
];

export const PING_PONG = [
  { bill: 'Lamplighters (Pensions) Bill', with: 'Commons', rounds: 2, note: 'MPs rejected Lords amendment 2 on the length of the lamplighting season.' },
  { bill: 'Highways (Puddle Drainage) Bill', with: 'Lords', rounds: 1, note: 'Peers are considering the Commons’ reply on how deep a puddle must be.' },
];

// ── committees ───────────────────────────────────────────────────────────

export const COMMITTEES = [
  { name: 'Treasury Committee', inquiry: 'The cost of village fêtes', chair: name(3) },
  { name: 'Transport Committee', inquiry: 'Are bus shelters fit for purpose?', chair: name(9) },
  { name: 'Environment, Food and Rural Affairs Committee', inquiry: 'Hedgerows and the birds who live in them', chair: name(14) },
  { name: 'Public Accounts Committee', inquiry: 'Value for money in street lamp contracts', chair: name(6) },
  { name: 'Science, Innovation and Technology Committee', inquiry: 'How do pigeons find their way home?', chair: name(19) },
];

export const SESSIONS = [
  { when: nextWeekday(2, 9, 30), committee: 'Treasury Committee', room: 'Room 15', witnesses: ['Chief Executive, National Bunting Association', 'Treasurer, Federation of Tombolas'] },
  { when: nextWeekday(2, 14, 0), committee: 'Transport Committee', room: 'Room 8', witnesses: ['Minister for Buses', 'Director of Shelters, Department for Transport'] },
  { when: nextWeekday(3, 10, 0), committee: 'Public Accounts Committee', room: 'Wilson Room', witnesses: ['Comptroller and Auditor General', 'Permanent Secretary, Department of Lamps'] },
  { when: nextWeekday(4, 9, 15), committee: 'Science, Innovation and Technology Committee', room: 'Room 6', witnesses: ['Professor of Ornithology, University of Brambleton', 'A homing pigeon (by written evidence)'] },
];

// ── the parliamentary year ──────────────────────────────────────────────

export const EVENTS = [
  { what: 'PMQs', board: 'PMQS', when: nextWeekday(3, 12, 0), kind: 'weekly' },
  { what: 'By-election: Lower Wallop', board: 'BY-ELECTION', when: onOrAfter(8, 4, 7, 0) },
  { what: 'Autumn Budget', board: 'BUDGET', when: onOrAfter(12, 3, 12, 30), big: true },
  { what: 'Winter recess begins', board: 'RECESS', when: onOrAfter(33, 4, 17, 0) },
  { what: 'House returns', board: 'HOUSE BACK', when: onOrAfter(49, 1, 14, 30) },
  { what: 'King’s Speech', board: 'KINGS SPEECH', when: onOrAfter(172, 3, 11, 30), big: true },
];
export const LATEST_ELECTION = new Date(2029, 7, 16);

// ── Downing Street ──────────────────────────────────────────────────────

export const STATEMENTS = [
  { when: daysFrom(0, 9, 15), title: 'Fixing the village pumps', short: 'Fixing the pumps', text: 'Every village deserves a pump that works. Today we bring forward plans to repair them all within this Parliament.' },
  { when: daysFrom(-2, 16, 0), title: 'Statement on the spring clean of the Thames', short: 'Clean river', text: 'Volunteers from every borough will join river crews to clear the Thames in March.' },
  { when: daysFrom(-5, 11, 0), title: 'Remarks at the bunting summit', short: 'Bunting summit', text: 'We have agreed new safety standards so that bunting can be enjoyed by everyone, at a safe height.' },
];

export const RESHUFFLE = [
  { when: daysFrom(-3), who: name(20), from: 'Minister for Buses', to: 'Minister for Ferries' },
  { when: daysFrom(-3), who: name(25), from: 'Backbencher', to: 'Minister for Buses' },
  { when: daysFrom(-40), who: name(11), from: 'Chief Secretary to the Treasury', to: 'Secretary of State for Transport' },
  { when: daysFrom(-40), who: name(28), from: 'Whip', to: 'Chief Secretary to the Treasury' },
];

// ── the Cabinet and its mirror ──────────────────────────────────────────

const DEPTS = [
  ['Prime Minister', 'Prime Minister’s Office', 'redbox', 'Fixing the village pumps'],
  ['Chancellor of the Exchequer', 'HM Treasury', 'commons', 'Autumn Budget date confirmed'],
  ['Foreign Secretary', 'Foreign, Commonwealth and Development Office', 'blue', 'New twinning scheme for market towns'],
  ['Home Secretary', 'Home Office', 'plum', 'More community officers for village greens'],
  ['Defence Secretary', 'Ministry of Defence', 'roof', 'Bands of the armed forces to tour village halls'],
  ['Health Secretary', 'Department of Health and Social Care', 'teal', 'Longer opening hours for village surgeries'],
  ['Education Secretary', 'Department for Education', 'mustard', 'Every primary school to get a library corner'],
  ['Transport Secretary', 'Department for Transport', 'coral', 'Bus shelter design competition opens'],
  ['Environment Secretary', 'Department for Environment, Food and Rural Affairs', 'leaf', 'Hedgerow planting season begins'],
  ['Business and Trade Secretary', 'Department for Business and Trade', 'sand2', 'Support for high-street bakeries'],
  ['Energy Secretary', 'Department for Energy Security and Net Zero', 'pond', 'Community wind turbines: first ten approved'],
  ['Culture Secretary', 'Department for Culture, Media and Sport', 'pink', 'Village fête fund doubled'],
];

export const CABINET = DEPTS.map(([role, dept, colour, headline], i) => ({
  role, dept, colour,
  name: name(i * 2 + 1),
  shadow: name(i * 2 + 2),
  announcements: [
    { when: daysFrom(-(i % 4)), title: headline },
    { when: daysFrom(-(i % 4) - 6), title: `Quarterly update: ${dept}` },
  ],
  consultation: i % 3 === 2 ? null : { title: ['Views wanted on', 'Have your say on', 'Consultation on'][i % 3] + ' ' + headline.toLowerCase(), closes: daysFrom(5 + i * 4) },
  team: [junior(i * 2), junior(i * 2 + 1)],
}));

export const OPPOSITION_DAYS = [
  { when: sittingDay(2), title: 'The cost of village fêtes', result: 'Defeated, 187 to 341' },
  { when: sittingDay(12), title: 'Rural bus timetables', result: 'Defeated, 201 to 330' },
  { when: daysFrom(8), title: 'Duck crossings (to be announced)', result: 'Coming up' },
];

export const OTHER_PARTIES = [
  { party: 'third', leader: name(30), offer: 'A pump in every parish, and free bunting.' },
  { party: 'small', leader: name(31), offer: 'Let villages run their own buses.' },
  { party: 'ind', leader: '15 independent MPs', offer: 'No manifesto, but strong views on hedgerows.' },
];

// ── the river ───────────────────────────────────────────────────────────

export const ARRIVALS = [
  { kind: 'bill', title: 'Allotments (Waiting Lists) Bill', from: 'Commons', when: daysFrom(0, 12) },
  { kind: 'si', title: 'The Street Lighting (Amendment) Regulations 2026', when: daysFrom(0, 10) },
  { kind: 'petition', title: 'Bring back the village bobby', signatures: 112480, when: daysFrom(0, 8) },
  { kind: 'si', title: 'The Duck Crossings (Signage) Order 2026', when: daysFrom(-1, 15) },
  { kind: 'petition', title: 'Protect our public footpaths', signatures: 18233, when: daysFrom(-1, 11) },
  { kind: 'bill', title: 'Ferry Timetables Bill', from: 'Lords', when: daysFrom(-1, 9) },
  { kind: 'petition', title: 'Make Pancake Day a bank holiday', signatures: 4102, when: daysFrom(-2, 14) },
  { kind: 'si', title: 'The Allotment Sheds (Height Limits) Regulations 2026', when: daysFrom(-2, 10) },
];

// ── the south bank ──────────────────────────────────────────────────────

export const THINK_TANKS = [
  { name: 'The Lantern Institute', colour: 'blue', latest: 'Lighting the way: a plan for street lamps', when: daysFrom(-1) },
  { name: 'Centre for Quiet Policy', colour: 'coral', latest: 'Fewer meetings, better decisions', when: daysFrom(-3) },
  { name: 'The Hedgehog Foundation', colour: 'mustard', latest: 'Small, prickly and overlooked: rural services', when: daysFrom(-4) },
  { name: 'Bridge and Tunnel Forum', colour: 'teal', latest: 'Crossing points: why rivers divide towns', when: daysFrom(-8) },
  { name: 'The Kettle Group', colour: 'plum', latest: 'What people talk about over tea: polling report', when: daysFrom(-11) },
];

export const HANSARD = [
  { when: new Date(2019, 2, 14), house: 'Commons', speaker: name(5), text: 'The pump in my constituency has not worked since the coronation, and my constituents are thirsty for action.' },
  { when: new Date(2021, 10, 2), house: 'Lords', speaker: 'Baroness ' + LAST[8], text: 'My Lords, a hedgerow is not merely a hedge. It is a row of hedge, and it deserves our protection.' },
  { when: new Date(2023, 5, 21), house: 'Commons', speaker: name(12), text: 'Will the Minister join me in congratulating the bus shelter of Upper Dimbury on its fiftieth birthday?' },
  { when: new Date(2024, 0, 9), house: 'Commons', speaker: name(17), text: 'The duck crossing on the high street is a matter of great local concern, and the ducks agree.' },
  { when: new Date(2025, 8, 30), house: 'Lords', speaker: 'Lord ' + LAST[20], text: 'I rise to speak about lamplighters, a profession older than this House and rather better lit.' },
  { when: new Date(2026, 3, 17), house: 'Commons', speaker: name(22), text: 'The Bunting (Safety Standards) Bill will ensure that no fête is ever again brought low by bunting.' },
];

export const QUANGOS = [
  { short: 'OBR', name: 'Office for Budget Responsibility', parent: 'HM Treasury', head: name(33), latest: 'Economic and fiscal outlook (sample)', when: daysFrom(-20) },
  { short: 'NAO', name: 'National Audit Office', parent: 'Reports to Parliament', head: name(34), latest: 'Managing street lamp contracts (sample)', when: daysFrom(-6) },
  { short: 'Ofgem', name: 'Office of Gas and Electricity Markets', parent: 'Department for Energy Security and Net Zero', head: name(35), latest: 'Winter readiness report (sample)', when: daysFrom(-9) },
  { short: 'Ofwat', name: 'Water Services Regulation Authority', parent: 'Department for Environment, Food and Rural Affairs', head: name(36), latest: 'Leaky pumps: annual performance (sample)', when: daysFrom(-13) },
  { short: 'EC', name: 'Electoral Commission', parent: 'Reports to Parliament', head: name(37), latest: 'Guidance for the Lower Wallop by-election (sample)', when: daysFrom(-2) },
];

export const PROJECTS = [
  { name: 'Saltmarsh Offshore Wind Farm', type: 'wind', region: 'East of England', submitted: daysFrom(-412), stage: 'Decision due' },
  { name: 'Mudford Reservoir', type: 'reservoir', region: 'South East', submitted: daysFrom(-655), stage: 'Examination' },
  { name: 'Lower Wallop Rail Link', type: 'rail', region: 'South West', submitted: daysFrom(-890), stage: 'Examination' },
  { name: 'Ashby to Fenwick Pylon Line', type: 'pylon', region: 'East Midlands', submitted: daysFrom(-301), stage: 'Pre-examination' },
  { name: 'Northfold Tidal Lagoon', type: 'tidal', region: 'Wales', submitted: daysFrom(-1204), stage: 'Decision due' },
  { name: 'Brambleton Solar Park', type: 'solar', region: 'West Midlands', submitted: daysFrom(-148), stage: 'Accepted' },
];

export const STAGES = [
  ['First reading', 'The bill is introduced and its title read out. No debate yet.'],
  ['Second reading', 'MPs debate the main idea of the bill and vote on whether it should carry on.'],
  ['Committee', 'A small group goes through the bill line by line and suggests changes.'],
  ['Report', 'Everyone gets a chance to propose more changes.'],
  ['Third reading', 'A last look at the bill as a whole. Usually short.'],
  ['Other House', 'The whole journey happens again in the other House.'],
  ['Ping-pong', 'If the Houses disagree, the bill bounces between them until they agree.'],
  ['Royal Assent', 'The King agrees and the bill becomes an Act: law.'],
];

export const TOUR = [
  ['commons', 'Start where laws are debated, on the green benches.'],
  ['committees', 'Next door, committees question ministers and experts.'],
  ['lords', 'At the other end of the Palace, peers revise bills.'],
  ['big-ben', 'Big Ben keeps track of what’s coming up.'],
  ['downing', 'Across the bridge, the Prime Minister speaks to the press.'],
  ['cabinet', 'Next door, the Cabinet runs the departments.'],
  ['opposition', 'Across the river, the Opposition watches every move.'],
  ['library', 'Everything said ends up in the Library.'],
];

export const DIVISION_OF_THE_DAY = { id: 'd3', question: 'Should the new bus shelters have benches?' };

export { DAY };
