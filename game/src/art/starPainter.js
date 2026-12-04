// Stars at the centre of each system: a layered corona, a granulated disc, diffraction spikes,
// and for pulsars two sweeping beams.
import { createNoise } from '../sim/random.js';

const discs = new Map();

function disc(type, r) {
  const key = `${type.id}:${r}`;
  if (discs.has(key)) return discs.get(key);
  const noise = createNoise(type.id.length * 977);
  const size = r * 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const n = Number.parseInt(type.color.slice(1), 16);
  const base = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  for (let j = 0; j < size; j += 1) {
    for (let i = 0; i < size; i += 1) {
      const x = (i - r) / r;
      const y = (j - r) / r;
      const d2 = x * x + y * y;
      if (d2 > 1) continue;
      const g = noise.fbm(x * 6, y * 6, 1, 4);
      const limb = 0.72 + 0.28 * Math.sqrt(1 - d2);
      const k = limb * (0.85 + g * 0.3);
      const o = (j * size + i) * 4;
      img.data[o] = Math.min(255, base[0] * k + 30);
      img.data[o + 1] = Math.min(255, base[1] * k + 20);
      img.data[o + 2] = Math.min(255, base[2] * k);
      img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  discs.set(key, canvas);
  return canvas;
}

export function drawStar(ctx, type, x, y, rPx, time) {
  const glowR = rPx * (type.id === 'pulsar' ? 9 : 4.2);
  const glow = ctx.createRadialGradient(x, y, rPx * 0.6, x, y, glowR);
  glow.addColorStop(0, `${type.glow}cc`);
  glow.addColorStop(0.25, `${type.glow}44`);
  glow.addColorStop(1, `${type.glow}00`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, glowR, 0, Math.PI * 2);
  ctx.fill();
  if (type.id === 'pulsar') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(time * 1.7);
    for (const side of [0, Math.PI]) {
      const beam = ctx.createLinearGradient(0, 0, 900, 0);
      beam.addColorStop(0, 'rgba(160,240,255,0.55)');
      beam.addColorStop(1, 'rgba(160,240,255,0)');
      ctx.fillStyle = beam;
      ctx.save();
      ctx.rotate(side);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(900, -50);
      ctx.lineTo(900, 50);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
  ctx.strokeStyle = `${type.glow}55`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x - rPx * 3.4, y);
  ctx.lineTo(x + rPx * 3.4, y);
  ctx.moveTo(x, y - rPx * 3.4);
  ctx.lineTo(x, y + rPx * 3.4);
  ctx.stroke();
  const r = Math.max(3, Math.round(Math.min(rPx, 120)));
  ctx.drawImage(disc(type, r), x - rPx, y - rPx, rPx * 2, rPx * 2);
}
