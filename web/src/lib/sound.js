/**
 * TEZ BOZOR ovoz tizimi — Web Audio API.
 *
 * Ovoz shinalari (bus): qadam, savat, mahsulot, kassa, atrof-muhit, musiqa.
 * Har bir shina alohida sozlanadi (Sozlamalar > Ovoz), umumiy ovoz ustidan
 * "Umumiy ovoz" slayderi turadi. Katta zal uchun sun'iy aks-sado, muzlatgich
 * va kassa uchun 3D (HRTF) manbalar ishlatiladi.
 */
import {
  footstepBuffer,
  cartRollBuffer,
  cartRattleBuffer,
  productBuffer,
  putInCartBuffer,
  removeItemBuffer,
  beltBuffer,
  drawerBuffer,
  printerBuffer,
  murmurBuffer,
  fridgeBuffer,
  distantCartBuffer,
  doorBuffer,
  streetBuffer,
  hallImpulse,
} from './audioBuffers.js';

export const DEFAULT_VOLUMES = {
  master: 1,
  footsteps: 0.65,
  cart: 0.4,
  product: 0.5,
  kassa: 0.6,
  ambience: 0.2,
  music: 0.15,
};

const BUS_KEYS = ['footsteps', 'cart', 'product', 'kassa', 'ambience', 'music', 'ui'];

let ctx = null;
let master = null;
let entranceFilter = null;
let reverb = null;
let reverbSend = null;
let buses = {};
let samples = null;

let enabled = true;
let musicOn = true;
let volumes = { ...DEFAULT_VOLUMES };
let ducked = false;
let sceneOn = false;
let lastStepVariant = -1;

let cart = null;
let belt = null;
let music = null;
let ambience = null;
let eventTimer = null;
let musicPluckTimer = null;

/* --------------------------------- yordamchi -------------------------------- */

const rand = (min, max) => min + Math.random() * (max - min);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

function ramp(param, value, seconds = 0.12) {
  if (!param || !ctx) return;
  const now = ctx.currentTime;
  param.cancelScheduledValues(now);
  param.setValueAtTime(Math.max(0.0001, param.value), now);
  param.linearRampToValueAtTime(Math.max(0.0001, value), now + seconds);
}

function busTarget(name) {
  if (name === 'ui') return 0.55;
  if (name === 'music') return musicOn ? volumes.music * (ducked ? 0.35 : 1) : 0;
  return volumes[name] ?? DEFAULT_VOLUMES[name] ?? 0.5;
}

function applyVolumes() {
  if (!ctx) return;
  if (master) ramp(master.gain, enabled ? volumes.master : 0, 0.1);
  BUS_KEYS.forEach((name) => {
    if (buses[name]) ramp(buses[name].gain, busTarget(name), name === 'music' ? 0.35 : 0.1);
  });
}

function makePanner(c, x, y, z) {
  const panner = c.createPanner();
  panner.panningModel = 'HRTF';
  panner.distanceModel = 'inverse';
  panner.refDistance = 3;
  panner.rolloffFactor = 1.15;
  panner.maxDistance = 46;
  if (panner.positionX) {
    panner.positionX.value = x;
    panner.positionY.value = y;
    panner.positionZ.value = z;
  } else {
    panner.setPosition(x, y, z);
  }
  return panner;
}

function loopSource(c, buffer, destination) {
  const src = c.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  src.connect(destination);
  src.start();
  return src;
}

function playBuffer(buffer, { bus = 'ui', gain = 1, rate = 1, send = 0, when = 0 } = {}) {
  if (!enabled || !ctx || !buffer) return;
  const c = ctx;
  const target = buses[bus] || master;
  const src = c.createBufferSource();
  src.buffer = buffer;
  src.playbackRate.value = rate;
  const g = c.createGain();
  g.gain.value = gain;
  src.connect(g);
  g.connect(target);
  if (send > 0 && reverbSend) {
    const s = c.createGain();
    s.gain.value = send;
    g.connect(s);
    s.connect(reverbSend);
  }
  const start = c.currentTime + when;
  src.start(start);
  src.onended = () => {
    try {
      src.disconnect();
      g.disconnect();
    } catch {
      /* allaqachon uzilgan */
    }
  };
}

/* ------------------------------- namunalarni tayyorlash -------------------- */

