// Active survey contracts with their progress pips and DATA rewards; when the panel has room,
// the next orders in the queue are listed dimmed beneath them.
import { COLORS, panel, text } from './widgets.js';

export function drawContractsPanel(ctx, state, x, y, w, h) {
  const book = state.contracts;
  panel(ctx, x, y, w, h, `CONTRACTS · ${book.completed}/${book.pool.length} DONE`);
  let cy = y + 40;
  for (const index of book.active) {
    const c = book.pool[index];
    if (!c) continue;
    text(ctx, c.text, x + 12, cy, { size: 12, color: COLORS.ink, maxWidth: w - 90 });
    text(ctx, `+${c.reward}`, x + w - 12, cy, { size: 12, align: 'right', weight: 'bold', color: COLORS.teal });
    for (let i = 0; i < c.need; i += 1) {
      ctx.fillStyle = i < c.have ? COLORS.amber : 'rgba(255,255,255,0.15)';
      ctx.fillRect(x + 12 + i * 14, cy + 6, 10, 4);
    }
    cy += 30;
    if (cy > y + h - 6) return;
  }
  if (cy + 20 > y + h) return;
  text(ctx, 'QUEUED ORDERS', x + 12, cy, { size: 10, weight: 'bold', color: COLORS.dim });
  cy += 18;
  for (let i = book.next; i < book.pool.length && cy < y + h - 8; i += 1) {
    const c = book.pool[i];
    text(ctx, c.text, x + 12, cy, { size: 11, color: COLORS.faint, maxWidth: w - 90 });
    text(ctx, `+${c.reward}`, x + w - 12, cy, { size: 11, align: 'right', color: COLORS.faint });
    cy += 17;
  }
}
