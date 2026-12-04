// The log panel: newest entries first, day stamps and kind icons; `kinds` filters it.
import { LOG_KINDS } from '../sim/logbook.js';
import { COLORS, FONT, panel, text } from './widgets.js';

export function drawLogPanel(ctx, state, x, y, w, h, title = 'CAPTAIN\'S LOG', kinds = null) {
  const log = kinds ? state.log.filter((entry) => kinds.includes(entry.kind)) : state.log;
  panel(ctx, x, y, w, h, `${title} · ${log.length} ENTRIES`);
  const lineHeight = 15;
  let cy = y + 38;
  ctx.font = `12px ${FONT}`;
  for (let i = log.length - 1; i >= 0 && cy < y + h - 8; i -= 1) {
    const entry = log[i];
    const kind = LOG_KINDS[entry.kind] ?? LOG_KINDS.ship;
    const age = log.length - 1 - i;
    const alpha = Math.max(0.45, 1 - age * 0.06);
    ctx.globalAlpha = alpha;
    text(ctx, `D${String(entry.day).padStart(3, '0')}`, x + 10, cy, { size: 11, color: COLORS.dim });
    text(ctx, kind.icon, x + 50, cy, { size: 12, color: kind.color, weight: 'bold' });
    // Wrap by hand so a long line takes two rows rather than running off the panel.
    ctx.font = `12px ${FONT}`;
    const words = entry.text.split(' ');
    let line = '';
    const maxW = w - 76;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxW && line) {
        text(ctx, line, x + 66, cy, { size: 12, color: kind.color });
        cy += lineHeight;
        line = word;
        if (cy > y + h - 8) break;
      } else line = test;
    }
    if (cy <= y + h - 8) text(ctx, line, x + 66, cy, { size: 12, color: kind.color });
    cy += lineHeight + 4;
  }
  ctx.globalAlpha = 1;
}
