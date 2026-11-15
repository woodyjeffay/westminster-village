// The villagers. `dx`/`dy` is how far each one strolls (and back); `lines` are
// placeholder things to say until the live facts arrive in a later phase.

export const CHARACTERS = [
  { id: 'doorkeeper', kind: 'doorkeeper', name: 'The Commons doorkeeper', x: 1176, y: 1084, dx: -34, dy: 0, dur: 16,
    lines: ['Order, order! Well, not quite yet.', 'I’ll have the day’s business for you soon.'] },
  { id: 'servant-1', kind: 'servant', name: 'A civil servant with a red box', x: 902, y: 610, dx: 8, dy: -150, dur: 34, coat: 'roof', skin: 'skin2', hair: 'iron',
    lines: ['Can’t stop. Submission due by five.', 'This box is heavier than it looks.'] },
  { id: 'servant-2', kind: 'servant', name: 'A civil servant with a red box', x: 958, y: 300, dx: -6, dy: 120, dur: 30, coat: 'plum', skin: 'skin1', hair: 'brick',
    lines: ['The minister will see it presently.', 'I’d tell you, but it’s still in draft.'] },
  { id: 'servant-3', kind: 'servant', name: 'A civil servant with a red box', x: 1180, y: 806, dx: 150, dy: 10, dur: 38, coat: 'teal', skin: 'skin3', hair: 'iron',
    lines: ['Off to the Treasury. Wish me luck.'] },
  { id: 'cat', kind: 'cat', name: 'The Downing Street cat', x: 556, y: 462, dx: 60, dy: 6, dur: 26,
    lines: ['Mrow. (No comment.)', 'I’ve outlasted several of them, you know.'] },
  { id: 'pigeon-1', kind: 'pigeon', name: 'A pigeon', x: 870, y: 806, dx: 26, dy: 4, dur: 9, lines: ['Coo. Fresh facts are on their way.'] },
  { id: 'pigeon-2', kind: 'pigeon', name: 'A pigeon', x: 986, y: 772, dx: -22, dy: 6, dur: 11, lines: ['Coo? I only know about crumbs so far.'] },
  { id: 'pigeon-3', kind: 'pigeon', name: 'A pigeon', x: 610, y: 1112, dx: 30, dy: -3, dur: 8, lines: ['Coo. Nice day for a division.'] },
  { id: 'pigeon-4', kind: 'pigeon', name: 'A pigeon', x: 1500, y: 800, dx: -24, dy: 5, dur: 10, lines: ['Coo.'] },
  { id: 'pigeon-5', kind: 'pigeon', name: 'A pigeon', x: 392, y: 852, dx: 20, dy: -4, dur: 12, lines: ['Coo. The think tanks drop the best crumbs.'] },
  // the witness queue outside Committee Corridor
  { id: 'witness-1', kind: 'witness', name: 'A witness', x: 1560, y: 1086, coat: 'plum', skin: 'skin2', hair: 'iron', folder: 'paper',
    lines: ['I’ve brought my evidence. All of it.'] },
  { id: 'witness-2', kind: 'witness', name: 'A witness', x: 1532, y: 1090, coat: 'mustard', skin: 'skin1', hair: 'grey', folder: 'blue', hat: 'bobble',
    lines: ['Do you think they’ll ask about the footnotes?'] },
  { id: 'witness-3', kind: 'witness', name: 'A witness', x: 1504, y: 1086, coat: 'teal', skin: 'skin3', hair: 'woodDark', folder: 'coral',
    lines: ['I was told ten o’clock. It is now eleven.'] },
  { id: 'duck-1', kind: 'duck', name: 'A duck', x: 1630, y: 420, dx: 50, dy: 6, dur: 20, lines: ['Quack. Strictly non-partisan.'] },
  { id: 'duck-2', kind: 'duck', name: 'A duck', x: 1700, y: 446, dx: -40, dy: -8, dur: 24, lines: ['Quack.'] },
];
