// The data layer. Rooms ask for what they need here and never call an API
// directly. Most rooms are live (./live.js); the two with no open API yet use
// sample data (./mock.js) and say so.

import { LIVE } from './live.js';
import * as M from './mock.js';
import { TOUR, STAGES, DEVOLVED, RESERVED } from '../config/guide.js';

const SAMPLE = {
  pressure: () => ({ tanks: M.THINK_TANKS }),
  planning: () => ({ projects: M.PROJECTS.map((p) => ({ ...p, waiting: Math.round((Date.now() - p.submitted) / M.DAY) })).sort((a, b) => b.waiting - a.waiting) }),
};
const STATIC = {
  signpost: () => ({ tour: TOUR, stages: STAGES }),
  station: () => ({ devolved: DEVOLVED, reserved: RESERVED }),
};

/**
 * Everything a room needs, by location id. Resolves to { data, source }, where
 * source is 'live', 'sample' or 'static'. Rejects if a live API can't be reached.
 */
export async function roomData(id) {
  if (LIVE[id]) return { data: await LIVE[id](), source: 'live', at: new Date() };
  if (SAMPLE[id]) return { data: SAMPLE[id](), source: 'sample' };
  if (STATIC[id]) return { data: STATIC[id](), source: 'static' };
  return { data: {}, source: 'static' };
}

export { mpForPostcode } from './live.js';
