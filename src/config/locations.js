// Every clickable place on the map lives here: its name, the short name on
// its sign, what it's for, and which room opens when you click it. `does`
// explains its job in plain words and `links` says how it works with the
// other places; both are shown inside the room.
//
// Where each one stands on the island is in src/pixel/world.js (PLACES), and
// what it looks like is in src/pixel/buildings.js (BUILDINGS), both by id.
// To add a location: add an entry here, a place there, and a drawing.

export const LOCATIONS = [
  // ── left bank: the station, Whitehall, the Palace ─────────────────────
  {
    id: 'station', sign: 'STATION', name: 'Train Station',
    panel: 'station', accent: 'brick',
    does: 'Not everything is decided at Westminster. Scotland, Wales and Northern Ireland have their own parliaments, which make laws on things like health and schools. This is called devolution.',
    links: [['commons', 'keeps the “reserved” powers, such as defence and foreign policy'], ['supreme-court', 'settles arguments about who has which power']],
    blurb: 'Trains to the rest of the UK: the Scottish Parliament, the Senedd in Wales and the Northern Ireland Assembly.',
    shows: ['Departures to Edinburgh, Cardiff and Belfast', 'What each devolved parliament decides for itself', 'What’s happening in each one this week'],
  },
  {
    id: 'lords', sign: 'LORDS', name: 'House of Lords',
    panel: 'lords', accent: 'lords',
    does: 'The second chamber. Its members, called peers, aren’t elected. They check bills from the Commons line by line and suggest changes, but they can’t block most laws for good.',
    links: [['commons', 'sends bills here to be checked, and gets them back with changes. By convention, peers don\'t name the Commons in debate: they call it “the other place”'], ['committees', 'peers sit on committees too'], ['palace', 'a bill goes to the King once both Houses agree']],
    blurb: 'The red benches. The revising chamber, at the other end of the Palace.',
    shows: ['Today’s business in the Lords', 'Recent Lords divisions', 'Bills in ping-pong, travelling the corridor between the two Houses'],
  },
  {
    id: 'commons', sign: 'COMMONS', name: 'House of Commons',
    panel: 'commons', accent: 'commons',
    does: '650 elected MPs debate and vote on new laws, question ministers and decide how the country’s money is spent. The party with the most MPs usually forms the government.',
    links: [['lords', 'checks every bill and can send it back. By convention, MPs don\'t name the Lords in debate: they call it “the other place”'], ['downing', 'the Prime Minister answers MPs’ questions here every Wednesday'], ['opposition', 'sits facing the government'], ['committees', 'where MPs dig into the detail']],
    blurb: 'The green benches. Step inside to see what MPs are doing today.',
    shows: ['Today’s business and the item being debated right now', 'Recent divisions, with Ayes and Noes filing into their lobbies', 'How any MP voted', 'The seats, party by party'],
  },
  {
    id: 'committees', sign: 'COMMITTEE CORRIDOR', name: 'Committee Corridor',
    panel: 'committees', accent: 'teal',
    does: 'Small groups of MPs or peers who look closely at one area, such as health or transport. They question ministers and experts, then publish reports saying what should change.',
    links: [['commons', 'MPs from different parties sit on each committee'], ['cabinet', 'each department is watched by a committee'], ['pressure', 'experts and campaigners give evidence here']],
    blurb: 'A long corridor of committee rooms, where select committees ask the awkward questions.',
    shows: ['Select committees and their current inquiries', 'This week’s evidence sessions', 'Witnesses queueing outside'],
  },
  {
    id: 'treasury', sign: 'TREASURY', name: 'The Treasury',
    panel: 'treasury', accent: 'gold',
    does: 'The government’s money department, run by the Chancellor of the Exchequer. It sets taxes and decides how much each department can spend. The plan is announced in the Budget.',
    links: [['cabinet', 'every department’s budget comes from here'], ['commons', 'MPs must vote for taxes and spending'], ['quangos', 'the OBR checks the Chancellor’s sums']],
    blurb: 'Where the money is counted. The Chancellor decides what to tax and what to spend, and announces it in the Budget.',
    shows: ['The latest from the Treasury', 'What the Budget is and when the next one is due', 'Where the government’s money comes from and goes'],
  },
  {
    id: 'palace', sign: 'BUCKINGHAM PALACE', name: 'Buckingham Palace',
    panel: 'palace', accent: 'lords',
    does: 'The UK is a constitutional monarchy. The King is head of state but stays out of party politics and acts on ministers’ advice. He signs bills into law, opens Parliament and appoints the Prime Minister.',
    links: [['commons', 'a bill needs Royal Assent to become law'], ['lords', 'where the King reads the King’s Speech'], ['downing', 'the Prime Minister meets the King every week']],
    blurb: 'The King’s London home. A bill only becomes law when the monarch gives Royal Assent.',
    shows: ['What the monarch does in Parliament: Royal Assent, the King’s Speech, appointing the Prime Minister', 'Why the King stays out of party politics'],
  },
  {
    id: 'supreme-court', sign: 'SUPREME COURT', name: 'The Supreme Court',
    panel: 'supremeCourt', accent: 'teal',
    does: 'The UK’s final court of appeal. Twelve justices decide the hardest legal questions. They can rule that the government has broken the law, but they can’t overturn an Act of Parliament.',
    links: [['commons', 'makes the laws the court interprets'], ['downing', 'the government must obey its rulings'], ['station', 'it settles disputes about devolved powers']],
    blurb: 'The highest court in the UK. Its justices decide what the law means when everyone else disagrees.',
    shows: ['What the court does, and what it can’t do', 'How the courts check the government', 'Recent judgments'],
  },
  {
    id: 'big-ben', sign: 'BIG BEN', name: 'Big Ben',
    panel: 'bigBen', accent: 'gold',
    does: 'The clock tower of the Palace. Parliament runs to a timetable: sittings, recesses, Prime Minister’s Questions every Wednesday and, at least every five years, a general election.',
    links: [['commons', 'keeps to this timetable'], ['palace', 'the King opens each new session of Parliament']],
    blurb: 'The village clock. Its face counts down to the next big moment in the parliamentary year.',
    shows: ['A countdown to the next major event', 'A departures board of what’s coming: the Budget, the King’s Speech, recesses, by-elections', 'The latest possible date for the next general election'],
  },
  {
    id: 'downing', sign: 'DOWNING ST', name: 'Downing Street',
    panel: 'downing', accent: 'no10',
    does: 'Number 10 is where the Prime Minister lives and works. The PM leads the government, chooses the ministers and speaks for the country.',
    links: [['cabinet', 'the PM’s team of senior ministers, next door'], ['treasury', 'the Chancellor lives at Number 11'], ['commons', 'the PM must keep the support of most MPs'], ['palace', 'the King invites the PM to form a government']],
    blurb: 'A black door, a lectern and a cat.',
    shows: ['The Prime Minister’s latest statements', 'The reshuffle log: who’s in, who’s out'],
  },
  {
    id: 'cabinet', sign: 'CABINET OFFICE', name: 'Cabinet Office',
    panel: 'cabinet', accent: 'redbox',
    does: 'The Prime Minister’s team of about 20 senior ministers. Each one runs a department, such as Health or Education, and together they agree what the government will do.',
    links: [['downing', 'the Prime Minister chairs the Cabinet'], ['treasury', 'decides how much each department can spend'], ['commons', 'ministers must answer MPs’ questions'], ['quangos', 'each department sponsors arm’s-length bodies']],
    blurb: 'Next door to Number 10. Every department has a seat at the big round table, and each minister brings a red box.',
    shows: ['Who’s in the Cabinet, and which department each one runs', 'Each department’s latest announcements', 'Open consultations and their deadlines', 'The ministerial teams'],
  },

  // ── right bank ────────────────────────────────────────────────────────
  {
    id: 'pressure', sign: 'PRESSURE GROUPS', name: 'Pressure Groups',
    panel: 'pressure', accent: 'coral',
    does: 'Groups outside Parliament who try to influence it: think tanks with ideas, trade unions for workers, charities and campaigners for causes. They lobby MPs, run campaigns and give evidence.',
    links: [['committees', 'they give evidence to inquiries'], ['commons', 'they lobby MPs to back their cause'], ['cabinet', 'departments ask for their views in consultations']],
    blurb: 'Everyone who wants Parliament’s ear: think tanks, trade unions, charities and campaigners, with their stalls in a ring.',
    shows: ['A stall each for think tanks, trade unions, charities and campaign groups', 'The latest from each one', 'How pressure groups try to change the law'],
  },
  {
    id: 'library', sign: 'LIBRARY', name: 'The Library',
    panel: 'library', accent: 'plum',
    does: 'Hansard is the word-for-word record of everything said in Parliament. Anyone can look up what their MP said, on any day, going back centuries.',
    links: [['commons', 'every debate is written down'], ['lords', 'and every debate here too']],
    blurb: 'Shelf after shelf: every word said in Parliament ends up here.',
    shows: ['Search Hansard for any word', 'Book spines that resize into a chart of how often it has been said', 'On this day in Hansard'],
  },
  {
    id: 'quangos', sign: 'QUANGOS', name: 'Quango Quarter',
    panel: 'quangos', accent: 'mustard',
    does: 'Public bodies that do a job for the government without being run by ministers day to day, such as regulators and watchdogs. Keeping them at arm’s length is meant to keep them independent.',
    links: [['cabinet', 'each one is sponsored by a department'], ['treasury', 'the OBR checks the Budget’s numbers'], ['committees', 'they can be called in for questioning']],
    blurb: 'Oddly sized huts for the arm’s-length bodies: at arm’s length, but never far away.',
    shows: ['A hut for each body: OBR, NAO, Ofgem, Ofwat, the Electoral Commission and more', 'Each one’s latest report, parent department and head', 'A quango of the day'],
  },
  {
    id: 'planning', sign: 'PLANNING', name: 'Planning Office',
    panel: 'planning', accent: 'mustard',
    does: 'Very big building projects, like railways, power stations and reservoirs, need permission from a minister. Inspectors study each plan first, and local people can have their say.',
    links: [['cabinet', 'a minister makes the final decision'], ['pressure', 'campaigners argue for and against']],
    blurb: 'Big things waiting for a yes: railways, reservoirs, wind farms and pylons.',
    shows: ['Nationally significant infrastructure projects waiting for consent', 'How long each one has been waiting'],
  },
  {
    id: 'signpost', sign: 'SIGNPOST', name: 'Signpost',
    panel: 'signpost', accent: 'wood',
    does: 'A bill is a proposal for a new law. It has to pass through both Houses of Parliament, stage by stage, and then be signed by the King.',
    links: [['commons', 'where most bills start'], ['lords', 'the second look'], ['palace', 'Royal Assent, the final step']],
    blurb: 'Lost? Follow the signs for a guided walk round the village.',
    shows: ['A guided walk round the map', 'How a bill becomes law, stop by stop'],
  },
  {
    id: 'opposition', sign: 'OPPOSITION', name: 'Opposition Office',
    panel: 'opposition', accent: 'blue',
    does: 'The parties that aren’t in government. The largest is the Official Opposition, whose Shadow Cabinet tracks each minister. Their job is to question the government and offer an alternative.',
    links: [['commons', 'they sit facing the government'], ['cabinet', 'every minister has a shadow'], ['downing', 'their leader questions the Prime Minister each week']],
    blurb: 'Across the river from the government, megaphone at the ready. The Opposition’s job is to question, challenge and offer an alternative.',
    shows: ['The Shadow Cabinet and who each member shadows', 'Recent opposition day motions', 'The other opposition parties'],
  },
  {
    id: 'your-office', sign: 'YOUR OFFICE', name: 'Your office',
    panel: 'yourOffice', accent: 'coral',
    does: 'Your own corner of the village. Follow the bills and MPs you care about. Soon you’ll be able to propose a bill of your own here and watch it go through Parliament.',
    links: [['signpost', 'how a bill becomes law'], ['commons', 'where your bill would start']],
    blurb: 'A little office of your own, for keeping an eye on things.',
    shows: ['Follow bills, MPs and committees', 'A little flag appears on the map when something you follow changes', 'The Division of the day, and your streak'],
  },
];

export const byId = Object.fromEntries(LOCATIONS.map((l) => [l.id, l]));
