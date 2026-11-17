// The villagers. `lines` are
// placeholder things to say until the live facts arrive in a later phase.
// Every villager can be picked up and put down somewhere else.
// What they're called and what they say are in src/copy/en-GB.json, under
// characters.<id>.

import { t, tList, tGroup } from '../copy/index.js';

export const CHARACTERS = [
  // `near` is a building (see src/pixel/world.js) or the pond. `off` is where
  // they stand, in steps: [towards the river, down the map]. `walk` is how
  // far they stroll and back, in pixels on screen.
  { id: 'doorkeeper', kind: 'doorkeeper', name: t('characters.doorkeeper.name'), near: 'commons', off: [4.4, -1.6], walk: [-6, 3], dur: 16,
    lines: tList('characters.doorkeeper.lines') },
  { id: 'servant-1', kind: 'servant', name: t('characters.servant-1.name'), near: 'cabinet', off: [3.4, 1.2], walk: [8, 4], dur: 30, coat: '#5f6a7d', skin: 'b', hair: 'b',
    lines: tList('characters.servant-1.lines') },
  { id: 'servant-2', kind: 'servant', name: t('characters.servant-2.name'), near: 'big-ben', off: [3.6, 1.6], walk: [10, 5], dur: 28, coat: '#9a6ea6', skin: 'a', hair: 'd',
    lines: tList('characters.servant-2.lines') },
  { id: 'servant-3', kind: 'servant', name: t('characters.servant-3.name'), near: 'quangos', off: [5, -2.4], walk: [12, 6], dur: 38, coat: '#5aa7a0', skin: 'c', hair: 'b',
    lines: tList('characters.servant-3.lines') },
  { id: 'guard', kind: 'guard', name: t('characters.guard.name'), near: 'palace', off: [3.4, 2],
    lines: tList('characters.guard.lines') },
  { id: 'judge', kind: 'judge', name: t('characters.judge.name'), near: 'supreme-court', off: [3.2, 1.4], walk: [5, 3], dur: 22,
    lines: tList('characters.judge.lines') },
  { id: 'protester', kind: 'protester', name: t('characters.protester.name'), near: 'opposition', off: [3.6, 1.8], walk: [6, 3], dur: 18, coat: '#4f6fb0', skin: 'c', hair: 'a',
    lines: tList('characters.protester.lines') },
  { id: 'police', kind: 'police', name: t('characters.police.name'), near: 'downing', off: [1.5, 1.5],
    lines: tList('characters.police.lines') },
  { id: 'cat', kind: 'cat', name: t('characters.cat.name'), near: 'downing', off: [3.3, 0.5], walk: [6, -3], dur: 26,
    lines: tList('characters.cat.lines') },
  { id: 'pigeon-1', kind: 'pigeon', name: t('characters.pigeon-1.name'), near: 'lords', off: [4.2, 1], walk: [6, 3], dur: 9, lines: tList('characters.pigeon-1.lines') },
  { id: 'pigeon-2', kind: 'pigeon', name: t('characters.pigeon-2.name'), near: 'big-ben', off: [4.6, 0.4], walk: [-6, 3], dur: 11, lines: tList('characters.pigeon-2.lines') },
  { id: 'pigeon-3', kind: 'pigeon', name: t('characters.pigeon-3.name'), near: 'pressure', off: [3.6, 2.4], walk: [8, -4], dur: 8, lines: tList('characters.pigeon-3.lines') },
  { id: 'pigeon-4', kind: 'pigeon', name: t('characters.pigeon-4.name'), near: 'signpost', off: [-1.6, 2.4], walk: [-4, 6], dur: 12, lines: tList('characters.pigeon-4.lines') },
  // the witness queue outside Committee Corridor
  { id: 'witness-1', kind: 'witness', name: t('characters.witness-1.name'), near: 'committees', off: [-0.5, 1.5], coat: '#9a6ea6', skin: 'b', hair: 'c', folder: '#fffaf0',
    lines: tList('characters.witness-1.lines') },
  { id: 'witness-2', kind: 'witness', name: t('characters.witness-2.name'), near: 'committees', off: [1.5, 3.5], coat: '#e3b54d', skin: 'a', hair: 'e', folder: '#7ab8e0',
    lines: tList('characters.witness-2.lines') },
  { id: 'witness-3', kind: 'witness', name: t('characters.witness-3.name'), near: 'committees', off: [3.5, 5.5], coat: '#5aa7a0', skin: 'c', hair: 'a', folder: '#e8876a',
    lines: tList('characters.witness-3.lines') },
  { id: 'duck-1', kind: 'duck', name: t('characters.duck-1.name'), near: 'pond', off: [-1, -0.6], walk: [10, 5], dur: 20, lines: tList('characters.duck-1.lines') },
  { id: 'duck-2', kind: 'duck', name: t('characters.duck-2.name'), near: 'pond', off: [1.2, 1], walk: [-8, -4], dur: 24, lines: tList('characters.duck-2.lines') },
];

// what they say when you put them down
export const DROP_LINES = tGroup('characters.dropLines');
export const SPLASH_LINES = tGroup('characters.splashLines');
