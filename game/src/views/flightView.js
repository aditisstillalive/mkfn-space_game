// The flight screen: the current system seen from the ship's camera. Draws the backdrop, orbits,
// asteroid belt, star, worlds with their surface sites, probes, the ship with its exhaust, trail
// and velocity vector, the scan beam and progress arc, and the console around it: telemetry,
// log, contracts, system minimap and the discovery card.
import { VIEW, SYSTEM_RADIUS } from '../config.js';
import { BODY_CLASS_BY_ID } from '../data/bodyClasses.js';
import { ANOMALY_BY_ID } from '../data/anomalies.js';
import { REGIONS } from '../data/regions.js';
import { paintBackdrop, drawParallaxStars } from '../art/backdrop.js';
import { drawStar } from '../art/starPainter.js';
import { drawBody } from '../art/planetPainter.js';
import { drawShip } from '../art/shipSprite.js';
import { drawParticles } from '../art/particles.js';
import { drawSiteGlyph } from '../art/siteGlyph.js';
import { createRandom } from '../sim/random.js';
import { bodyPosition, currentSystem } from '../sim/orbits.js';
import { shipStats } from '../sim/shipStats.js';
import { findProbeTarget } from '../sim/scanner.js';
import { GRAVITY_WELL, insideWell } from '../sim/jumpDrive.js';
import { drawStatusRail, RAIL_HEIGHT } from '../ui/statusRail.js';
import { drawLogPanel } from '../ui/logPanel.js';
import { drawContractsPanel } from '../ui/contractsPanel.js';
import { drawDiscoveryCard } from '../ui/discoveryCard.js';
import { COLORS, FONT, keycap, panel, text } from '../ui/widgets.js';

const CENTER = { x: 478, y: 430 };
const SIDE_X = 962;

