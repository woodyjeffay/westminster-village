// Every clickable place on the map lives here: its name, the short name on
// its sign, what it's for, and which room opens when you click it.
//
// Where each one stands on the island is in src/pixel/world.js (PLACES), and
// what it looks like is in src/pixel/buildings.js (BUILDINGS), both by id.
// To add a location: add an entry here, a place there, and a drawing.

export const LOCATIONS = [
  // ── left bank: the station, Whitehall, the Palace ─────────────────────
  {
    id: 'station', sign: 'STATION', name: 'Train Station',
    panel: 'station', accent: 'brick',
    blurb: 'Trains to the rest of the UK: the Scottish Parliament, the Senedd in Wales and the Northern Ireland Assembly.',
    shows: ['Departures to Edinburgh, Cardiff and Belfast', 'What each devolved parliament decides for itself', 'What’s happening in each one this week'],
  },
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
    blurb: 'A long corridor of committee rooms, where select committees ask the awkward questions.',
    shows: ['Select committees and their current inquiries', 'This week’s evidence sessions', 'Witnesses queueing outside'],
  },
  {
    id: 'treasury', sign: 'TREASURY', name: 'The Treasury',
    panel: 'treasury', accent: 'gold',
    blurb: 'Where the money is counted. The Chancellor decides what to tax and what to spend, and announces it in the Budget.',
    shows: ['The latest from the Treasury', 'What the Budget is and when the next one is due', 'Where the government’s money comes from and goes'],
  },
  {
    id: 'palace', sign: 'BUCKINGHAM PALACE', name: 'Buckingham Palace',
    panel: 'palace', accent: 'lords',
    blurb: 'The King’s London home. A bill only becomes law when the monarch gives Royal Assent.',
    shows: ['What the monarch does in Parliament: Royal Assent, the King’s Speech, appointing the Prime Minister', 'Why the King stays out of party politics'],
  },
  {
    id: 'supreme-court', sign: 'SUPREME COURT', name: 'The Supreme Court',
    panel: 'supremeCourt', accent: 'teal',
    blurb: 'The highest court in the UK. Its justices decide what the law means when everyone else disagrees.',
    shows: ['What the court does, and what it can’t do', 'How the courts check the government', 'Recent judgments'],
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
    id: 'cabinet', sign: 'CABINET OFFICE', name: 'Cabinet Office',
    panel: 'cabinet', accent: 'redbox',
    blurb: 'Next door to Number 10. Every department has a seat at the big round table, and each minister brings a red box.',
    shows: ['Who’s in the Cabinet, and which department each one runs', 'Each department’s latest announcements', 'Open consultations and their deadlines', 'The ministerial teams'],
  },

  // ── right bank ────────────────────────────────────────────────────────
  {
    id: 'pressure', sign: 'PRESSURE GROUPS', name: 'Pressure Groups',
    panel: 'pressure', accent: 'coral',
    blurb: 'Everyone who wants Parliament’s ear: think tanks, trade unions, charities and campaigners, with their stalls in a ring.',
    shows: ['A stall each for think tanks, trade unions, charities and campaign groups', 'The latest from each one', 'How pressure groups try to change the law'],
  },
  {
    id: 'library', sign: 'LIBRARY', name: 'The Library',
    panel: 'library', accent: 'plum',
    blurb: 'Shelf after shelf: every word said in Parliament ends up here.',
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
    blurb: 'Across the river from the government, megaphone at the ready. The Opposition’s job is to question, challenge and offer an alternative.',
    shows: ['The Shadow Cabinet and who each member shadows', 'Recent opposition day motions', 'The other opposition parties'],
  },
  {
    id: 'your-office', sign: 'YOUR OFFICE', name: 'Your office',
    panel: 'yourOffice', accent: 'coral',
    blurb: 'A little office of your own, for keeping an eye on things.',
    shows: ['Follow bills, MPs and committees', 'A little flag appears on the map when something you follow changes', 'The Division of the day, and your streak'],
  },
];

export const byId = Object.fromEntries(LOCATIONS.map((l) => [l.id, l]));
