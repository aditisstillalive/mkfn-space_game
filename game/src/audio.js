// Sound, synthesised live with WebAudio (no sound files): a filtered-noise thruster rumble that
// follows the throttle, a rising scan tone, chimes for discoveries (a brighter chord for a first of
// its kind), a sweep for jumps and a thud for impacts. Starts on the first key or click.

export function createAudio() {
  let ctx = null;
  let master = null;
  let thrustGain = null;
  let scanOsc = null;
  let scanGain = null;

  function start() {
    if (ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    ctx = new AudioCtx();
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
    // Thruster: looping noise through a low-pass filter.
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 380;
    thrustGain = ctx.createGain();
    thrustGain.gain.value = 0;
    noise.connect(filter).connect(thrustGain).connect(master);
    noise.start();
    scanOsc = ctx.createOscillator();
    scanOsc.type = 'triangle';
    scanOsc.frequency.value = 300;
    scanGain = ctx.createGain();
    scanGain.gain.value = 0;
    scanOsc.connect(scanGain).connect(master);
    scanOsc.start();
  }

  function tone(freq, when, length, type = 'sine', volume = 0.3) {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, ctx.currentTime + when);
    gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + when + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + length);
    osc.connect(gain).connect(master);
    osc.start(ctx.currentTime + when);
    osc.stop(ctx.currentTime + when + length + 0.05);
  }

  return {
    start,
    /** Called every frame with the ship's throttle and the scan's progress (or -1 when idle). */
    update(thrusting, scanProgress) {
      if (!ctx) return;
      thrustGain.gain.setTargetAtTime(thrusting ? 0.5 : 0, ctx.currentTime, 0.05);
      scanGain.gain.setTargetAtTime(scanProgress >= 0 ? 0.08 : 0, ctx.currentTime, 0.05);
      if (scanProgress >= 0) scanOsc.frequency.setTargetAtTime(280 + scanProgress * 700, ctx.currentTime, 0.03);
    },
    play(event) {
      if (!ctx) return;
      if (event === 'first') [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.9, 'triangle', 0.25));
      else if (event === 'discovery') [587, 880].forEach((f, i) => tone(f, i * 0.08, 0.6, 'sine', 0.25));
      else if (event === 'site') [440, 554, 659].forEach((f, i) => tone(f, i * 0.07, 0.5, 'square', 0.08));
      else if (event === 'probe') tone(900, 0, 0.15, 'square', 0.08);
      else if (event === 'jump') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.setValueAtTime(80, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1400, ctx.currentTime + 0.8);
        gain.gain.setValueAtTime(0.25, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1);
        osc.connect(gain).connect(master);
        osc.start();
        osc.stop(ctx.currentTime + 1.05);
      } else if (event === 'burn') tone(110, 0, 0.5, 'sawtooth', 0.15);
      else if (event === 'install') [330, 440].forEach((f, i) => tone(f, i * 0.1, 0.3, 'square', 0.08));
      else if (event === 'hit') tone(70, 0, 0.3, 'sawtooth', 0.3);
      else if (event === 'deny') tone(150, 0, 0.18, 'square', 0.1);
    },
  };
}
