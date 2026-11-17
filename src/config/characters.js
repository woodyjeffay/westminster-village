// The villagers. `lines` are
// placeholder things to say until the live facts arrive in a later phase.
// Every villager can be picked up and put down somewhere else.

export const CHARACTERS = [
  // `near` is a building (see src/pixel/world.js) or the pond. `off` is where
  // they stand, in steps: [towards the river, down the map]. `walk` is how
  // far they stroll and back, in pixels on screen.
  { id: 'doorkeeper', kind: 'doorkeeper', name: 'The Commons doorkeeper', near: 'commons', off: [4.4, -1.6], walk: [-6, 3], dur: 16,
    lines: ['Order, order! Well, not quite yet.', 'I’ll have the day’s business for you soon.'] },
  { id: 'servant-1', kind: 'servant', name: 'A civil servant with a red box', near: 'cabinet', off: [3.4, 1.2], walk: [8, 4], dur: 30, coat: '#5f6a7d', skin: 'b', hair: 'b',
    lines: ['Can’t stop. Submission due by five.', 'This box is heavier than it looks.'] },
  { id: 'servant-2', kind: 'servant', name: 'A civil servant with a red box', near: 'big-ben', off: [3.6, 1.6], walk: [10, 5], dur: 28, coat: '#9a6ea6', skin: 'a', hair: 'd',
    lines: ['The minister will see it presently.', 'I’d tell you, but it’s still in draft.'] },
  { id: 'servant-3', kind: 'servant', name: 'A civil servant with a red box', near: 'quangos', off: [5, -2.4], walk: [12, 6], dur: 38, coat: '#5aa7a0', skin: 'c', hair: 'b',
    lines: ['Off to see a quango. Wish me luck.'] },
  { id: 'guard', kind: 'guard', name: 'A King’s Guard', near: 'palace', off: [3.4, 2],
    lines: ['…', '(The guard is not allowed to talk. The guard’s eyebrows say: move along.)'] },
  { id: 'judge', kind: 'judge', name: 'A Supreme Court justice', near: 'supreme-court', off: [3.2, 1.4], walk: [5, 3], dur: 22,
    lines: ['We don’t make the law. We say what it means.', 'All rise. Oh, it’s only you.'] },
  { id: 'police', kind: 'police', name: 'A police officer', near: 'downing', off: [1.5, 1.5],
    lines: ['Move along, please. Nothing to see here. Well, a cat.', 'No, you can’t knock on the door.'] },
  { id: 'cat', kind: 'cat', name: 'The Downing Street cat', near: 'downing', off: [3.3, 0.5], walk: [6, -3], dur: 26,
    lines: ['Mrow. (No comment.)', 'I’ve outlasted several of them, you know.'] },
  { id: 'pigeon-1', kind: 'pigeon', name: 'A pigeon', near: 'lords', off: [4.2, 1], walk: [6, 3], dur: 9, lines: ['Coo. Fresh facts are on their way.'] },
  { id: 'pigeon-2', kind: 'pigeon', name: 'A pigeon', near: 'big-ben', off: [4.6, 0.4], walk: [-6, 3], dur: 11, lines: ['Coo? I only know about crumbs so far.'] },
  { id: 'pigeon-3', kind: 'pigeon', name: 'A pigeon', near: 'pressure', off: [3.6, 2.4], walk: [8, -4], dur: 8, lines: ['Coo. The campaigners drop the best crumbs.'] },
  { id: 'pigeon-4', kind: 'pigeon', name: 'A pigeon', near: 'signpost', off: [-1.6, 2.4], walk: [-4, 6], dur: 12, lines: ['Coo. Nice day for a division.'] },
  // the witness queue outside Committee Corridor
  { id: 'witness-1', kind: 'witness', name: 'A witness', near: 'committees', off: [-0.5, 1.5], coat: '#9a6ea6', skin: 'b', hair: 'c', folder: '#fffaf0',
    lines: ['I’ve brought my evidence. All of it.'] },
  { id: 'witness-2', kind: 'witness', name: 'A witness', near: 'committees', off: [1.5, 3.5], coat: '#e3b54d', skin: 'a', hair: 'e', folder: '#7ab8e0',
    lines: ['Do you think they’ll ask about the footnotes?'] },
  { id: 'witness-3', kind: 'witness', name: 'A witness', near: 'committees', off: [3.5, 5.5], coat: '#5aa7a0', skin: 'c', hair: 'a', folder: '#e8876a',
    lines: ['I was told ten o’clock. It is now eleven.'] },
  { id: 'duck-1', kind: 'duck', name: 'A duck', near: 'pond', off: [-1, -0.6], walk: [10, 5], dur: 20, lines: ['Quack. Strictly non-partisan.'] },
  { id: 'duck-2', kind: 'duck', name: 'A duck', near: 'pond', off: [1.2, 1], walk: [-8, -4], dur: 24, lines: ['Quack.'] },
];

// what they say when you put them down
export const DROP_LINES = {
  pigeon: ['Coo! (Rude.)', 'Coo. I was going that way anyway.'],
  duck: ['Quack!', 'Quack. Much obliged.'],
  cat: ['Mrow!', 'I meant to do that.'],
  default: ['Oh! Thanks for the lift.', 'Well, this is new.', 'I suppose this will do.'],
};
export const SPLASH_LINES = {
  pigeon: 'Coo! Too wet. Coo!',
  cat: 'MROW. Absolutely not.',
  default: 'Help! I can’t swim!',
};
