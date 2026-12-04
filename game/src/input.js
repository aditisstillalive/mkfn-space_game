// Keyboard and mouse: held keys for flight, one-shot presses for actions, and the mouse mapped
// into the 1280x800 logical screen for clicks, hover and the zoom wheel.
import { VIEW } from './config.js';

export function createInput(canvas, layout) {
  const held = new Set();
  const pressed = [];
  const clicks = [];
  const mouse = { x: -1, y: -1 };
  let wheel = 0;

  const toLogical = (event) => {
    const rect = canvas.getBoundingClientRect();
    const { scale, offsetX, offsetY } = layout();
    return { x: (event.clientX - rect.left - offsetX) / scale, y: (event.clientY - rect.top - offsetY) / scale };
  };

  window.addEventListener('keydown', (event) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(event.code)) event.preventDefault();
    if (!held.has(event.code)) pressed.push(event.code);
    held.add(event.code);
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());
  canvas.addEventListener('mousemove', (event) => Object.assign(mouse, toLogical(event)));
  canvas.addEventListener('mousedown', (event) => {
    const p = toLogical(event);
    Object.assign(mouse, p);
    clicks.push({ ...p, button: event.button });
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    wheel += Math.sign(event.deltaY);
  }, { passive: false });

  return {
    mouse,
    isHeld: (...codes) => codes.some((c) => held.has(c)),
    takePressed: () => pressed.splice(0, pressed.length),
    takeClicks: () => clicks.splice(0, clicks.length),
    takeWheel: () => {
      const w = wheel;
      wheel = 0;
      return w;
    },
    inView: () => mouse.x >= 0 && mouse.y >= 0 && mouse.x <= VIEW.width && mouse.y <= VIEW.height,
  };
}
