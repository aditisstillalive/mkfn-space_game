// Procedural planet surfaces: each body is painted pixel by pixel onto its own small canvas, a
// sphere sampled through 3D value noise in one of 14 styles (bands, storms, continents, oceans,
// craters, dunes, ice cracks, lava, plates, canyons, crystal facets, twilight eyes, shattered
// halves, the Lantern), lit from the left. Callers rotate the canvas so the lit side faces the
// star. Results are cached by body id and size.
import { createNoise, createRandom } from '../sim/random.js';
import { BODY_CLASS_BY_ID } from '../data/bodyClasses.js';

const cache = new Map();
const LIGHT = normalize([-0.78, -0.32, 0.54]);

function normalize(v) {
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
}

function hexToRgb(hex) {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(a, b, t) {
  const k = Math.max(0, Math.min(1, t));
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

/** Three-stop ramp: t in [0,1] across low, mid, high. */
function ramp(c, t) {
  return t < 0.5 ? mix(c[0], c[1], t * 2) : mix(c[1], c[2], (t - 0.5) * 2);
}

/** The colour of one surface point before lighting, and how much it glows by itself (0..1). */
function surface(style, c, n, x, y, z, extra) {
  const f = (s, o = 4) => n.fbm(x * s + 11, y * s + 7, z * s + 3, o);
  switch (style) {
    case 'bands': {
      const warp = f(2.2) * 1.6;
      const band = 0.5 + 0.5 * Math.sin(y * 9 + warp * 3 + extra.phase);
      return [ramp(c, band * 0.75 + f(6, 3) * 0.25), 0];
    }
    case 'storm': {
      const warp = f(2.4) * 2;
      let band = 0.5 + 0.5 * Math.sin(y * 7 + warp * 2.5 + extra.phase);
      const sx = x - extra.spotX;
      const sy = (y - extra.spotY) * 1.8;
      const spot = Math.hypot(sx, sy);
      if (spot < 0.32) band = mix([band, 0, 0], [0.95 - spot, 0, 0], 1 - spot / 0.32)[0] + Math.sin(Math.atan2(sy, sx) * 3 + spot * 18) * 0.08;
      return [ramp(c, band), 0];
    }
    case 'continents':
    case 'ocean': {
      const h = f(1.8, 5);
      const sea = style === 'ocean' ? 0.62 : 0.5;
      let col = h < sea ? mix(c[0], mix(c[0], c[1], 0.6), (h / sea) ** 3) : ramp([c[1], c[1], c[2]], (h - sea) / (1 - sea));
      if (style === 'ocean' && h >= sea) col = mix(c[2], c[1], 0.4);
      const cloud = f(3.2, 4);
      if (cloud > 0.58) col = mix(col, [245, 248, 255], (cloud - 0.58) * 3.2);
      if (Math.abs(y) > 0.82) col = mix(col, [240, 246, 255], (Math.abs(y) - 0.82) * 7);
      return [col, 0];
    }
    case 'craters': {
      let t = f(2.5, 5);
      for (const cr of extra.craters) {
        const d = Math.hypot(x - cr[0], y - cr[1], z - cr[2]) / cr[3];
        if (d < 1) t -= 0.22 * (1 - d * d);
        else if (d < 1.25) t += 0.18 * (1.25 - d) * 4 * 0.25;
      }
      return [ramp(c, t), 0];
    }
    case 'desert': {
      const dune = 0.5 + 0.5 * Math.sin((x * 14 + f(3) * 6) + y * 4);
      return [ramp(c, f(1.6) * 0.7 + dune * 0.3), 0];
    }
    case 'ice': {
      const base = f(2.2);
      const crack = Math.abs(n.noise(x * 6 + 3, y * 6, z * 6) - 0.5);
      const crack2 = Math.abs(n.noise(x * 13, y * 13 + 5, z * 13) - 0.5);
      let col = ramp(c, 0.45 + base * 0.6);
      if (crack < 0.03) col = mix(c[0], col, crack / 0.03);
      if (crack2 < 0.02) col = mix(c[0], col, 0.4 + crack2 * 25);
      return [col, 0];
    }
    case 'lava': {
      const crust = f(2.6);
      const vein = Math.abs(n.noise(x * 5, y * 5 + 9, z * 5) - 0.5);
      if (vein < 0.05) return [mix(c[2], c[1], vein / 0.05), 1 - vein / 0.05];
      return [mix(c[0], [70, 40, 30], crust), 0];
    }
    case 'plates': {
      const a = n.noise(x * 4, y * 4, z * 4);
      const b = n.noise(x * 4 + 50, y * 4, z * 4);
      const cell = Math.floor(a * 6) + Math.floor(b * 6) * 7;
      const edge = Math.min(Math.abs((a * 6) % 1 - 0.5), Math.abs((b * 6) % 1 - 0.5));
      const col = ramp(c, ((cell * 37) % 10) / 10);
      return [edge > 0.44 ? mix(col, c[2], (edge - 0.44) * 16) : col, edge > 0.47 && style === 'plates' && c[2][1] > 200 ? 0.4 : 0];
    }
    case 'canyons': {
      const ridge = 1 - Math.abs(n.fbm(x * 2.2, y * 2.2, z * 2.2, 5) * 2 - 1);
      const col = ramp(c, 0.35 + f(1.5) * 0.65);
      return [ridge > 0.9 ? mix(col, c[0], (ridge - 0.9) * 10) : col, 0];
    }
    case 'crystal': {
      const q = Math.floor(f(2.4) * 7) / 7;
      const facet = Math.floor(n.noise(x * 7, y * 7, z * 7) * 5) / 5;
      return [ramp(c, q * 0.6 + facet * 0.4), facet > 0.75 ? 0.5 : 0.1];
    }
    case 'eyeball': {
      const lit = x * LIGHT[0] + y * LIGHT[1] + z * LIGHT[2];
      const wobble = f(3) * 0.2;
      if (lit + wobble > 0.62) return [mix(c[2], [220, 150, 80], f(4)), 0.08];
      if (lit + wobble > 0.38) return [mix(c[1], [90, 160, 90], f(5)), 0];
      return [mix(c[0], [190, 210, 240], f(3)), 0];
    }
    case 'shattered': {
      const t = f(2.2, 5);
      return [ramp(c, t * 0.8), 0];
    }
    case 'lantern': {
      const rings = 0.5 + 0.5 * Math.sin(Math.hypot(x, y) * 26 - f(3) * 4);
      return [ramp(c, 0.55 + rings * 0.45), 0.85];
    }
    default:
      return [ramp(c, f(2)), 0];
  }
}

/**
 * The body's surface as a canvas of side 2 * radiusPx, transparent outside the disc. `classId` and
 * `seed` decide everything; the same pair always paints the same world.
 */
export function paintBody(classId, seed, radiusPx) {
  const r = Math.max(4, Math.round(radiusPx));
  const key = `${classId}:${seed}:${r}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const cls = BODY_CLASS_BY_ID[classId];
  const colors = cls.colors.map(hexToRgb);
  const noise = createNoise(seed);
  const rand = createRandom(seed ^ 0x9e3779b9);
  const extra = {
    phase: rand.range(0, 6.28),
    spotX: rand.range(-0.4, 0.3),
    spotY: rand.range(-0.4, 0.4),
    craters: Array.from({ length: 14 }, () => {
      const t = rand.range(0, 6.28);
      const u = rand.range(-1, 1);
      const s = Math.sqrt(1 - u * u);
      return [s * Math.cos(t), u, s * Math.sin(t), rand.range(0.08, 0.28)];
    }),
    crackAngle: rand.range(-0.6, 0.6),
  };
  const size = r * 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(size, size);
  const px = image.data;
  const emissiveOnly = cls.style === 'lantern';
  for (let j = 0; j < size; j += 1) {
    for (let i = 0; i < size; i += 1) {
      const x = (i + 0.5 - r) / r;
      const y = (j + 0.5 - r) / r;
      const d2 = x * x + y * y;
      if (d2 > 1) continue;
      const z = Math.sqrt(1 - d2);
      if (cls.style === 'shattered') {
        const along = x * Math.sin(extra.crackAngle) + y * Math.cos(extra.crackAngle);
        if (Math.abs(along) < 0.07 + noise.noise(x * 8, y * 8, 1) * 0.06) continue;
      }
      const [col, glow] = surface(cls.style, colors, noise, x, y, z, extra);
      const lambert = Math.max(0, x * LIGHT[0] + y * LIGHT[1] + z * LIGHT[2]);
      const light = emissiveOnly ? 1 : Math.min(1.15, 0.06 + lambert * 1.05);
      const limb = 0.75 + 0.25 * z;
      const nightGlow = glow * (1 - Math.min(1, lambert * 1.6));
      const o = (j * size + i) * 4;
      px[o] = Math.min(255, col[0] * light * limb + col[0] * nightGlow * 0.9);
      px[o + 1] = Math.min(255, col[1] * light * limb + col[1] * nightGlow * 0.7);
      px[o + 2] = Math.min(255, col[2] * light * limb + col[2] * nightGlow * 0.5);
      // Anti-aliased rim.
      const edge = (1 - Math.sqrt(d2)) * r;
      px[o + 3] = edge < 1 ? Math.round(edge * 255) : 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  if (cache.size > 400) cache.clear();
  cache.set(key, canvas);
  return canvas;
}

/**
 * Draw a body at screen (x, y) with radius rPx, its lit side turned toward `lightAngle` (the
 * direction of the star from the body), with atmosphere and rings.
 */
export function drawBody(ctx, body, x, y, rPx, lightAngle) {
  const cls = BODY_CLASS_BY_ID[body.classId];
  const surfaceCanvas = paintBody(body.classId, body.seed, Math.min(rPx, 160));
  const ringTilt = 0.32 + ((body.seed % 100) / 100) * 0.2;
  const ringAngle = ((body.seed >> 8) % 60) / 100 - 0.3;
  if (body.rings) drawRings(ctx, cls, x, y, rPx, ringTilt, ringAngle, true);
  if (cls.atmo) {
    const glow = ctx.createRadialGradient(x, y, rPx * 0.9, x, y, rPx * 1.28);
    glow.addColorStop(0, cls.atmo);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, rPx * 1.28, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(x, y);
  // The painter lights from the upper left (-x); turn that side toward the star.
  ctx.rotate(lightAngle - Math.PI - 0.39);
  ctx.drawImage(surfaceCanvas, -rPx, -rPx, rPx * 2, rPx * 2);
  ctx.restore();
  if (body.rings) drawRings(ctx, cls, x, y, rPx, ringTilt, ringAngle, false);
}

function drawRings(ctx, cls, x, y, rPx, tilt, angle, back) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(1, tilt);
  ctx.beginPath();
  if (back) ctx.arc(0, 0, rPx * 2.1, Math.PI, Math.PI * 2);
  else ctx.arc(0, 0, rPx * 2.1, 0, Math.PI);
  ctx.lineWidth = rPx * 0.5;
  const colors = cls.colors;
  ctx.strokeStyle = `${colors[2]}88`;
  ctx.stroke();
  ctx.lineWidth = rPx * 0.12;
  ctx.strokeStyle = `${colors[1]}cc`;
  ctx.beginPath();
  if (back) ctx.arc(0, 0, rPx * 1.75, Math.PI, Math.PI * 2);
  else ctx.arc(0, 0, rPx * 1.75, 0, Math.PI);
  ctx.stroke();
  ctx.restore();
}
