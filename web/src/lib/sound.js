/**
 * Ovozlar WebAudio bilan sintez qilinadi — audio fayl kerak emas.
 */
let ctx = null;
let master = null;
let enabled = true;
let ambient = null;
let rolling = null;
let noiseBuffer = null;

function ensure() {
  if (typeof window === 'undefined') return null;
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = enabled ? 0.55 : 0;
  master.connect(ctx.destination);
  return ctx;
}

function getNoise() {
  const c = ensure();
  if (!c) return null;
  if (noiseBuffer) return noiseBuffer;
  const length = Math.floor(c.sampleRate * 1.2);
  noiseBuffer = c.createBuffer(1, length, c.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  return noiseBuffer;
}

function tone(freq, dur, type = 'sine', gain = 0.15, endFreq = null) {
  if (!enabled) return;
  const c = ensure();
  if (!c) return;
  const now = c.currentTime;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + dur);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(gain, now + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(g);
  g.connect(master);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

function noiseBurst(dur = 0.08, freq = 900, gain = 0.08, q = 1.1) {
  if (!enabled) return;
  const c = ensure();
  const buffer = getNoise();
  if (!c || !buffer) return;
  const now = c.currentTime;
  const src = c.createBufferSource();
  src.buffer = buffer;
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(gain, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  src.connect(filter);
  filter.connect(g);
  g.connect(master);
  src.start(now);
  src.stop(now + dur + 0.02);
}

export const sound = {
  init() {
    const c = ensure();
    if (c && c.state === 'suspended') c.resume().catch(() => {});
  },
  setEnabled(value) {
    enabled = Boolean(value);
    if (master) master.gain.value = enabled ? 0.55 : 0;
  },
  pop() {
    tone(520, 0.12, 'sine', 0.18, 880);
    tone(1040, 0.08, 'triangle', 0.06);
  },
  beep() {
    tone(1180, 0.09, 'square', 0.09);
  },
  click() {
    tone(700, 0.05, 'sine', 0.06);
  },
  thanks() {
    tone(660, 0.16, 'sine', 0.12);
    setTimeout(() => tone(880, 0.2, 'sine', 0.12), 120);
    setTimeout(() => tone(1320, 0.26, 'sine', 0.1), 250);
  },
  step() {
    noiseBurst(0.07, 420, 0.05, 0.8);
  },
  startAmbient() {
    if (!enabled || ambient) return;
    const c = ensure();
    if (!c) return;
    const gain = c.createGain();
    gain.gain.value = 0.0001;
    gain.gain.linearRampToValueAtTime(0.035, c.currentTime + 2.5);
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1400;
    gain.connect(filter);
    filter.connect(master);
    const freqs = [220, 277.18, 329.63, 440];
    const oscs = freqs.map((freq, i) => {
      const osc = c.createOscillator();
      osc.type = i % 2 ? 'triangle' : 'sine';
      osc.frequency.value = freq;
      osc.detune.value = i % 2 ? 6 : -5;
      const g = c.createGain();
      g.gain.value = i === 0 ? 0.5 : 0.26;
      osc.connect(g);
      g.connect(gain);
      osc.start();
      return osc;
    });
    ambient = { gain, oscs, filter };
  },
  stopAmbient() {
    if (!ambient || !ctx) return;
    const { gain, oscs } = ambient;
    const now = ctx.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(0.0001, now + 0.6);
    oscs.forEach((osc) => {
      try {
        osc.stop(now + 0.7);
      } catch {
        /* allaqachon to'xtagan */
      }
    });
    ambient = null;
  },
  setRolling(active) {
    if (!enabled) {
      if (rolling) sound.stopRolling();
      return;
    }
    if (active && !rolling) {
      const c = ensure();
      const buffer = getNoise();
      if (!c || !buffer) return;
      const src = c.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 320;
      const gain = c.createGain();
      gain.gain.value = 0.0001;
      gain.gain.linearRampToValueAtTime(0.035, c.currentTime + 0.25);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start();
      rolling = { src, gain };
    } else if (!active && rolling) {
      sound.stopRolling();
    }
  },
  stopRolling() {
    if (!rolling || !ctx) return;
    const { src, gain } = rolling;
    const now = ctx.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(0.0001, now + 0.25);
    try {
      src.stop(now + 0.3);
    } catch {
      /* allaqachon to'xtagan */
    }
    rolling = null;
  },
};
