// Every clickable place on the map lives here.
//
// To add a location: add an entry below. `art` names a drawing function in
// src/map/buildings/index.js (re-use one, e.g. 'department', or add your own),
// `x`/`y` is where the bottom-centre of the building stands on the 2000×1400
// map, `label` positions its paper tag, and `panel` picks what opens on click.

export const MAP = { w: 2000, h: 1400 };

export const LOCATIONS = [
  {
    id: 'big-ben', name: 'Big Ben', art: 'bigBen', x: 1378, y: 1065, lean: 0.8, scale: 0.9,
    label: { x: 1468, y: 700, rot: 3, size: 'l' }, panel: 'bigBen', accent: 'gold',
    blurb: 'The village clock. Its face counts down to the next big moment in the parliamentary year.',
    shows: ['A countdown to the next major event', 'A departures board of what’s coming: the Budget, the King’s Speech, recesses, by-elections', 'The latest possible date for the next general election'],
  },
  {
    id: 'commons', name: 'House of Commons', art: 'commons', x: 1110, y: 1065, lean: -0.6, scale: 0.9,
    label: { x: 1110, y: 1096, rot: -2, size: 'l' }, panel: 'commons', accent: 'commons',
    blurb: 'The green benches. Step inside to see what MPs are doing today.',
    shows: ['Today’s business and the item being debated right now', 'Recent divisions, with Ayes and Noes filing into their lobbies', 'How any MP voted', 'The seats, party by party'],
  },
  {
    id: 'lords', name: 'House of Lords', art: 'lords', x: 710, y: 1065, lean: 0.7, scale: 0.9,
    label: { x: 710, y: 1096, rot: 2, size: 'l' }, panel: 'lords', accent: 'lords',
    blurb: 'The red benches. The revising chamber, at the other end of the Palace.',
    shows: ['Today’s business in the Lords', 'Recent Lords divisions', 'Bills in ping-pong, travelling the corridor between the two Houses'],
  },
  {
    id: 'library', name: 'The Library', art: 'library', x: 300, y: 1070, lean: -1.2,
    label: { x: 300, y: 1098, rot: -3, size: 'm' }, panel: 'library', accent: 'plum',
    blurb: 'Every word said in Parliament ends up on these shelves.',
    shows: ['Search Hansard for any word', 'Book spines that resize into a chart of how often it has been said', 'On this day in Hansard'],
  },
  {
    id: 'committees', name: 'Committee Corridor', art: 'committees', x: 1740, y: 1070, lean: 0.6,
    label: { x: 1740, y: 1098, rot: 2, size: 'm' }, panel: 'committees', accent: 'teal',
    blurb: 'Where select committees ask the awkward questions.',
    shows: ['Select committees and their current inquiries', 'This week’s evidence sessions', 'Witnesses queueing outside'],
  },
  {
    id: 'downing', name: 'Downing Street', art: 'downing', x: 620, y: 440, lean: -0.8,
    label: { x: 600, y: 250, rot: -3, size: 'm' }, panel: 'downing', accent: 'no10',
    blurb: 'A black door, a lectern and a cat, behind a gate just off Whitehall.',
    shows: ['The Prime Minister’s latest statements', 'Who’s in the Cabinet', 'The reshuffle log'],
  },
  {
    id: 'opposition', name: 'Opposition Office', art: 'opposition', x: 628, y: 748, lean: 1,
    label: { x: 628, y: 774, rot: 2, size: 'm' }, panel: 'opposition', accent: 'blue',
    blurb: 'The government in the mirror, with stalls for the other parties next door.',
    shows: ['The Shadow Cabinet, as mirror images of the ministers they shadow', 'Recent opposition day motions', 'Stalls for the other parties'],
  },
  {
    id: 'quangos', name: 'Quango Quarter', art: 'quangos', x: 300, y: 632, lean: 0,
    label: { x: 300, y: 660, rot: -2, size: 'm' }, panel: 'quangos', accent: 'mustard',
    blurb: 'Oddly sized huts for the arm’s-length bodies: at arm’s length, but never far away.',
    shows: ['A hut for each body: OBR, NAO, Ofgem, Ofwat, the Electoral Commission and more', 'Each one’s latest report, parent department and head', 'A quango of the day'],
  },
  {
    id: 'thinktanks', name: 'Think-tank Square', art: 'thinktanks', x: 240, y: 800, lean: 0,
    label: { x: 240, y: 826, rot: 3, size: 'm' }, panel: 'thinktanks', accent: 'coral',
    blurb: 'Ideas for sale. A cross-party row of stalls with the latest pamphlets.',
    shows: ['The latest publications from a balanced, cross-party set of think tanks', 'An easy-to-edit list of who has a stall'],
  },
  {
    id: 'planning', name: 'Planning Office', art: 'planning', x: 220, y: 470, lean: -1,
    label: { x: 220, y: 496, rot: -2, size: 'm' }, panel: 'planning', accent: 'mustard',
    blurb: 'Big things waiting for a yes: railways, reservoirs, wind farms and pylons.',
    shows: ['Nationally significant infrastructure projects waiting for consent', 'How long each one has been waiting'],
  },
  {
    id: 'thames', name: 'The Thames', art: 'pier', x: 910, y: 1150, lean: 0,
    label: { x: 910, y: 1236, rot: -2, size: 'm' }, panel: 'thames', accent: 'thames',
    blurb: 'Everything new floats past here on its way downriver.',
    shows: ['Boats carrying new bills, statutory instruments and petitions', 'Bigger boats for petitions passing 10,000 or 100,000 signatures'],
  },
  {
    id: 'your-office', name: 'Your office', art: 'yourOffice', x: 1660, y: 640, lean: 1.5,
    label: { x: 1660, y: 666, rot: 3, size: 'm' }, panel: 'yourOffice', accent: 'coral',
    blurb: 'A little office of your own, for keeping an eye on things.',
    shows: ['Follow bills, MPs and committees', 'A little flag appears on the map when something you follow changes', 'The Division of the day, and your streak'],
  },
  {
    id: 'signpost', name: 'Signpost', art: 'signpost', x: 1516, y: 940, lean: -2,
    label: { x: 1516, y: 960, rot: -3, size: 's' }, panel: 'signpost', accent: 'wood',
    blurb: 'Lost? Follow the signs for a guided walk round the village.',
    shows: ['A guided walk round the map', 'How a bill becomes law, stop by stop'],
  },

  // ── Whitehall: one building per department ────────────────────────────
  ...[
    { id: 'mod', name: 'Defence', full: 'Ministry of Defence', slug: 'ministry-of-defence', x: 800, y: 290, v: { roof: 'towers', accent: 'roof', h: 92 }, lean: -1 },
    { id: 'dhsc', name: 'Health', full: 'Department of Health and Social Care', slug: 'department-of-health-and-social-care', x: 800, y: 423, v: { roof: 'flat', accent: 'teal', h: 92 }, lean: 1 },
    { id: 'fcdo', name: 'Foreign Office', full: 'Foreign, Commonwealth & Development Office', slug: 'foreign-commonwealth-development-office', x: 800, y: 662, v: { roof: 'flat', accent: 'plum', h: 84, globe: true }, lean: -1.2 },
    { id: 'dfe', name: 'Education', full: 'Department for Education', slug: 'department-for-education', x: 1065, y: 290, v: { roof: 'dome', accent: 'mustard', h: 92 }, lean: 1.2 },
    { id: 'home-office', name: 'Home Office', full: 'Home Office', slug: 'home-office', x: 1065, y: 423, v: { roof: 'mansard', accent: 'blue', h: 92 }, lean: -0.8 },
    { id: 'moj', name: 'Justice', full: 'Ministry of Justice', slug: 'ministry-of-justice', x: 1065, y: 556, v: { roof: 'pediment', accent: 'plum', h: 92 }, lean: 0.8 },
    { id: 'desnz', name: 'Energy', full: 'Department for Energy Security and Net Zero', slug: 'department-for-energy-security-and-net-zero', x: 1065, y: 689, v: { roof: 'flat', accent: 'leaf', turbine: true, h: 92 }, lean: -1 },
    { id: 'treasury', name: 'The Treasury', full: 'HM Treasury', slug: 'hm-treasury', x: 1232, y: 730, v: { roof: 'pediment', accent: 'redbox', w: 168, h: 108 }, lean: 0.6 },
  ].map((d) => ({
    ...d, art: 'department', group: 'whitehall', panel: 'department', accent: d.v.accent,
    label: { x: d.x + (d.x < 900 ? -40 : d.x < 1100 ? 40 : 0), y: d.y + (d.x < 1100 ? 3 : 15), rot: ((d.x + d.y) % 5) - 2, size: 's' },
    blurb: `The ${d.full}. Its Secretary of State is usually to be found in the doorway.`,
    shows: ['Latest announcements', 'Open consultations and their deadlines', 'The ministerial team'],
  })),
];

export const byId = Object.fromEntries(LOCATIONS.map((l) => [l.id, l]));
