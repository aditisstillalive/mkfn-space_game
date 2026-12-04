// Chart regions (data/regions.tsv) and star kinds (data/stars.tsv): deeper pays more, at more risk.
import { loadTable } from './tableLoader.js';

export const REGIONS = await loadTable('regions.tsv');
export const STAR_TYPES = await loadTable('stars.tsv');

export function regionAt(depth) {
  for (const region of REGIONS) if (depth >= region.from && depth < region.to) return region;
  return REGIONS[REGIONS.length - 1];
}
