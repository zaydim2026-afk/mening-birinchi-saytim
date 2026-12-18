/**
 * 3D do'kon geometriyasi: javon qatorlari, mahsulot joylashuvi, to'siqlar.
 * Koordinatalar: x — eni, y — balandlik, z — chuqurlik. Kirish z=+30 tomonda.
 */
export const STORE = {
  halfW: 21.4,
  halfD: 31.4,
  height: 3.8,
  rowX: [-16, -8, 0, 8, 16],
  shelfStartZ: -26,
  shelfEndZ: 6,
  bayW: 4,
  bays: 8,
  shelfH: 2.8,
  shelfD: 1.3,
  levelY: [0.14, 0.66, 1.18, 1.7, 2.22],
  levels: 5,
  slotsPerBay: 3,
};

export const CHECKOUT = {
  deskX: 0,
  deskZ: 14.4,
  beltZ: 12.6,
  cashierZ: 13.2,
  standZ: 18.4,
  standRadius: 3.8,
};

export const PRODUCE_TABLES = [
  { x: -15.4, z: 19.6, w: 3.6, d: 2.6 },
  { x: -15.4, z: 24.4, w: 3.6, d: 2.6 },
];

export const BULK_BINS = { x: 13.4, z: 21.4, w: 6.4, d: 6.2 };

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function faceToWorld(face, level, slot) {
  const f = clamp(Math.round(Number(face) || 0), 0, 9);
  const row = Math.floor(f / 2);
  const side = f % 2;
  const lvl = clamp(Math.round(Number(level) || 0), 0, 4);
  const s = clamp(Math.round(Number(slot) || 0), 0, 23);
  const bay = Math.floor(s / STORE.slotsPerBay);
  const inBay = s % STORE.slotsPerBay;
  return {
    x: STORE.rowX[row] + (side ? 0.76 : -0.76),
    y: STORE.levelY[lvl] + 0.32,
    z: STORE.shelfStartZ + bay * STORE.bayW + 0.8 + inBay * 1.24,
    yaw: side ? Math.PI / 2 : -Math.PI / 2,
    row,
    side,
    level: lvl,
  };
}

/** Mahsulot sotib olinadigan yo'lak markazi (qidiruv yo'li uchun). */
export function aisleCenterX(face) {
  const f = clamp(Math.round(Number(face) || 0), 0, 9);
  const row = Math.floor(f / 2);
  const side = f % 2;
  return clamp(STORE.rowX[row] + (side ? 4 : -4), -19.5, 19.5);
}

const DEFAULT_TYPE = {
  'sut-mahsulotlari': 'bottle',
  'suv-ichimliklar': 'bottle',
  'yormalar': 'bag',
  'shirinliklar': 'box',
  'yongoq-quritilgan': 'bag',
  'zakuski-sneki': 'bag',
  'maishiy-kimyo': 'bottle',
  'gozallik-gigiyena': 'box',
  'choy-kofe': 'box',
  'meva-sabzavot': 'box',
};

export function shapeOf(product, category) {
  if (['box', 'bottle', 'can', 'bag'].includes(product.turi)) return product.turi;
  return DEFAULT_TYPE[category?.slug] || 'box';
}

/**
 * Mahsulotlarni javondagi aniq koordinatalarga joylashtiradi.
 * Har bir javon tomoni (face) 5 qavat × 24 slotdan iborat; bo'sh slotlar
 * o'sha kategoriya mahsulotlarining takroriy fasadlari bilan to'ldiriladi.
 */
