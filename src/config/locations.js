// Every clickable place on the map lives here: its name, the short name on
// its sign, what it's for, and which room opens when you click it.
//
// Where each one stands on the island is in src/pixel/world.js (PLACES), and
// what it looks like is in src/pixel/buildings.js (BUILDINGS), both by id.
// To add a location: add an entry here, a place there, and a drawing.

export const LOCATIONS = [
  // ── north bank ────────────────────────────────────────────────────────
  {
    id: 'lords', sign: 'LORDS', name: 'House of Lords',
    panel: 'lords', accent: 'lords',
    blurb: 'The red benches. The revising chamber, at the other end of the Palace.',
    shows: ['Today’s business in the Lords', 'Recent Lords divisions', 'Bills in ping-pong, travelling the corridor between the two Houses'],
  },
  {
    id: 'commons', sign: 'COMMONS', name: 'House of Commons',
    panel: 'commons', accent: 'commons',
    blurb: 'The green benches. Step inside to see what MPs are doing today.',
    shows: ['Today’s business and the item being debated right now', 'Recent divisions, with Ayes and Noes filing into their lobbies', 'How any MP voted', 'The seats, party by party'],
  },
  {
    id: 'committees', sign: 'COMMITTEE CORRIDOR', name: 'Committee Corridor',
    panel: 'committees', accent: 'teal',
    blurb: 'Where select committees ask the awkward questions.',
    shows: ['Select committees and their current inquiries', 'This week’s evidence sessions', 'Witnesses queueing outside'],
  },
  {
    id: 'big-ben', sign: 'BIG BEN', name: 'Big Ben',
    panel: 'bigBen', accent: 'gold',
    blurb: 'The village clock. Its face counts down to the next big moment in the parliamentary year.',
    shows: ['A countdown to the next major event', 'A departures board of what’s coming: the Budget, the King’s Speech, recesses, by-elections', 'The latest possible date for the next general election'],
  },
  {
    id: 'downing', sign: 'DOWNING ST', name: 'Downing Street',
    panel: 'downing', accent: 'no10',
    blurb: 'A black door, a lectern and a cat.',
    shows: ['The Prime Minister’s latest statements', 'The reshuffle log: who’s in, who’s out'],
  },
  {
    id: 'cabinet', sign: 'CABINET', name: 'The Cabinet',
    panel: 'cabinet', accent: 'redbox',
    blurb: 'Every department under one roof. Each minister at the table brings a red box and a department with them.',
    shows: ['Who’s in the Cabinet, and which department each one runs', 'Each department’s latest announcements', 'Open consultations and their deadlines', 'The ministerial teams'],
  },
  {
    id: 'thames', sign: 'THE THAMES', name: 'The Thames',
    panel: 'thames', accent: 'thames',
    blurb: 'Everything new floats past here on its way downriver.',
    shows: ['Boats carrying new bills, statutory instruments and petitions', 'Bigger boats for petitions passing 10,000 or 100,000 signatures'],
  },

  // ── south bank ────────────────────────────────────────────────────────
  {
    id: 'thinktanks', sign: 'THINK TANKS', name: 'Think-tank Square',
    panel: 'thinktanks', accent: 'coral',
    blurb: 'Ideas for sale. A cross-party row of stalls with the latest pamphlets.',
    shows: ['The latest publications from a balanced, cross-party set of think tanks', 'An easy-to-edit list of who has a stall'],
  },
  {
    id: 'library', sign: 'LIBRARY', name: 'The Library',
    panel: 'library', accent: 'plum',
    blurb: 'Every word said in Parliament ends up on these shelves.',
    shows: ['Search Hansard for any word', 'Book spines that resize into a chart of how often it has been said', 'On this day in Hansard'],
  },
  {
    id: 'quangos', sign: 'QUANGOS', name: 'Quango Quarter',
    panel: 'quangos', accent: 'mustard',
    blurb: 'Oddly sized huts for the arm’s-length bodies: at arm’s length, but never far away.',
    shows: ['A hut for each body: OBR, NAO, Ofgem, Ofwat, the Electoral Commission and more', 'Each one’s latest report, parent department and head', 'A quango of the day'],
  },
  {
    id: 'planning', sign: 'PLANNING', name: 'Planning Office',
    panel: 'planning', accent: 'mustard',
    blurb: 'Big things waiting for a yes: railways, reservoirs, wind farms and pylons.',
    shows: ['Nationally significant infrastructure projects waiting for consent', 'How long each one has been waiting'],
  },
  {
    id: 'signpost', sign: 'SIGNPOST', name: 'Signpost',
    panel: 'signpost', accent: 'wood',
    blurb: 'Lost? Follow the signs for a guided walk round the village.',
    shows: ['A guided walk round the map', 'How a bill becomes law, stop by stop'],
  },
  {
    id: 'opposition', sign: 'OPPOSITION', name: 'Opposition Office',
    panel: 'opposition', accent: 'blue',
    blurb: 'The government in the mirror, looking back at it across the river, with stalls for the other parties next door.',
    shows: ['The Shadow Cabinet, as mirror images of the ministers they shadow', 'Recent opposition day motions', 'Stalls for the other parties'],
  },
  {
    id: 'your-office', sign: 'YOUR OFFICE', name: 'Your office',
    panel: 'yourOffice', accent: 'coral',
    blurb: 'A little office of your own, for keeping an eye on things.',
    shows: ['Follow bills, MPs and committees', 'A little flag appears on the map when something you follow changes', 'The Division of the day, and your streak'],
  },
];

export const byId = Object.fromEntries(LOCATIONS.map((l) => [l.id, l]));
