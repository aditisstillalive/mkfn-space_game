// Screenshot scenes behind ?shot=cover|chart|hangar|codex|title|end. Each plays a real voyage
// forward under the game's own rules with a survey autopilot: it flies to every world in a system
// (paying the flight's seconds of life support and its FUEL, never teleporting), holds the scanner
// until the arc completes, probes the sites, burns DATA into FUEL when the tank runs low, installs
// all 12 modules as it can afford them, and jumps toward the deepest system its drive can reach,
// the Lantern included. The same seed always stages the same frame.
import { shipStats } from './sim/shipStats.js';
import { advanceOrbits, bodyPosition, currentSystem } from './sim/orbits.js';
import { MISSION } from './config.js';
import { findProbeTarget, launchProbe } from './sim/scanner.js';
import { burnData } from './sim/reactor.js';
import { jumpCost, performJump } from './sim/jumpDrive.js';
import { installModule, fabricateProbe, checkEnding } from './sim/voyage.js';
import { createParticles } from './art/particles.js';
import { MODULE_BY_ID } from './data/modules.js';
import { BODY_CLASS_BY_ID } from './data/bodyClasses.js';

const IDLE = { turn: 0, thrust: false, retro: false, scan: false };
const INSTALL_ORDER = ['reactor', 'drive', 'dish', 'array', 'tank', 'coils', 'recycler', 'bay', 'plating', 'shield', 'thruster', 'nozzle'];

/** How a careful pilot crosses a system: up to cruise speed, coast, brake, plus time to line up. */
const PILOT = { cruise: 240, lineUpSeconds: 3 };

/**
 * Fly the ship to (x, y) the way a pilot would, without stepping every frame: charges the
 * flight's seconds to life support (the worlds move on meanwhile) and the burn and brake to FUEL.
 */
function flyTo(controller, x, y) {
  const state = controller.state;
  const stats = shipStats(state);
  const d = Math.hypot(x - state.ship.x, y - state.ship.y);
  const burn = Math.min(PILOT.cruise / stats.thrust, Math.sqrt(d / stats.thrust));
  const seconds = PILOT.lineUpSeconds + d / PILOT.cruise + burn;
  const fuel = 2 * burn * stats.burnRate;
  if (state.ship.fuel < fuel + 5) burnData(state);
  state.ship.fuel = Math.max(0, state.ship.fuel - fuel);
  state.stats.fuelBurned += fuel;
  state.stats.flown += d;
  state.day += seconds / MISSION.secondsPerDay;
  advanceOrbits(currentSystem(state), seconds);
  Object.assign(state.ship, { x, y, vx: 0, vy: 0 });
  state.ship.trail = [];
  checkEnding(state, 0);
}

