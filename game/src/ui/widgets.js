// Console drawing kit: panels, text, bars, circles, key caps and clickable buttons with hit boxes.

export const FONT = '"DejaVu Sans Mono", "Menlo", "Consolas", monospace';
export const COLORS = {
  ink: '#e9eef6',
  dim: '#8a9ab0',
  faint: '#4a5870',
  amber: '#ffb020',
  amberSoft: '#ffd36b',
  teal: '#7dffcf',
  red: '#ff6a5c',
  blue: '#8fc4ff',
  violet: '#d8a6ff',
  panel: 'rgba(8,14,26,0.96)',
  panelEdge: 'rgba(255,176,32,0.55)',
};

let buttons = [];

export function resetButtons() {
  buttons = [];
}

/** The id of the button under logical point (x, y), or null. */
export function buttonAt(x, y) {
  for (let i = buttons.length - 1; i >= 0; i -= 1) {
    const b = buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.id;
  }
  return null;
}

export function text(ctx, value, x, y, opts = {}) {
  const { size = 13, color = COLORS.ink, align = 'left', weight = 'normal', baseline = 'alphabetic', maxWidth } = opts;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  if (maxWidth) ctx.fillText(fit(ctx, value, maxWidth), x, y);
  else ctx.fillText(value, x, y);
}

/** Truncate `value` with an ellipsis so it fits `width` in the current font. */
export function fit(ctx, value, width) {
  if (ctx.measureText(value).width <= width) return value;
  let s = value;
  while (s.length > 1 && ctx.measureText(`${s}…`).width > width) s = s.slice(0, -1);
  return `${s}…`;
}

/** Split `value` into at most `max` lines no wider than `width` in `font`, breaking at spaces. */
export function wrapLines(ctx, value, width, font, max = 2) {
  ctx.font = font;
  const lines = [];
  for (const word of value.split(' ')) {
    const last = lines.length - 1;
    if (last >= 0 && (ctx.measureText(`${lines[last]} ${word}`).width <= width || lines.length >= max)) lines[last] += ` ${word}`;
    else lines.push(word);
  }
  return lines;
}

/** Word-wrap `value` into lines no wider than `width`; returns the y after the last line. */
export function wrap(ctx, value, x, y, width, lineHeight, opts = {}) {
  ctx.font = `${opts.weight ?? 'normal'} ${opts.size ?? 13}px ${FONT}`;
  const words = value.split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > width && line) {
      text(ctx, line, x, y + lines * lineHeight, opts);
      lines += 1;
      line = word;
    } else line = test;
  }
  if (line) {
    text(ctx, line, x, y + lines * lineHeight, opts);
    lines += 1;
  }
  return y + lines * lineHeight;
}

export function panel(ctx, x, y, w, h, title, opts = {}) {
  const edge = opts.edge ?? COLORS.panelEdge;
  ctx.fillStyle = opts.fill ?? COLORS.panel;
  ctx.beginPath();
  // Cut corners: the console's signature shape.
  const c = 10;
  ctx.moveTo(x + c, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h - c);
  ctx.lineTo(x + w - c, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + c);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1;
  ctx.stroke();
  if (title) {
    ctx.fillStyle = edge;
    ctx.fillRect(x + c, y, Math.min(w - c, ctx.measureText(title).width + 40), 2);
    text(ctx, title, x + 12, y + 18, { size: 12, color: opts.titleColor ?? COLORS.amber, weight: 'bold' });
  }
}

export function bar(ctx, x, y, w, h, value, max, color, opts = {}) {
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(x, y, w, h);
  const k = Math.max(0, Math.min(1, value / max));
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * k, h);
  if (opts.ticks) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    for (let i = 1; i < opts.ticks; i += 1) ctx.fillRect(x + (w * i) / opts.ticks, y, 1, h);
  }
  if (opts.preview) {
    ctx.fillStyle = 'rgba(255,90,70,0.55)';
    const p = Math.max(0, Math.min(k, opts.preview / max));
    ctx.fillRect(x + w * (k - p), y, w * p, h);
  }
}

export function button(ctx, id, label, x, y, w, h, opts = {}) {
  const { enabled = true, hot = false, color = COLORS.amber, size = 13 } = opts;
  buttons.push({ id, x, y, w, h });
  ctx.fillStyle = !enabled ? 'rgba(255,255,255,0.04)' : hot ? color : 'rgba(255,176,32,0.12)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = enabled ? color : COLORS.faint;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  text(ctx, label, x + w / 2, y + h / 2 + 1, { size, align: 'center', baseline: 'middle', weight: 'bold', color: !enabled ? COLORS.faint : hot ? '#10141c' : color });
}

/** A full circle at (x, y), filled and/or stroked with the given styles (null skips one). */
export function circle(ctx, x, y, r, fill, stroke = null) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

/** A small framed key cap, for control hints. */
export function keycap(ctx, label, x, y) {
  ctx.font = `bold 11px ${FONT}`;
  const w = Math.max(18, ctx.measureText(label).width + 8);
  ctx.strokeStyle = COLORS.dim;
  ctx.strokeRect(x + 0.5, y - 12.5, w, 16);
  text(ctx, label, x + w / 2 + 0.5, y, { size: 11, align: 'center', weight: 'bold', color: COLORS.ink });
  return x + w + 6;
}