function ensureSamples() {
  if (!ctx || samples) return samples;
  const steps = [];
  for (let i = 0; i < 8; i += 1) steps.push(footstepBuffer(ctx, i));
  const products = {};
  ['bottle', 'can', 'jar', 'bag', 'box', 'tube'].forEach((kind) => {
    products[kind] = productBuffer(ctx, kind);
  });
  samples = {
    steps,
    products,
    roll: cartRollBuffer(ctx),
    rattle: cartRattleBuffer(ctx),
    put: putInCartBuffer(ctx),
    remove: removeItemBuffer(ctx),
    belt: beltBuffer(ctx),
    drawer: drawerBuffer(ctx),
    printer: printerBuffer(ctx),
    murmur: murmurBuffer(ctx),
    fridge: fridgeBuffer(ctx),
    distant: distantCartBuffer(ctx),
    door: doorBuffer(ctx),
    street: streetBuffer(ctx),
  };
  return samples;
}

function ensure() {
  if (typeof window === 'undefined') return null;
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();

  master = ctx.createGain();
  master.gain.value = enabled ? volumes.master : 0;
  entranceFilter = ctx.createBiquadFilter();
  entranceFilter.type = 'lowpass';
  entranceFilter.frequency.value = 20000;
  entranceFilter.Q.value = 0.6;
  master.connect(entranceFilter);
  entranceFilter.connect(ctx.destination);

  reverb = ctx.createConvolver();
  reverb.buffer = hallImpulse(ctx);
  reverbSend = ctx.createGain();
  reverbSend.gain.value = 0.55;
  const wet = ctx.createGain();
  wet.gain.value = 0.26;
  reverbSend.connect(reverb);
  reverb.connect(wet);
  wet.connect(master);

  buses = {};
  BUS_KEYS.forEach((name) => {
    const gain = ctx.createGain();
    gain.gain.value = Math.max(0.0001, busTarget(name));
    gain.connect(master);
    buses[name] = gain;
  });

  ensureSamples();
  return ctx;
}

/* ----------------------------------- musiqa -------------------------------- */

function startMusic() {
  if (music || !ctx) return;
  const c = ctx;
  const gain = c.createGain();
  gain.gain.value = 0.0001;
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1750;
  gain.connect(filter);
  filter.connect(buses.music);
  const send = c.createGain();
  send.gain.value = 0.4;
  filter.connect(send);
  send.connect(reverbSend);

  // Yumshoq akkord pedali (lo-fi / soft piano kayfiyati).
  const chord = [174.61, 220, 261.63, 329.63];
  const oscs = chord.map((freq, index) => {
    const osc = c.createOscillator();
    osc.type = index % 2 ? 'triangle' : 'sine';
    osc.frequency.value = freq;
    osc.detune.value = index % 2 ? 6 : -5;
    const g = c.createGain();
    g.gain.value = index === 0 ? 0.42 : 0.2;
    // sekin "nafas olish"
    const lfo = c.createOscillator();
    lfo.frequency.value = 0.045 + index * 0.012;
    const lfoGain = c.createGain();
    lfoGain.gain.value = 0.07;
    lfo.connect(lfoGain);
    lfoGain.connect(g.gain);
    lfo.start();
    osc.connect(g);
    g.connect(gain);
    osc.start();
    return { osc, lfo };
  });
  gain.gain.linearRampToValueAtTime(1, c.currentTime + 3);

  // Noyob ohanglar — juda sekin, xotirjam.
  const scale = [523.25, 587.33, 659.25, 783.99, 880];
  musicPluckTimer = setInterval(() => {
    if (!enabled || !musicOn || !ctx) return;
    const freq = pick(scale) * (Math.random() < 0.35 ? 0.5 : 1);
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.055, t + 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 3.4);
    osc.connect(g);
    g.connect(gain);
    osc.start(t);
    osc.stop(t + 3.6);
  }, 3200);

  music = { gain, oscs, send };
}

function stopMusic() {
  if (!music || !ctx) return;
  const { gain, oscs } = music;
  const now = ctx.currentTime;
  if (musicPluckTimer) {
    clearInterval(musicPluckTimer);
    musicPluckTimer = null;
  }
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(gain.gain.value, now);
  gain.gain.linearRampToValueAtTime(0.0001, now + 1.2);
  oscs.forEach(({ osc, lfo }) => {
    try {
      osc.stop(now + 1.4);
      lfo.stop(now + 1.4);
    } catch {
      /* to'xtagan */
    }
  });
  music = null;
}

