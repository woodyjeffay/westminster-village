// Room registry: the room you step into when you click a building, by
// location id (see src/config/locations.js). Each takes a pen and returns SVG
// for a 1200×760 sheet.

import { commons, lords, committees, bigBen, thames } from './parliament.js';
import { downing, cabinet, opposition, yourOffice } from './government.js';
import { thinktanks, library, quangos, planning, signpost } from './southbank.js';

export const ROOMS = {
  commons, lords, committees, 'big-ben': bigBen, thames,
  downing, cabinet, opposition, 'your-office': yourOffice,
  thinktanks, pressure: thinktanks, library, quangos, planning, signpost,
};
