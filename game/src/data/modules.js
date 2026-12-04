// Ship modules for the Tallyhand (game/data/modules.tsv): 12 modules, 3 tiers each. Each tier costs
// DATA and days in the hangar, and replaces one number that sim/shipStats.js reads.
import { loadTable } from './tableLoader.js';

export const MODULES = await loadTable('modules.tsv');

export const MODULE_BY_ID = Object.fromEntries(MODULES.map((m) => [m.id, m]));
