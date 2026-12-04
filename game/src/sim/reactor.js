// The Cognition Reactor: the game's inverted convention. There are no fuel stations. DATA from
// scans and probes is burned here into FUEL, at the reactor's tier ratio. Burn too much and you
// cannot afford upgrades; burn too little and you are stranded.
import { REACTOR } from '../config.js';
import { shipStats } from './shipStats.js';
import { addLog } from './logbook.js';

/** Burn up to `amount` DATA (default one chunk) into FUEL, never past a full tank. Returns FUEL made. */
export function burnData(state, amount = REACTOR.burnChunk) {
  const stats = shipStats(state);
  const room = stats.tank - state.ship.fuel;
  if (room <= 0.5 || state.data < 1) return 0;
  const spend = Math.min(amount, state.data, room / stats.reactorRatio);
  const made = spend * stats.reactorRatio;
  state.data -= spend;
  state.ship.fuel = Math.min(stats.tank, state.ship.fuel + made);
  state.stats.dataBurned += spend;
  state.fx.reactorPulse = 1;
  addLog(state, 'fuel', `Reactor burned ${Math.round(spend)} DATA → +${Math.round(made)} FUEL`);
  return made;
}

/** True when no thrust, no DATA and no scan in reach can save the ship. */
export function isStranded(state) {
  return state.ship.fuel < 0.5 && state.data < 1 && !state.scan.target;
}
