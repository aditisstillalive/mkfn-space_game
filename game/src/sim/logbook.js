// The captain's log: finds, jumps, hazards and installs by day; ui/logPanel.js draws it.

export const LOG_KINDS = {
  discovery: { color: '#7dffcf', icon: '◆' },
  first: { color: '#ffd36b', icon: '★' },
  site: { color: '#d8a6ff', icon: '▲' },
  jump: { color: '#8fc4ff', icon: '»' },
  fuel: { color: '#ffb35c', icon: '◉' },
  hazard: { color: '#ff6a5c', icon: '!' },
  chart: { color: '#9df0ff', icon: '✚' },
  contract: { color: '#ffe9a8', icon: '✓' },
  ship: { color: '#c9d6e8', icon: '⚙' },
};

/** Entries kept: enough that the codex's discovery-only view still reaches back a few systems. */
export const LOG_LIMIT = 160;

/** The kinds that are finds, not ship's business: what the codex's discovery log shows. */
export const DISCOVERY_KINDS = ['first', 'discovery', 'site', 'chart'];

export function addLog(state, kind, text) {
  state.log.push({ day: Math.floor(state.day), kind, text });
  if (state.log.length > LOG_LIMIT) state.log.shift();
}
