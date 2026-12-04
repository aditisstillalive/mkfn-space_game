// The codex of planetary body classes: 36 kinds (game/data/bodies.tsv), each with the DATA it pays
// when first charted, the region it first appears in, how common it is, its surface style for
// art/planetPainter.js, colours low ground -> high ground, atmosphere tint, size range and a note.
import { loadTable } from './tableLoader.js';

export const BODY_CLASSES = (await loadTable('bodies.tsv')).map((row) => ({ ...row, rings: row.rings === 1, note: String(row.note) }));

export const BODY_CLASS_BY_ID = Object.fromEntries(BODY_CLASSES.map((c) => [c.id, c]));
