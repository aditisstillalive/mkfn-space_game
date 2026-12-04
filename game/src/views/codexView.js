// The codex: every body class (36) and surface anomaly (20) as a rendered plate. Found kinds show
// their world, how many were charted and what the first one paid; unknown kinds are dark
// silhouettes with the region they start in, a standing invitation to fly further.
import { VIEW, NOVELTY } from '../config.js';
import { BODY_CLASSES } from '../data/bodyClasses.js';
import { ANOMALIES } from '../data/anomalies.js';
import { REGIONS } from '../data/regions.js';
import { paintBackdrop } from '../art/backdrop.js';
import { paintBody } from '../art/planetPainter.js';
import { drawSiteGlyph } from '../art/siteGlyph.js';
import { drawStatusRail, RAIL_HEIGHT } from '../ui/statusRail.js';
import { drawLogPanel } from '../ui/logPanel.js';
import { COLORS, FONT, panel, text, wrapLines } from '../ui/widgets.js';

export function drawCodex(ctx, state, view, time) {
  ctx.drawImage(paintBackdrop(777, '#4a2f6a', VIEW.width, VIEW.height), 0, 0);
  const foundBodies = BODY_CLASSES.filter((c) => state.codex[c.id]).length;
  const foundSites = ANOMALIES.filter((a) => state.anomalyCodex[a.id]).length;
  const px = 12;
  const py = RAIL_HEIGHT + 8;
  const pw = 836;
  const ph = 512;
  panel(ctx, px, py, pw, ph, `WORLD CODEX · ${foundBodies}/${BODY_CLASSES.length} CLASSES FOUND · FIRST OF A KIND PAYS x${NOVELTY[0]}`);
  const cols = 9;
  const cw = (pw - 20) / cols;
  const chh = 118;
  BODY_CLASSES.forEach((cls, i) => {
    const cx = px + 10 + (i % cols) * cw;
    const cy = py + 30 + Math.floor(i / cols) * chh;
    const count = state.codex[cls.id] ?? 0;
    const mid = cx + cw / 2;
    const r = 30;
    if (count > 0) {
      if (cls.atmo) {
        const g = ctx.createRadialGradient(mid, cy + 42, r * 0.85, mid, cy + 42, r * 1.3);
        g.addColorStop(0, cls.atmo);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(mid, cy + 42, r * 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.drawImage(paintBody(cls.id, 1000 + i * 37, r), mid - r, cy + 42 - r, r * 2, r * 2);
      // Long class names take two lines rather than an ellipsis.
      const lines = wrapLines(ctx, cls.name, cw - 6, `bold 10px ${FONT}`);
      lines.forEach((line, k) => text(ctx, line, mid, cy + (lines.length > 1 ? 85 : 92) + k * 11, { size: 10, align: 'center', weight: 'bold', color: COLORS.ink, maxWidth: cw - 4 }));
      text(ctx, `x${count} · ${cls.data} base`, mid, cy + 107, { size: 9, align: 'center', color: COLORS.teal });
    } else {
      ctx.fillStyle = '#121a28';
      ctx.beginPath();
      ctx.arc(mid, cy + 42, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `${REGIONS[cls.region].tint}55`;
      ctx.setLineDash([3, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      text(ctx, '?', mid, cy + 49, { size: 22, align: 'center', weight: 'bold', color: '#2f3d55' });
      text(ctx, 'UNKNOWN', mid, cy + 92, { size: 10, align: 'center', color: COLORS.faint });
      text(ctx, REGIONS[cls.region].name, mid, cy + 107, { size: 9, align: 'center', color: `${REGIONS[cls.region].tint}aa`, maxWidth: cw - 6 });
    }
  });

  // Anomalies.
  const ax = px + pw + 12;
  const aw = VIEW.width - ax - 8;
  panel(ctx, ax, py, aw, ph, `SITES · ${foundSites}/${ANOMALIES.length} KINDS`);
  ANOMALIES.forEach((a, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = ax + 14 + col * (aw / 2 - 4);
    const y = py + 44 + row * 46.5;
    const known = (state.anomalyCodex[a.id] ?? 0) > 0;
    drawSiteGlyph(ctx, a, x + 12, y + 6, 12, time, known);
    text(ctx, known ? a.name : '— unknown —', x + 30, y + 4, { size: 10, weight: 'bold', color: known ? COLORS.ink : COLORS.faint, maxWidth: aw / 2 - 40 });
    text(ctx, known ? `${a.effect.toUpperCase()} · x${state.anomalyCodex[a.id]}` : REGIONS[a.region].name, x + 30, y + 18, { size: 9, color: known ? COLORS.violet : COLORS.faint, maxWidth: aw / 2 - 40 });
  });

  drawYieldChart(ctx, state, 12, py + ph + 8, 600, VIEW.height - (py + ph + 8) - 10);
  drawLogPanel(ctx, state, 624, py + ph + 8, VIEW.width - 632, VIEW.height - (py + ph + 8) - 10, 'DISCOVERY LOG');
  drawStatusRail(ctx, state, 'codex', VIEW.width, time);
}

/** Worlds charted per region, a bar each, with each region's yield: going further pays. */
function drawYieldChart(ctx, state, x, y, w, h) {
  panel(ctx, x, y, w, h, `WORLDS CHARTED BY REGION · ${state.stats.scans} SCANS · ${state.stats.sites} SITES · ${Math.round(state.stats.dataBurned)} DATA BURNED`);
  const totals = REGIONS.map((region) => {
    let sum = 0;
    for (const s of state.galaxy.systems) {
      if (s.region !== region.id) continue;
      for (const b of s.bodies) if (b.scanned) sum += 1;
    }
    return sum;
  });
  const max = Math.max(1, ...totals);
  const bw = (w - 40) / REGIONS.length;
  REGIONS.forEach((region, i) => {
    const bx = x + 20 + i * bw;
    const barH = ((h - 82) * totals[i]) / max;
    ctx.fillStyle = `${region.tint}cc`;
    ctx.fillRect(bx, y + h - 40 - barH, bw - 26, barH);
    text(ctx, `${totals[i]}`, bx + (bw - 26) / 2, y + h - 46 - barH, { size: 12, align: 'center', weight: 'bold', color: region.tint });
    text(ctx, region.name, bx, y + h - 24, { size: 10, color: COLORS.dim, maxWidth: bw - 8 });
    text(ctx, `x${region.yield} yield`, bx, y + h - 10, { size: 10, color: COLORS.ink });
  });
}
