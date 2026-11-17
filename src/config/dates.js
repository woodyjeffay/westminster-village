// Big moments no API publishes, kept by hand. Big Ben puts these together
// with what it finds for itself (the next recess, Prime Minister's
// Questions, and the reviews in ./reviews.js) and shows the next ten.
//
// Each entry:
//   id     its words are in src/copy/en-GB.json under rooms.big-ben.upcoming.dates.<id>
//          (`what`, `about`, and `when` for a date that isn't fixed yet)
//   when   the date (and time, if known), used to put it in order
//   fixed  true if `when` is the real date; false if it's only roughly when
//          it's expected (the words' `when` says how roughly, "by the end of the year")
//   big    one the countdown on the clock face can count down to (fixed dates only)
//
// Add a moment once it's announced; past ones drop off by themselves.
// Last checked: 17 November 2026.

export const KEY_DATES = [
  // UN climate summit in Antalya, 9 to 20 November 2026 (UNFCCC)
  { id: 'cop31', when: '2026-11-20', fixed: true },
  // G20 leaders' summit at Doral, Miami, 14 to 15 December 2026; the UK then takes over the G20 (US Treasury)
  { id: 'g20Miami', when: '2026-12-14', fixed: true, big: true },
  // Bank of England interest rate decision, noon
  { id: 'rates', when: '2026-12-17T12:00', fixed: true },
  // the Budget promised the government's answer to the Milburn and Timms reviews "before the end of this year"
  { id: 'welfareResponse', when: '2026-12-22', fixed: false },
  // the Energy Secretary's decision on the Rosebank oilfield, reported as due before the end of 2026
  { id: 'rosebank', when: '2026-12-31', fixed: false },
  // the Prime Minister's Ten-Year Plan and the Rewiring the State white paper: end of 2026, perhaps January
  { id: 'tenYearPlan', when: '2027-01-15', fixed: false },
  // local elections in England, Scotland and Wales, Thursday 6 May 2027
  { id: 'localElections', when: '2027-05-06T07:00', fixed: true, big: true },
  // the 2027 Spending Review: "in 2027", probably the second half
  { id: 'spendingReview', when: '2027-09-01', fixed: false },
  // G20 leaders' summit at Manchester Central, 27 to 28 November 2027, under the UK's presidency (GOV.UK)
  { id: 'g20Manchester', when: '2027-11-27', fixed: true, big: true },
];

// When the current Parliament first met. Under the Dissolution and Calling of
// Parliament Act 2022 it dissolves automatically five years later, and
// polling day is 25 working days after that.
export const PARLIAMENT_FIRST_MET = '2024-07-09';
