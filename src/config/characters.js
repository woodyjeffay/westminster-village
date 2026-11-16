// The villagers. `dx`/`dy` is how far each one strolls (and back); `lines` are
// placeholder things to say until the live facts arrive in a later phase.
// Every villager can be picked up and put down somewhere else.

export const CHARACTERS = [
  { id: 'doorkeeper', kind: 'doorkeeper', name: 'The Commons doorkeeper', x: 1010, y: 603, dx: -30, dy: 0, dur: 16,
    lines: ['Order, order! Well, not quite yet.', 'I’ll have the day’s business for you soon.'] },
  { id: 'servant-1', kind: 'servant', name: 'A civil servant with a red box', x: 1596, y: 502, dx: 120, dy: -12, dur: 30, coat: 'roof', skin: 'skin2', hair: 'iron',
    lines: ['Can’t stop. Submission due by five.', 'This box is heavier than it looks.'] },
  { id: 'servant-2', kind: 'servant', name: 'A civil servant with a red box', x: 1330, y: 574, dx: 56, dy: -34, dur: 28, coat: 'plum', skin: 'skin1', hair: 'brick',
    lines: ['The minister will see it presently.', 'I’d tell you, but it’s still in draft.'] },
  { id: 'servant-3', kind: 'servant', name: 'A civil servant with a red box', x: 1040, y: 1102, dx: 150, dy: -18, dur: 38, coat: 'teal', skin: 'skin3', hair: 'iron',
    lines: ['Off to see a quango. Wish me luck.'] },
  { id: 'cat', kind: 'cat', name: 'The Downing Street cat', x: 1414, y: 494, dx: 40, dy: 4, dur: 26,
    lines: ['Mrow. (No comment.)', 'I’ve outlasted several of them, you know.'] },
  { id: 'pigeon-1', kind: 'pigeon', name: 'A pigeon', x: 560, y: 606, dx: 26, dy: 3, dur: 9, lines: ['Coo. Fresh facts are on their way.'] },
  { id: 'pigeon-2', kind: 'pigeon', name: 'A pigeon', x: 870, y: 322, dx: -22, dy: 4, dur: 11, lines: ['Coo? I only know about crumbs so far.'] },
  { id: 'pigeon-3', kind: 'pigeon', name: 'A pigeon', x: 392, y: 1072, dx: 30, dy: 6, dur: 8, lines: ['Coo. The think tanks drop the best crumbs.'] },
  { id: 'pigeon-4', kind: 'pigeon', name: 'A pigeon', x: 1452, y: 880, dx: -8, dy: 60, dur: 12, lines: ['Coo. Nice day for a division.'] },
  // the witness queue outside Committee Corridor
  { id: 'witness-1', kind: 'witness', name: 'A witness', x: 1150, y: 602, coat: 'plum', skin: 'skin2', hair: 'iron', folder: 'paper',
    lines: ['I’ve brought my evidence. All of it.'] },
  { id: 'witness-2', kind: 'witness', name: 'A witness', x: 1126, y: 606, coat: 'mustard', skin: 'skin1', hair: 'grey', folder: 'blue', hat: 'bobble',
    lines: ['Do you think they’ll ask about the footnotes?'] },
  { id: 'witness-3', kind: 'witness', name: 'A witness', x: 1102, y: 602, coat: 'teal', skin: 'skin3', hair: 'woodDark', folder: 'coral',
    lines: ['I was told ten o’clock. It is now eleven.'] },
  { id: 'duck-1', kind: 'duck', name: 'A duck', x: 1700, y: 1150, dx: 60, dy: 6, dur: 20, lines: ['Quack. Strictly non-partisan.'] },
  { id: 'duck-2', kind: 'duck', name: 'A duck', x: 1790, y: 1176, dx: -44, dy: -8, dur: 24, lines: ['Quack.'] },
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
