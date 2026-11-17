// Sample data for the two rooms that have no open API to read from yet:
// Think-tank Square and the Planning Office. Everything here is made up, and
// those rooms carry a "Sample data" stamp. Everything else is live (./live.js).
// The made-up names are in src/copy/en-GB.json (rooms.pressure.sampleStalls
// and rooms.planning.sampleProjects), in the same order as the lists here.

import { tList } from '../copy/index.js';

const DAY = 864e5;
const daysFrom = (n) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
const STALLS = tList('rooms.pressure.sampleStalls');
const PLANS = tList('rooms.planning.sampleProjects');

export const THINK_TANKS = [
  { colour: 'blue', when: daysFrom(-1) },
  { colour: 'coral', when: daysFrom(-3) },
  { colour: 'mustard', when: daysFrom(-4) },
  { colour: 'teal', when: daysFrom(-8) },
  { colour: 'plum', when: daysFrom(-11) },
].map((s, i) => ({ name: STALLS[i]?.name, colour: s.colour, latest: STALLS[i]?.latest, when: s.when }));

export const PROJECTS = [
  { type: 'wind', submitted: daysFrom(-412) },
  { type: 'reservoir', submitted: daysFrom(-655) },
  { type: 'rail', submitted: daysFrom(-890) },
  { type: 'pylon', submitted: daysFrom(-301) },
  { type: 'tidal', submitted: daysFrom(-1204) },
  { type: 'solar', submitted: daysFrom(-148) },
].map((p, i) => ({ name: PLANS[i]?.name, type: p.type, region: PLANS[i]?.region, submitted: p.submitted, stage: PLANS[i]?.stage }));

export { DAY };
