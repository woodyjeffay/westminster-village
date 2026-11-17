// Big independent reviews to watch for. No API says when a review is due, so
// the list is kept by hand; Big Ben then looks each one up on GOV.UK: once
// it's been published it shows the date and links to it, and until then when
// it's expected. (Big Ben also lists any review published in the last few
// days, straight from GOV.UK, watched or not.)
//
// To watch another: add an entry here, and its words (name, who, about, due)
// in src/copy/en-GB.json under rooms.big-ben.reviews.watch.<id>.
//   q:     words to search GOV.UK's independent reports for
//   match: what its title or summary must say, to be sure it's the right one
//   since: when it was commissioned (anything older is a different report)

export const REVIEWS = [
  { id: 'milburn', q: 'Milburn young people work', match: /young people and work|welfare state to a working state/i, since: '2025-09-01' },
  { id: 'casey', q: 'Casey independent commission adult social care', match: /commission (in)?to adult social care|adult social care commission/i, since: '2026-01-01' },
];
