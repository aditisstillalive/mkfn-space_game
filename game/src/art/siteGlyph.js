// Icons for surface anomalies: a framed hexagon with each kind's own mark inside, coloured by
// what the site does (chart fragments cyan, fuel amber, hull blue, probes violet, data teal).

const EFFECT_COLORS = { chart: '#9df0ff', fuel: '#ffb35c', hull: '#8fc4ff', probe: '#d8a6ff', blueprint: '#ffe08a', data: '#7dffcf' };

export function siteColor(anomaly) {
  return EFFECT_COLORS[anomaly.effect] ?? '#ffffff';
}

export function drawSiteGlyph(ctx, anomaly, x, y, r, time = 0, known = true) {
  const color = known ? siteColor(anomaly) : '#4a5870';
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = known ? `${color}22` : 'rgba(255,255,255,0.03)';
  ctx.lineWidth = Math.max(1, r / 14);
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Rotating survey ticks.
  ctx.rotate(time * 0.6);
  for (let i = 0; i < 3; i += 1) {
    ctx.rotate((Math.PI * 2) / 3);
    ctx.beginPath();
    ctx.moveTo(r * 1.15, 0);
    ctx.lineTo(r * 1.35, 0);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = color;
  ctx.font = `bold ${Math.round(r * 0.9)}px "DejaVu Sans Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(known ? anomaly.glyph : '?', x, y + 1);
  ctx.textBaseline = 'alphabetic';
}
