// Sample data for the one room that has no open API to read from yet: the
// Planning Office. Everything here is made up, and the room carries a
// "Sample data" stamp. Everything else is live (./live.js) or kept by hand
// (src/config). The made-up names are in src/copy/en-GB.json
// (rooms.planning.sampleProjects), in the same order as the list here.

import { tList } from '../copy/index.js';

const DAY = 864e5;
const daysFrom = (n) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
const PLANS = tList('rooms.planning.sampleProjects');

export const PROJECTS = [
  { type: 'wind', submitted: daysFrom(-412) },
  { type: 'reservoir', submitted: daysFrom(-655) },
  { type: 'rail', submitted: daysFrom(-890) },
  { type: 'pylon', submitted: daysFrom(-301) },
  { type: 'tidal', submitted: daysFrom(-1204) },
  { type: 'solar', submitted: daysFrom(-148) },
].map((p, i) => ({ name: PLANS[i]?.name, type: p.type, region: PLANS[i]?.region, submitted: p.submitted, stage: PLANS[i]?.stage }));

export { DAY };
