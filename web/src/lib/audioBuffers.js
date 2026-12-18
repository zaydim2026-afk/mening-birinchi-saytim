/**
 * Ovoz namunalari brauzerda generatsiya qilinadi (Web Audio API).
 * Tashqi audio fayllar va litsenziya cheklovlari yo'q — barcha tovushlar
 * plitka, savat va do'kon sharoitiga moslab sintez qilinadi.
 */

const TAU = Math.PI * 2;

function makeBuffer(ctx, seconds, channels = 1) {
  const sr = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sr * seconds));
  const buf = ctx.createBuffer(channels, length, sr);
  return { buf, sr, length };
}

const rand = (min, max) => min + Math.random() * (max - min);
const clip = (v) => (v > 1 ? 1 : v < -1 ? -1 : v);

/* ------------------------------- qadam tovushi ------------------------------ */

/** Plitka ustidagi qadam: yumshoq tovon, tana va ozgina ishqalanish. */
export function footstepBuffer(ctx, variant = 0) {
  const { buf, sr, length } = makeBuffer(ctx, 0.24);
  const data = buf.getChannelData(0);
  const thump = 86 + (variant % 8) * 8 + rand(-6, 8);
  const cut = 1450 + (variant % 8) * 260 + rand(-150, 150);
  const aHigh = 1 - Math.exp((-TAU * cut) / sr);
  const aLow = 1 - Math.exp((-TAU * 240) / sr);
  let high = 0;
  let low = 0;
  for (let i = 0; i < length; i += 1) {
    const t = i / sr;
    const n = Math.random() * 2 - 1;
    high += (n - high) * aHigh;
    low += (n - low) * aLow;
    const heel = high * Math.exp(-t * 70);
    const body = low * Math.exp(-t * 24) * 2.6;
    const thud = Math.sin(TAU * thump * t) * Math.exp(-t * 44) * 0.6;
    const scuff = t > 0.055 ? high * Math.exp(-(t - 0.055) * 120) * 0.35 : 0;
    data[i] = clip((heel * 0.55 + body * 0.3 + thud + scuff) * 0.9);
  }
  return buf;
}

/* ------------------------------- savat g'ildiragi --------------------------- */

export function cartRollBuffer(ctx) {
  const { buf, sr, length } = makeBuffer(ctx, 1.6);
  const data = buf.getChannelData(0);
  const aLow = 1 - Math.exp((-TAU * 260) / sr);
  const aMid = 1 - Math.exp((-TAU * 1250) / sr);
  let low = 0;
  let mid = 0;
  for (let i = 0; i < length; i += 1) {
    const t = i / sr;
    const n = Math.random() * 2 - 1;
    low += (n - low) * aLow;
    mid += (n - mid) * aMid;
    const band = mid - low;
    const wobble = 0.55 + 0.45 * Math.sin(TAU * 2.4 * t) * Math.sin(TAU * 0.7 * t + 1.1);
    const joint = t % 0.53 < 0.022 ? n * 0.45 : 0;
    data[i] = clip(low * 0.95 * wobble + band * 0.32 * wobble + joint * 0.22);
  }
  return buf;
}

/** Savat burilganda yoki to'xtaganda yengil taqillash. */
export function cartRattleBuffer(ctx) {
  const { buf, sr, length } = makeBuffer(ctx, 0.42);
  const data = buf.getChannelData(0);
  const hits = [0, 0.085, 0.19];
  for (let i = 0; i < length; i += 1) {
    const t = i / sr;
    let v = 0;
    hits.forEach((at, index) => {
      if (t < at) return;
      const dt = t - at;
      const amp = index === 0 ? 1 : 0.55;
      v += (Math.random() * 2 - 1) * Math.exp(-dt * 160) * amp;
      v += Math.sin(TAU * (2200 + index * 340) * dt) * Math.exp(-dt * 70) * 0.25 * amp;
    });
    data[i] = clip(v * 0.5);
  }
  return buf;
}

/* ----------------------------- mahsulot tovushlari ------------------------- */

