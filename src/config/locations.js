// Every clickable place on the map lives here: its name, the short name on
// its sign, what it's for, and which room opens when you click it. `does`
// explains its job in plain words and `links` says how it works with the
// other places; both are shown inside the room.
//
// Where each one stands on the island is in src/pixel/world.js (PLACES), and
// what it looks like is in src/pixel/buildings.js (BUILDINGS), both by id.
// To add a location: add an entry here, a place there, and a drawing.
//
// The words (name, sign, does, links, blurb, shows) are in
// src/copy/en-GB.json, under locations.<id>.

import { t, tList } from '../copy/index.js';

export const LOCATIONS = [
  // ── left bank: the station, Whitehall, the Palace ─────────────────────
  {
    id: 'station', sign: t('locations.station.sign'), name: t('locations.station.name'),
    panel: 'station', accent: 'brick',
    does: t('locations.station.does'),
    links: [['commons', t('locations.station.links.commons')], ['supreme-court', t('locations.station.links.supreme-court')]],
    blurb: t('locations.station.blurb'),
    shows: tList('locations.station.shows'),
  },
  {
    id: 'lords', sign: t('locations.lords.sign'), name: t('locations.lords.name'),
    panel: 'lords', accent: 'lords',
    does: t('locations.lords.does'),
    links: [['commons', t('locations.lords.links.commons')], ['committees', t('locations.lords.links.committees')], ['palace', t('locations.lords.links.palace')]],
    blurb: t('locations.lords.blurb'),
    shows: tList('locations.lords.shows'),
  },
  {
    id: 'commons', sign: t('locations.commons.sign'), name: t('locations.commons.name'),
    panel: 'commons', accent: 'commons',
    does: t('locations.commons.does'),
    links: [['lords', t('locations.commons.links.lords')], ['downing', t('locations.commons.links.downing')], ['opposition', t('locations.commons.links.opposition')], ['committees', t('locations.commons.links.committees')]],
    blurb: t('locations.commons.blurb'),
    shows: tList('locations.commons.shows'),
  },
  {
    id: 'committees', sign: t('locations.committees.sign'), name: t('locations.committees.name'),
    panel: 'committees', accent: 'teal',
    does: t('locations.committees.does'),
    links: [['commons', t('locations.committees.links.commons')], ['cabinet', t('locations.committees.links.cabinet')], ['pressure', t('locations.committees.links.pressure')]],
    blurb: t('locations.committees.blurb'),
    shows: tList('locations.committees.shows'),
  },
  {
    id: 'treasury', sign: t('locations.treasury.sign'), name: t('locations.treasury.name'),
    panel: 'treasury', accent: 'gold',
    does: t('locations.treasury.does'),
    links: [['cabinet', t('locations.treasury.links.cabinet')], ['commons', t('locations.treasury.links.commons')], ['quangos', t('locations.treasury.links.quangos')]],
    blurb: t('locations.treasury.blurb'),
    shows: tList('locations.treasury.shows'),
  },
  {
    id: 'palace', sign: t('locations.palace.sign'), name: t('locations.palace.name'),
    panel: 'palace', accent: 'lords',
    does: t('locations.palace.does'),
    links: [['commons', t('locations.palace.links.commons')], ['lords', t('locations.palace.links.lords')], ['downing', t('locations.palace.links.downing')]],
    blurb: t('locations.palace.blurb'),
    shows: tList('locations.palace.shows'),
  },
  {
    id: 'supreme-court', sign: t('locations.supreme-court.sign'), name: t('locations.supreme-court.name'),
    panel: 'supremeCourt', accent: 'teal',
    does: t('locations.supreme-court.does'),
    links: [['commons', t('locations.supreme-court.links.commons')], ['downing', t('locations.supreme-court.links.downing')], ['station', t('locations.supreme-court.links.station')]],
    blurb: t('locations.supreme-court.blurb'),
    shows: tList('locations.supreme-court.shows'),
  },
  {
    id: 'big-ben', sign: t('locations.big-ben.sign'), name: t('locations.big-ben.name'),
    panel: 'bigBen', accent: 'gold',
    does: t('locations.big-ben.does'),
    links: [['commons', t('locations.big-ben.links.commons')], ['palace', t('locations.big-ben.links.palace')]],
    blurb: t('locations.big-ben.blurb'),
    shows: tList('locations.big-ben.shows'),
  },
  {
    id: 'downing', sign: t('locations.downing.sign'), name: t('locations.downing.name'),
    panel: 'downing', accent: 'no10',
    does: t('locations.downing.does'),
    links: [['cabinet', t('locations.downing.links.cabinet')], ['treasury', t('locations.downing.links.treasury')], ['commons', t('locations.downing.links.commons')], ['palace', t('locations.downing.links.palace')]],
    blurb: t('locations.downing.blurb'),
    shows: tList('locations.downing.shows'),
  },
  {
    id: 'cabinet', sign: t('locations.cabinet.sign'), name: t('locations.cabinet.name'),
    panel: 'cabinet', accent: 'redbox',
    does: t('locations.cabinet.does'),
    links: [['downing', t('locations.cabinet.links.downing')], ['treasury', t('locations.cabinet.links.treasury')], ['commons', t('locations.cabinet.links.commons')], ['quangos', t('locations.cabinet.links.quangos')]],
    blurb: t('locations.cabinet.blurb'),
    shows: tList('locations.cabinet.shows'),
  },

  // ── right bank ────────────────────────────────────────────────────────
  {
    id: 'pressure', sign: t('locations.pressure.sign'), name: t('locations.pressure.name'),
    panel: 'pressure', accent: 'coral',
    does: t('locations.pressure.does'),
    links: [['committees', t('locations.pressure.links.committees')], ['commons', t('locations.pressure.links.commons')], ['cabinet', t('locations.pressure.links.cabinet')]],
    blurb: t('locations.pressure.blurb'),
    shows: tList('locations.pressure.shows'),
  },
  {
    id: 'library', sign: t('locations.library.sign'), name: t('locations.library.name'),
    panel: 'library', accent: 'plum',
    does: t('locations.library.does'),
    links: [['commons', t('locations.library.links.commons')], ['lords', t('locations.library.links.lords')]],
    blurb: t('locations.library.blurb'),
    shows: tList('locations.library.shows'),
  },
  {
    id: 'quangos', sign: t('locations.quangos.sign'), name: t('locations.quangos.name'),
    panel: 'quangos', accent: 'mustard',
    does: t('locations.quangos.does'),
    links: [['cabinet', t('locations.quangos.links.cabinet')], ['treasury', t('locations.quangos.links.treasury')], ['committees', t('locations.quangos.links.committees')]],
    blurb: t('locations.quangos.blurb'),
    shows: tList('locations.quangos.shows'),
  },
  {
    id: 'planning', sign: t('locations.planning.sign'), name: t('locations.planning.name'),
    panel: 'planning', accent: 'mustard',
    does: t('locations.planning.does'),
    links: [['cabinet', t('locations.planning.links.cabinet')], ['pressure', t('locations.planning.links.pressure')]],
    blurb: t('locations.planning.blurb'),
    shows: tList('locations.planning.shows'),
  },
  {
    id: 'signpost', sign: t('locations.signpost.sign'), name: t('locations.signpost.name'),
    panel: 'signpost', accent: 'wood',
    does: t('locations.signpost.does'),
    links: [['commons', t('locations.signpost.links.commons')], ['lords', t('locations.signpost.links.lords')], ['palace', t('locations.signpost.links.palace')]],
    blurb: t('locations.signpost.blurb'),
    shows: tList('locations.signpost.shows'),
  },
  {
    id: 'opposition', sign: t('locations.opposition.sign'), name: t('locations.opposition.name'),
    panel: 'opposition', accent: 'blue',
    does: t('locations.opposition.does'),
    links: [['commons', t('locations.opposition.links.commons')], ['cabinet', t('locations.opposition.links.cabinet')], ['downing', t('locations.opposition.links.downing')]],
    blurb: t('locations.opposition.blurb'),
    shows: tList('locations.opposition.shows'),
  },
  {
    id: 'your-office', sign: t('locations.your-office.sign'), name: t('locations.your-office.name'),
    panel: 'yourOffice', accent: 'coral',
    does: t('locations.your-office.does'),
    links: [['signpost', t('locations.your-office.links.signpost')], ['commons', t('locations.your-office.links.commons')]],
    blurb: t('locations.your-office.blurb'),
    shows: tList('locations.your-office.shows'),
  },
];

export const byId = Object.fromEntries(LOCATIONS.map((l) => [l.id, l]));
