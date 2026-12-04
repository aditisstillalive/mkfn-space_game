// Deep-space backdrops: a nebula painted from noise at low resolution and smoothed up, plus three
// layers of stars. Each system gets its own, tinted by its region, so every place looks like itself.
import { createNoise, createRandom } from '../sim/random.js';

const cache = new Map();

function hexToRgb(hex) {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** A width x height canvas of nebula and fixed stars, cached per (seed, tint). */
export function paintBackdrop(seed, tint, width, height) {
  const key = `${seed}:${tint}:${width}x${height}`;
  if (cache.has(key)) return cache.get(key);
  const noise = createNoise(seed);
  const rand = createRandom(seed + 17);
  const low = document.createElement('canvas');
  const lw = Math.ceil(width / 5);
  const lh = Math.ceil(height / 5);
  low.width = lw;
  low.height = lh;
  const lctx = low.getContext('2d');
  const img = lctx.createImageData(lw, lh);
  const t = hexToRgb(tint);
  const second = [Math.min(255, t[2] * 0.9 + 40), t[0] * 0.4, Math.min(255, t[1] * 0.6 + 60)];
  for (let j = 0; j < lh; j += 1) {
    for (let i = 0; i < lw; i += 1) {
      const x = i / lw;
      const y = j / lh;
      const warp = noise.fbm(x * 2, y * 2, 0.5, 3);
      const a = noise.fbm(x * 3 + warp * 1.5, y * 3, 1.7, 5);
      const b = noise.fbm(x * 5 + 9, y * 5 - warp, 4.1, 4);
      const cloud = Math.max(0, a - 0.42) * 2.2;
      const dust = Math.max(0, b - 0.5) * 1.6;
      const o = (j * lw + i) * 4;
      img.data[o] = 4 + t[0] * cloud * 0.55 + second[0] * dust * 0.3;
      img.data[o + 1] = 6 + t[1] * cloud * 0.5 + second[1] * dust * 0.3;
      img.data[o + 2] = 14 + t[2] * cloud * 0.6 + second[2] * dust * 0.35;
      img.data[o + 3] = 255;
    }
  }
  lctx.putImageData(img, 0, 0);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(low, 0, 0, width, height);
  for (let i = 0; i < 900; i += 1) {
    const x = rand.range(0, width);
    const y = rand.range(0, height);
    const big = rand.chance(0.04);
    const s = big ? rand.range(1.2, 2.2) : rand.range(0.4, 1.1);
    const warm = rand.chance(0.3);
    ctx.fillStyle = warm ? `rgba(255,${200 + rand.int(0, 50)},170,${rand.range(0.4, 1)})` : `rgba(${190 + rand.int(0, 60)},215,255,${rand.range(0.4, 1)})`;
    ctx.beginPath();
    ctx.arc(x, y, s, 0, Math.PI * 2);
    ctx.fill();
    if (big) {
      ctx.strokeStyle = 'rgba(220,235,255,0.25)';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(x - s * 4, y);
      ctx.lineTo(x + s * 4, y);
      ctx.moveTo(x, y - s * 4);
      ctx.lineTo(x, y + s * 4);
      ctx.stroke();
    }
  }
  if (cache.size > 12) cache.clear();
  cache.set(key, canvas);
  return canvas;
}

/** A layer of small stars that slides with the camera at `depth`, so flight shows motion. */
export function drawParallaxStars(ctx, seed, camX, camY, depth, width, height, count) {
  const rand = createRandom(seed);
  ctx.fillStyle = 'rgba(210,225,255,0.7)';
  for (let i = 0; i < count; i += 1) {
    const sx = rand.range(0, width);
    const sy = rand.range(0, height);
    const x = (((sx - camX * depth) % width) + width) % width;
    const y = (((sy - camY * depth) % height) + height) % height;
    const s = rand.range(0.5, 1.4);
    ctx.fillRect(x, y, s, s);
  }
}
