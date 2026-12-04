// Seeded randomness and value noise: the whole galaxy, every planet surface and every name
// grows from one 32-bit seed, so the same seed is the same voyage.

/** mulberry32: a small, fast, seeded generator returning floats in [0, 1). */
export function createRandom(seed) {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + (hi - lo) * next(),
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (list) => list[Math.floor(next() * list.length)],
    chance: (p) => next() < p,
    weighted(list, weightOf) {
      let total = 0;
      for (const item of list) total += weightOf(item);
      let roll = next() * total;
      for (const item of list) {
        roll -= weightOf(item);
        if (roll <= 0) return item;
      }
      return list[list.length - 1];
    },
  };
}

/** A stable 32-bit hash of a string, for seeding a body's surface from its id. */
export function hashString(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** 3D value noise with smooth interpolation, built on a seeded permutation lattice. */
export function createNoise(seed) {
  const rand = createRandom(seed);
  const perm = new Uint8Array(512);
  const values = new Float32Array(256);
  for (let i = 0; i < 256; i += 1) {
    perm[i] = i;
    values[i] = rand.next();
  }
  for (let i = 255; i > 0; i -= 1) {
    const j = Math.floor(rand.next() * (i + 1));
    const t = perm[i];
    perm[i] = perm[j];
    perm[j] = t;
  }
  for (let i = 0; i < 256; i += 1) perm[i + 256] = perm[i];
  const lattice = (x, y, z) => values[perm[perm[perm[x & 255] + (y & 255)] + (z & 255)]];
  const fade = (t) => t * t * (3 - 2 * t);

  function noise(x, y, z) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const zi = Math.floor(z);
    const xf = fade(x - xi);
    const yf = fade(y - yi);
    const zf = fade(z - zi);
    const a = lattice(xi, yi, zi) + (lattice(xi + 1, yi, zi) - lattice(xi, yi, zi)) * xf;
    const b = lattice(xi, yi + 1, zi) + (lattice(xi + 1, yi + 1, zi) - lattice(xi, yi + 1, zi)) * xf;
    const c = lattice(xi, yi, zi + 1) + (lattice(xi + 1, yi, zi + 1) - lattice(xi, yi, zi + 1)) * xf;
    const d = lattice(xi, yi + 1, zi + 1) + (lattice(xi + 1, yi + 1, zi + 1) - lattice(xi, yi + 1, zi + 1)) * xf;
    const ab = a + (b - a) * yf;
    const cd = c + (d - c) * yf;
    return ab + (cd - ab) * zf;
  }

  /** Fractal sum of `octaves` noise layers, normalised to [0, 1]. */
  function fbm(x, y, z, octaves = 4) {
    let sum = 0;
    let amp = 0.5;
    let norm = 0;
    let f = 1;
    for (let o = 0; o < octaves; o += 1) {
      sum += noise(x * f, y * f, z * f) * amp;
      norm += amp;
      amp *= 0.5;
      f *= 2.03;
    }
    return sum / norm;
  }

  return { noise, fbm };
}
