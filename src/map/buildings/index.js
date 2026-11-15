// Art registry: a location's `art` key in src/config/locations.js picks one
// of these drawing functions. Each takes (pen, location) and returns SVG.

import { bigBen, commons, lords } from './palace.js';
import { department, downing, opposition } from './whitehall.js';
import { library, committees, planning, yourOffice, signpost } from './civic.js';
import { quangos, thinktanks } from './market.js';
import { pier } from './river.js';

export const ART = {
  bigBen, commons, lords, library, committees, planning, yourOffice, signpost,
  department, downing, opposition, quangos, thinktanks, pier,
};
