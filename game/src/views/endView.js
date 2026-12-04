// The voyage's end: why it ended, the route on a small chart, and the survey's totals and score.
import { VIEW } from '../config.js';
import { BODY_CLASSES } from '../data/bodyClasses.js';
import { ANOMALIES } from '../data/anomalies.js';
import { paintBackdrop } from '../art/backdrop.js';
import { voyageScore } from '../sim/voyage.js';
import { COLORS, button, panel, text, wrap } from '../ui/widgets.js';

const ENDINGS = {
  lantern: { title: 'THE LANTERN, REACHED', color: COLORS.amberSoft, line: 'You charted the light at the edge of the map. The survey is complete.' },
  wreck: { title: 'HULL BREACHED', color: COLORS.red, line: 'The Tallyhand broke apart. Its log beacon carries the survey home.' },
  days: { title: 'LIFE SUPPORT EXHAUSTED', color: COLORS.red, line: 'The recyclers gave out. The log transmits on, unattended.' },
  adrift: { title: 'ADRIFT', color: COLORS.red, line: 'An empty tank and nothing left to burn. You knew too little to go on.' },
};

export function drawEnd(ctx, state, view, time) {
  ctx.drawImage(paintBackdrop(9001, '#8a3a2a', VIEW.width, VIEW.height), 0, 0);
  const ending = ENDINGS[state.ending] ?? ENDINGS.adrift;
  text(ctx, ending.title, VIEW.width / 2, 150, { size: 44, weight: 'bold', align: 'center', color: ending.color });
  text(ctx, ending.line, VIEW.width / 2, 190, { size: 16, align: 'center', color: COLORS.ink });
  panel(ctx, 340, 230, 600, 360, `SURVEY RECORD · DAY ${Math.floor(state.day)}`);
  const systems = state.galaxy.systems;
  const rows = [
    ['Systems visited', `${systems.filter((s) => s.visited).length}/${systems.length}`],
    ['Worlds charted', `${state.stats.scans}`],
    ['Sites probed', `${state.stats.sites}`],
    ['Body classes found', `${Object.keys(state.codex).length}/${BODY_CLASSES.length}`],
    ['Anomaly kinds found', `${Object.keys(state.anomalyCodex).length}/${ANOMALIES.length}`],
    ['DATA earned / burned', `${Math.round(state.stats.dataEarned)} / ${Math.round(state.stats.dataBurned)}`],
    ['Jumps / chart distance', `${state.stats.jumps} / ${Math.round(state.stats.distance)}`],
    ['Contracts completed', `${state.contracts.completed}`],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 370, 280 + i * 32, { size: 15, color: COLORS.dim });
    text(ctx, v, 910, 280 + i * 32, { size: 15, weight: 'bold', align: 'right', color: COLORS.ink });
  });
  // The route, star by star: the voyage told as a line.
  const route = state.route.map((id) => systems[id].name).join(' → ');
  wrap(ctx, `ROUTE  ${route}`, 370, 280 + rows.length * 32 + 6, 540, 15, { size: 11, color: COLORS.amberSoft });
  text(ctx, `SCORE ${voyageScore(state)}`, VIEW.width / 2, 640, { size: 30, weight: 'bold', align: 'center', color: COLORS.amber });
  button(ctx, 'new', 'NEW VOYAGE  [ENTER]', VIEW.width / 2 - 130, 670, 260, 40, { hot: true, size: 14 });
}
