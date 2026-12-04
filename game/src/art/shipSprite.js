// The survey ship Tallyhand: a tuning-fork hull, two forward prongs cradling a scanner dish, a
// long spine and twin drive nacelles. Drawn with paths so it reads at 20 px and at 300 px.

/** Draw the ship centred at (x, y), nose along `angle`, `scale` 1 = 36 px long. */
export function drawShip(ctx, x, y, angle, scale, opts = {}) {
  const { thrust = false, retro = false, flicker = 0, scanning = false, time = 0, flameScale = 1 } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  if (thrust) {
    const len = (26 + flicker * 14) * flameScale;
    for (const side of [-5.5, 5.5]) {
      const flame = ctx.createLinearGradient(-16, 0, -16 - len, 0);
      flame.addColorStop(0, 'rgba(255,250,220,0.95)');
      flame.addColorStop(0.3, 'rgba(255,170,60,0.85)');
      flame.addColorStop(1, 'rgba(255,80,20,0)');
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.moveTo(-15, side - 2.6);
      ctx.quadraticCurveTo(-16 - len * 0.6, side - 3.5, -16 - len, side);
      ctx.quadraticCurveTo(-16 - len * 0.6, side + 3.5, -15, side + 2.6);
      ctx.closePath();
      ctx.fill();
    }
  }
  if (retro) {
    ctx.fillStyle = 'rgba(160,220,255,0.8)';
    for (const side of [-9, 9]) {
      ctx.beginPath();
      ctx.moveTo(10, side);
      ctx.lineTo(19 + flicker * 5, side + Math.sign(side) * 3);
      ctx.lineTo(10, side + Math.sign(side) * 2);
      ctx.fill();
    }
  }

  // Nacelles.
  ctx.fillStyle = '#2c3442';
  ctx.strokeStyle = '#9fb3c8';
  ctx.lineWidth = 0.9;
  for (const side of [-5.5, 5.5]) {
    ctx.beginPath();
    ctx.roundRect(-16, side - 3, 12, 6, 2);
    ctx.fill();
    ctx.stroke();
  }
  // Spine.
  ctx.fillStyle = '#d9dee6';
  ctx.beginPath();
  ctx.moveTo(-10, -3);
  ctx.lineTo(6, -3.5);
  ctx.lineTo(6, 3.5);
  ctx.lineTo(-10, 3);
  ctx.closePath();
  ctx.fill();
  // Prongs: the fork that names the hull.
  ctx.fillStyle = '#e8ebf0';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(2, side * 3);
    ctx.lineTo(20, side * 7.5);
    ctx.lineTo(18, side * 10.5);
    ctx.lineTo(0, side * 7);
    ctx.closePath();
    ctx.fill();
  }
  // Amber survey stripes.
  ctx.fillStyle = '#ffb020';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(10, side * 5.2);
    ctx.lineTo(16, side * 6.8);
    ctx.lineTo(15.4, side * 8.4);
    ctx.lineTo(9.4, side * 6.8);
    ctx.closePath();
    ctx.fill();
  }
  // Dish between the prongs.
  ctx.fillStyle = scanning ? '#7dffcf' : '#6fa8c8';
  ctx.beginPath();
  ctx.ellipse(10, 0, 2.2, 4.4, 0, 0, Math.PI * 2);
  ctx.fill();
  if (scanning) {
    ctx.strokeStyle = `rgba(125,255,207,${0.5 + 0.5 * Math.sin(time * 12)})`;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(10, 0, 7, -0.9, 0.9);
    ctx.stroke();
  }
  // Bridge window.
  ctx.fillStyle = '#ffd36b';
  ctx.fillRect(-4, -1.2, 4, 2.4);
  ctx.restore();
}