/** Fly to the edge of a body's scanner reach and hold the scanner until it is charted. */
function surveyBody(controller, body) {
  const state = controller.state;
  const stats = shipStats(state);
  const near = (at) => {
    const out = Math.atan2(at.y, at.x) + 0.5;
    const d = body.radius + stats.scanRange * 0.45;
    return { x: at.x + Math.cos(out) * d, y: at.y + Math.sin(out) * d, angle: out + Math.PI };
  };
  // Aim where the world is now, then settle beside where it has moved to by arrival.
  const aim = near(bodyPosition(body));
  flyTo(controller, aim.x, aim.y);
  if (state.ending) return;
  const spot = near(bodyPosition(body));
  Object.assign(state.ship, { x: spot.x, y: spot.y, angle: spot.angle });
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
  // The Lantern itself is charted last: scanning it ends the voyage.
  const left = () => currentSystem(state).bodies.filter((b) => !b.scanned && !tried.has(b) && b !== skip);
  for (let next = left(); next.length > 0 && !state.ending; next = left()) {
    const rank = (b) => (b.classId === 'lantern' ? 3 : state.codex[b.classId] ? 0 : next.filter((o) => o.classId === b.classId).length > 1 ? 1 : 2);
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
  while (state.data >= 40 && state.ship.fuel >= stats.tank * 0.6 && fabricateProbe(state));
  // Life support running short comes before everything else.
  const order = state.day > stats.missionDays * 0.6 ? ['recycler', ...INSTALL_ORDER] : INSTALL_ORDER;
  for (let pass = 0; pass < 3; pass += 1) {
    for (const id of order) {
      const tier = state.modules[id] ?? 0;
      const mod = MODULE_BY_ID[id];
      if (tier < 3 && state.data >= mod.cost[tier] + 30) installModule(state, id);
    }
  }
}

/** The next system: unvisited, in reach, nearest the Lantern, a little penalised for the jump's length. */
function chooseJump(state, showy = false) {
  const lantern = state.galaxy.systems.find((s) => s.lantern);
  const range = shipStats(state).jumpRange;
  let best = null;
  let bestScore = -Infinity;
  for (const s of state.galaxy.systems) {
    if (s.visited || s.hidden) continue;
    const cost = jumpCost(state, s);
    if (!cost.ok) continue;
    if (s.lantern) return s;
    let score = -Math.hypot(lantern.x - s.x, lantern.y - s.y) - cost.distance * 0.4 + (s.charted ? 60 : 0) + s.bodies.length * 25;
    if (showy) score += Math.max(...s.bodies.map(showiness)) * 3;
    // A sensible pilot looks one jump ahead: a pocket with no way on toward the Lantern is a trap.
    const toGo = Math.hypot(lantern.x - s.x, lantern.y - s.y);
    const onward = state.galaxy.systems.some((o) => !o.hidden && !o.visited && Math.hypot(o.x - s.x, o.y - s.y) <= range && Math.hypot(lantern.x - o.x, lantern.y - o.y) < toGo);
    if (!onward) score -= 500;
    if (score > bestScore) {
      best = s;
      bestScore = score;
    }
  }
  return best ?? retreat(state);
}

/** Boxed in by visited systems: take the first hop of the shortest in-range route to an unvisited one. */
function retreat(state) {
  const range = shipStats(state).jumpRange;
  const open = state.galaxy.systems.filter((s) => !s.hidden);
  const from = new Map([[state.systemId, null]]);
  for (let queue = [currentSystem(state)]; queue.length > 0; ) {
    const at = queue.shift();
    if (!at.visited) {
      let hop = at;
      while (from.get(hop.id) !== state.systemId) hop = state.galaxy.systems[from.get(hop.id)];
      return jumpCost(state, hop).ok ? hop : null;
    }
    for (const s of open) {
      if (from.has(s.id) || Math.hypot(s.x - at.x, s.y - at.y) > range) continue;
      from.set(s.id, at.id);
      queue.push(s);
    }
  }
  return null;
}

function playVoyage(controller, jumps) {
  const state = controller.state;
  for (let j = 0; j < jumps && !state.ending; j += 1) {
    surveySystem(controller);
    if (state.ending) break;
    upkeep(controller);
    // Fly clear of the gravity well before folding.
    flyTo(controller, 1500, 300);
    const next = chooseJump(state, j === jumps - 1);
    if (!next) break;
    performJump(state, next);
  }
}

/** Play the autopilot until the voyage ends (the Lantern, or life support): the balance check. */
export function playToEnd(controller) {
  playVoyage(controller, 80);
  if (!controller.state.ending) surveySystem(controller);
  return controller.state;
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
  // Drift in under scan, then light the main drive until the decode is about 70% through:
  // two readings settled, the class line still resolving.
  for (let i = 0; i < 300 && !target.scanned && state.scan.progress < 0.45; i += 1) controller.stepVoyage({ ...IDLE, scan: true });
  for (let i = 0; i < 30 && !target.scanned && state.scan.progress < 0.7; i += 1) controller.stepVoyage({ ...IDLE, thrust: true, scan: true });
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
