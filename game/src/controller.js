// The game controller: which screen is up, what each key and click does there, and the fixed-step
// update of the voyage while flying. main.js owns the loop; shots.js drives this same controller.
import { STEP } from './config.js';
import { createVoyage, checkEnding, installModule, fabricateProbe, saveVoyage, loadVoyage, clearVoyage } from './sim/voyage.js';
import { stepFlight } from './sim/flight.js';
import { stepScan, stepProbes, launchProbe } from './sim/scanner.js';
import { burnData } from './sim/reactor.js';
import { performJump } from './sim/jumpDrive.js';
import { currentSystem } from './sim/orbits.js';
import { createParticles, emitExhaust, emitSparks, stepParticles } from './art/particles.js';
import { buttonAt, resetButtons } from './ui/widgets.js';
import { tabScreen } from './ui/statusRail.js';
import { drawFlight } from './views/flightView.js';
import { drawChart, systemAtPoint } from './views/chartView.js';
import { drawHangar } from './views/hangarView.js';
import { drawCodex } from './views/codexView.js';
import { drawTitle } from './views/titleView.js';
import { drawEnd } from './views/endView.js';
import { CARD_SECONDS } from './ui/discoveryCard.js';
import { VIEW } from './config.js';

export function createView() {
  return { screen: 'title', zoom: 0.55, camX: 0, camY: 0, snap: true, particles: createParticles(), chartTarget: null, hover: null, paused: false, time: 0 };
}

