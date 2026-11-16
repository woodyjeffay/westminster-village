// The guided walk from the signpost, and how a bill becomes law. Plain
// explanations, not data, so they live here rather than in src/data.

export const STAGES = [
  ['First reading', 'The bill is introduced and its title read out. No debate yet.'],
  ['Second reading', 'MPs debate the main idea of the bill and vote on whether it should carry on.'],
  ['Committee', 'A small group goes through the bill line by line and suggests changes.'],
  ['Report', 'Everyone gets a chance to propose more changes.'],
  ['Third reading', 'A last look at the bill as a whole. Usually short.'],
  ['Other House', 'The whole journey happens again in the other House.'],
  ['Ping-pong', 'If the Houses disagree, the bill bounces between them until they agree.'],
  ['Royal Assent', 'The King agrees and the bill becomes an Act: law.'],
];

export const TOUR = [
  ['commons', 'Start where laws are debated, on the green benches.'],
  ['committees', 'Next door, committees question ministers and experts.'],
  ['lords', 'At the other end of the Palace, peers revise bills.'],
  ['big-ben', 'Big Ben keeps track of what’s coming up.'],
  ['downing', 'Across the bridge, the Prime Minister speaks to the press.'],
  ['cabinet', 'Next door, the Cabinet runs the departments.'],
  ['opposition', 'Across the river, the Opposition watches every move.'],
  ['library', 'Everything said ends up in the Library.'],
];

// Where the trains from the station go: the three devolved parliaments.
export const DEVOLVED = [
  { name: 'Scottish Parliament', where: 'Holyrood, Edinburgh', members: '129 MSPs', colour: '#4f7fc4', runs: 'Health, schools, courts and police, and some taxes, including income tax rates.' },
  { name: 'Senedd Cymru (Welsh Parliament)', where: 'Cardiff Bay', members: '96 Members of the Senedd', colour: '#d0564f', runs: 'Health, schools, transport, farming and the Welsh language.' },
  { name: 'Northern Ireland Assembly', where: 'Stormont, Belfast', members: '90 MLAs', colour: '#4f9d6a', runs: 'Health, schools, justice and welfare. Its government must share power between unionists and nationalists.' },
];
export const RESERVED = 'Some things stay with Westminster for the whole UK: defence, foreign affairs, immigration and most taxes. These are called reserved matters.';
