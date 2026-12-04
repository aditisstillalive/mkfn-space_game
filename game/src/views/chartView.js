// The star chart: 64 systems in five regions, the route flown, drive range, and a priced jump plot.
import { VIEW } from '../config.js';
import { REGIONS } from '../data/regions.js';
import { BODY_CLASSES, BODY_CLASS_BY_ID } from '../data/bodyClasses.js';
import { paintBackdrop } from '../art/backdrop.js';
import { CHART } from '../sim/galaxy.js';
import { shipStats } from '../sim/shipStats.js';
import { chartDistance, jumpCost } from '../sim/jumpDrive.js';
import { currentSystem } from '../sim/orbits.js';
import { drawStatusRail, RAIL_HEIGHT } from '../ui/statusRail.js';
import { drawLogPanel } from '../ui/logPanel.js';
import { COLORS, FONT, button, circle, panel, text } from '../ui/widgets.js';

const MAP = { x: 12, y: RAIL_HEIGHT + 8, w: 936, h: 560 };
const SCALE = Math.min(MAP.w / CHART.width, MAP.h / CHART.height);
const OFFSET_Y = MAP.y + (MAP.h - CHART.height * SCALE) / 2;

/** True when a point on the chart sits close enough to the region header band to crowd it. */
function nearTop(p) {
  return p.y < MAP.y + 110;
}

export function chartToScreen(system) {
  return { x: MAP.x + system.x * SCALE, y: OFFSET_Y + system.y * SCALE };
}

/** The visible system nearest the logical point, within 16 px, or null. */
export function systemAtPoint(state, x, y) {
  let best = null;
  let bestD = 16;
  for (const s of state.galaxy.systems) {
    if (s.hidden) continue;
    const p = chartToScreen(s);
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) {
      best = s;
      bestD = d;
    }
  }
  return best;
}

