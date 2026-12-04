// The hangar: the Tallyhand's schematic with callouts, the 12 modules and their three tiers, what
// each install costs in DATA and days, and the ship's live numbers. DATA spent here is DATA the
// reactor cannot burn: the core trade of the game, made visible.
import { VIEW } from '../config.js';
import { MODULES } from '../data/modules.js';
import { paintBackdrop } from '../art/backdrop.js';
import { drawShip } from '../art/shipSprite.js';
import { shipStats, installedTiers } from '../sim/shipStats.js';
import { PROBE_COST } from '../sim/voyage.js';
import { drawStatusRail, RAIL_HEIGHT } from '../ui/statusRail.js';
import { drawContractsPanel } from '../ui/contractsPanel.js';
import { drawLogPanel } from '../ui/logPanel.js';
import { COLORS, button, panel, text } from '../ui/widgets.js';

const CALLOUTS = [
  { id: 'dish', x: 10, y: 0 },
  { id: 'array', x: 16, y: -7 },
  { id: 'reactor', x: -4, y: 0 },
  { id: 'tank', x: -7, y: 2.5 },
  { id: 'drive', x: -12, y: -5.5 },
  { id: 'thruster', x: -15, y: 5.5 },
  { id: 'plating', x: 4, y: 3.4 },
  { id: 'bay', x: 18, y: 9.5 },
];

export function drawHangar(ctx, state, view, time) {
  ctx.drawImage(paintBackdrop(4242, '#2a3550', VIEW.width, VIEW.height), 0, 0);
  const stats = shipStats(state);
  // Schematic.
  const sx = 300;
  const sy = 290;
  const scale = 7;
  panel(ctx, 12, RAIL_HEIGHT + 8, 576, 468, `SURVEY SHIP TALLYHAND · ${installedTiers(state)}/36 MODULE TIERS`);
  const canPrint = state.ship.probes < stats.probes && state.data >= PROBE_COST;
  button(ctx, 'probe', `+1 PROBE · ${PROBE_COST} DATA [B]`, 404, RAIL_HEIGHT + 14, 176, 20, { enabled: canPrint, hot: canPrint && view.hover === 'probe', size: 11, color: COLORS.violet });
  ctx.strokeStyle = 'rgba(143,196,255,0.08)';
  for (let gx = 24; gx < 588; gx += 24) {
    ctx.beginPath();
    ctx.moveTo(gx, RAIL_HEIGHT + 30);
    ctx.lineTo(gx, RAIL_HEIGHT + 470);
    ctx.stroke();
  }
  for (let gy = RAIL_HEIGHT + 30; gy < RAIL_HEIGHT + 470; gy += 24) {
    ctx.beginPath();
    ctx.moveTo(14, gy);
    ctx.lineTo(586, gy);
    ctx.stroke();
  }
  drawShip(ctx, sx, sy, 0, scale, { thrust: true, flicker: 0, scanning: true, time, flameScale: 0.3 });
  CALLOUTS.forEach((c, i) => {
    const mod = MODULES.find((m) => m.id === c.id);
    const tier = state.modules[mod.id] ?? 0;
    const px = sx + c.x * scale;
    const py = sy + c.y * scale;
    const lx = i % 2 === 0 ? 470 : 40;
    const ly = RAIL_HEIGHT + 60 + Math.floor(i / 2) * 104;
    ctx.strokeStyle = tier > 0 ? 'rgba(255,176,32,0.8)' : 'rgba(143,196,255,0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(lx + (i % 2 === 0 ? -6 : 106), ly - 4);
    ctx.stroke();
    ctx.fillStyle = tier > 0 ? COLORS.amber : COLORS.blue;
    ctx.beginPath();
    ctx.arc(px, py, 3, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, mod.name.toUpperCase(), lx, ly, { size: 10, weight: 'bold', color: tier > 0 ? COLORS.amber : COLORS.blue });
    text(ctx, tier > 0 ? `MK${tier}` : 'STOCK', lx, ly + 13, { size: 10, color: COLORS.dim });
  });
  // Live numbers.
  const rows = [
    ['REACTOR', `${stats.reactorRatio.toFixed(2)} FUEL/DATA`],
    ['JUMP RANGE', `${stats.jumpRange} u`],
    ['TANK', `${stats.tank}`],
    ['THRUST', `${stats.thrust}`],
    ['SCAN', `${stats.scanRange} u / ${stats.scanTime.toFixed(1)} s`],
    ['HULL', `${stats.hull}`],
    ['LIFE SUPPORT', `${stats.missionDays} d`],
  ];
  text(ctx, `TRADE-OFF: ${Math.floor(state.data)} DATA here, or +${Math.round(state.data * stats.reactorRatio)} FUEL in the reactor`, 26, RAIL_HEIGHT + 400, { size: 11, weight: 'bold', color: COLORS.amber });
  rows.forEach(([k, v], i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    text(ctx, k, 26 + col * 140, RAIL_HEIGHT + 432 + row * 32 - 12, { size: 9, color: COLORS.dim });
    text(ctx, v, 26 + col * 140, RAIL_HEIGHT + 432 + row * 32 + 2, { size: 12, weight: 'bold', color: COLORS.ink });
  });

  // Module list.
  const lx = 600;
  const ly = RAIL_HEIGHT + 8;
  panel(ctx, lx, ly, 672, 468, `${MODULES.length} MODULES x 3 TIERS · PAID IN DATA (YOU HAVE ${Math.floor(state.data)})`);
  MODULES.forEach((mod, i) => {
    const tier = state.modules[mod.id] ?? 0;
    const y = ly + 34 + i * 35.5;
    const maxed = tier >= 3;
    const cost = maxed ? 0 : mod.cost[tier];
    const afford = state.data >= cost;
    text(ctx, mod.name, lx + 12, y + 14, { size: 13, weight: 'bold', color: tier > 0 ? COLORS.amberSoft : COLORS.ink });
    text(ctx, mod.text, lx + 12, y + 28, { size: 10, color: COLORS.dim });
    for (let t = 0; t < 3; t += 1) {
      ctx.fillStyle = t < tier ? COLORS.amber : 'rgba(255,255,255,0.1)';
      ctx.fillRect(lx + 236 + t * 24, y + 8, 20, 10);
    }
    const now = tier === 0 ? 'stock' : String(mod.tiers[tier - 1]);
    const next = maxed ? '—' : String(mod.tiers[tier]);
    text(ctx, `${now} → ${next}`, lx + 320, y + 18, { size: 12, color: maxed ? COLORS.dim : COLORS.teal });
    if (maxed) text(ctx, 'MAXED', lx + 656, y + 18, { size: 12, align: 'right', weight: 'bold', color: COLORS.amber });
    else {
      text(ctx, `${mod.days[tier]} d`, lx + 470, y + 18, { size: 11, color: COLORS.dim });
      button(ctx, `buy:${mod.id}`, `${cost} DATA`, lx + 530, y + 3, 128, 24, { enabled: afford, hot: afford && view.hover === `buy:${mod.id}`, size: 12 });
    }
  });

  drawContractsPanel(ctx, state, 12, RAIL_HEIGHT + 484, 576, VIEW.height - RAIL_HEIGHT - 494);
  drawLogPanel(ctx, state, 600, RAIL_HEIGHT + 484, 672, VIEW.height - RAIL_HEIGHT - 494);
  drawStatusRail(ctx, state, 'hangar', VIEW.width, time);
}
