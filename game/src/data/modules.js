// Ship modules (data/modules.tsv): 12 modules x 3 tiers, each replacing a number in shipStats.js.
import { loadTable } from './tableLoader.js';

export const MODULES = await loadTable('modules.tsv');

export const MODULE_BY_ID = Object.fromEntries(MODULES.map((m) => [m.id, m]));
