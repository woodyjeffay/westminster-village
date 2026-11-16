// Sample data for the two rooms that have no open API to read from yet:
// Think-tank Square and the Planning Office. Everything here is made up, and
// those rooms carry a "Sample data" stamp. Everything else is live (./live.js).

const DAY = 864e5;
const daysFrom = (n) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d; };

export const THINK_TANKS = [
  { name: 'The Lantern Institute', colour: 'blue', latest: 'Lighting the way: a plan for street lamps', when: daysFrom(-1) },
  { name: 'Centre for Quiet Policy', colour: 'coral', latest: 'Fewer meetings, better decisions', when: daysFrom(-3) },
  { name: 'The Hedgehog Foundation', colour: 'mustard', latest: 'Small, prickly and overlooked: rural services', when: daysFrom(-4) },
  { name: 'Bridge and Tunnel Forum', colour: 'teal', latest: 'Crossing points: why rivers divide towns', when: daysFrom(-8) },
  { name: 'The Kettle Group', colour: 'plum', latest: 'What people talk about over tea: polling report', when: daysFrom(-11) },
];

export const PROJECTS = [
  { name: 'Saltmarsh Offshore Wind Farm', type: 'wind', region: 'East of England', submitted: daysFrom(-412), stage: 'Decision due' },
  { name: 'Mudford Reservoir', type: 'reservoir', region: 'South East', submitted: daysFrom(-655), stage: 'Examination' },
  { name: 'Lower Wallop Rail Link', type: 'rail', region: 'South West', submitted: daysFrom(-890), stage: 'Examination' },
  { name: 'Ashby to Fenwick Pylon Line', type: 'pylon', region: 'East Midlands', submitted: daysFrom(-301), stage: 'Pre-examination' },
  { name: 'Northfold Tidal Lagoon', type: 'tidal', region: 'Wales', submitted: daysFrom(-1204), stage: 'Decision due' },
  { name: 'Brambleton Solar Park', type: 'solar', region: 'West Midlands', submitted: daysFrom(-148), stage: 'Accepted' },
];

export { DAY };
