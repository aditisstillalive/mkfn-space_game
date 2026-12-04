// The status rail across the top of every screen: FUEL, DATA (and what it would burn into),
// HULL, PROBES, DAY of the mission clock, CODEX progress, and the four screen tabs.
import { BODY_CLASSES } from '../data/bodyClasses.js';
import { ANOMALIES } from '../data/anomalies.js';
import { REGIONS } from '../data/regions.js';
import { shipStats } from '../sim/shipStats.js';
import { currentSystem } from '../sim/orbits.js';
import { COLORS, bar, button, text } from './widgets.js';

export const RAIL_HEIGHT = 54;
export const CODEX_TOTAL = BODY_CLASSES.length + ANOMALIES.length;

const TABS = [
  { id: 'tab:flight', label: 'FLY', key: 'F', screen: 'flight' },
  { id: 'tab:chart', label: 'MAP', key: 'M', screen: 'chart' },
  { id: 'tab:hangar', label: 'SHIP', key: 'H', screen: 'hangar' },
  { id: 'tab:codex', label: 'CODEX', key: 'C', screen: 'codex' },
];

function label(ctx, value, x) {
  text(ctx, value, x, 17, { size: 10, color: COLORS.dim, weight: 'bold' });
}

export function drawStatusRail(ctx, state, screen, width, time) {
  const stats = shipStats(state);
  const ship = state.ship;
  const grad = ctx.createLinearGradient(0, 0, 0, RAIL_HEIGHT);
  grad.addColorStop(0, 'rgba(10,16,30,0.96)');
  grad.addColorStop(1, 'rgba(6,10,20,0.9)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, RAIL_HEIGHT);
  ctx.fillStyle = COLORS.amber;
  ctx.fillRect(0, RAIL_HEIGHT - 2, width, 2);

  text(ctx, 'BURN WHAT YOU LEARN', 12, 22, { size: 15, weight: 'bold', color: COLORS.amber });
  const system = currentSystem(state);
  text(ctx, `${system.name} · ${REGIONS[system.region].name}`, 12, 42, { size: 11, color: REGIONS[system.region].tint, maxWidth: 196 });

  let x = 222;
  // FUEL
  const low = ship.fuel < stats.tank * 0.2;
  label(ctx, 'FUEL', x);
  bar(ctx, x, 24, 118, 12, ship.fuel, stats.tank, low && Math.sin(time * 8) > 0 ? COLORS.red : COLORS.amber, { ticks: 10 });
  text(ctx, `${Math.round(ship.fuel)}/${stats.tank}`, x + 124, 35, { size: 13, weight: 'bold', color: low ? COLORS.red : COLORS.ink });
  x += 196;
  // DATA, with the reactor's exchange rate shown beside it: the inverted convention, always visible.
  label(ctx, 'DATA → FUEL', x);
  const pulse = state.fx.reactorPulse;
  text(ctx, `${Math.floor(state.data)}`, x, 40, { size: 20, weight: 'bold', color: pulse > 0 ? COLORS.amberSoft : COLORS.teal });
  text(ctx, `≈${Math.round(state.data * stats.reactorRatio)}F`, x + 54, 39, { size: 11, color: COLORS.dim });
  x += 116;
  // HULL
  label(ctx, 'HULL', x);
  bar(ctx, x, 24, 84, 12, ship.hull, stats.hull, ship.hull < stats.hull * 0.3 ? COLORS.red : '#7fb8ff');
  text(ctx, `${Math.round(ship.hull)}`, x + 90, 35, { size: 13, weight: 'bold' });
  x += 128;
  // PROBES
  label(ctx, 'PROBES', x);
  for (let i = 0; i < stats.probes; i += 1) {
    ctx.fillStyle = i < ship.probes ? COLORS.violet : 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.moveTo(x + 5 + i * 10, 25);
    ctx.lineTo(x + 9 + i * 10, 35);
    ctx.lineTo(x + 1 + i * 10, 35);
    ctx.closePath();
    ctx.fill();
  }
  x += Math.max(70, stats.probes * 10 + 12);
  // DAY
  label(ctx, 'DAY · LIFE SUPPORT', x);
  const late = state.day > stats.missionDays * 0.8;
  bar(ctx, x, 24, 96, 12, state.day, stats.missionDays, late ? COLORS.red : '#c9d6e8');
  text(ctx, `${Math.floor(state.day)}/${stats.missionDays}`, x + 102, 35, { size: 13, weight: 'bold', color: late ? COLORS.red : COLORS.ink });
  x += 176;
  // CODEX
  const kinds = Object.keys(state.codex).length + Object.keys(state.anomalyCodex).length;
  label(ctx, 'CODEX', x);
  text(ctx, `${kinds}/${CODEX_TOTAL}`, x, 40, { size: 18, weight: 'bold', color: COLORS.amberSoft });
  x += 74;

  // Tabs.
  let tx = width - TABS.length * 62 - 8;
  for (const tab of TABS) {
    button(ctx, tab.id, `${tab.label}`, tx, 10, 58, 22, { hot: screen === tab.screen, size: 11 });
    text(ctx, `[${tab.key}]`, tx + 29, 46, { size: 10, align: 'center', color: COLORS.dim });
    tx += 62;
  }
}

export function tabScreen(id) {
  const tab = TABS.find((t) => t.id === id);
  return tab ? tab.screen : null;
}
