// The hangar ledger: where DATA went, what the drive and tank reach, life support left, and the
// Lantern's price from here.
import { JUMP } from '../config.js';
import { shipStats } from '../sim/shipStats.js';
import { chartDistance } from '../sim/jumpDrive.js';
import { currentSystem } from '../sim/orbits.js';
import { COLORS, panel, text } from './widgets.js';

function row(ctx, label, value, x, y, color = COLORS.ink) {
  text(ctx, label, x, y, { size: 11, color: COLORS.dim });
  text(ctx, value, x + 300, y, { size: 12, weight: 'bold', align: 'right', color });
}

export function drawEconomicsPanel(ctx, state, x, y, w, h) {
  const stats = shipStats(state);
  panel(ctx, x, y, w, h, 'SHIP ECONOMICS · WHAT DATA BUYS');
  const col = (w - 36) / 2;
  const lx = x + 12;
  const rx = x + 24 + col;

  // The DATA ledger.
  text(ctx, 'DATA LEDGER', lx, y + 42, { size: 11, weight: 'bold', color: COLORS.amber });
  const earned = Math.round(state.stats.dataEarned);
  const burned = Math.round(state.stats.dataBurned);
  row(ctx, 'EARNED BY SCANS & PROBES', `${earned}`, lx, y + 62, COLORS.teal);
  row(ctx, 'BURNED IN THE REACTOR', `${burned}`, lx, y + 80, COLORS.amberSoft);
  row(ctx, 'SPENT ON MODULES', `${Math.round(state.stats.dataOnModules ?? 0)}`, lx, y + 98);
  row(ctx, 'SPENT ON PROBES', `${Math.round(state.stats.dataOnProbes ?? 0)}`, lx, y + 116);
  row(ctx, 'IN HAND', `${Math.floor(state.data)} → +${Math.round(state.data * stats.reactorRatio)} FUEL`, lx, y + 134, COLORS.amber);
  const parts = [
    [burned, COLORS.amber],
    [state.stats.dataOnModules ?? 0, COLORS.blue],
    [state.stats.dataOnProbes ?? 0, COLORS.violet],
    [Math.max(0, state.data), COLORS.teal],
  ];
  const total = Math.max(1, parts.reduce((n, [v]) => n + v, 0));
  let bx = lx;
  for (const [value, color] of parts) {
    const bw = (300 * value) / total;
    ctx.fillStyle = color;
    ctx.fillRect(bx, y + 146, bw, 8);
    bx += bw;
  }
  text(ctx, 'reactor · modules · probes · in hand', lx, y + 170, { size: 10, color: COLORS.faint });

  // Range and time.
  const perUnit = JUMP.fuelPerUnit * stats.jumpEfficiency;
  const fullJumpFuel = stats.jumpRange * perUnit;
  const daysLeft = Math.max(0, stats.missionDays - state.day);
  text(ctx, 'RANGE & LIFE SUPPORT', rx, y + 42, { size: 11, weight: 'bold', color: COLORS.amber });
  row(ctx, 'FOLD DRIVE, ONE JUMP', `${stats.jumpRange} u`, rx, y + 62);
  row(ctx, 'FULL JUMP COSTS', `${Math.round(fullJumpFuel)} FUEL · ${Math.round(stats.jumpRange * JUMP.daysPerUnit)} d`, rx, y + 80);
  row(ctx, 'TANK CARRIES YOU', `${Math.round(state.ship.fuel / perUnit)} u of ${Math.round(stats.tank / perUnit)}`, rx, y + 98, COLORS.blue);
  row(ctx, 'LIFE SUPPORT LEFT', `${Math.round(daysLeft)} d of ${stats.missionDays}`, rx, y + 116, daysLeft < 60 ? COLORS.red : COLORS.ink);
  row(ctx, 'FULL JUMPS IT ALLOWS', `${Math.floor(daysLeft / (stats.jumpRange * JUMP.daysPerUnit))}`, rx, y + 134);

  const per100 = 100 * stats.reactorRatio;
  text(ctx, `REACTOR ${stats.reactorRatio.toFixed(2)}: every 100 DATA burned = ${Math.round(per100)} FUEL = ${Math.round(per100 / perUnit)} u of jumps`, x + w / 2, y + 196, { size: 11, align: 'center', color: COLORS.ink });

  // The goal, priced.
  const here = currentSystem(state);
  const lantern = state.galaxy.systems.find((s) => s.lantern);
  const toGo = chartDistance(here, lantern);
  const jumps = Math.ceil(toGo / stats.jumpRange);
  const goal = here.lantern
    ? 'AT THE LANTERN: SCAN IT TO END THE SURVEY'
    : `TO THE LANTERN: ${Math.round(toGo)} u · ≥${jumps} JUMP${jumps > 1 ? 'S' : ''} · ~${Math.round(toGo * perUnit)} FUEL · ~${Math.round(toGo * JUMP.daysPerUnit)} d`;
  ctx.fillStyle = 'rgba(255,176,32,0.12)';
  ctx.fillRect(x + 10, y + h - 44, w - 20, 30);
  text(ctx, goal, x + w / 2, y + h - 24, { size: 13, weight: 'bold', align: 'center', color: COLORS.amberSoft, maxWidth: w - 30 });
}
