// Every clickable place on the map lives here.
//
// The village is laid out along the river. North bank, left to right: the
// Palace (Lords, Commons, Committee Corridor, Big Ben), then past the bridge
// to Downing Street and The Cabinet. South bank: Think-tank Square, the
// Library, Quango Quarter and the Planning Office, then the Opposition and
// your own office, facing the government across the water.
//
// To add a location: add an entry below. `art` names a drawing function in
// src/map/buildings/index.js, `x`/`y` is where the bottom-centre of the
// building stands on the 2000×1400 map, `scale` resizes it, `label` positions
// its paper tag, and `panel` picks what opens on click.

export const MAP = { w: 2000, h: 1400 };

import { southWalkAt } from '../map/geometry.js';

const PALACE = 0.82; // the Palace is drawn big, then shrunk to fit its stretch of bank
// south-bank buildings stand just behind the walk, which bends with the river
const row = (x, back = 26) => Math.round(southWalkAt(x).y - back);

export const LOCATIONS = [
  // ── north bank ────────────────────────────────────────────────────────
  {
    id: 'lords', name: 'House of Lords', art: 'lords', x: 639, y: 585, lean: 0.5, scale: PALACE,
    label: { x: 639, y: 614, rot: 2, size: 'l' }, panel: 'lords', accent: 'lords',
    blurb: 'The red benches. The revising chamber, at the other end of the Palace.',
    shows: ['Today’s business in the Lords', 'Recent Lords divisions', 'Bills in ping-pong, travelling the corridor between the two Houses'],
  },
  {
    id: 'commons', name: 'House of Commons', art: 'commons', x: 955, y: 585, lean: -0.5, scale: PALACE,
    label: { x: 955, y: 614, rot: -2, size: 'l' }, panel: 'commons', accent: 'commons',
    blurb: 'The green benches. Step inside to see what MPs are doing today.',
    shows: ['Today’s business and the item being debated right now', 'Recent divisions, with Ayes and Noes filing into their lobbies', 'How any MP voted', 'The seats, party by party'],
  },
  {
    id: 'committees', name: 'Committee Corridor', art: 'committees', x: 1136, y: 585, lean: 0, scale: PALACE,
    label: { x: 1128, y: 452, rot: -3, size: 's' }, panel: 'committees', accent: 'teal',
    blurb: 'Where select committees ask the awkward questions.',
    shows: ['Select committees and their current inquiries', 'This week’s evidence sessions', 'Witnesses queueing outside'],
  },
  {
    id: 'big-ben', name: 'Big Ben', art: 'bigBen', x: 1226, y: 585, lean: 0.8, scale: PALACE,
    label: { x: 1316, y: 300, rot: 3, size: 'l' }, panel: 'bigBen', accent: 'gold',
    blurb: 'The village clock. Its face counts down to the next big moment in the parliamentary year.',
    shows: ['A countdown to the next major event', 'A departures board of what’s coming: the Budget, the King’s Speech, recesses, by-elections', 'The latest possible date for the next general election'],
  },
  {
    id: 'downing', name: 'Downing Street', art: 'downing', x: 1500, y: 468, lean: -0.8,
    label: { x: 1476, y: 496, rot: -3, size: 'm' }, panel: 'downing', accent: 'no10',
    blurb: 'A black door, a lectern and a cat.',
    shows: ['The Prime Minister’s latest statements', 'The reshuffle log: who’s in, who’s out'],
  },
  {
    id: 'cabinet', name: 'The Cabinet', art: 'cabinet', x: 1736, y: 456, lean: 0.8,
    label: { x: 1736, y: 482, rot: 2, size: 'm' }, panel: 'cabinet', accent: 'redbox',
    blurb: 'Every department under one roof. Each minister at the table brings a red box and a department with them.',
    shows: ['Who’s in the Cabinet, and which department each one runs', 'Each department’s latest announcements', 'Open consultations and their deadlines', 'The ministerial teams'],
  },
  {
    id: 'thames', name: 'The Thames', art: 'pier', x: 797, y: 668, lean: 0,
    label: { x: 797, y: 752, rot: -2, size: 'm' }, panel: 'thames', accent: 'thames',
    blurb: 'Everything new floats past here on its way downriver.',
    shows: ['Boats carrying new bills, statutory instruments and petitions', 'Bigger boats for petitions passing 10,000 or 100,000 signatures'],
  },

  // ── south bank ────────────────────────────────────────────────────────
  {
    id: 'thinktanks', name: 'Think-tank Square', art: 'thinktanks', x: 222, y: row(222), lean: 0, slope: southWalkAt(222).slope,
    label: { x: 222, y: row(222) + 28, rot: 3, size: 'm' }, panel: 'thinktanks', accent: 'coral',
    blurb: 'Ideas for sale. A cross-party row of stalls with the latest pamphlets.',
    shows: ['The latest publications from a balanced, cross-party set of think tanks', 'An easy-to-edit list of who has a stall'],
  },
  {
    id: 'library', name: 'The Library', art: 'library', x: 560, y: row(560), lean: -1.2,
    label: { x: 560, y: row(560) + 28, rot: -3, size: 'm' }, panel: 'library', accent: 'plum',
    blurb: 'Every word said in Parliament ends up on these shelves.',
    shows: ['Search Hansard for any word', 'Book spines that resize into a chart of how often it has been said', 'On this day in Hansard'],
  },
  {
    id: 'quangos', name: 'Quango Quarter', art: 'quangos', x: 900, y: row(900), lean: 0,
    label: { x: 900, y: row(900) + 28, rot: -2, size: 'm' }, panel: 'quangos', accent: 'mustard',
    blurb: 'Oddly sized huts for the arm’s-length bodies: at arm’s length, but never far away.',
    shows: ['A hut for each body: OBR, NAO, Ofgem, Ofwat, the Electoral Commission and more', 'Each one’s latest report, parent department and head', 'A quango of the day'],
  },
  {
    id: 'planning', name: 'Planning Office', art: 'planning', x: 1222, y: row(1222), lean: -1,
    label: { x: 1206, y: row(1222) + 28, rot: -2, size: 'm' }, panel: 'planning', accent: 'mustard',
    blurb: 'Big things waiting for a yes: railways, reservoirs, wind farms and pylons.',
    shows: ['Nationally significant infrastructure projects waiting for consent', 'How long each one has been waiting'],
  },
  {
    id: 'signpost', name: 'Signpost', art: 'signpost', x: 1490, y: row(1490, -58), lean: -2,
    label: { x: 1490, y: row(1490, -80), rot: -3, size: 's' }, panel: 'signpost', accent: 'wood',
    blurb: 'Lost? Follow the signs for a guided walk round the village.',
    shows: ['A guided walk round the map', 'How a bill becomes law, stop by stop'],
  },
  {
    id: 'opposition', name: 'Opposition Office', art: 'opposition', x: 1640, y: row(1640), lean: 1,
    label: { x: 1640, y: row(1640) + 28, rot: 2, size: 'm' }, panel: 'opposition', accent: 'blue',
    blurb: 'The government in the mirror, looking back at it across the river, with stalls for the other parties next door.',
    shows: ['The Shadow Cabinet, as mirror images of the ministers they shadow', 'Recent opposition day motions', 'Stalls for the other parties'],
  },
  {
    id: 'your-office', name: 'Your office', art: 'yourOffice', x: 1938, y: row(1938), lean: 1.5,
    label: { x: 1938, y: row(1938) + 28, rot: 3, size: 'm' }, panel: 'yourOffice', accent: 'coral',
    blurb: 'A little office of your own, for keeping an eye on things.',
    shows: ['Follow bills, MPs and committees', 'A little flag appears on the map when something you follow changes', 'The Division of the day, and your streak'],
  },
];

export const byId = Object.fromEntries(LOCATIONS.map((l) => [l.id, l]));
