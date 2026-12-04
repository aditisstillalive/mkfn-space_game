// The survey scanner and the probes. Hold SPACE near an uncharted body to scan it: the arc fills,
// the body is charted, and it pays DATA scaled by novelty (first of its class pays triple) and by
// the region's yield. A charted body may show surface sites; P sends a probe to the nearest one.
import { NOVELTY, SCAN } from '../config.js';
import { BODY_CLASS_BY_ID } from '../data/bodyClasses.js';
import { ANOMALY_BY_ID } from '../data/anomalies.js';
import { MODULES } from '../data/modules.js';
import { REGIONS } from '../data/regions.js';
import { createRandom } from './random.js';
import { shipStats, raiseModuleTier } from './shipStats.js';
import { addLog } from './logbook.js';
import { noteContractEvent } from './contracts.js';
import { bodyPosition, currentSystem } from './orbits.js';

/** Distance from the ship to a body's surface. */
function surfaceDistance(state, body) {
  const p = bodyPosition(body);
  return Math.hypot(p.x - state.ship.x, p.y - state.ship.y) - body.radius;
}

/** The nearest body in scanner reach that still has something to give, or null. */
export function findScanTarget(state) {
  const range = shipStats(state).scanRange;
  let best = null;
  let bestDistance = Infinity;
  for (const body of currentSystem(state).bodies) {
    if (body.scanned) continue;
    const d = surfaceDistance(state, body);
    if (d < range && d < bestDistance) {
      best = body;
      bestDistance = d;
    }
  }
  return best;
}

/** Physical readings for the discovery card, fixed per body. */
export function bodyTraits(body) {
  const cls = BODY_CLASS_BY_ID[body.classId];
  const rand = createRandom(body.seed);
  const gravity = (body.radius / 60) * rand.range(0.6, 1.3) * (cls.family === 'giant' ? 2.2 : 1);
  const hot = cls.family === 'hot' ? 500 : cls.family === 'ice' ? -170 : cls.family === 'giant' ? -110 : 10;
  const temperature = Math.round(hot + rand.range(-60, 60));
  const day = rand.range(6, 90);
  return [
    `GRAVITY ${gravity.toFixed(2)} g`,
    `SURFACE ${temperature > 0 ? '+' : ''}${temperature} °C`,
    `DAY ${day.toFixed(1)} h`,
    cls.atmo ? 'ATMOSPHERE PRESENT' : 'NO ATMOSPHERE',
  ];
}

export function stepScan(state, holding, dt) {
  const scan = state.scan;
  const target = findScanTarget(state);
  if (target !== scan.target) {
    scan.target = target;
    scan.progress = 0;
  }
  if (!target || !holding) {
    scan.active = false;
    scan.progress = Math.max(0, scan.progress - dt * 0.8);
    return;
  }
  scan.active = true;
  scan.progress += dt / shipStats(state).scanTime;
  if (scan.progress >= 1) completeScan(state, target);
}

export function completeScan(state, body) {
  const cls = BODY_CLASS_BY_ID[body.classId];
  const system = currentSystem(state);
  const region = REGIONS[system.region];
  const seen = state.codex[cls.id] ?? 0;
  const novelty = NOVELTY[Math.min(seen, NOVELTY.length - 1)];
  const data = Math.round(cls.data * novelty * region.yield);
  body.scanned = true;
  state.codex[cls.id] = seen + 1;
  state.data += data;
  state.stats.dataEarned += data;
  state.stats.scans += 1;
  state.scan.progress = 0;
  state.scan.target = null;
  const first = seen === 0;
  const at = bodyPosition(body);
  addPopup(state, at.x, at.y - body.radius, first ? `★ NEW KIND +${data} DATA` : `+${data} DATA`, first ? '#ffd36b' : '#7dffcf', body.radius);
  state.card = { kind: 'body', bodyId: body.id, classId: cls.id, name: body.name, title: cls.name, data, novelty, first, sites: body.sites.length, traits: bodyTraits(body), note: cls.note, age: 0 };
  addLog(state, first ? 'first' : 'discovery', `${first ? 'NEW KIND' : 'Charted'} ${cls.name} — ${body.name} +${data} DATA${body.sites.length ? ` · ${body.sites.length} site${body.sites.length > 1 ? 's' : ''}` : ''}`);
  state.events.push(first ? 'first' : 'discovery');
  noteContractEvent(state, { type: 'scan', family: cls.family, classId: cls.id, first });
  if (cls.id === 'lantern') state.ending = 'lantern';
}

/** A floating label and burst ring over a find, drawn by views/flightView.js. */
export function addPopup(state, x, y, label, color, ring) {
  state.popups ??= [];
  state.popups.push({ x, y, label, color, ring, age: 0 });
}

// ---- probes ----

/** The nearest charted body in reach with an unprobed site, and that site's index. */
export function findProbeTarget(state) {
  const range = shipStats(state).scanRange * 1.6;
  let best = null;
  for (const body of currentSystem(state).bodies) {
    if (!body.scanned) continue;
    const site = body.sites.findIndex((s) => !s.probed);
    if (site < 0) continue;
    const d = surfaceDistance(state, body);
    if (d < range && (!best || d < best.distance)) best = { body, site, distance: d };
  }
  return best;
}

