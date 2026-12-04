// Galaxy generation: 64 star systems on a 2200 x 1300 chart, from the home star on the left to the
// Lantern on the right. A meandering spine of systems guarantees a route exists at the starting
// jump range; the rest scatter around it. Some systems start hidden and only appear when a chart
// fragment (a wreck, a beacon, a monolith) reveals them: discoveries redraw the map.
import { createRandom } from './random.js';
import { starName, bodyName } from './names.js';
import { BODY_CLASSES, BODY_CLASS_BY_ID } from '../data/bodyClasses.js';
import { ANOMALIES } from '../data/anomalies.js';
import { REGIONS, STAR_TYPES, regionAt } from '../data/regions.js';

export const CHART = { width: 2200, height: 1300, systems: 64, hiddenShare: 0.22 };
const HOME = { x: 130, y: 650 };
const LANTERN = { x: 2080, y: 640 };
const MIN_GAP = 92;
// Stars stay clear of the chart's top band (region names and yields) and its bottom edge (prices).
const EDGE_Y = { top: 150, bottom: 1210 };
const clampY = (y) => Math.min(EDGE_Y.bottom, Math.max(EDGE_Y.top, y));

function placeSystems(rand) {
  const points = [{ x: HOME.x, y: HOME.y, spine: true }];
  // The spine: steps of 130-185 units drifting toward the Lantern.
  let x = HOME.x;
  let y = HOME.y;
  while (Math.hypot(LANTERN.x - x, LANTERN.y - y) > 200) {
    const toward = Math.atan2(LANTERN.y - y, LANTERN.x - x);
    const heading = toward + rand.range(-0.75, 0.75);
    const step = rand.range(130, 185);
    x += Math.cos(heading) * step;
    y = clampY(y + Math.sin(heading) * step);
    points.push({ x, y, spine: true });
  }
  points.push({ x: LANTERN.x, y: LANTERN.y, spine: true, lantern: true });
  // The scatter: rejection-sampled inside a lens that is widest mid-chart.
  let tries = 0;
  while (points.length < CHART.systems && tries < 20000) {
    tries += 1;
    const px = rand.range(80, CHART.width - 80);
    const t = px / CHART.width;
    const halfHeight = 250 + Math.sin(t * Math.PI) * 360;
    const py = clampY(CHART.height / 2 + rand.range(-halfHeight, halfHeight));
    if (points.every((p) => Math.hypot(p.x - px, p.y - py) >= MIN_GAP)) points.push({ x: px, y: py, spine: false });
  }
  return points;
}

function pickStar(rand, region) {
  const allowed = STAR_TYPES.filter((s) => s.region <= region.id);
  return rand.weighted(allowed, (s) => s.weight);
}

function pickClass(rand, region) {
  const allowed = BODY_CLASSES.filter((c) => c.weight > 0 && c.region <= region.id);
  // Classes native to this region are three times as likely: new regions mean new kinds.
  return rand.weighted(allowed, (c) => c.weight * (c.region === region.id ? 3 : 1));
}

function pickSites(rand, region, cls) {
  const count = rand.chance(0.45 + region.id * 0.08) ? (rand.chance(0.3) ? 2 : 1) : 0;
  const allowed = ANOMALIES.filter((a) => a.region <= region.id);
  const sites = [];
  for (let i = 0; i < count + (cls.family === 'living' ? 1 : 0); i += 1) {
    sites.push({ anomaly: rand.weighted(allowed, (a) => a.weight).id, probed: false, angle: rand.range(0, Math.PI * 2), lat: rand.range(-0.6, 0.6) });
  }
  return sites;
}

function makeBodies(rand, system, region) {
  const bodies = [];
  if (system.lantern) {
    const cls = BODY_CLASS_BY_ID.lantern;
    bodies.push(makeBody(rand, system, cls, 0, 900, region));
    for (let i = 1; i < 4; i += 1) bodies.push(makeBody(rand, system, pickClass(rand, region), i, 900 + i * 520, region));
    return bodies;
  }
  const count = system.home ? 4 : rand.int(2, 6);
  let orbit = 380 + system.star.radius;
  for (let i = 0; i < count; i += 1) {
    orbit += rand.range(260, 460);
    if (orbit > 2700) break;
    bodies.push(makeBody(rand, system, pickClass(rand, region), i, orbit, region));
  }
  return bodies;
}

function makeBody(rand, system, cls, index, orbit, region) {
  return {
    id: `${system.id}-${index}`,
    systemId: system.id,
    classId: cls.id,
    name: bodyName(system.name, index),
    orbit,
    angle: rand.range(0, Math.PI * 2),
    // Real orbital periods would freeze the outer worlds; these are slowed but keep Kepler's order.
    spin: Math.sqrt(5.2e6 / orbit ** 3) * 0.22 * (rand.chance(0.15) ? -1 : 1),
    radius: rand.range(cls.size[0], cls.size[1]),
    rings: Boolean(cls.rings) || (cls.family === 'giant' && rand.chance(0.25)),
    seed: Math.floor(rand.next() * 4294967296),
    sites: cls.id === 'lantern' ? [] : pickSites(rand, region, cls),
    scanned: false,
  };
}

/** The whole chart for one voyage, deterministic in `seed`. */
export function generateGalaxy(seed) {
  const rand = createRandom(seed);
  const taken = new Set();
  const points = placeSystems(rand);
  const systems = points.map((p, index) => {
    const depth = Math.min(1, Math.max(0, (p.x - HOME.x) / (LANTERN.x - HOME.x)));
    const region = regionAt(depth);
    const system = {
      id: index,
      name: index === 0 ? 'Harbour' : p.lantern ? 'Lantern' : starName(rand, taken),
      x: p.x,
      y: p.y,
      depth,
      region: region.id,
      home: index === 0,
      lantern: Boolean(p.lantern),
      spine: p.spine,
      hidden: false,
      visited: index === 0,
      star: index === 0 ? STAR_TYPES[0] : pickStar(rand, region),
      belt: null,
      bodies: [],
    };
    if (!system.home && !system.lantern && rand.chance(0.35 + region.hazard * 0.6)) {
      system.belt = { radius: rand.range(900, 2200), width: rand.range(90, 170), density: 0.4 + region.hazard };
    }
    system.bodies = makeBodies(rand, system, region);
    return system;
  });
  // Hidden systems: off the spine, richer than usual, waiting for a chart fragment.
  const offSpine = systems.filter((s) => !s.spine);
  const hiddenCount = Math.round(systems.length * CHART.hiddenShare);
  for (let i = 0; i < hiddenCount && offSpine.length > 0; i += 1) {
    const s = offSpine.splice(rand.int(0, offSpine.length - 1), 1)[0];
    s.hidden = true;
    const region = REGIONS[s.region];
    const extra = makeBody(rand, s, pickClass(rand, REGIONS[Math.min(4, s.region + 1)]), s.bodies.length, 2750, region);
    s.bodies.push(extra);
  }
  return { seed, systems };
}

export function bodyCount(galaxy) {
  return galaxy.systems.reduce((n, s) => n + s.bodies.length, 0);
}

export function siteCount(galaxy) {
  return galaxy.systems.reduce((n, s) => n + s.bodies.reduce((m, b) => m + b.sites.length, 0), 0);
}
