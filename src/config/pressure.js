// The stalls round the Pressure Groups ring: real think tanks, unions,
// charities, campaigns and industry bodies, each with something they've
// published or done lately. There's no shared feed for these, so the list is
// kept by hand. Update `latest` (and `when` and `url`) when a group puts out
// something bigger; one with something in the last six weeks can be the
// pressure group of the day.
//
// Each entry:
//   id     its words are in src/copy/en-GB.json under rooms.pressure.groups.<id>
//          (`name`, `wants`: what they push for, `latest`: what they've done lately)
//   kind   thinkTank, union, charity, campaign or industry
//   when   the month of `latest`, as YYYY-MM (or null if it isn't dated)
//   url    where to read it (https only)
//
// Last checked: 17 November 2026.

export const GROUPS = [
  { id: 'resolution', kind: 'thinkTank', when: '2026-10', url: 'https://www.resolutionfoundation.org/publications/spread-thin/' },
  { id: 'ifs', kind: 'thinkTank', when: '2026-10', url: 'https://ifs.org.uk/articles/autumn-budget-2026-initial-response' },
  { id: 'ifg', kind: 'thinkTank', when: null, url: 'https://www.instituteforgovernment.org.uk/explainer/jackdaw-and-rosebank' },
  { id: 'jrf', kind: 'charity', when: '2026-01', url: 'https://www.jrf.org.uk/news/progress-expected-to-stall-as-deep-poverty-and-child-poverty-reach-record-levels' },
  { id: 'tuc', kind: 'union', when: '2026-09', url: 'https://www.tuc.org.uk/research-analysis/reports/general-council-report-2026' },
  { id: 'careAlliance', kind: 'charity', when: '2026-03', url: 'https://members.cspa.co.uk/wp-content/uploads/2026/03/GC-984-26-Att-Casey-Phase-1-Recommendations-Letter-1.pdf' },
  { id: 'asylumMatters', kind: 'charity', when: '2026-11', url: 'https://www.thirdsector.co.uk/prime-minister-urged-act-half-charities-report-threats-harassment/communications/article/1974879' },
  { id: 'stopRosebank', kind: 'campaign', when: '2026-11', url: 'https://www.stopcambo.org.uk/updates/msp-briefing-no-new-oil-and-gas-rosebank-oil-field' },
  { id: 'climateJustice', kind: 'campaign', when: '2026-11', url: 'https://groups.friendsoftheearth.uk/key-dates-campaigning-calendar' },
  { id: 'oeuk', kind: 'industry', when: null, url: 'https://aberdeenbusinessnews.co.uk/oeuk-we-need-more-projects-like-rosebank-if-we-are-serious-about-homegrown-uk-energy-future/' },
];

/** each kind's colour on its stall */
export const KIND_COLOUR = { thinkTank: 'blue', union: 'coral', charity: 'teal', campaign: 'mustard', industry: 'plum' };