export function buildPlacements(products, categories) {
  const bySlug = new Map((categories || []).map((c) => [c.slug, c]));
  const counters = {};
  const placements = [];
  const occupied = new Map();
  const faceCategory = new Map();
  const faceProducts = new Map();

  const mark = (face, level, slot) => {
    if (!occupied.has(face)) occupied.set(face, new Set());
    occupied.get(face).add(`${level}:${slot}`);
  };

  const add = (product, category, face, level, slot) => {
    const pos = faceToWorld(face, level, slot);
    const shape = shapeOf(product, category);
    const scale = 0.92 + ((Number(product.id) * 37) % 13) / 100;
    placements.push({
      product,
      category,
      shape,
      scale,
      x: pos.x,
      y: pos.y + (shape === 'can' ? -0.06 : shape === 'bottle' ? -0.02 : 0),
      z: pos.z,
      yaw: pos.yaw,
      row: pos.row,
      side: pos.side,
      level: pos.level,
    });
    mark(face, level, slot);
  };

  for (const product of products) {
    if (!product || product.bor_yoqligi === false) continue;
    const category = bySlug.get(product.kategoriya);
    let face;
    let level;
    let slot;
    if (product.polka && Number.isFinite(Number(product.polka.qator))) {
      face = clamp(Math.round(Number(product.polka.qator)), 0, 9);
      level = clamp(Math.round(Number(product.polka.javon)), 0, 4);
      slot = clamp(Math.round(Number(product.polka.joy)), 0, 23);
    } else {
      const i = (counters[product.kategoriya] = (counters[product.kategoriya] ?? -1) + 1);
      face = category?.qator ?? 0;
      level = Math.floor(i / 24) % STORE.levels;
      slot = i % 24;
    }
    add(product, category, face, level, slot);
    if (category) {
      faceCategory.set(category.qator, category);
      if (!faceProducts.has(category.qator)) faceProducts.set(category.qator, []);
      faceProducts.get(category.qator).push(product);
    }
  }

  // Bo'sh javon slotlarini takroriy fasadlar bilan to'ldirish.
  for (const [face, category] of faceCategory) {
    const list = (faceProducts.get(face) || []).filter(
      (p) => !p.polka || Number(p.polka.qator) === face,
    );
    if (!list.length) continue;
    let index = 0;
    for (let level = 0; level < STORE.levels; level += 1) {
      for (let slot = 0; slot < 24; slot += 1) {
        if (occupied.get(face)?.has(`${level}:${slot}`)) continue;
        add(list[index % list.length], category, face, level, slot);
        index += 1;
      }
    }
  }

  return placements;
}

/** Oddiy AABB to'siqlar (o'yinchi radiusi bilan kengaytiriladi). */
export const COLLIDERS = [
  ...STORE.rowX.map((x) => ({
    minX: x - 0.78,
    maxX: x + 0.78,
    minZ: STORE.shelfStartZ,
    maxZ: STORE.shelfEndZ,
  })),
  ...STORE.rowX.map((x) => ({ minX: x - 1.72, maxX: x + 1.72, minZ: 6.02, maxZ: 7.18 })),
  { minX: -3.6, maxX: 3.6, minZ: 11.6, maxZ: 16.6 },
  ...PRODUCE_TABLES.map((t) => ({
    minX: t.x - t.w / 2,
    maxX: t.x + t.w / 2,
    minZ: t.z - t.d / 2,
    maxZ: t.z + t.d / 2,
  })),
  {
    minX: BULK_BINS.x - BULK_BINS.w / 2,
    maxX: BULK_BINS.x + BULK_BINS.w / 2,
    minZ: BULK_BINS.z - BULK_BINS.d / 2,
    maxZ: BULK_BINS.z + BULK_BINS.d / 2,
  },
  { minX: -18, maxX: 18, minZ: -31.2, maxZ: -29.4 },
  ...[-20, 20].flatMap((x) =>
    [-20, 0, 20].map((z) => ({
      minX: x - 0.6,
      maxX: x + 0.6,
      minZ: z - 0.6,
      maxZ: z + 0.6,
    })),
  ),
  { minX: -14.4, maxX: -8.8, minZ: 24.3, maxZ: 26.5 },
  { minX: 8.8, maxX: 12.4, minZ: 24.3, maxZ: 26.5 },
];

export function collides(x, z, radius = 0.36) {
  if (x < -STORE.halfW + radius || x > STORE.halfW - radius) return true;
  if (z < -STORE.halfD + radius || z > STORE.halfD - radius) return true;
  for (const box of COLLIDERS) {
    if (
      x > box.minX - radius &&
      x < box.maxX + radius &&
      z > box.minZ - radius &&
      z < box.maxZ + radius
    ) {
      return true;
    }
  }
  return false;
}
