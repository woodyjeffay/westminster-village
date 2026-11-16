// Dates no API publishes, kept by hand. Big Ben adds these to the recesses
// and Prime Minister's Questions it finds for itself.
//
// Add a big moment once it's been announced (the Budget, the King's Speech,
// a by-election), and delete it once it's passed (old ones are hidden anyway).
//   { what: 'Autumn Budget', board: 'BUDGET', when: '2026-11-26T12:30', big: true }
// `board` is what the split-flap board shows (12 letters at most) and `big`
// lets it be the countdown.

export const KEY_DATES = [];

// When the current Parliament first met. Under the Dissolution and Calling of
// Parliament Act 2022 it dissolves automatically five years later, and
// polling day is 25 working days after that.
export const PARLIAMENT_FIRST_MET = '2024-07-09';