export function drawFlight(ctx, state, view, time) {
  const system = currentSystem(state);
  const region = REGIONS[system.region];
  const ship = state.ship;
  const zoom = view.zoom;
  // The camera leads the ship along its velocity, so you see where you are drifting; with a scan
  // lock it frames the ship and its target together.
  let focusX = ship.x + ship.vx * 0.6;
  let focusY = ship.y + ship.vy * 0.6;
  if (state.scan.target) {
    const t = bodyPosition(state.scan.target);
    focusX = ship.x * 0.5 + t.x * 0.5;
    focusY = ship.y * 0.5 + t.y * 0.5;
  }
  view.camX += (focusX - view.camX) * 0.08;
  view.camY += (focusY - view.camY) * 0.08;
  if (view.snap) {
    view.camX = focusX;
    view.camY = focusY;
    view.snap = false;
  }
  const toScreen = (x, y) => ({ x: CENTER.x + (x - view.camX) * zoom, y: CENTER.y + (y - view.camY) * zoom });

  const backdrop = paintBackdrop(state.seed * 131 + system.id, region.tint, 1500, 960);
  const bx = -110 - ((view.camX * 0.02) % 100);
  const by = -80 - ((view.camY * 0.02) % 70);
  ctx.drawImage(backdrop, bx, by);
  drawParallaxStars(ctx, system.id + 5, view.camX, view.camY, 0.12, VIEW.width, VIEW.height, 120);
  drawParallaxStars(ctx, system.id + 9, view.camX, view.camY, 0.3, VIEW.width, VIEW.height, 60);

  const sun = toScreen(0, 0);
  // Gravity well and system edge.
  ctx.setLineDash([6, 8]);
  ctx.strokeStyle = insideWell(state) ? 'rgba(255,120,80,0.45)' : 'rgba(255,176,32,0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, GRAVITY_WELL * zoom, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(143,196,255,0.18)';
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, SYSTEM_RADIUS * zoom, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  const wellLabel = toScreen(0, -GRAVITY_WELL - 30);
  text(ctx, 'GRAVITY WELL · JUMPS FROM INSIDE COST +50% FUEL', wellLabel.x, wellLabel.y, { size: 10, align: 'center', color: 'rgba(255,176,32,0.6)' });

  // Orbits.
  for (const body of system.bodies) {
    ctx.strokeStyle = body.scanned ? 'rgba(125,255,207,0.16)' : 'rgba(180,200,230,0.12)';
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, body.orbit * zoom, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (system.belt) drawBelt(ctx, system, toScreen, zoom, time);
  drawStar(ctx, system.star, sun.x, sun.y, system.star.radius * zoom, time);

  const stats = shipStats(state);
  for (const body of system.bodies) drawWorld(ctx, state, body, toScreen, zoom, time, stats);

  for (const probe of state.probesInFlight) {
    const p = toScreen(probe.x, probe.y);
    ctx.fillStyle = COLORS.violet;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(216,166,255,0.5)';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x - probe.vx * 0.06 * zoom, p.y - probe.vy * 0.06 * zoom);
    ctx.stroke();
  }

  // Trail: where the ship has drifted.
  const trail = ship.trail;
  ctx.lineWidth = 1.5;
  for (let i = 2; i < trail.length; i += 2) {
    const a = toScreen(trail[i - 2], trail[i - 1]);
    const b = toScreen(trail[i], trail[i + 1]);
    ctx.strokeStyle = `rgba(143,196,255,${(i / trail.length) * 0.5})`;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  drawParticles(ctx, view.particles, toScreen, zoom);

  drawPopups(ctx, state, toScreen, zoom);
  const s = toScreen(ship.x, ship.y);
  if (state.scan.target) drawScanBeam(ctx, state, s, toScreen, zoom, time);
  drawVelocity(ctx, ship, s);
  drawShip(ctx, s.x, s.y, ship.angle, Math.max(0.9, zoom * 2.1), { thrust: ship.thrusting, retro: ship.retroing, flicker: Math.abs(Math.sin(time * 40)), scanning: state.scan.active, time });
  drawOffscreenMarkers(ctx, state, system, toScreen);

  if (state.fx.hit > 0) {
    ctx.fillStyle = `rgba(255,60,40,${state.fx.hit * 0.25})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  if (state.fx.jumpFlash > 0) {
    ctx.fillStyle = `rgba(220,240,255,${state.fx.jumpFlash * 0.8})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  // Console.
  drawStatusRail(ctx, state, 'flight', VIEW.width, time);
  drawLogPanel(ctx, state, SIDE_X, RAIL_HEIGHT + 8, 310, 352);
  drawContractsPanel(ctx, state, SIDE_X, RAIL_HEIGHT + 368, 310, 130);
  drawMinimap(ctx, state, system, SIDE_X, RAIL_HEIGHT + 506, 310, 232, time);
  drawTelemetry(ctx, state, stats, 12, VIEW.height - 132, time);
  drawDiscoveryCard(ctx, state, 12, RAIL_HEIGHT + 10);
}

function drawBelt(ctx, system, toScreen, zoom, time) {
  const rand = createRandom(system.id * 7919 + 3);
  const n = Math.round(220 * system.belt.density + 120);
  for (let i = 0; i < n; i += 1) {
    const a = rand.range(0, Math.PI * 2) + time * 0.01;
    const r = system.belt.radius + rand.range(-0.5, 0.5) * system.belt.width;
    const p = toScreen(Math.cos(a) * r, Math.sin(a) * r);
    if (p.x < -10 || p.y < -10 || p.x > VIEW.width + 10 || p.y > VIEW.height + 10) continue;
    const size = rand.range(1.5, 6) * zoom * 1.4;
    ctx.fillStyle = rand.chance(0.5) ? '#6b625a' : '#8f857a';
    ctx.beginPath();
    ctx.moveTo(p.x + size, p.y);
    ctx.lineTo(p.x + size * 0.2, p.y + size * 0.9);
    ctx.lineTo(p.x - size * 0.9, p.y + size * 0.3);
    ctx.lineTo(p.x - size * 0.5, p.y - size * 0.8);
    ctx.closePath();
    ctx.fill();
  }
}

function drawWorld(ctx, state, body, toScreen, zoom, time, stats) {
  const p = bodyPosition(body);
  const s = toScreen(p.x, p.y);
  const r = body.radius * zoom;
  if (s.x < -r * 3 || s.y < -r * 3 || s.x > VIEW.width + r * 3 || s.y > VIEW.height + r * 3) return;
  const cls = BODY_CLASS_BY_ID[body.classId];
  const light = Math.atan2(-p.y, -p.x);
  // Giants keep a few small moons: scenery that makes a giant read as a place with its own system.
  const moons = cls.family === 'giant' ? 1 + (body.seed % 3) : 0;
  const moonAt = (m) => {
    const a = time * (0.25 + m * 0.11) + body.seed * 0.001 + m * 2.1;
    const d = r * (body.rings ? 2.6 : 1.7) + m * r * 0.55;
    return { x: s.x + Math.cos(a) * d, y: s.y + Math.sin(a) * d * 0.45, behind: Math.sin(a) < 0, size: Math.max(3, r * (0.09 + m * 0.03)) };
  };
  const moonBody = (m) => ({ classId: m % 2 ? 'frost' : 'chalk', seed: body.seed + m * 101, rings: false, id: `${body.id}-moon${m}` });
  for (let m = 0; m < moons; m += 1) {
    const mo = moonAt(m);
    if (mo.behind) drawBody(ctx, moonBody(m), mo.x, mo.y, mo.size, light);
  }
  drawBody(ctx, body, s.x, s.y, r, light);
  for (let m = 0; m < moons; m += 1) {
    const mo = moonAt(m);
    if (!mo.behind) drawBody(ctx, moonBody(m), mo.x, mo.y, mo.size, light);
  }
  // Sites on charted worlds: probed ones show their glyph, the rest blink.
  if (body.scanned) {
    for (const site of body.sites) {
      const sx = s.x + Math.cos(site.angle) * r * 0.62;
      const sy = s.y + Math.sin(site.angle) * r * 0.62 * 0.8 + site.lat * r * 0.3;
      if (site.probed) drawSiteGlyph(ctx, ANOMALY_BY_ID[site.anomaly], sx, sy, Math.max(6, r * 0.16), time);
      else {
        ctx.strokeStyle = `rgba(216,166,255,${0.5 + 0.5 * Math.sin(time * 5)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sx, sy, 5 + Math.sin(time * 5) * 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = COLORS.violet;
        ctx.fillRect(sx - 1.5, sy - 1.5, 3, 3);
      }
    }
  }
  // Scanner reach ring when this world is close.
  const ship = state.ship;
  const distance = Math.hypot(p.x - ship.x, p.y - ship.y) - body.radius;
  if (!body.scanned && distance < stats.scanRange * 2.2) {
    ctx.setLineDash([3, 6]);
    ctx.strokeStyle = distance < stats.scanRange ? 'rgba(125,255,207,0.55)' : 'rgba(125,255,207,0.2)';
    ctx.beginPath();
    ctx.arc(s.x, s.y, (body.radius + stats.scanRange) * zoom, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Label.
  // Ringed worlds push the label out past the rings' lower limb.
  const ly = s.y + r * (body.rings ? 1.45 : 1) + (state.scan.target === body ? 44 : 18);
  if (body.scanned) {
    text(ctx, cls.name.toUpperCase(), s.x, ly, { size: 12, align: 'center', weight: 'bold', color: COLORS.teal });
    const open = body.sites.filter((x) => !x.probed).length;
    text(ctx, `${body.name}${body.sites.length ? ` · ${open ? `${open} SITE${open > 1 ? 'S' : ''} TO PROBE` : 'SITES DONE'}` : ''}`, s.x, ly + 14, { size: 10, align: 'center', color: open ? COLORS.violet : COLORS.dim });
  } else {
    text(ctx, 'UNCHARTED', s.x, ly, { size: 12, align: 'center', weight: 'bold', color: `rgba(255,211,107,${0.65 + 0.35 * Math.sin(time * 3)})` });
    text(ctx, `${body.name} · ${Math.round(distance)} u`, s.x, ly + 14, { size: 10, align: 'center', color: COLORS.dim });
  }
}

function drawScanBeam(ctx, state, s, toScreen, zoom, time) {
  const body = state.scan.target;
  const p = bodyPosition(body);
  const b = toScreen(p.x, p.y);
  const r = body.radius * zoom;
  const progress = state.scan.progress;
  const a = Math.atan2(b.y - s.y, b.x - s.x);
  // Reticle brackets.
  ctx.strokeStyle = COLORS.teal;
  ctx.lineWidth = 2;
  const k = r + 12;
  for (let i = 0; i < 4; i += 1) {
    const ang = i * (Math.PI / 2) + Math.PI / 4 + time * 0.4;
    ctx.beginPath();
    ctx.arc(b.x, b.y, k, ang - 0.25, ang + 0.25);
    ctx.stroke();
  }
  if (state.scan.active) {
    // The beam: a cone from the dish to the limb.
    const grad = ctx.createLinearGradient(s.x, s.y, b.x, b.y);
    grad.addColorStop(0, 'rgba(125,255,207,0.55)');
    grad.addColorStop(1, 'rgba(125,255,207,0.08)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(b.x + Math.cos(a + Math.PI / 2) * r, b.y + Math.sin(a + Math.PI / 2) * r);
    ctx.lineTo(b.x + Math.cos(a - Math.PI / 2) * r, b.y + Math.sin(a - Math.PI / 2) * r);
    ctx.closePath();
    ctx.fill();
    // Sweep line across the disc.
    const sweep = Math.sin(time * 6) * r;
    ctx.strokeStyle = 'rgba(200,255,235,0.8)';
    ctx.beginPath();
    ctx.moveTo(b.x + Math.cos(a + Math.PI / 2) * sweep - Math.cos(a) * r * 0.9, b.y + Math.sin(a + Math.PI / 2) * sweep - Math.sin(a) * r * 0.9);
    ctx.lineTo(b.x + Math.cos(a + Math.PI / 2) * sweep + Math.cos(a) * r * 0.2, b.y + Math.sin(a + Math.PI / 2) * sweep + Math.sin(a) * r * 0.2);
    ctx.stroke();
  }
  // Progress arc.
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(125,255,207,0.2)';
  ctx.beginPath();
  ctx.arc(b.x, b.y, k + 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = COLORS.teal;
  ctx.beginPath();
  ctx.arc(b.x, b.y, k + 9, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
  ctx.stroke();
  // Readout decoding beside the target.
  const cls = BODY_CLASS_BY_ID[body.classId];
  const rx = b.x + k + 22;
  const ry = b.y - 26;
  const label = state.scan.active ? `SCANNING ${Math.round(progress * 100)}%` : 'HOLD SPACE TO SCAN';
  // A dark plate keeps the readout legible over rings and cloud bands.
  ctx.fillStyle = 'rgba(6,10,20,0.72)';
  ctx.fillRect(rx - 6, ry - 16, 172, 66);
  text(ctx, label, rx, ry, { size: 13, weight: 'bold', color: COLORS.teal });
  const lines = [`MASS ${(body.radius / 10).toFixed(1)} E`, `ALBEDO ${((body.seed % 90) / 100 + 0.1).toFixed(2)}`, `CLASS ${cls.name.toUpperCase()}`];
  // Each line decodes in turn: settled characters in colour, the rest a dim cipher still resolving.
  for (let i = 0; i < lines.length; i += 1) {
    const shown = Math.max(0, Math.min(lines[i].length, Math.floor((progress * 3 - i) * lines[i].length)));
    const settled = lines[i].slice(0, shown);
    text(ctx, settled, rx, ry + 16 + i * 14, { size: 11, color: i === 2 ? COLORS.amberSoft : COLORS.blue });
    if (shown < lines[i].length) {
      const cipher = '▒░▓░▒▒░▓▒░░▒▓░▒░▓▒░▒▒░'.slice((Math.floor(time * 12) + i * 5) % 6).slice(0, lines[i].length - shown);
      text(ctx, cipher, rx + ctx.measureText(settled).width, ry + 16 + i * 14, { size: 11, color: 'rgba(143,196,255,0.35)' });
    }
  }
}

/** Finds land: a burst ring expands off the world and the payout floats up from it. */
function drawPopups(ctx, state, toScreen, zoom) {
  for (const popup of state.popups ?? []) {
    const p = toScreen(popup.x, popup.y);
    const k = popup.age / 3;
    ctx.strokeStyle = popup.color;
    ctx.globalAlpha = Math.max(0, 1 - k * 2.2);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y + popup.ring * zoom, (popup.ring + popup.age * 260) * zoom, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = Math.max(0, 1 - k * k);
    text(ctx, popup.label, p.x, p.y - 14 - popup.age * 26, { size: 15, weight: 'bold', align: 'center', color: popup.color });
    ctx.globalAlpha = 1;
  }
}

function drawVelocity(ctx, ship, s) {
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed < 3) return;
  const len = Math.min(140, speed * 0.55);
  const ux = ship.vx / speed;
  const uy = ship.vy / speed;
  const ex = s.x + ux * len;
  const ey = s.y + uy * len;
  ctx.strokeStyle = 'rgba(143,196,255,0.85)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(s.x, s.y);
  ctx.lineTo(ex, ey);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(143,196,255,0.95)';
  ctx.beginPath();
  ctx.moveTo(ex + ux * 8, ey + uy * 8);
  ctx.lineTo(ex - uy * 5, ey + ux * 5);
  ctx.lineTo(ex + uy * 5, ey - ux * 5);
  ctx.closePath();
  ctx.fill();
  text(ctx, `${Math.round(speed)} m/s`, ex + 10, ey + 4, { size: 11, color: COLORS.blue });
}

function drawOffscreenMarkers(ctx, state, system, toScreen) {
  for (const body of system.bodies) {
    const p = bodyPosition(body);
    const s = toScreen(p.x, p.y);
    if (s.x > 0 && s.x < 950 && s.y > RAIL_HEIGHT && s.y < VIEW.height) continue;
    const a = Math.atan2(s.y - 430, s.x - 478);
    const ex = 478 + Math.cos(a) * 420;
    const ey = 430 + Math.sin(a) * 320;
    const x = Math.max(20, Math.min(940, ex));
    const y = Math.max(RAIL_HEIGHT + 20, Math.min(VIEW.height - 150, ey));
    ctx.fillStyle = body.scanned ? 'rgba(125,255,207,0.6)' : COLORS.amberSoft;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-5, -5);
    ctx.lineTo(-5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    if (!body.scanned) text(ctx, '?', x - Math.cos(a) * 14, y - Math.sin(a) * 14 + 4, { size: 11, align: 'center', weight: 'bold', color: COLORS.amberSoft });
  }
}

function drawMinimap(ctx, state, system, x, y, w, h, time) {
  const charted = system.bodies.filter((b) => b.scanned).length;
  const sites = system.bodies.reduce((n, b) => n + b.sites.length, 0);
  const probed = system.bodies.reduce((n, b) => n + b.sites.filter((s) => s.probed).length, 0);
  panel(ctx, x, y, w, h, `SYSTEM ${system.name.toUpperCase()} · ${system.star.name.toUpperCase()}`);
  const cx = x + w / 2;
  const cy = y + 22 + (h - 50) / 2;
  const scale = (h - 60) / 2 / SYSTEM_RADIUS;
  ctx.fillStyle = system.star.glow;
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fill();
  if (system.belt) {
    ctx.strokeStyle = 'rgba(160,140,120,0.45)';
    ctx.lineWidth = Math.max(2, system.belt.width * scale);
    ctx.beginPath();
    ctx.arc(cx, cy, system.belt.radius * scale, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.lineWidth = 1;
  for (const body of system.bodies) {
    ctx.strokeStyle = 'rgba(180,200,230,0.15)';
    ctx.beginPath();
    ctx.arc(cx, cy, body.orbit * scale, 0, Math.PI * 2);
    ctx.stroke();
    const p = bodyPosition(body);
    const cls = BODY_CLASS_BY_ID[body.classId];
    ctx.fillStyle = body.scanned ? cls.colors[1] : '#58647a';
    ctx.beginPath();
    ctx.arc(cx + p.x * scale, cy + p.y * scale, Math.max(2.5, body.radius * scale * 2.2), 0, Math.PI * 2);
    ctx.fill();
    if (!body.scanned) text(ctx, '?', cx + p.x * scale + 6, cy + p.y * scale - 4, { size: 10, color: COLORS.amberSoft, weight: 'bold' });
  }
  const s = state.ship;
  ctx.fillStyle = COLORS.amber;
  ctx.save();
  ctx.translate(cx + s.x * scale, cy + s.y * scale);
  ctx.rotate(s.angle);
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.lineTo(-4, -4);
  ctx.lineTo(-4, 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  text(ctx, `WORLDS ${charted}/${system.bodies.length} CHARTED · SITES ${probed}/${sites}`, x + 12, y + h - 10, { size: 11, weight: 'bold', color: charted === system.bodies.length ? COLORS.teal : COLORS.ink });
}

/** The voyage's goal as a high-contrast chip at the top of the view, an amber pip pointing east. */
function drawGoal(ctx, label, cx, y, time) {
  ctx.font = `bold 15px ${FONT}`;
  const w = ctx.measureText(label).width + 58;
  const x = cx - w / 2;
  ctx.fillStyle = 'rgba(6,10,20,0.96)';
  ctx.fillRect(x, y, w, 28);
  ctx.strokeStyle = COLORS.amber;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, 27);
  text(ctx, label, x + 14, y + 19, { size: 15, weight: 'bold', color: COLORS.amberSoft });
  // The east pip: a pulsing amber arrowhead, the way to go.
  const px = x + w - 24 + Math.sin(time * 4) * 2;
  ctx.fillStyle = COLORS.amber;
  ctx.beginPath();
  ctx.moveTo(px + 9, y + 14);
  ctx.lineTo(px - 3, y + 6);
  ctx.lineTo(px - 3, y + 22);
  ctx.closePath();
  ctx.fill();
}

function drawTelemetry(ctx, state, stats, x, y, time) {
  const ship = state.ship;
  const w = 470;
  const h = 120;
  // The goal, always in view: how far the Lantern lies, and what the next move should be.
  const here = currentSystem(state);
  const lantern = state.galaxy.systems.find((sys) => sys.lantern);
  const toGo = Math.round(Math.hypot(lantern.x - here.x, lantern.y - here.y));
  const open = here.bodies.filter((b) => !b.scanned).length;
  const next = here.lantern ? 'SCAN THE LANTERN' : open > 0 ? `${open} UNCHARTED HERE` : 'ALL CHARTED · JUMP [M]';
  panel(ctx, x, y, w, h, `TELEMETRY · ${next}`);
  drawGoal(ctx, here.lantern ? 'GOAL: SCAN THE LANTERN' : `GOAL: LANTERN ${toGo} u EAST`, 667, RAIL_HEIGHT + 12, time);
  const speed = Math.hypot(ship.vx, ship.vy);
  const heading = ((ship.angle * 180) / Math.PI + 450) % 360;
  const starDist = Math.hypot(ship.x, ship.y);
  text(ctx, 'VELOCITY', x + 12, y + 40, { size: 10, color: COLORS.dim });
  text(ctx, `${Math.round(speed)} m/s`, x + 12, y + 58, { size: 16, weight: 'bold', color: COLORS.blue });
  text(ctx, 'HEADING', x + 120, y + 40, { size: 10, color: COLORS.dim });
  text(ctx, `${Math.round(heading)}°`, x + 120, y + 58, { size: 16, weight: 'bold' });
  text(ctx, 'STAR DIST', x + 210, y + 40, { size: 10, color: COLORS.dim });
  text(ctx, `${Math.round(starDist)} u`, x + 210, y + 58, { size: 16, weight: 'bold', color: insideWell(state) ? COLORS.red : COLORS.ink });
  text(ctx, 'SCAN REACH', x + 330, y + 40, { size: 10, color: COLORS.dim });
  text(ctx, `${stats.scanRange} u`, x + 330, y + 58, { size: 16, weight: 'bold', color: COLORS.teal });
  // Control hints, with the reactor called out: it is the game.
  let kx = x + 12;
  const ky = y + 84;
  kx = keycap(ctx, 'W', kx, ky);
  kx = keycap(ctx, 'A', kx, ky);
  kx = keycap(ctx, 'D', kx, ky);
  text(ctx, 'thrust/turn', kx, ky, { size: 11, color: COLORS.dim });
  kx += 92;
  kx = keycap(ctx, 'S', kx, ky);
  text(ctx, 'retro', kx, ky, { size: 11, color: COLORS.dim });
  kx += 46;
  kx = keycap(ctx, 'SPACE', kx, ky);
  text(ctx, 'scan', kx, ky, { size: 11, color: COLORS.dim });
  kx += 40;
  kx = keycap(ctx, 'P', kx, ky);
  text(ctx, 'probe', kx, ky, { size: 11, color: findProbeTarget(state) ? COLORS.violet : COLORS.dim });
  let rx = x + 12;
  const ry = y + 106;
  rx = keycap(ctx, 'R', rx, ry);
  const fuelPer = Math.round(20 * stats.reactorRatio);
  const glow = ship.fuel < stats.tank * 0.25 && state.data >= 1;
  text(ctx, `REACTOR: burn 20 DATA → +${fuelPer} FUEL`, rx, ry, { size: 11, weight: 'bold', color: glow && Math.sin(time * 6) > 0 ? COLORS.amberSoft : COLORS.amber });
  rx += 262;
  rx = keycap(ctx, 'M', rx, ry);
  text(ctx, 'chart & jump', rx, ry, { size: 11, color: COLORS.dim });
}
