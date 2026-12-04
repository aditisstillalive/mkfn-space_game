// The Fold Drive: jumping between systems on the chart. A jump costs FUEL and DAYS by distance,
// limited by the drive's range, and costs half again if the ship folds from inside its star's
// gravity well: fly out first (spending thrust fuel) or pay at the drive. Every route is a sum.
import { JUMP } from '../config.js';
import { REGIONS } from '../data/regions.js';
import { shipStats } from './shipStats.js';
import { addLog } from './logbook.js';
import { noteContractEvent } from './contracts.js';
import { currentSystem } from './orbits.js';

export const GRAVITY_WELL = 1300; // world units from the star

export function chartDistance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function insideWell(state) {
  return Math.hypot(state.ship.x, state.ship.y) < GRAVITY_WELL;
}

/** What a jump from here to `target` costs, and whether the drive can make it. */
export function jumpCost(state, target) {
  const stats = shipStats(state);
  const here = currentSystem(state);
  const distance = chartDistance(here, target);
  const wellPenalty = insideWell(state) ? 1.5 : 1;
  const fuel = distance * JUMP.fuelPerUnit * stats.jumpEfficiency * wellPenalty;
  const days = distance * JUMP.daysPerUnit;
  const inRange = distance <= stats.jumpRange;
  const affordable = fuel <= state.ship.fuel + 0.01;
  return { distance, fuel, days, inRange, affordable, wellPenalty: wellPenalty > 1, ok: inRange && affordable && target.id !== here.id && !target.hidden };
}

export function performJump(state, target) {
  const cost = jumpCost(state, target);
  if (!cost.ok) return false;
  const here = currentSystem(state);
  state.ship.fuel -= cost.fuel;
  state.day += cost.days;
  state.stats.jumps += 1;
  state.stats.distance += cost.distance;
  state.route.push(target.id);
  const firstVisit = !target.visited;
  target.visited = true;
  state.systemId = target.id;
  // Arrive at the edge of the new system, on the side facing where we came from.
  const heading = Math.atan2(here.y - target.y, here.x - target.x);
  state.ship.x = Math.cos(heading) * 2350;
  state.ship.y = Math.sin(heading) * 2350;
  state.ship.vx = -Math.cos(heading) * 90;
  state.ship.vy = -Math.sin(heading) * 90;
  state.ship.angle = heading + Math.PI;
  state.scan.target = null;
  state.scan.progress = 0;
  state.probesInFlight = [];
  state.popups = [];
  state.fx.jumpFlash = 1;
  addLog(state, 'jump', `Jumped to ${target.name} (${REGIONS[target.region].name}) −${Math.round(cost.fuel)} FUEL, ${Math.round(cost.days)} d`);
  if (firstVisit) noteContractEvent(state, { type: 'enter', region: target.region });
  state.events.push('jump');
  return true;
}