export function createController(seed, audio) {
  let state = createVoyage(seed);
  const view = createView();
  let hasSave = Boolean(loadVoyage());
  let accumulator = 0;
  const rand = Math.random;

  function newVoyage() {
    state = createVoyage((Math.random() * 4294967296) >>> 0);
    view.screen = 'flight';
    view.snap = true;
    view.particles = createParticles();
    clearVoyage();
  }

  function goto(screen) {
    if (state.ending && screen !== 'title') return;
    view.screen = screen;
    if (screen === 'chart' && view.chartTarget == null) view.chartTarget = state.systemId;
    if (screen === 'flight') view.snap = true;
  }

  function tryJump() {
    const target = view.chartTarget != null ? state.galaxy.systems[view.chartTarget] : null;
    if (target && performJump(state, target)) {
      checkEnding(state, 0);
      view.screen = 'flight';
      view.snap = true;
      view.particles = createParticles();
      saveVoyage(state);
      hasSave = true;
    } else audio.play('deny');
  }

  function handleButton(id) {
    if (!id) return false;
    const tab = tabScreen(id);
    if (tab) goto(tab);
    else if (id === 'new') newVoyage();
    else if (id === 'continue') {
      const saved = loadVoyage();
      if (saved) {
        state = saved;
        view.screen = 'flight';
        view.snap = true;
      }
    } else if (id === 'jump') tryJump();
    else if (id === 'probe') {
      if (!fabricateProbe(state)) audio.play('deny');
      checkEnding(state, 0);
    } else if (id.startsWith('buy:')) {
      if (installModule(state, id.slice(4))) {
        saveVoyage(state);
        hasSave = true;
      } else audio.play('deny');
      // Hangar days come out of life support too: the last install can be the one that ends it.
      checkEnding(state, 0);
    }
    return true;
  }

  function handleKeys(keys) {
    for (const code of keys) {
      audio.start();
      if (view.screen === 'title') {
        if (code === 'Enter' || code === 'Space') newVoyage();
        else if (code === 'KeyC' && hasSave) handleButton('continue');
        continue;
      }
      if (view.screen === 'end') {
        if (code === 'Enter') newVoyage();
        continue;
      }
      if (code === 'KeyM' || code === 'Tab') goto(view.screen === 'chart' ? 'flight' : 'chart');
      else if (code === 'KeyH') goto(view.screen === 'hangar' ? 'flight' : 'hangar');
      else if (code === 'KeyC') goto(view.screen === 'codex' ? 'flight' : 'codex');
      else if (code === 'KeyF') goto('flight');
      else if (code === 'Escape') {
        if (view.screen === 'flight') view.paused = !view.paused;
        else goto('flight');
      } else if (view.screen === 'flight' && !view.paused) {
        if (code === 'KeyR') {
          if (burnData(state) > 0) audio.play('burn');
          else audio.play('deny');
        } else if (code === 'KeyP') {
          if (!launchProbe(state)) audio.play('deny');
        }
      } else if (view.screen === 'chart' && (code === 'KeyJ' || code === 'Enter')) tryJump();
      else if (view.screen === 'hangar' && code === 'KeyB') handleButton('probe');
    }
  }

  function handleClicks(clicks) {
    for (const click of clicks) {
      audio.start();
      if (handleButton(buttonAt(click.x, click.y))) continue;
      if (view.screen === 'chart') {
        const system = systemAtPoint(state, click.x, click.y);
        if (system) view.chartTarget = system.id;
      }
    }
  }

  /** One fixed step of flight. `controls` is { turn, thrust, retro, scan }. */
  function stepVoyage(controls) {
    const hullBefore = state.ship.hull;
    stepFlight(state, controls, STEP);
    stepScan(state, controls.scan, STEP);
    stepProbes(state, STEP);
    if (state.ship.thrusting) emitExhaust(view.particles, state.ship, rand);
    if (state.ship.hull < hullBefore - 0.4) emitSparks(view.particles, state.ship.x, state.ship.y, rand);
    stepParticles(view.particles, STEP);
    decayFx(STEP);
    checkEnding(state, STEP);
  }

  function decayFx(dt) {
    const fx = state.fx;
    fx.jumpFlash = Math.max(0, fx.jumpFlash - dt * 1.4);
    fx.hit = Math.max(0, fx.hit - dt * 2);
    fx.reactorPulse = Math.max(0, fx.reactorPulse - dt * 1.5);
    fx.chartPing = Math.max(0, fx.chartPing - dt * 0.5);
    state.popups ??= [];
    for (const popup of state.popups) popup.age += dt;
    state.popups = state.popups.filter((popup) => popup.age < 3);
    if (state.card) {
      state.card.age += dt;
      if (state.card.age > CARD_SECONDS) state.card = null;
    }
  }

  function update(input, dt) {
    view.time += dt;
    state.time = view.time;
    handleKeys(input.takePressed());
    handleClicks(input.takeClicks());
    view.hover = buttonAt(input.mouse.x, input.mouse.y);
    const wheel = input.takeWheel();
    if (wheel && view.screen === 'flight') view.zoom = Math.max(0.18, Math.min(1.4, view.zoom * (wheel > 0 ? 0.88 : 1.14)));
    if (view.screen === 'flight' && !view.paused && !state.ending) {
      accumulator += Math.min(dt, 0.25);
      const controls = {
        turn: (input.isHeld('KeyD', 'ArrowRight') ? 1 : 0) - (input.isHeld('KeyA', 'ArrowLeft') ? 1 : 0),
        thrust: input.isHeld('KeyW', 'ArrowUp'),
        retro: input.isHeld('KeyS', 'ArrowDown'),
        scan: input.isHeld('Space'),
      };
      while (accumulator >= STEP) {
        stepVoyage(controls);
        accumulator -= STEP;
      }
      audio.update(state.ship.thrusting, state.scan.active ? state.scan.progress : -1);
    } else {
      accumulator = 0;
      audio.update(false, -1);
      decayFx(dt);
    }
    for (const event of state.events.splice(0)) audio.play(event);
    if (state.ending && view.screen !== 'end' && view.screen !== 'title') {
      view.screen = 'end';
      clearVoyage();
      hasSave = false;
    }
  }

  function draw(ctx) {
    resetButtons();
    const t = view.time;
    if (view.screen === 'title') drawTitle(ctx, state, view, t, hasSave);
    else if (view.screen === 'chart') drawChart(ctx, state, view, t);
    else if (view.screen === 'hangar') drawHangar(ctx, state, view, t);
    else if (view.screen === 'codex') drawCodex(ctx, state, view, t);
    else if (view.screen === 'end') drawEnd(ctx, state, view, t);
    else {
      drawFlight(ctx, state, view, t);
      if (view.paused) {
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(0, 0, VIEW.width, VIEW.height);
        ctx.fillStyle = '#ffb020';
        ctx.font = 'bold 40px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('PAUSED · ESC', VIEW.width / 2, VIEW.height / 2);
        ctx.textAlign = 'left';
      }
    }
  }

  return {
    update,
    draw,
    stepVoyage,
    get state() {
      return state;
    },
    set state(next) {
      state = next;
    },
    view,
    system: () => currentSystem(state),
  };
}
