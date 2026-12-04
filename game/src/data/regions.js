// The five regions of the chart, from the home star outward, and the seven kinds of star.
// Deeper regions pay more DATA per scan (yield) and hold the rarer classes, but their stars
// burn hotter and their belts are denser: the map rewards going further, at a price.

export const REGIONS = [
  { id: 0, name: 'The Shallows', yield: 1.0, hazard: 0.0, tint: '#5fa8ff', from: 0.0, to: 0.2 },
  { id: 1, name: 'Amber Drift', yield: 1.25, hazard: 0.15, tint: '#ffb35c', from: 0.2, to: 0.4 },
  { id: 2, name: 'Glasswind Reach', yield: 1.5, hazard: 0.3, tint: '#6fffd8', from: 0.4, to: 0.6 },
  { id: 3, name: 'The Hollows', yield: 1.8, hazard: 0.45, tint: '#d58cff', from: 0.6, to: 0.8 },
  { id: 4, name: 'Lantern Deep', yield: 2.2, hazard: 0.6, tint: '#ffe08a', from: 0.8, to: 1.01 },
];

export const STAR_TYPES = [
  { id: 'yellow', name: 'Yellow Dwarf', color: '#ffe7a0', glow: '#ffbb44', radius: 120, radiation: 0, weight: 8, region: 0 },
  { id: 'orange', name: 'Orange Dwarf', color: '#ffc07a', glow: '#ff8a33', radius: 105, radiation: 0, weight: 8, region: 0 },
  { id: 'red', name: 'Red Dwarf', color: '#ff8a6a', glow: '#ff4422', radius: 85, radiation: 0, weight: 9, region: 0 },
  { id: 'white', name: 'White Star', color: '#f4f8ff', glow: '#a9c6ff', radius: 135, radiation: 2, weight: 5, region: 1 },
  { id: 'blue', name: 'Blue Giant', color: '#cfe0ff', glow: '#5a8cff', radius: 170, radiation: 5, weight: 3, region: 2 },
  { id: 'pulsar', name: 'Pulsar', color: '#e8fbff', glow: '#55e0ff', radius: 40, radiation: 9, weight: 2, region: 2 },
  { id: 'violet', name: 'Violet Remnant', color: '#f0d6ff', glow: '#b05cff', radius: 95, radiation: 4, weight: 3, region: 3 },
];

export function regionAt(depth) {
  for (const region of REGIONS) if (depth >= region.from && depth < region.to) return region;
  return REGIONS[REGIONS.length - 1];
}
