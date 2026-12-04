// Surface anomalies (game/data/anomalies.tsv): the 20 kinds of site a probe can reach on a scanned
// body. Each pays DATA and may change the next move: reveal hidden systems on the chart (chart),
// refill the tank (fuel), patch the hull (hull), add probes (probe) or hand over a free module
// tier (blueprint).
import { loadTable } from './tableLoader.js';

export const ANOMALIES = (await loadTable('anomalies.tsv')).map((row) => ({ ...row, glyph: String(row.glyph), note: String(row.note) }));

export const ANOMALY_BY_ID = Object.fromEntries(ANOMALIES.map((a) => [a.id, a]));
