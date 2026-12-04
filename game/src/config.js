// Every tunable number of the voyage in one place: the logical screen, ship handling, the
// Cognition Reactor's exchange rate, jump costs and the mission clock.

/** The game draws on a fixed 1280x800 logical screen, scaled to fit the window. */
export const VIEW = { width: 1280, height: 800 };

/** Fixed simulation step, seconds. */
export const STEP = 1 / 60;

export const SHIP = {
  thrust: 230, // world units / s^2 at full burn
  turnRate: 3.4, // radians / s
  retroFactor: 0.55, // the retro jets are weaker than the main drive
  fuelPerSecond: 1.6, // tank units burned per second of main-drive thrust
  baseTank: 100,
  baseHull: 100,
  baseProbes: 4,
  radius: 14,
};

export const SCAN = {
  baseRange: 230, // world units from a body's surface
  baseSeconds: 2.4,
  probeSeconds: 1.6,
};

/** The inverted convention: survey DATA is what the reactor burns into FUEL. */
export const REACTOR = {
  baseRatio: 0.55, // FUEL per DATA at tier 0
  burnChunk: 20, // DATA burned per press of R
};

/** Novelty pays: the n-th scan of the same class earns NOVELTY[n] of its base (first is triple). */
export const NOVELTY = [3, 1, 0.6, 0.4, 0.25];

export const JUMP = {
  fuelPerUnit: 0.13, // FUEL per chart unit
  daysPerUnit: 0.065,
  baseRange: 210, // chart units
};

export const MISSION = {
  days: 365,
  secondsPerDay: 11, // in-system flight time also eats life support
};

export const SYSTEM_RADIUS = 2900; // past this the ship can jump
export const GRAVITY = 5.2e6; // star mu, world units^3 / s^2

export const SAVE_KEY = 'burn-what-you-learn/save/v1';
