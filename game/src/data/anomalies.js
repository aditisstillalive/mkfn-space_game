// Surface anomalies (data/anomalies.tsv): 20 site kinds. Each pays DATA and may reveal hidden
// systems, refill fuel or hull, add probes, or hand over a free module tier.
import { loadTable } from './tableLoader.js';

export const ANOMALIES = (await loadTable('anomalies.tsv')).map((row) => ({ ...row, glyph: String(row.glyph), note: String(row.note) }));

export const ANOMALY_BY_ID = Object.fromEntries(ANOMALIES.map((a) => [a.id, a]));
