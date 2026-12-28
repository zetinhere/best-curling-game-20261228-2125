// Synthesised rink sounds — no audio files, everything from WebAudio.
// Granite rumble while a stone slides, a clack on contact, brush swishes
// while sweeping, and a little chime when an end is counted.

let ctx = null;
let master = null;
let rumble = null;
let muted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function isMuted() { return muted; }

function noiseBuffer(seconds) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

/** Continuous slide rumble; call with the fastest stone's speed, 0 to stop. */
export function setRumble(speed) {
  if (!ctx) return;
  if (speed > 12 && !rumble) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(2);
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(master);
    src.start();
    rumble = { src, filter, gain };
  }
  if (rumble) {
    const level = Math.min(0.22, speed / 1600);
    rumble.gain.gain.setTargetAtTime(level, ctx.currentTime, 0.08);
    rumble.filter.frequency.setTargetAtTime(180 + speed * 0.9, ctx.currentTime, 0.1);
    if (speed <= 12) {
      const dying = rumble;
      rumble = null;
      setTimeout(() => { try { dying.src.stop(); } catch { /* already stopped */ } }, 400);
    }
  }
}

export function clack(impact) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1150 + Math.random() * 500, t);
  osc.frequency.exponentialRampToValueAtTime(420, t + 0.07);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(Math.min(0.5, impact / 420), t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + 0.14);
}

export function swish() {
  if (!ctx) return;
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(0.28);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(900, t);
  filter.frequency.linearRampToValueAtTime(2100, t + 0.22);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.09, t + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
  src.connect(filter).connect(gain).connect(master);
  src.start(t);
}

function tone(freq, at, dur, level = 0.16) {
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(level, at + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(gain).connect(master);
  osc.start(at);
  osc.stop(at + dur + 0.05);
}

export function releaseWhoosh() {
  if (!ctx) return;
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(0.5);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(500, t);
  filter.frequency.linearRampToValueAtTime(1400, t + 0.4);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.07, t + 0.12);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
  src.connect(filter).connect(gain).connect(master);
  src.start(t);
}

export function countChime(scored) {
  if (!ctx) return;
  const t = ctx.currentTime;
  if (scored) { tone(659, t, 0.5); tone(880, t + 0.13, 0.6); tone(1318, t + 0.26, 0.8, 0.12); }
  else { tone(440, t, 0.4); tone(349, t + 0.16, 0.55); }
}

export function click() {
  if (!ctx) return;
  tone(920, ctx.currentTime, 0.09, 0.08);
}