/** Mahsulot shakliga mos tovush: shisha, banka, quti, paket, tuba. */
export function productBuffer(ctx, kind = 'box') {
  const shape = kind === 'carton' ? 'box' : kind;
  const { buf, sr, length } = makeBuffer(ctx, shape === 'bag' ? 0.32 : 0.24);
  const data = buf.getChannelData(0);
  const isGlass = shape === 'bottle' || shape === 'jar';
  const ring = shape === 'jar' ? 760 : shape === 'bottle' ? 1180 : shape === 'can' ? 1760 : 0;
  const cut = shape === 'bag' ? 3400 : 1800;
  const aBand = 1 - Math.exp((-TAU * cut) / sr);
  let band = 0;
  for (let i = 0; i < length; i += 1) {
    const t = i / sr;
    const n = Math.random() * 2 - 1;
    band += (n - band) * aBand;
    let v = 0;
    if (isGlass) {
      v += Math.sin(TAU * ring * t) * Math.exp(-t * 26) * 0.5;
      v += Math.sin(TAU * ring * 2.02 * t) * Math.exp(-t * 44) * 0.2;
      v += band * Math.exp(-t * 120) * 0.35;
    } else if (shape === 'can') {
      v += Math.sin(TAU * ring * t) * Math.exp(-t * 55) * 0.45;
      v += Math.sin(TAU * ring * 1.51 * t) * Math.exp(-t * 70) * 0.25;
      v += band * Math.exp(-t * 90) * 0.3;
    } else if (shape === 'bag') {
      // qog'oz/polietilen shitirlashi: bir necha mayda portlash
      const wobble = 0.35 + 0.65 * Math.abs(Math.sin(TAU * 13 * t));
      v += band * Math.exp(-t * 9) * wobble * 0.85;
    } else if (shape === 'tube') {
      const f = 640 + 420 * Math.min(1, t * 6);
      v += Math.sin(TAU * f * t) * Math.exp(-t * 22) * 0.22;
      v += band * Math.exp(-t * 40) * 0.35;
    } else {
      v += Math.sin(TAU * 150 * t) * Math.exp(-t * 34) * 0.5;
      v += band * Math.exp(-t * 32) * 0.6;
    }
    data[i] = clip(v * 0.85);
  }
  return buf;
}

/** Savatga qo'yish: yumshoq bo'g'iq tovush. */
export function putInCartBuffer(ctx) {
  const { buf, sr, length } = makeBuffer(ctx, 0.3);
  const data = buf.getChannelData(0);
  const aBand = 1 - Math.exp((-TAU * 900) / sr);
  let band = 0;
  for (let i = 0; i < length; i += 1) {
    const t = i / sr;
    const n = Math.random() * 2 - 1;
    band += (n - band) * aBand;
    const thud = Math.sin(TAU * 118 * t) * Math.exp(-t * 28) * 0.6;
    data[i] = clip(thud + band * Math.exp(-t * 46) * 0.45);
  }
  return buf;
}

/** Savatdan olish: yengil klik. */
export function removeItemBuffer(ctx) {
  const { buf, sr, length } = makeBuffer(ctx, 0.11);
  const data = buf.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    const t = i / sr;
    const n = Math.random() * 2 - 1;
    data[i] = clip(n * Math.exp(-t * 150) * 0.45 + Math.sin(TAU * 900 * t) * Math.exp(-t * 90) * 0.25);
  }
  return buf;
}

/* ---------------------------------- kassa --------------------------------- */

/** Konveyer lentasi: motor g'uvillashi va yengil shovqin. */
export function beltBuffer(ctx) {
  const { buf, sr, length } = makeBuffer(ctx, 2);
  const data = buf.getChannelData(0);
  const aLow = 1 - Math.exp((-TAU * 170) / sr);
  let low = 0;
  for (let i = 0; i < length; i += 1) {
    const t = i / sr;
    const n = Math.random() * 2 - 1;
    low += (n - low) * aLow;
    const motor = Math.sin(TAU * 57 * t) * 0.35 + Math.sin(TAU * 114 * t) * 0.16;
    const tick = t % 0.26 < 0.02 ? n * 0.3 : 0;
    data[i] = clip(low * 0.7 + motor * 0.3 + tick);
  }
  return buf;
}

/** Kassa yashigi: metall taqillash va prujina. */
export function drawerBuffer(ctx) {
  const { buf, sr, length } = makeBuffer(ctx, 0.55);
  const data = buf.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    const t = i / sr;
    const n = Math.random() * 2 - 1;
    let v = 0;
    v += n * Math.exp(-t * 120) * 0.6;
    v += Math.sin(TAU * 320 * t) * Math.exp(-t * 30) * 0.35;
    if (t > 0.06) {
      const dt = t - 0.06;
      v += Math.sin(TAU * 1450 * dt) * Math.exp(-dt * 22) * 0.18;
    }
    data[i] = clip(v);
  }
  return buf;
}

/** Chek printeri: motor va qog'oz tishlashi. */
export function printerBuffer(ctx) {
  const { buf, sr, length } = makeBuffer(ctx, 1.1);
  const data = buf.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    const t = i / sr;
    const n = Math.random() * 2 - 1;
    const motor = Math.sin(TAU * 430 * t) * 0.18 + Math.sin(TAU * 645 * t) * 0.1;
    const click = t % 0.038 < 0.012 ? n * 0.5 : 0;
    const fade = Math.min(1, t * 12) * Math.max(0, Math.min(1, (1.1 - t) * 6));
    data[i] = clip((motor + click) * fade);
  }
  return buf;
}

