// Body classes (data/bodies.tsv): 36 kinds with DATA paid, home region, rarity, style and size.
import { loadTable } from './tableLoader.js';

export const BODY_CLASSES = (await loadTable('bodies.tsv')).map((row) => ({ ...row, rings: row.rings === 1, note: String(row.note) }));

export const BODY_CLASS_BY_ID = Object.fromEntries(BODY_CLASSES.map((c) => [c.id, c]));
