// Exhaust, sparks and scan motes: short-lived points in world space, so thrust leaves a visible
// plume that drifts with the ship's momentum, and an impact throws sparks.

export function createParticles() {
  return { list: [] };
}

export function emitExhaust(particles, ship, rand) {
  const back = ship.angle + Math.PI;
  for (const side of [-5.5, 5.5]) {
    const ox = Math.cos(ship.angle) * -16 - Math.sin(ship.angle) * side;
    const oy = Math.sin(ship.angle) * -16 + Math.cos(ship.angle) * side;
    const spread = (rand() - 0.5) * 0.35;
    const speed = 220 + rand() * 120;
    particles.list.push({
      x: ship.x + ox,
      y: ship.y + oy,
      vx: ship.vx + Math.cos(back + spread) * speed,
      vy: ship.vy + Math.sin(back + spread) * speed,
      life: 0.55 + rand() * 0.35,
      age: 0,
      kind: 'exhaust',
    });
  }
}

export function emitSparks(particles, x, y, rand, count = 14, color = 'spark') {
  for (let i = 0; i < count; i += 1) {
    const a = rand() * Math.PI * 2;
    const s = 60 + rand() * 200;
    particles.list.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.6 + rand() * 0.6, age: 0, kind: color });
  }
}

export function stepParticles(particles, dt) {
  for (const p of particles.list) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - dt * 0.8;
    p.vy *= 1 - dt * 0.8;
  }
  particles.list = particles.list.filter((p) => p.age < p.life);
  if (particles.list.length > 1500) particles.list.splice(0, particles.list.length - 1500);
}

export function drawParticles(ctx, particles, toScreen, zoom) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const p of particles.list) {
    const k = 1 - p.age / p.life;
    const s = toScreen(p.x, p.y);
    if (p.kind === 'exhaust') {
      const hot = k > 0.6;
      ctx.fillStyle = hot ? `rgba(255,${200 + 55 * k},150,${k * 0.8})` : `rgba(255,${90 + 120 * k},40,${k * 0.6})`;
      const r = (2.5 + (1 - k) * 7) * Math.max(0.5, zoom);
      ctx.beginPath();
      ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'scan') {
      ctx.fillStyle = `rgba(125,255,207,${k})`;
      ctx.fillRect(s.x - 1.5, s.y - 1.5, 3, 3);
    } else {
      ctx.fillStyle = `rgba(255,220,150,${k})`;
      ctx.fillRect(s.x - 1, s.y - 1, 2.5, 2.5);
    }
  }
  ctx.restore();
}
