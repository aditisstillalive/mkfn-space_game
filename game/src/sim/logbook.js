// The captain's log: every discovery, jump, hazard and install lands here with its day stamp.
// Kinds colour the line and pick its icon in ui/hud.js.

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

export function addLog(state, kind, text) {
  state.log.push({ day: Math.floor(state.day), kind, text });
  if (state.log.length > 80) state.log.shift();
}
