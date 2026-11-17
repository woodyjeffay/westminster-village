// The guided walk from the signpost, and how a bill becomes law. Plain
// explanations, not data, so they live here rather than in src/data.
// The words are in src/copy/en-GB.json, under rooms.signpost and rooms.station.

import { t, tList, tGroup } from '../copy/index.js';

export const STAGES = tList('rooms.signpost.stages').map((s) => [s.name, s.text]);

export const TOUR = Object.entries(tGroup('rooms.signpost.tour'));

// Where the trains from the station go: the three devolved parliaments.
const devolved = (key, colour) => ({
  name: t(`rooms.station.devolved.${key}.name`), where: t(`rooms.station.devolved.${key}.where`),
  members: t(`rooms.station.devolved.${key}.members`), colour, runs: t(`rooms.station.devolved.${key}.runs`),
});
export const DEVOLVED = [
  devolved('scotland', '#4f7fc4'),
  devolved('wales', '#d0564f'),
  devolved('northernIreland', '#4f9d6a'),
];
export const RESERVED = t('rooms.station.reserved');