export function launchProbe(state) {
  if (state.ship.probes <= 0) return false;
  const target = findProbeTarget(state);
  if (!target || state.probesInFlight.some((p) => p.bodyId === target.body.id && p.site === target.site)) return false;
  state.ship.probes -= 1;
  const a = state.ship.angle;
  state.probesInFlight.push({ x: state.ship.x, y: state.ship.y, vx: state.ship.vx + Math.cos(a) * 120, vy: state.ship.vy + Math.sin(a) * 120, bodyId: target.body.id, site: target.site, t: 0 });
  state.events.push('probe');
  return true;
}

export function stepProbes(state, dt) {
  const bodies = currentSystem(state).bodies;
  for (const probe of state.probesInFlight) {
    const body = bodies.find((b) => b.id === probe.bodyId);
    if (!body) {
      probe.done = true;
      continue;
    }
    probe.t += dt;
    const p = bodyPosition(body);
    const dx = p.x - probe.x;
    const dy = p.y - probe.y;
    const d = Math.max(1e-6, Math.hypot(dx, dy)); // a probe exactly on the centre must not go NaN
    // Homing: steer toward the body, faster as the flight goes on.
    const want = 260 + probe.t * 220;
    probe.vx += ((dx / d) * want - probe.vx) * Math.min(1, dt * 3);
    probe.vy += ((dy / d) * want - probe.vy) * Math.min(1, dt * 3);
    probe.x += probe.vx * dt;
    probe.y += probe.vy * dt;
    if (d < body.radius + 4 || probe.t > SCAN.probeSeconds * 4) {
      probe.done = true;
      resolveSite(state, body, probe.site);
    }
  }
  state.probesInFlight = state.probesInFlight.filter((p) => !p.done);
}

function revealHidden(state, count) {
  const here = currentSystem(state);
  const hidden = state.galaxy.systems.filter((s) => s.hidden).sort((a, b) => Math.hypot(a.x - here.x, a.y - here.y) - Math.hypot(b.x - here.x, b.y - here.y));
  const revealed = hidden.slice(0, count);
  for (const s of revealed) {
    s.hidden = false;
    s.charted = true;
  }
  // With nothing hidden left nearby, the fragment charts unvisited systems' contents instead.
  if (revealed.length < count) {
    const unknown = state.galaxy.systems.filter((s) => !s.visited && !s.charted && !s.hidden).sort((a, b) => Math.hypot(a.x - here.x, a.y - here.y) - Math.hypot(b.x - here.x, b.y - here.y));
    for (const s of unknown.slice(0, count - revealed.length)) s.charted = true;
  }
  state.fx.chartPing = 1;
  return revealed.length;
}

export function resolveSite(state, body, index) {
  const site = body.sites[index];
  if (!site || site.probed) return;
  site.probed = true;
  const anomaly = ANOMALY_BY_ID[site.anomaly];
  const system = currentSystem(state);
  const region = REGIONS[system.region];
  const seen = state.anomalyCodex[anomaly.id] ?? 0;
  state.anomalyCodex[anomaly.id] = seen + 1;
  const data = Math.round(anomaly.data * region.yield * (seen === 0 ? 2 : 1));
  state.data += data;
  state.stats.dataEarned += data;
  state.stats.sites += 1;
  const stats = shipStats(state);
  let effect = '';
  if (anomaly.effect === 'fuel') {
    state.ship.fuel = Math.min(stats.tank, state.ship.fuel + anomaly.amount);
    effect = `+${anomaly.amount} FUEL`;
  } else if (anomaly.effect === 'hull') {
    state.ship.hull = Math.min(stats.hull, state.ship.hull + anomaly.amount);
    effect = `+${anomaly.amount} HULL`;
  } else if (anomaly.effect === 'probe') {
    state.ship.probes = Math.min(stats.probes, state.ship.probes + anomaly.amount);
    effect = `+${anomaly.amount} PROBES`;
  } else if (anomaly.effect === 'chart') {
    const found = revealHidden(state, anomaly.amount);
    effect = found > 0 ? `${found} HIDDEN SYSTEM${found > 1 ? 'S' : ''} ON CHART` : 'CHART UPDATED';
    addLog(state, 'chart', `Chart fragment: ${effect.toLowerCase()}`);
  } else if (anomaly.effect === 'blueprint') {
    const mod = MODULES.filter((m) => (state.modules[m.id] ?? 0) < 3).sort((a, b) => a.cost[state.modules[a.id] ?? 0] - b.cost[state.modules[b.id] ?? 0])[0];
    if (mod) effect = `FREE ${mod.name.toUpperCase()} MK${raiseModuleTier(state, mod.id)}`;
  }
  const at = bodyPosition(body);
  addPopup(state, at.x, at.y, `${anomaly.name.toUpperCase()} +${data}${effect ? ` · ${effect}` : ''}`, '#d8a6ff', body.radius * 0.5);
  state.card = { kind: 'site', bodyId: body.id, anomalyId: anomaly.id, name: body.name, title: anomaly.name, data, first: seen === 0, effect, note: anomaly.note, traits: [], age: 0 };
  addLog(state, 'site', `Probe: ${anomaly.name} on ${body.name} +${data} DATA${effect ? ` · ${effect}` : ''}`);
  state.events.push('site');
  noteContractEvent(state, { type: 'probe', region: system.region });
}