/* -------------------------------- atrof-muhit ------------------------------ */

/** Zal shovqini: olisdagi odamlar g'uvillashi, konditsioner. */
export function murmurBuffer(ctx) {
  const { buf, sr, length } = makeBuffer(ctx, 6);
  const data = buf.getChannelData(0);
  const aLow = 1 - Math.exp((-TAU * 420) / sr);
  const aHigh = 1 - Math.exp((-TAU * 2600) / sr);
  let low = 0;
  let high = 0;
  for (let i = 0; i < length; i += 1) {
    const t = i / sr;
    const n = Math.random() * 2 - 1;
    low += (n - low) * aLow;
    high += (n - high) * aHigh;
    const voiceBand = high - low;
    const swell =
      0.45 +
      0.3 * Math.sin(TAU * 0.11 * t) +
      0.18 * Math.sin(TAU * 0.27 * t + 1.3) +
      0.12 * Math.sin(TAU * 0.63 * t + 2.1);
    data[i] = clip(voiceBand * swell * 0.55 + low * 0.45);
  }
  return buf;
}

/** Muzlatgich g'uvillashi (past, tekis). */
export function fridgeBuffer(ctx) {
  const { buf, sr, length } = makeBuffer(ctx, 2.6);
  const data = buf.getChannelData(0);
  const aLow = 1 - Math.exp((-TAU * 520) / sr);
  let low = 0;
  for (let i = 0; i < length; i += 1) {
    const t = i / sr;
    const n = Math.random() * 2 - 1;
    low += (n - low) * aLow;
    const hum =
      Math.sin(TAU * 98 * t) * 0.42 + Math.sin(TAU * 196 * t) * 0.16 + Math.sin(TAU * 49 * t) * 0.2;
    data[i] = clip(hum + low * 0.35);
  }
  return buf;
}

/** Olisdagi savat g'ichirlashi. */
export function distantCartBuffer(ctx) {
  const { buf, sr, length } = makeBuffer(ctx, 0.6);
  const data = buf.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    const t = i / sr;
    const n = Math.random() * 2 - 1;
    const f = 980 - 380 * Math.min(1, t * 2.4);
    const env = Math.min(1, t * 22) * Math.exp(-t * 5.5);
    data[i] = clip((Math.sin(TAU * f * t) * 0.22 + n * 0.18) * env);
  }
  return buf;
}

/** Eshik ochilishi: havo oqimi. */
export function doorBuffer(ctx) {
  const { buf, sr, length } = makeBuffer(ctx, 0.9);
  const data = buf.getChannelData(0);
  const aLow = 1 - Math.exp((-TAU * 1200) / sr);
  let low = 0;
  for (let i = 0; i < length; i += 1) {
    const t = i / sr;
    const n = Math.random() * 2 - 1;
    low += (n - low) * aLow;
    const env = Math.min(1, t * 6) * Math.exp(-t * 3.4);
    data[i] = clip(low * env * 0.55);
  }
  return buf;
}

/** Ko'cha shovqini: shisha yaqinida biroz eshitiladi. */
export function streetBuffer(ctx) {
  const { buf, sr, length } = makeBuffer(ctx, 4);
  const data = buf.getChannelData(0);
  const aLow = 1 - Math.exp((-TAU * 700) / sr);
  let low = 0;
  for (let i = 0; i < length; i += 1) {
    const t = i / sr;
    const n = Math.random() * 2 - 1;
    low += (n - low) * aLow;
    const swell = 0.5 + 0.5 * Math.sin(TAU * 0.09 * t);
    data[i] = clip(low * (0.4 + swell * 0.5));
  }
  return buf;
}

/* ------------------------------- aks-sado (hall) --------------------------- */

/** Katta zal uchun sun'iy aks-sado impulsi. */
export function hallImpulse(ctx, seconds = 2.6) {
  const sr = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sr * seconds));
  const buf = ctx.createBuffer(2, length, sr);
  const aLow = 1 - Math.exp((-TAU * 3600) / sr);
  for (let ch = 0; ch < 2; ch += 1) {
    const data = buf.getChannelData(ch);
    let low = 0;
    for (let i = 0; i < length; i += 1) {
      const t = i / sr;
      const n = Math.random() * 2 - 1;
      low += (n - low) * aLow;
      const tail = Math.pow(1 - t / seconds, 3.1);
      data[i] = low * tail * 0.75;
    }
    // erta akslar
    [0.014, 0.023, 0.037, 0.058].forEach((at, index) => {
      const pos = Math.floor(at * sr) + (ch ? index * 37 : 0);
      if (pos < length) data[pos] += (index % 2 ? -1 : 1) * 0.22;
    });
  }
  return buf;
}
