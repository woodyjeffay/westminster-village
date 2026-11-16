// The data layer. Rooms ask for what they need here and never call an API
// directly. For now every answer comes from sample data in ./mock.js; when the
// live APIs arrive, each function swaps its source and keeps its shape.

import * as M from './mock.js';

export const SAMPLE = true;

const sittingNow = (items) => {
  const now = new Date(), mins = now.getHours() * 60 + now.getMinutes(), weekday = now.getDay() > 0 && now.getDay() < 6;
  return items.map((it) => ({ ...it, now: weekday && mins >= it.at[0] * 60 + it.at[1] && mins < it.until[0] * 60 + it.until[1] }));
};

/** hansard search: how often a word was said each year, and a few quotes */
export function searchHansard(word) {
  const w = word.trim().toLowerCase();
  if (!w) return null;
  let h = 0;
  for (const c of w) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const years = [];
  for (let y = 2016; y <= 2026; y++) {
    h = (h * 1103515245 + 12345) >>> 0;
    const base = 20 + (w.length * 37) % 180;
    years.push({ year: y, count: Math.round(base * (0.4 + (h % 1000) / 650)) });
  }
  const quotes = M.HANSARD.filter((q) => q.text.toLowerCase().includes(w));
  return { word: w, years, quotes };
}

const loaders = {
  commons: () => ({ parties: M.PARTIES, today: sittingNow(M.COMMONS_TODAY), divisions: M.DIVISIONS, mps: M.MPS, partyOf: M.partyOf }),
  lords: () => ({ today: sittingNow(M.LORDS_TODAY), divisions: M.LORDS_DIVISIONS, pingPong: M.PING_PONG }),
  committees: () => ({ committees: M.COMMITTEES, sessions: M.SESSIONS }),
  'big-ben': () => ({ events: M.EVENTS.filter((e) => e.when > new Date()).sort((a, b) => a.when - b.when), latestElection: M.LATEST_ELECTION }),
  downing: () => ({ statements: M.STATEMENTS, reshuffle: M.RESHUFFLE }),
  cabinet: () => ({ cabinet: M.CABINET }),
  opposition: () => ({ cabinet: M.CABINET, days: M.OPPOSITION_DAYS, others: M.OTHER_PARTIES, partyOf: M.partyOf }),
  thames: () => ({ arrivals: M.ARRIVALS }),
  thinktanks: () => ({ tanks: M.THINK_TANKS }),
  library: () => ({ onThisDay: M.HANSARD[new Date().getDate() % M.HANSARD.length], search: searchHansard }),
  quangos: () => ({ quangos: M.QUANGOS, ofTheDay: M.QUANGOS[new Date().getDate() % M.QUANGOS.length] }),
  planning: () => ({ projects: M.PROJECTS.map((p) => ({ ...p, waiting: Math.round((Date.now() - p.submitted) / M.DAY) })).sort((a, b) => b.waiting - a.waiting) }),
  signpost: () => ({ tour: M.TOUR, stages: M.STAGES }),
  'your-office': () => ({ bills: M.BILLS, mps: M.MPS, committees: M.COMMITTEES, partyOf: M.partyOf, dotd: { ...M.DIVISION_OF_THE_DAY, division: M.DIVISIONS.find((d) => d.id === M.DIVISION_OF_THE_DAY.id) } }),
};

/** everything a room needs, by location id */
export async function roomData(id) {
  const load = loaders[id];
  return load ? load() : {};
}