/* -------------------------------- atrof-muhit ------------------------------ */

function startAmbience() {
  if (ambience || !ctx) return;
  const c = ctx;
  const gain = c.createGain();
  gain.gain.value = 0.0001;
  gain.connect(buses.ambience);

  const murmurFilter = c.createBiquadFilter();
  murmurFilter.type = 'lowpass';
  murmurFilter.frequency.value = 1200;
  murmurFilter.connect(gain);
  const murmur = loopSource(c, samples.murmur, murmurFilter);
  const murmurGain = c.createGain();
  murmurGain.gain.value = 0.85;
  murmur.disconnect();
  murmur.connect(murmurGain);
  murmurGain.connect(murmurFilter);

  // Konditsioner / havo
  const air = c.createOscillator();
  air.type = 'sine';
  air.frequency.value = 112;
  const airGain = c.createGain();
  airGain.gain.value = 0.12;
  air.connect(airGain);
  airGain.connect(gain);
  air.start();

  // Muzlatgichlar — 3D manba, orqa devorda.
  const fridges = [-9.5, 9.5].map((x) => {
    const panner = makePanner(c, x, 1.3, -29.2);
    panner.connect(gain);
    const src = loopSource(c, samples.fridge, panner);
    const g = c.createGain();
    g.gain.value = 0.7;
    src.disconnect();
    src.connect(g);
    g.connect(panner);
    return { panner, src, g };
  });

  // Ko'cha shovqini (kirish shishasi yaqinida ko'tariladi).
  const streetGain = c.createGain();
  streetGain.gain.value = 0.0001;
  const streetFilter = c.createBiquadFilter();
  streetFilter.type = 'lowpass';
  streetFilter.frequency.value = 1800;
  streetGain.connect(gain);
  streetFilter.connect(streetGain);
  const street = loopSource(c, samples.street, streetFilter);

  gain.gain.linearRampToValueAtTime(1, c.currentTime + 3);
  ambience = { gain, murmur, murmurGain, air, airGain, fridges, street, streetGain, streetFilter };
  scheduleEvent();
}

function stopAmbience() {
  if (!ambience || !ctx) return;
  const a = ambience;
  const now = ctx.currentTime;
  a.gain.gain.cancelScheduledValues(now);
  a.gain.gain.setValueAtTime(a.gain.gain.value, now);
  a.gain.gain.linearRampToValueAtTime(0.0001, now + 0.8);
  const sources = [a.murmur, a.street, ...a.fridges.map((f) => f.src)];
  sources.forEach((src) => {
    try {
      src.stop(now + 1);
    } catch {
      /* to'xtagan */
    }
  });
  try {
    a.air.stop(now + 1);
  } catch {
    /* to'xtagan */
  }
  ambience = null;
  if (eventTimer) {
    clearTimeout(eventTimer);
    eventTimer = null;
  }
}

/** Olisdagi tasodifiy tovushlar: savat, eshik, qadamlar. */
function scheduleEvent() {
  if (eventTimer) clearTimeout(eventTimer);
  eventTimer = setTimeout(() => {
    if (!sceneOn || !ctx) return;
    playDistant();
    scheduleEvent();
  }, rand(5200, 12000));
}

function playDistant() {
  if (!ctx || !samples) return;
  const c = ctx;
  const buffer = pick([samples.distant, samples.distant, samples.door, samples.rattle]);
  const panner = makePanner(c, rand(-19, 19), 1.1, rand(-26, 24));
  panner.connect(buses.ambience);
  const src = c.createBufferSource();
  src.buffer = buffer;
  src.playbackRate.value = rand(0.85, 1.05);
  const g = c.createGain();
  g.gain.value = buffer === samples.rattle ? 0.18 : rand(0.4, 0.7);
  src.connect(g);
  g.connect(panner);
  src.start();
  src.onended = () => {
    try {
      src.disconnect();
      g.disconnect();
      panner.disconnect();
    } catch {
      /* uzilgan */
    }
  };
}

/* ---------------------------------- API ------------------------------------ */

