// The Tallyhand's numbers right now: base values from config.js, replaced by each installed
// module tier. Everything that asks "how far can I jump" or "how fast do I scan" asks here.
import { SHIP, SCAN, REACTOR, JUMP, MISSION } from '../config.js';
import { MODULES } from '../data/modules.js';

const BASE = {
  reactorRatio: REACTOR.baseRatio,
  tank: SHIP.baseTank,
  jumpRange: JUMP.baseRange,
  jumpEfficiency: 1,
  thrust: SHIP.thrust,
  burnRate: SHIP.fuelPerSecond,
  scanRange: SCAN.baseRange,
  scanTime: SCAN.baseSeconds,
  hull: SHIP.baseHull,
  radiation: 1,
  probes: SHIP.baseProbes,
  missionDays: MISSION.days,
};

export function shipStats(state) {
  const stats = { ...BASE };
  for (const mod of MODULES) {
    const tier = state.modules[mod.id] ?? 0;
    if (tier > 0) stats[mod.stat] = mod.tiers[tier - 1];
  }
  return stats;
}

export function installedTiers(state) {
  return MODULES.reduce((n, m) => n + (state.modules[m.id] ?? 0), 0);
}
