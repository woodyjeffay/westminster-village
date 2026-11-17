// Big independent reviews to watch for. No API says when a review is due, so
// the list is kept by hand; Big Ben then looks each one up on GOV.UK. Until
// it's out it's among what's coming up, when it's expected; once it's out it
// moves to "just out", with the date and a link. (Any other review GOV.UK has
// published in the last week is listed there too, watched or not.)
//
// To watch another: add an entry here, and its words (name, who, about, due)
// in src/copy/en-GB.json under rooms.big-ben.reviews.watch.<id>.
//   q:      words to search GOV.UK's independent reports for
//   match:  what its title or summary must say, to be sure it's the right one
//   skip:   what it mustn't say (an interim report, the terms of reference)
//   since:  when it was commissioned (anything older is a different report)
//   expect: roughly when it's due, to put it in order among what's coming up

export const REVIEWS = [
  { id: 'milburn', q: 'Milburn young people work', match: /young people and work|welfare state to a working state/i, since: '2025-09-01', expect: '2026-11-17' },
  { id: 'timms', q: 'Timms review personal independence payment', match: /timms review/i, skip: /interim|terms of reference/i, since: '2025-11-01', expect: '2026-11-30' },
  { id: 'casey', q: 'Casey independent commission adult social care', match: /commission (in)?to adult social care|adult social care commission/i, skip: /terms of reference/i, since: '2026-01-01', expect: '2026-12-31' },
];
