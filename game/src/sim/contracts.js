// Survey contracts: a pool of 30 standing orders drawn per voyage from six templates. Three are
// active at once; finishing one pays DATA (which the reactor can burn) and the next one posts.
import { BODY_CLASSES } from '../data/bodyClasses.js';
import { REGIONS } from '../data/regions.js';
import { createRandom } from './random.js';
import { addLog } from './logbook.js';

const FAMILIES = { rocky: 'rocky worlds', ice: 'ice bodies', giant: 'giants', hot: 'hot worlds', living: 'living worlds', exotic: 'exotic bodies' };
export const CONTRACT_POOL_SIZE = 30;
export const ACTIVE_CONTRACTS = 3;

function makeContract(rand, index) {
  const tier = Math.min(4, Math.floor(index / 6));
  const kind = rand.pick(['family', 'family', 'class', 'probe', 'reach', 'codex']);
  if (kind === 'family') {
    const family = rand.pick(Object.keys(FAMILIES).filter((f) => tier >= 1 || (f !== 'exotic' && f !== 'living')));
    const need = 2 + Math.floor(tier / 2) + rand.int(0, 1);
    return { kind, param: family, need, text: `Chart ${need} ${FAMILIES[family]}`, reward: 18 + need * 7 + tier * 6 };
  }
  if (kind === 'class') {
    const cls = rand.pick(BODY_CLASSES.filter((c) => c.weight > 0 && c.region <= Math.min(3, tier + 1)));
    return { kind, param: cls.id, need: 1, text: `Scan a ${cls.name}`, reward: 20 + cls.data };
  }
  if (kind === 'probe') {
    const region = REGIONS[Math.min(4, rand.int(0, tier + 1))];
    return { kind, param: region.id, need: 1 + (tier > 2 ? 1 : 0), text: `Probe sites in ${region.name}`, reward: 26 + region.id * 14 };
  }
  if (kind === 'reach') {
    const region = REGIONS[Math.min(4, tier + 1)];
    return { kind, param: region.id, need: 1, text: `Reach ${region.name}`, reward: 30 + region.id * 16 };
  }
  const need = 3 + tier * 2;
  return { kind: 'codex', param: null, need, text: `Log ${need} new codex kinds`, reward: 24 + need * 4 };
}

export function createContracts(seed) {
  const rand = createRandom(seed ^ 0x5eed);
  const pool = [];
  // Draw until the pool holds 30 distinct orders: no contract is posted twice in one voyage.
  for (let i = 0, tries = 0; pool.length < CONTRACT_POOL_SIZE && tries < 500; tries += 1) {
    const contract = makeContract(rand, i);
    if (pool.some((c) => c.text === contract.text)) continue;
    pool.push({ id: i, have: 0, done: false, ...contract });
    i += 1;
  }
  return { pool, active: [0, 1, 2], next: ACTIVE_CONTRACTS, completed: 0 };
}

/** Advance every active contract that `event` counts for; pay and replace the finished ones. */
export function noteContractEvent(state, event) {
  const book = state.contracts;
  for (let slot = 0; slot < book.active.length; slot += 1) {
    const contract = book.pool[book.active[slot]];
    if (!contract || contract.done) continue;
    let counts = false;
    if (contract.kind === 'family' && event.type === 'scan') counts = event.family === contract.param;
    else if (contract.kind === 'class' && event.type === 'scan') counts = event.classId === contract.param;
    else if (contract.kind === 'probe' && event.type === 'probe') counts = event.region >= contract.param;
    else if (contract.kind === 'reach' && event.type === 'enter') counts = event.region >= contract.param;
    else if (contract.kind === 'codex' && event.type === 'scan') counts = event.first;
    if (!counts) continue;
    contract.have += 1;
    if (contract.have >= contract.need) {
      contract.done = true;
      state.data += contract.reward;
      state.stats.dataEarned += contract.reward;
      book.completed += 1;
      addLog(state, 'contract', `Contract done: ${contract.text} (+${contract.reward} DATA)`);
      book.active[slot] = book.next < book.pool.length ? book.next : -1;
      book.next += 1;
    }
  }
}
