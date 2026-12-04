// The discovery card: when a scan completes or a probe lands, the find slides in with its portrait,
// its readings, and what it paid. A first-of-kind find gets the gold frame and the triple payout.
import { BODY_CLASS_BY_ID } from '../data/bodyClasses.js';
import { ANOMALY_BY_ID } from '../data/anomalies.js';
import { paintBody } from '../art/planetPainter.js';
import { drawSiteGlyph } from '../art/siteGlyph.js';
import { COLORS, panel, text, wrap } from './widgets.js';

export const CARD_SECONDS = 7;

export function drawDiscoveryCard(ctx, state, x, y) {
  const card = state.card;
  if (!card || card.age > CARD_SECONDS) return;
  const slide = Math.min(1, card.age * 4);
  const fade = Math.min(1, (CARD_SECONDS - card.age) * 1.5);
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.translate((1 - slide) * -60, 0);
  const w = 360;
  const h = 214;
  const gold = card.first;
  panel(ctx, x, y, w, h, gold ? (card.kind === 'site' ? 'FIRST SITE OF ITS KIND' : 'NEW KIND · FIRST OF ITS CLASS') : card.kind === 'site' ? 'PROBE REPORT' : 'SURVEY COMPLETE', { edge: gold ? COLORS.amberSoft : COLORS.teal, titleColor: gold ? COLORS.amberSoft : COLORS.teal });
  // Portrait.
  const px = x + 62;
  const py = y + 92;
  if (card.kind === 'body') {
    const cls = BODY_CLASS_BY_ID[card.classId];
    const body = findBody(state, card.bodyId);
    if (cls.atmo) {
      const g = ctx.createRadialGradient(px, py, 40, px, py, 56);
      g.addColorStop(0, cls.atmo);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, 56, 0, Math.PI * 2);
      ctx.fill();
    }
    if (body) ctx.drawImage(paintBody(body.classId, body.seed, 44), px - 44, py - 44, 88, 88);
  } else {
    drawSiteGlyph(ctx, ANOMALY_BY_ID[card.anomalyId], px, py, 40, state.time ?? 0);
  }
  if (gold) {
    ctx.strokeStyle = COLORS.amberSoft;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, 50 + Math.sin(card.age * 6) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tx = x + 126;
  text(ctx, card.title.toUpperCase(), tx, y + 44, { size: 16, weight: 'bold', color: gold ? COLORS.amberSoft : COLORS.ink, maxWidth: w - 136 });
  text(ctx, card.name, tx, y + 62, { size: 12, color: COLORS.dim });
  let ty = y + 82;
  for (const trait of card.traits.slice(0, 4)) {
    text(ctx, trait, tx, ty, { size: 11, color: COLORS.blue });
    ty += 14;
  }
  if (card.effect) {
    text(ctx, card.effect, tx, ty, { size: 12, weight: 'bold', color: COLORS.violet, maxWidth: w - 136 });
    ty += 16;
  }
  if (card.kind === 'body' && card.sites > 0) text(ctx, `${card.sites} SURFACE SITE${card.sites > 1 ? 'S' : ''} — PRESS P TO PROBE`, tx, ty, { size: 11, weight: 'bold', color: COLORS.violet, maxWidth: w - 136 });
  wrap(ctx, card.note, x + 14, y + 158, w - 28, 14, { size: 11, color: COLORS.dim });
  // The payout: the whole point of the scan.
  text(ctx, `+${card.data} DATA`, x + w - 14, y + h - 14, { size: 20, weight: 'bold', align: 'right', color: COLORS.teal });
  if (card.kind === 'body') text(ctx, gold ? 'NOVELTY x3' : `NOVELTY x${card.novelty}`, x + 14, y + h - 14, { size: 12, weight: 'bold', color: gold ? COLORS.amberSoft : COLORS.dim });
  ctx.restore();
}

function findBody(state, id) {
  for (const system of state.galaxy.systems) for (const body of system.bodies) if (body.id === id) return body;
  return null;
}