export function drawChart(ctx, state, view, time) {
  ctx.drawImage(paintBackdrop(state.seed * 7 + 99, '#3a5a8a', VIEW.width, VIEW.height), 0, 0);
  const here = currentSystem(state);
  const stats = shipStats(state);
  const systems = state.galaxy.systems;

  ctx.save();
  ctx.beginPath();
  ctx.rect(MAP.x, MAP.y, MAP.w, MAP.h);
  ctx.clip();
  // Region bands.
  for (const region of REGIONS) {
    const x0 = MAP.x + (130 + region.from * 1950) * SCALE;
    const x1 = MAP.x + Math.min(CHART.width, 130 + region.to * 1950) * SCALE;
    ctx.fillStyle = `${region.tint}0d`;
    ctx.fillRect(x0, MAP.y, x1 - x0, MAP.h);
    ctx.strokeStyle = `${region.tint}40`;
    ctx.beginPath();
    ctx.moveTo(x1, MAP.y);
    ctx.lineTo(x1, MAP.y + MAP.h);
    ctx.stroke();
    text(ctx, region.name.toUpperCase(), (x0 + x1) / 2, MAP.y + 18, { size: 12, align: 'center', weight: 'bold', color: region.tint });
    text(ctx, `YIELD x${region.yield}`, (x0 + x1) / 2, MAP.y + 33, { size: 10, align: 'center', color: COLORS.dim });
  }

  // Range ring.
  const hp = chartToScreen(here);
  ctx.setLineDash([5, 6]);
  ctx.lineWidth = 1.2;
  circle(ctx, hp.x, hp.y, stats.jumpRange * SCALE, null, 'rgba(255,176,32,0.6)');
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255,176,32,0.05)';
  ctx.fill();

  // Lanes between visible neighbours within the base range, faint.
  ctx.strokeStyle = 'rgba(140,170,220,0.10)';
  ctx.lineWidth = 1;
  for (let i = 0; i < systems.length; i += 1) {
    for (let j = i + 1; j < systems.length; j += 1) {
      const a = systems[i];
      const b = systems[j];
      if (a.hidden || b.hidden || chartDistance(a, b) > 200) continue;
      const pa = chartToScreen(a);
      const pb = chartToScreen(b);
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.stroke();
    }
  }

  // The voyage so far.
  ctx.strokeStyle = COLORS.amber;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  state.route.forEach((id, i) => {
    const p = chartToScreen(systems[id]);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.stroke();

  // Plotted jump.
  const target = view.chartTarget != null ? systems[view.chartTarget] : null;
  let cost = null;
  if (target && !target.hidden && target.id !== here.id) {
    cost = jumpCost(state, target);
    const tp = chartToScreen(target);
    ctx.setLineDash([8, 5]);
    ctx.lineDashOffset = -time * 20;
    ctx.strokeStyle = cost.ok ? COLORS.teal : COLORS.red;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hp.x, hp.y);
    ctx.lineTo(tp.x, tp.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;
    // The price tag sits above the target, clear of the route line and the other labels.
    const mx = Math.min(MAP.x + MAP.w - 80, Math.max(MAP.x + 80, tp.x));
    const my = nearTop(tp) ? tp.y + 36 : tp.y - 30;
    ctx.fillStyle = 'rgba(6,10,20,0.85)';
    ctx.fillRect(mx - 74, my - 14, 148, 20);
    text(ctx, `−${Math.round(cost.fuel)} FUEL · ${Math.round(cost.days)} DAYS`, mx, my + 1, { size: 11, align: 'center', weight: 'bold', color: cost.ok ? COLORS.teal : COLORS.red });
  }

  // Systems. Price tags are remembered so the TALLYHAND label can keep clear of them.
  const tags = [];
  for (const s of systems) {
    if (s.hidden) continue;
    const p = chartToScreen(s);
    const inRange = chartDistance(here, s) <= stats.jumpRange;
    const r = s.lantern ? 7 : s.home ? 5 : 3.5 + s.star.radius / 60;
    const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * (s.lantern ? 6 : 3));
    glow.addColorStop(0, `${s.star.glow}aa`);
    glow.addColorStop(1, `${s.star.glow}00`);
    circle(ctx, p.x, p.y, r * (s.lantern ? 6 + Math.sin(time * 2) : 3), glow);
    circle(ctx, p.x, p.y, r, s.visited || s.charted ? s.star.color : 'rgba(150,165,190,0.75)');
    if (s.visited) {
      ctx.lineWidth = 1.5;
      circle(ctx, p.x, p.y, r + 3.5, null, COLORS.amber);
    } else if (inRange) {
      ctx.lineWidth = 1;
      circle(ctx, p.x, p.y, r + 3.5, null, 'rgba(125,255,207,0.7)');
    }
    if (s.charted && !s.visited) {
      // A chart fragment's reveal: cyan pulse ring for the newly visible.
      circle(ctx, p.x, p.y, r + 7, null, `rgba(157,240,255,${0.4 + 0.4 * Math.sin(time * 4)})`);
    }
    const known = s.visited || s.charted;
    const label = s.visited ? `${s.name} ${s.bodies.filter((b) => b.scanned).length}/${s.bodies.length}` : known ? `${s.name} ·${s.bodies.length}` : s.lantern ? 'THE LANTERN' : '?';
    if (inRange && !s.visited && s.id !== here.id && s !== target) {
      // Every reachable star carries its price: fuel and days are what make a route a choice.
      const c = jumpCost(state, s);
      tags.push({ x: p.x - 24, y: p.y + r + 4, w: 48, h: 11 });
      text(ctx, `${Math.round(c.fuel)}F ${Math.round(c.days)}d`, p.x, p.y + r + 13, { size: 9, align: 'center', weight: 'bold', color: c.affordable ? COLORS.amberSoft : COLORS.red });
    }
    const flip = p.x > MAP.x + MAP.w - 110;
    if (s.visited || known || s.lantern || inRange || s === target) text(ctx, label, flip ? p.x - r - 5 : p.x + r + 5, p.y - 4, { align: flip ? 'right' : 'left', size: s.lantern ? 12 : 10, weight: s.lantern ? 'bold' : 'normal', color: s.lantern ? COLORS.amberSoft : s.visited ? COLORS.ink : known ? '#9df0ff' : COLORS.dim });
  }

  // Ship marker on the current system: above the star, or below it when the region band is close.
  const below = nearTop(hp);
  ctx.save();
  ctx.translate(hp.x, below ? hp.y + 16 : hp.y - 16);
  if (below) ctx.scale(1, -1);
  ctx.fillStyle = COLORS.amber;
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.lineTo(-6, -2);
  ctx.lineTo(6, -2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  const ly = below ? hp.y + 32 : hp.y - 22;
  const clear = (x) => !tags.some((t) => x - 28 < t.x + t.w && x + 28 > t.x && ly - 9 < t.y + t.h && ly + 2 > t.y);
  const lx = [hp.x, hp.x + 34, hp.x - 34, hp.x + 60, hp.x - 60].find(clear) ?? hp.x;
  text(ctx, 'TALLYHAND', lx, ly, { size: 10, align: 'center', weight: 'bold', color: COLORS.amber });
  drawLegend(ctx, MAP.x + 10, MAP.y + MAP.h - 12);
  ctx.restore();

  drawVoyageStrip(ctx, state, 12, MAP.y + MAP.h + 8, 936, VIEW.height - (MAP.y + MAP.h + 8) - 10);
  drawTargetPanel(ctx, state, target, cost, 962, RAIL_HEIGHT + 8, 310, 300);
  drawLogPanel(ctx, state, 962, RAIL_HEIGHT + 316, 310, VIEW.height - RAIL_HEIGHT - 326);
  drawStatusRail(ctx, state, 'chart', VIEW.width, time);
}

/** What each ring and line on the chart means, each swatch drawn in its own colour. */
const LEGEND = [
  { label: 'route flown', color: COLORS.amber, mark: 'line' },
  { label: 'visited', color: COLORS.amber, mark: 'ring' },
  { label: 'green: in drive range', color: 'rgba(125,255,207,0.9)', mark: 'ring' },
  { label: 'cyan pulse: revealed by a chart fragment', color: '#9df0ff', mark: 'ring' },
  { label: 'dashed: jump range', color: 'rgba(255,176,32,0.8)', mark: 'dash' },
];

function drawLegend(ctx, x, y) {
  ctx.fillStyle = 'rgba(6,10,20,0.85)';
  ctx.fillRect(x - 6, y - 13, 760, 20);
  let lx = x;
  for (const item of LEGEND) {
    ctx.strokeStyle = item.color;
    ctx.lineWidth = item.mark === 'line' ? 2.5 : 1.5;
    ctx.setLineDash(item.mark === 'dash' ? [4, 3] : []);
    ctx.beginPath();
    if (item.mark === 'ring') ctx.arc(lx + 6, y - 3, 5, 0, Math.PI * 2);
    else {
      ctx.moveTo(lx, y - 3);
      ctx.lineTo(lx + 14, y - 3);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, item.label, lx + 19, y + 1, { size: 10, color: COLORS.dim });
    ctx.font = `10px ${FONT}`;
    lx += 34 + ctx.measureText(item.label).width;
  }
}

function drawTargetPanel(ctx, state, target, cost, x, y, w, h) {
  panel(ctx, x, y, w, h, 'JUMP PLOT');
  if (!target || target.hidden) {
    text(ctx, 'Click a star to plot a jump.', x + 12, y + 44, { size: 12, color: COLORS.dim });
    text(ctx, 'Green ring: within drive range.', x + 12, y + 64, { size: 12, color: COLORS.dim });
    text(ctx, 'Deeper regions pay more DATA.', x + 12, y + 84, { size: 12, color: COLORS.dim });
    return;
  }
  const region = REGIONS[target.region];
  text(ctx, target.lantern ? 'THE LANTERN' : target.name.toUpperCase(), x + 12, y + 46, { size: 18, weight: 'bold', color: target.lantern ? COLORS.amberSoft : COLORS.ink });
  text(ctx, `${target.star.name} · ${region.name}`, x + 12, y + 66, { size: 12, color: region.tint });
  const known = target.visited || target.charted;
  text(ctx, known ? `${target.bodies.length} WORLDS ON RECORD` : 'CONTENTS UNKNOWN', x + 12, y + 90, { size: 12, weight: 'bold', color: known ? '#9df0ff' : COLORS.dim });
  if (known) {
    let px = x + 12;
    for (const body of target.bodies) {
      const cls = BODY_CLASS_BY_ID[body.classId];
      circle(ctx, px + 8, y + 108, 6 + body.radius / 40, body.scanned ? cls.colors[1] : '#58647a');
      px += 26;
    }
  }
  text(ctx, `YIELD x${region.yield} · HAZARD ${Math.round(region.hazard * 100)}%${target.belt ? ' · BELT' : ''}${target.star.radiation ? ' · RADIATION' : ''}`, x + 12, y + 140, { size: 11, color: COLORS.dim, maxWidth: w - 24 });
  if (cost) {
    text(ctx, 'FUEL', x + 12, y + 168, { size: 10, color: COLORS.dim });
    text(ctx, `−${Math.round(cost.fuel)}`, x + 12, y + 190, { size: 20, weight: 'bold', color: cost.affordable ? COLORS.amber : COLORS.red });
    text(ctx, 'DAYS', x + 100, y + 168, { size: 10, color: COLORS.dim });
    text(ctx, `${Math.round(cost.days)}`, x + 100, y + 190, { size: 20, weight: 'bold' });
    text(ctx, 'DISTANCE', x + 170, y + 168, { size: 10, color: COLORS.dim });
    text(ctx, `${Math.round(cost.distance)}/${shipStats(state).jumpRange}`, x + 170, y + 190, { size: 16, weight: 'bold', color: cost.inRange ? COLORS.ink : COLORS.red });
    const why = !cost.inRange ? 'OUT OF DRIVE RANGE — UPGRADE THE FOLD DRIVE' : !cost.affordable ? 'NOT ENOUGH FUEL — SCAN, THEN BURN DATA (R)' : cost.wellPenalty ? 'INSIDE GRAVITY WELL: +50% FUEL' : 'CLEAR OF THE WELL: BEST PRICE';
    text(ctx, why, x + 12, y + 216, { size: 10, weight: 'bold', color: cost.ok && !cost.wellPenalty ? COLORS.teal : COLORS.red, maxWidth: w - 24 });
    button(ctx, 'jump', cost.ok ? 'JUMP  [J]' : 'CANNOT JUMP', x + 12, y + 232, w - 24, 34, { enabled: cost.ok, hot: cost.ok, color: COLORS.teal });
  } else if (target.id === state.systemId) {
    text(ctx, 'You are here.', x + 12, y + 180, { size: 13, color: COLORS.amber });
  }
}

function drawVoyageStrip(ctx, state, x, y, w, h) {
  const systems = state.galaxy.systems;
  const visible = systems.filter((s) => !s.hidden).length;
  const hidden = systems.length - visible;
  const visited = systems.filter((s) => s.visited).length;
  panel(ctx, x, y, w, h, `VOYAGE · ${visited}/${systems.length} SYSTEMS VISITED · ${hidden} STILL HIDDEN · ${state.stats.jumps} JUMPS · ${Math.round(state.stats.distance)} CHART UNITS`);
  const colW = (w - 24) / REGIONS.length;
  REGIONS.forEach((region, i) => {
    const cx = x + 12 + i * colW;
    const inRegion = systems.filter((s) => s.region === region.id);
    const been = inRegion.filter((s) => s.visited).length;
    const bodies = inRegion.reduce((n, s) => n + s.bodies.length, 0);
    const charted = inRegion.reduce((n, s) => n + s.bodies.filter((b) => b.scanned).length, 0);
    text(ctx, region.name.toUpperCase(), cx, y + 46, { size: 12, weight: 'bold', color: region.tint });
    text(ctx, `${been}/${inRegion.length} systems`, cx, y + 66, { size: 11, color: COLORS.ink });
    text(ctx, `${charted}/${bodies} worlds charted`, cx, y + 82, { size: 11, color: COLORS.dim });
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(cx, y + 92, colW - 24, 6);
    ctx.fillStyle = region.tint;
    ctx.fillRect(cx, y + 92, (colW - 24) * (bodies ? charted / bodies : 0), 6);
    // Kinds native to this region: the reason to go there at all.
    const native = BODY_CLASSES.filter((c) => c.region === region.id && c.weight > 0);
    const found = native.filter((c) => state.codex[c.id]).length;
    text(ctx, `${found}/${native.length} native kinds found`, cx, y + 116, { size: 11, color: found ? COLORS.amberSoft : COLORS.dim });
    native.forEach((c, k) => {
      circle(ctx, cx + 5 + k * 13, y + 131, 4.5, state.codex[c.id] ? c.colors[1] : 'rgba(255,255,255,0.12)');
    });
  });
}
