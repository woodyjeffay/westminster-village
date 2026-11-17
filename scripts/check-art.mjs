// A design check for the rooms: is anyone hidden behind the furniture, and
// does anyone who walks about walk through it or into someone else?
//
//   npm run check:art
//
// Seated people (behind desks and benches) may be partly hidden, but at least
// SEATED of them must show; people standing must show almost entirely. Walkers
// mustn't pass behind furniture that stands in front of them, or over people.

import { INTERIORS } from '../src/pixel/interiors.js';

const SEATED = 0.5, STANDING = 0.9, THROUGH = 0.02, ON_PEOPLE = 0.02;
let problems = 0;
const pc = (n) => `${Math.round(n * 100)}%`;

for (const [id, build] of Object.entries(INTERIORS)) {
  // Your office has your character in it, if you've made one: check it with a sample one
  const room = build(undefined, { me: { username: 'SAMPLE', look: {} } });
  if (!room.audit) continue;
  const { people, walkers } = room.audit();
  const out = [];
  for (const p of people) {
    const min = p.kind === 'seated' ? SEATED : STANDING;
    if (p.visible < min) out.push(`  ${p.kind} person at (${p.at.join(', ')}) shows only ${pc(p.visible)} (needs ${pc(min)})`);
  }
  for (const w of walkers) {
    if (w.through > THROUGH) out.push(`  ${w.name} at (${w.at.join(', ')}) walks through furniture: ${pc(w.through)} of their pixels`);
    if (w.onPeople > ON_PEOPLE) out.push(`  ${w.name} at (${w.at.join(', ')}) walks over people: ${pc(w.onPeople)} of their pixels`);
    if (w.name && w.bumps?.length) out.push(`  ${w.name} at (${w.at.join(', ')}) bumps into ${w.bumps.join(', ')}`);
  }
  if (out.length) { console.log(`${id}:`); console.log(out.join('\n')); problems += out.length; }
}
console.log(problems ? `\n${problems} problem(s).` : 'All rooms clear.');
process.exitCode = problems ? 1 : 0;
