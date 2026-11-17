// The data layer. Rooms ask for what they need here and never call an API
// directly. Most rooms are live (./live.js); the two with no open API yet use
// sample data (./mock.js) and say so.

import { LIVE } from './live.js';
import * as M from './mock.js';
import { TOUR, DEVOLVED, RESERVED } from '../config/guide.js';
import { GROUPS, KIND_COLOUR } from '../config/pressure.js';
import { t } from '../copy/index.js';

const SAMPLE = {
  planning: () => ({ projects: M.PROJECTS.map((p) => ({ ...p, waiting: Math.round((Date.now() - p.submitted) / M.DAY) })).sort((a, b) => b.waiting - a.waiting) }),
};
// the pressure group of the day: one of those with something out in the last six weeks (a different one each day)
function pressureGroups() {
  const recent = (g) => g.when && Date.now() - new Date(`${g.when}-15T12:00`) < 42 * M.DAY;
  const groups = GROUPS.map((g) => ({
    ...g, colour: KIND_COLOUR[g.kind], kindName: t(`rooms.pressure.kinds.${g.kind}`),
    name: t(`rooms.pressure.groups.${g.id}.name`), wants: t(`rooms.pressure.groups.${g.id}.wants`), latest: t(`rooms.pressure.groups.${g.id}.latest`),
    month: g.when ? new Date(`${g.when}-15T12:00`) : null,
  }));
  const pool = groups.filter(recent).length ? groups.filter(recent) : groups;
  const dayNumber = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / M.DAY);
  const today = pool[dayNumber % pool.length];
  return { today, others: groups.filter((g) => g !== today) };
}

const STATIC = {
  pressure: pressureGroups,
  signpost: () => ({ tour: TOUR }),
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
