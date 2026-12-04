// Boot: size the canvas to the window (the game draws on a 1280x800 logical screen, letterboxed),
// wire input and sound to the controller, and run the frame loop. ?shot=<name>&seed=N stages a
// screenshot scene instead (see shots.js) and sets window.__shotReady when it is painted.
import { VIEW } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createController } from './controller.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : (Math.random() * 4294967296) >>> 0;
const layoutNow = { scale: 1, offsetX: 0, offsetY: 0 };

function resize() {
  const dpr = window.devicePixelRatio || 1;
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const scale = Math.min(w / VIEW.width, h / VIEW.height);
  layoutNow.scale = scale;
  layoutNow.offsetX = (w - VIEW.width * scale) / 2;
  layoutNow.offsetY = (h - VIEW.height * scale) / 2;
  layoutNow.dpr = dpr;
}

function beginFrame() {
  const { scale, offsetX, offsetY, dpr } = layoutNow;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#02040a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale * dpr, 0, 0, scale * dpr, offsetX * dpr, offsetY * dpr);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, VIEW.width, VIEW.height);
  ctx.clip();
}

window.addEventListener('resize', resize);
resize();

const audio = createAudio();
const controller = createController(seed, audio);
const shot = params.get('shot');

if (shot) {
  stageShot(shot, controller);
  let painted = 0;
  const paint = () => {
    beginFrame();
    controller.draw(ctx);
    ctx.restore();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paint);
} else {
  const input = createInput(canvas, () => layoutNow);
  let last = performance.now();
  const frame = (now) => {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    controller.update(input, dt);
    beginFrame();
    controller.draw(ctx);
    ctx.restore();
  };
  requestAnimationFrame(frame);
}