function footstep(running = false) {
  if (!enabled || !ctx || !samples) return;
  let variant = Math.floor(Math.random() * samples.steps.length);
  if (variant === lastStepVariant) variant = (variant + 1) % samples.steps.length;
  lastStepVariant = variant;
  playBuffer(samples.steps[variant], {
    bus: 'footsteps',
    gain: (running ? 1 : 0.85) * rand(0.88, 1.06),
    rate: rand(0.95, 1.05),
    send: 0.5,
  });
}

function cartRoll(active, running = false) {
  if (!ctx || !samples) return;
  if (!cart) {
    const gain = ctx.createGain();
    gain.gain.value = 0.0001;
    gain.connect(buses.cart);
    const send = ctx.createGain();
    send.gain.value = 0.25;
    gain.connect(send);
    send.connect(reverbSend);
    const src = loopSource(ctx, samples.roll, gain);
    cart = { gain, src, send };
  }
  const target = !enabled ? 0 : active ? (running ? 1 : 0.55) : 0;
  ramp(cart.gain.gain, target, active ? 0.18 : 0.25);
}

function cartRattle() {
  if (!enabled || !ctx || !samples) return;
  playBuffer(samples.rattle, { bus: 'cart', gain: 0.8, rate: rand(0.95, 1.08), send: 0.2 });
}

function pickup(shape = 'box') {
  if (!enabled || !ctx || !samples) return;
  const buffer = samples.products[shape] || samples.products.box;
  playBuffer(buffer, { bus: 'product', gain: 0.85, rate: rand(0.96, 1.05), send: 0.18 });
}

function putInCart() {
  if (!enabled || !ctx || !samples) return;
  playBuffer(samples.put, { bus: 'product', gain: 0.9, rate: rand(0.95, 1.05), send: 0.12 });
}

function removeItem() {
  if (!enabled || !ctx || !samples) return;
  playBuffer(samples.remove, { bus: 'product', gain: 0.7, rate: rand(0.95, 1.06) });
}

function tone(freq, dur, type = 'sine', gain = 0.12, endFreq = null, bus = 'kassa') {
  if (!enabled || !ctx) return;
  const c = ctx;
  const now = c.currentTime;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + dur);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(gain, now + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(g);
  g.connect(buses[bus] || master);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

function scanBeep() {
  if (!enabled || !ctx) return;
  tone(1180, 0.08, 'square', 0.07, null, 'kassa');
  tone(2360, 0.05, 'sine', 0.03, null, 'kassa');
}

function beltSound(active) {
  if (!ctx || !samples) return;
  if (!belt) {
    const gain = ctx.createGain();
    gain.gain.value = 0.0001;
    gain.connect(buses.kassa);
    const panner = makePanner(ctx, 0, 0.95, 13.2);
    panner.connect(gain);
    const src = loopSource(ctx, samples.belt, panner);
    belt = { gain, src };
  }
  ramp(belt.gain.gain, active && enabled ? 0.85 : 0, 0.4);
}

function drawer() {
  if (!enabled || !ctx || !samples) return;
  playBuffer(samples.drawer, { bus: 'kassa', gain: 0.85, rate: rand(0.97, 1.04), send: 0.3 });
}

function printer() {
  if (!enabled || !ctx || !samples) return;
  playBuffer(samples.printer, { bus: 'kassa', gain: 0.55, rate: rand(0.98, 1.04), send: 0.15 });
}

/** Kassir qisqa iborasi — mavjud ovoz bo'lsa gapiradi, bo'lmasa yumshoq signal. */
function cashierSay(text) {
  if (!enabled) return;
  try {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      const synth = window.speechSynthesis;
      const utterance = new SpeechSynthesisUtterance(text);
      const voices = synth.getVoices() || [];
      const voice =
        voices.find((v) => /uz|uzb/i.test(v.lang)) ||
        voices.find((v) => /tr|ru/i.test(v.lang)) ||
        voices.find((v) => /en/i.test(v.lang));
      if (voice) utterance.voice = voice;
      utterance.lang = voice?.lang || 'uz-UZ';
      utterance.rate = 0.98;
      utterance.pitch = 1.08;
      utterance.volume = Math.min(1, 0.55 * volumes.master);
      utterance.onstart = () => sound.duck(true);
      utterance.onend = () => setTimeout(() => sound.duck(false), 250);
      synth.speak(utterance);
      // Ba'zi brauzerlarda onend kelmasligi mumkin.
      setTimeout(() => sound.duck(false), 3200);
      return;
    }
  } catch {
    /* ovoz sintezi ishlamadi */
  }
  tone(520, 0.12, 'sine', 0.05, 700, 'kassa');
}

