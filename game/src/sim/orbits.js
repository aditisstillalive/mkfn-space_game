// Positions inside the current system: bodies on circular orbits, and the asteroid belt.

export function currentSystem(state) {
  return state.galaxy.systems[state.systemId];
}

export function bodyPosition(body) {
  return { x: Math.cos(body.angle) * body.orbit, y: Math.sin(body.angle) * body.orbit };
}

export function advanceOrbits(system, dt) {
  for (const body of system.bodies) body.angle += body.spin * dt;
}

/** True when a point lies inside the system's asteroid belt. */
export function inBelt(system, x, y) {
  if (!system.belt) return false;
  const r = Math.hypot(x, y);
  return Math.abs(r - system.belt.radius) < system.belt.width / 2;
}
