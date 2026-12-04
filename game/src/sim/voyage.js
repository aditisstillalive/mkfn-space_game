// One voyage of the survey ship Tallyhand: the whole game state, how it starts, how modules are
// installed in the hangar, and how it ends (the Lantern reached, the hull lost, life support out,
// or adrift with an empty tank and nothing left to burn).
import { generateGalaxy } from './galaxy.js';
import { createContracts } from './contracts.js';
import { shipStats } from './shipStats.js';
import { addLog } from './logbook.js';
import { isStranded } from './reactor.js';
import { MODULE_BY_ID } from '../data/modules.js';
import { SAVE_KEY } from '../config.js';

export function createVoyage(seed) {
  const state = {
    seed,
    galaxy: generateGalaxy(seed),
    systemId: 0,
    route: [0],
    day: 0,
    data: 30,
    ship: { x: -1500, y: 700, vx: 30, vy: -60, angle: -0.6, fuel: 80, hull: 100, probes: 4, thrusting: false, retroing: false, trail: [] },
    modules: {},
    codex: {},
    anomalyCodex: {},
    contracts: createContracts(seed),
    log: [],
    scan: { target: null, progress: 0, active: false },
    probesInFlight: [],
    popups: [],
    card: null,
    events: [],
    fx: { jumpFlash: 0, hit: 0, reactorPulse: 0, chartPing: 0 },
    hazardCooldown: 0,
    stats: { scans: 0, sites: 0, jumps: 0, distance: 0, flown: 0, dataEarned: 30, dataBurned: 0, fuelBurned: 0 },
    ending: null,
    strandedFor: 0,
  };
  addLog(state, 'ship', 'Tallyhand undocked at Harbour. No fuel depots beyond this point.');
  addLog(state, 'fuel', 'Reactor online: scan worlds, burn the DATA into FUEL.');
  return state;
}

/** Install the next tier of a module: costs DATA and days in the hangar. */
export function installModule(state, moduleId) {
  const mod = MODULE_BY_ID[moduleId];
  const tier = state.modules[moduleId] ?? 0;
  if (!mod || tier >= 3) return false;
  const cost = mod.cost[tier];
  if (state.data < cost) return false;
  const before = shipStats(state);
  state.data -= cost;
  state.day += mod.days[tier];
  state.modules[moduleId] = tier + 1;
  const after = shipStats(state);
  // Bigger tanks, hulls and bays arrive full.
  if (after.hull > before.hull) state.ship.hull += after.hull - before.hull;
  if (after.probes > before.probes) state.ship.probes += after.probes - before.probes;
  addLog(state, 'ship', `Installed ${mod.name} Mk${tier + 1} (−${cost} DATA, ${mod.days[tier]} d)`);
  state.events.push('install');
  return true;
}

export const PROBE_COST = 10;

/** Print one probe in the hangar's fabricator: 10 DATA and half a day, up to the bay's capacity. */
export function fabricateProbe(state) {
  if (state.ship.probes >= shipStats(state).probes || state.data < PROBE_COST) return false;
  state.data -= PROBE_COST;
  state.day += 0.5;
  state.ship.probes += 1;
  addLog(state, 'ship', `Fabricated a probe (−${PROBE_COST} DATA)`);
  state.events.push('install');
  return true;
}

/** Sets state.ending when the voyage is over; returns it. */
export function checkEnding(state, dt) {
  if (state.ending) return state.ending;
  if (state.day >= shipStats(state).missionDays) state.ending = 'days';
  state.strandedFor = isStranded(state) ? state.strandedFor + dt : 0;
  if (state.strandedFor > 4) state.ending = 'adrift';
  return state.ending;
}

export function voyageScore(state) {
  const kinds = Object.keys(state.codex).length + Object.keys(state.anomalyCodex).length;
  return Math.round(state.stats.dataEarned + kinds * 25 + (state.ending === 'lantern' ? 500 : 0));
}

export function saveVoyage(state) {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify({ ...state, events: [], card: null }));
  } catch {
    // Storage may be off; the voyage simply is not kept.
  }
}

export function loadVoyage() {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearVoyage() {
  try {
    window.localStorage.removeItem(SAVE_KEY);
  } catch {
    // Nothing to clear.
  }
}