/** Katta zal aks-sadosi: 0 (quruq) .. 1 (aks-sado ko'p). */
export function setReverb(amount) {
  if (!ctx || !reverbSend) return;
  ramp(reverbSend.gain, Math.max(0, Math.min(1, amount)), 0.3);
}

export const sound = {
  init() {
    const c = ensure();
    if (c && c.state === 'suspended') c.resume().catch(() => {});
    applyVolumes();
  },

  setEnabled(value) {
    enabled = Boolean(value);
    if (!ctx) return;
    applyVolumes();
    if (!enabled) {
      cartRoll(false);
      beltSound(false);
    }
  },

  setVolumes(next) {
    volumes = { ...DEFAULT_VOLUMES, ...(next || {}) };
    applyVolumes();
  },

  setMusicEnabled(value) {
    musicOn = Boolean(value);
    applyVolumes();
  },

  startScene() {
    const c = ensure();
    if (!c || sceneOn) return;
    sceneOn = true;
    if (c.state === 'suspended') c.resume().catch(() => {});
    startMusic();
    startAmbience();
  },

  stopScene() {
    sceneOn = false;
    stopMusic();
    stopAmbience();
    cartRoll(false);
    beltSound(false);
  },

  // eski nomlar (moslik uchun)
  startAmbient() {
    sound.startScene();
  },
  stopAmbient() {
    sound.stopScene();
  },

  footstep,
  step() {
    footstep(false);
  },

  cartRoll,
  setRolling(active) {
    cartRoll(Boolean(active));
  },
  stopRolling() {
    cartRoll(false);
  },
  cartRattle,

  pickup,
  putInCart,
  removeItem,
  pop() {
    putInCart();
  },

  scanBeep,
  beep() {
    scanBeep();
  },
  belt: beltSound,
  drawer,
  printer,
  cashierSay,

  click() {
    tone(720, 0.05, 'sine', 0.045, null, 'ui');
  },

  thanks() {
    cashierSay('Rahmat!');
    setTimeout(() => {
      tone(660, 0.14, 'sine', 0.06, null, 'kassa');
      setTimeout(() => tone(880, 0.2, 'sine', 0.055, null, 'kassa'), 130);
    }, 400);
  },

  /** Musiqa kassir gapirayotganda va chek chiqayotganda pasayadi. */
  duck(active) {
    ducked = Boolean(active);
    applyVolumes();
  },

  /** Tinglovchi (o'yinchi) holati — 3D manbalar uchun. */
  updateListener(position, forward) {
    if (!ctx || !position) return;
    const l = ctx.listener;
    const now = ctx.currentTime;
    const fx = forward?.x ?? 0;
    const fy = forward?.y ?? 0;
    const fz = forward?.z ?? -1;
    if (l.positionX) {
      l.positionX.setValueAtTime(position.x, now);
      l.positionY.setValueAtTime(position.y, now);
      l.positionZ.setValueAtTime(position.z, now);
      l.forwardX.setValueAtTime(fx, now);
      l.forwardY.setValueAtTime(fy, now);
      l.forwardZ.setValueAtTime(fz, now);
      l.upX.setValueAtTime(0, now);
      l.upY.setValueAtTime(1, now);
      l.upZ.setValueAtTime(0, now);
    } else {
      l.setPosition(position.x, position.y, position.z);
      l.setOrientation(fx, fy, fz, 0, 1, 0);
    }
  },

  /** Kirish shishasi yaqinida yuqori chastotalar bosiladi, ko'cha eshitiladi. */
  setEntranceDistance(distance) {
    if (!ctx || !entranceFilter) return;
    const near = Math.max(0, Math.min(1, 1 - (distance - 3) / 6));
    ramp(entranceFilter.frequency, 20000 - near * 17800, 0.2);
    if (ambience?.streetGain) ramp(ambience.streetGain.gain, near * 0.55, 0.35);
  },
};
