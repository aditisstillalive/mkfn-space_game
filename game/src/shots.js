// Screenshot scenes behind ?shot=cover|chart|hangar|codex|title|end. Each plays a real voyage
// forward under the game's own rules with a survey autopilot: it charts every world in a system
// (holding the scanner until the arc completes), probes the sites, burns DATA into FUEL when the
// tank runs low, installs modules when it can afford them, and jumps toward the deepest system
// its drive can reach. The same seed always stages the same frame.
import { shipStats } from './sim/shipStats.js';
import { bodyPosition, currentSystem } from './sim/orbits.js';
import { findProbeTarget, launchProbe } from './sim/scanner.js';
import { burnData } from './sim/reactor.js';
import { jumpCost, performJump } from './sim/jumpDrive.js';
import { installModule, fabricateProbe } from './sim/voyage.js';
import { createParticles } from './art/particles.js';
import { MODULE_BY_ID } from './data/modules.js';
import { BODY_CLASS_BY_ID } from './data/bodyClasses.js';

const IDLE = { turn: 0, thrust: false, retro: false, scan: false };
const INSTALL_ORDER = ['reactor', 'drive', 'dish', 'array', 'tank', 'coils', 'bay', 'plating'];

/** Park the ship at the edge of a body's scanner reach, as if it had flown there, and scan it. */
function surveyBody(controller, body) {
  const state = controller.state;
  const stats = shipStats(state);
  const p = bodyPosition(body);
  const out = Math.atan2(p.y, p.x) + 0.5;
  const d = body.radius + stats.scanRange * 0.45;
  Object.assign(state.ship, { x: p.x + Math.cos(out) * d, y: p.y + Math.sin(out) * d, vx: 0, vy: 0, angle: out + Math.PI });
  state.ship.trail = [];
  for (let i = 0; i < 900 && !body.scanned && !state.ending; i += 1) controller.stepVoyage({ ...IDLE, scan: true });
}

function probeSites(controller) {
  const state = controller.state;
  for (let tries = 0; tries < 6 && state.ship.probes > 0 && findProbeTarget(state); tries += 1) {
    launchProbe(state);
    for (let i = 0; i < 400 && state.probesInFlight.length > 0; i += 1) controller.stepVoyage(IDLE);
  }
}

/** How well a world sells the cover: big, ringed, giant or living worlds first. */
function showiness(body) {
  const cls = BODY_CLASS_BY_ID[body.classId];
  const family = { giant: 1.6, living: 1.5, exotic: 1.3, hot: 1.2 }[cls.family] ?? 1;
  return body.radius * family * (body.rings ? 1.5 : 1);
}

function surveySystem(controller, skip = null) {
  const state = controller.state;
  // Known kinds first, new kinds last: the freshest card on screen is a first of its kind.
  const tried = new Set();
  const left = () => currentSystem(state).bodies.filter((b) => !b.scanned && !tried.has(b) && b !== skip && b.classId !== 'lantern');
  for (let next = left(); next.length > 0 && !state.ending; next = left()) {
    const rank = (b) => (state.codex[b.classId] ? 0 : next.filter((o) => o.classId === b.classId).length > 1 ? 1 : 2);
    const body = [...next].sort((a, b) => rank(a) - rank(b))[0];
    tried.add(body);
    surveyBody(controller, body);
    probeSites(controller);
  }
}

function upkeep(controller) {
  const state = controller.state;
  // Keep enough FUEL for two jumps first, then spend the surplus DATA on the cheapest next tier.
  const stats = shipStats(state);
  while (state.ship.fuel < stats.tank * 0.6 && state.data >= 5) burnData(state);
  while (state.data >= 40 && fabricateProbe(state));
  for (let pass = 0; pass < 3; pass += 1) {
    for (const id of INSTALL_ORDER) {
      const tier = state.modules[id] ?? 0;
      const mod = MODULE_BY_ID[id];
      if (tier < 3 && state.data >= mod.cost[tier] + 30) installModule(state, id);
    }
  }
}

/** The next system: deepest reachable, unvisited, a little penalised for distance. */
function chooseJump(state, showy = false) {
  let best = null;
  let bestScore = -Infinity;
  for (const s of state.galaxy.systems) {
    if (s.visited || s.hidden || s.lantern) continue;
    const cost = jumpCost(state, s);
    if (!cost.ok) continue;
    let score = s.x - cost.distance * 0.4 + (s.charted ? 60 : 0) + s.bodies.length * 25;
    if (showy) score += Math.max(...s.bodies.map(showiness)) * 3;
    if (score > bestScore) {
      best = s;
      bestScore = score;
    }
  }
  return best;
}

function playVoyage(controller, jumps) {
  const state = controller.state;
  for (let j = 0; j < jumps && !state.ending; j += 1) {
    surveySystem(controller);
    upkeep(controller);
    // Fly clear of the gravity well before folding.
    Object.assign(state.ship, { x: 1500, y: 300, vx: 0, vy: 0 });
    const next = chooseJump(state, j === jumps - 1);
    if (!next) break;
    performJump(state, next);
  }
}

/** The cover: mid-voyage, a first-of-kind card up, the scanner locked on a big world while burning past it. */
function stageCover(controller) {
  const state = controller.state;
  const view = controller.view;
  const system = currentSystem(state);
  const target = [...system.bodies].sort((a, b) => showiness(b) - showiness(a))[0];
  surveySystem(controller, target);
  upkeep(controller);
  const p = bodyPosition(target);
  const stats = shipStats(state);
  // Ship up and to the left of the world on screen, so the world sits mid-frame beside the card.
  const side = Math.PI + 0.75;
  const d = target.radius + stats.scanRange * 0.62;
  const tangent = side + Math.PI / 2;
  Object.assign(state.ship, {
    x: p.x + Math.cos(side) * d - Math.cos(tangent) * 140,
    y: p.y + Math.sin(side) * d - Math.sin(tangent) * 140,
    vx: Math.cos(tangent) * 70,
    vy: Math.sin(tangent) * 70,
    angle: tangent - 0.25,
    trail: [],
  });
  view.particles = createParticles();
  // Drift in under scan, then light the main drive for the last half second.
  for (let i = 0; i < 300 && !target.scanned && state.scan.progress < 0.5; i += 1) controller.stepVoyage({ ...IDLE, scan: true });
  for (let i = 0; i < 30 && !target.scanned; i += 1) controller.stepVoyage({ ...IDLE, thrust: true, scan: true });
  if (state.card) state.card.age = 1.2;
  view.zoom = 0.74;
  view.snap = true;
}

/** Prepare `controller` for the named scene. */
export function stageShot(name, controller) {
  const view = controller.view;
  if (name === 'title') {
    view.screen = 'title';
    view.time = 2;
    return;
  }
  playVoyage(controller, name === 'end' ? 30 : 6);
  const state = controller.state;
  // Leave the last system half-surveyed and the card from its best find on screen.
  // Every scene shares the cover's moment, so the four shots show one voyage at one time.
  stageCover(controller);
  view.time = 3.1;
  if (name === 'chart') {
    view.screen = 'chart';
    const next = chooseJump(state);
    view.chartTarget = next ? next.id : state.systemId;
  } else if (name === 'hangar') view.screen = 'hangar';
  else if (name === 'codex') view.screen = 'codex';
  else if (name === 'end') {
    state.ending = state.ending ?? 'days';
    view.screen = 'end';
  } else view.screen = 'flight';
}
