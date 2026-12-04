// In-system flight: Newtonian thrust and drift around a star. The main drive burns FUEL, the ship
// keeps its momentum, the star pulls, worlds and belt rocks dent the hull, and hot stars cook it.
// Life support ticks while you fly, so a long drift is never free.
import { GRAVITY, MISSION, SHIP, SYSTEM_RADIUS } from '../config.js';
import { REGIONS } from '../data/regions.js';
import { shipStats } from './shipStats.js';
import { addLog } from './logbook.js';
import { advanceOrbits, bodyPosition, currentSystem, inBelt } from './orbits.js';

/** controls: { turn: -1..1, thrust: bool, retro: bool } */
export function stepFlight(state, controls, dt) {
  const ship = state.ship;
  const stats = shipStats(state);
  const system = currentSystem(state);
  advanceOrbits(system, dt);

  ship.angle += controls.turn * SHIP.turnRate * dt;
  ship.thrusting = false;
  ship.retroing = false;
  if (ship.fuel > 0 && (controls.thrust || controls.retro)) {
    const power = controls.thrust ? stats.thrust : -stats.thrust * SHIP.retroFactor;
    ship.vx += Math.cos(ship.angle) * power * dt;
    ship.vy += Math.sin(ship.angle) * power * dt;
    const burn = stats.burnRate * dt * (controls.thrust ? 1 : SHIP.retroFactor);
    ship.fuel = Math.max(0, ship.fuel - burn);
    state.stats.fuelBurned += burn;
    ship.thrusting = controls.thrust;
    ship.retroing = controls.retro;
  }

  // The star's pull, softened near the centre so a close pass is a slingshot, not a singularity.
  const r2 = ship.x * ship.x + ship.y * ship.y + 160 * 160;
  const r = Math.sqrt(r2);
  ship.vx -= (GRAVITY * ship.x) / (r2 * r) * dt;
  ship.vy -= (GRAVITY * ship.y) / (r2 * r) * dt;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  state.stats.flown += Math.hypot(ship.vx, ship.vy) * dt;

  // The edge of the system is soft: past it the ship is nudged back in.
  const out = Math.hypot(ship.x, ship.y);
  if (out > SYSTEM_RADIUS) {
    ship.vx -= (ship.x / out) * 140 * dt;
    ship.vy -= (ship.y / out) * 140 * dt;
  }

  collide(state, system, stats, dt);
  hazards(state, system, stats, dt);

  state.day += dt / MISSION.secondsPerDay;
  ship.trail.push(ship.x, ship.y);
  if (ship.trail.length > 360) ship.trail.splice(0, 2);
}

function damage(state, amount, why) {
  state.ship.hull = Math.max(0, state.ship.hull - amount);
  state.fx.hit = Math.min(1, state.fx.hit + amount / 12);
  if (state.hazardCooldown <= 0) {
    addLog(state, 'hazard', why);
    state.hazardCooldown = 4;
  }
  if (state.ship.hull <= 0) state.ending = 'wreck';
}

function collide(state, system, stats, dt) {
  const ship = state.ship;
  const starDist = Math.hypot(ship.x, ship.y);
  if (starDist < system.star.radius + SHIP.radius) {
    damage(state, 30 * dt, `Hull scorched by ${system.name}'s photosphere`);
    ship.vx += (ship.x / starDist) * 400 * dt;
    ship.vy += (ship.y / starDist) * 400 * dt;
  }
  for (const body of system.bodies) {
    const p = bodyPosition(body);
    const dx = ship.x - p.x;
    const dy = ship.y - p.y;
    const d = Math.hypot(dx, dy);
    const min = body.radius + SHIP.radius;
    if (d < min) {
      // Dead centre has no outward normal: push out along +x rather than divide by zero.
      const nx = d > 1e-6 ? dx / d : 1;
      const ny = d > 1e-6 ? dy / d : 0;
      const vn = ship.vx * nx + ship.vy * ny;
      if (vn < 0) {
        ship.vx -= 1.6 * vn * nx;
        ship.vy -= 1.6 * vn * ny;
        const hit = Math.max(0, -vn - 40) * 0.12;
        if (hit > 0.5) damage(state, hit, `Glancing impact on ${body.name}`);
      }
      ship.x = p.x + nx * min;
      ship.y = p.y + ny * min;
    }
  }
}

function hazards(state, system, stats, dt) {
  state.hazardCooldown -= dt;
  const ship = state.ship;
  if (inBelt(system, ship.x, ship.y)) {
    const speed = Math.hypot(ship.vx, ship.vy);
    // Slow is safe in a belt; fast is a hailstorm.
    const rate = Math.max(0, speed - 70) * 0.03 * system.belt.density;
    if (rate > 0) damage(state, rate * dt, `Belt debris at ${Math.round(speed)} m/s`);
  }
  const radiation = system.star.radiation * (1 + REGIONS[system.region].hazard);
  if (radiation > 0) {
    const d = Math.hypot(ship.x, ship.y);
    const exposure = radiation * Math.max(0, 1 - d / 1600) * stats.radiation;
    if (exposure > 0.05) damage(state, exposure * dt, `Radiation from ${system.star.name}`);
  }
}
