// The title screen: the ship over a ringed world, the inverted rule stated plainly, the scope of
// the chart, and New Voyage / Continue.
import { VIEW } from '../config.js';
import { BODY_CLASSES } from '../data/bodyClasses.js';
import { ANOMALIES } from '../data/anomalies.js';
import { MODULES } from '../data/modules.js';
import { paintBackdrop } from '../art/backdrop.js';
import { drawBody } from '../art/planetPainter.js';
import { drawShip } from '../art/shipSprite.js';
import { bodyCount, siteCount } from '../sim/galaxy.js';
import { CONTRACT_POOL_SIZE } from '../sim/contracts.js';
import { COLORS, button, keycap, text } from '../ui/widgets.js';

const HERO = { id: 'hero', classId: 'ringed', seed: 31337, rings: true };

export function drawTitle(ctx, state, view, time, hasSave) {
  ctx.drawImage(paintBackdrop(2024, '#ff9a3c', VIEW.width, VIEW.height), 0, 0);
  drawBody(ctx, HERO, 1030, 400, 150, Math.PI * 1.15);
  drawShip(ctx, 760 + Math.sin(time * 0.6) * 8, 640 + Math.cos(time * 0.5) * 5, -0.45, 3.6, { thrust: true, flicker: Math.abs(Math.sin(time * 30)), scanning: true, time });

  text(ctx, 'BURN WHAT', 70, 190, { size: 64, weight: 'bold', color: COLORS.amber });
  text(ctx, 'YOU LEARN', 70, 254, { size: 64, weight: 'bold', color: COLORS.amberSoft });
  text(ctx, 'A space survey where discoveries are the fuel.', 72, 292, { size: 18, color: COLORS.ink });
  const rules = [
    'There are no fuel depots past Harbour.',
    'Scan worlds for DATA. Your reactor burns DATA into FUEL.',
    'A kind you have never seen pays triple. Repeats pay less.',
    'So the near stars run dry, and the deep ones pay.',
    'Reach the Lantern before life support runs out.',
  ];
  rules.forEach((line, i) => text(ctx, `› ${line}`, 72, 332 + i * 22, { size: 14, color: i === 1 ? COLORS.teal : COLORS.dim }));

  const g = state.galaxy;
  const scope = `${g.systems.length} SYSTEMS · ${bodyCount(g)} WORLDS · ${siteCount(g)} SITES · ${BODY_CLASSES.length} CLASSES · ${ANOMALIES.length} ANOMALIES · ${MODULES.length} MODULES · ${CONTRACT_POOL_SIZE} CONTRACTS`;
  text(ctx, scope, 72, 470, { size: 12, weight: 'bold', color: COLORS.amber });

  button(ctx, 'new', 'NEW VOYAGE  [ENTER]', 72, 500, 260, 40, { hot: true, size: 14 });
  if (hasSave) button(ctx, 'continue', 'CONTINUE  [C]', 344, 500, 200, 40, { size: 14 });

  let x = 72;
  const y = 600;
  x = keycap(ctx, 'W', x, y);
  x = keycap(ctx, 'A', x, y);
  x = keycap(ctx, 'S', x, y);
  x = keycap(ctx, 'D', x, y);
  text(ctx, 'fly (or arrows)', x, y, { size: 12, color: COLORS.dim });
  x += 130;
  x = keycap(ctx, 'SPACE', x, y);
  text(ctx, 'scan', x, y, { size: 12, color: COLORS.dim });
  x += 50;
  x = keycap(ctx, 'P', x, y);
  text(ctx, 'probe', x, y, { size: 12, color: COLORS.dim });
  x += 56;
  x = keycap(ctx, 'R', x, y);
  text(ctx, 'burn DATA→FUEL', x, y, { size: 12, color: COLORS.dim });
  let x2 = 72;
  const y2 = 628;
  x2 = keycap(ctx, 'M', x2, y2);
  text(ctx, 'chart & jump', x2, y2, { size: 12, color: COLORS.dim });
  x2 += 110;
  x2 = keycap(ctx, 'H', x2, y2);
  text(ctx, 'hangar', x2, y2, { size: 12, color: COLORS.dim });
  x2 += 66;
  x2 = keycap(ctx, 'C', x2, y2);
  text(ctx, 'codex', x2, y2, { size: 12, color: COLORS.dim });
  x2 += 58;
  x2 = keycap(ctx, 'WHEEL', x2, y2);
  text(ctx, 'zoom', x2, y2, { size: 12, color: COLORS.dim });
  text(ctx, 'An original game. Every world, star and name is generated from the voyage seed.', 72, 760, { size: 11, color: COLORS.faint });
}
