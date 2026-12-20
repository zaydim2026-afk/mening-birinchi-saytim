import fs from 'node:fs';
import path from 'node:path';
import { SEED_PRODUCTS } from './data/seed-products.js';
import { ADMIN_PRODUCTS, ADMIN_CARDS } from './data/seed-admin.js';
import { remoteBormi, remoteGet, remoteSet } from './db-remote.js';

/** Vercel kabi muhitlarda faqat /tmp yoziladi — aks holda API umuman ishga tushmaydi. */
const DATA_DIR = process.env.DATA_DIR || (process.env.VERCEL ? '/tmp/tezbozor-data' : '/data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

export const DEFAULT_SETTINGS = {
  banner: {
    sarlavha: 'Chegirma 30% gacha',
    matn: 'Choy, kofe va bakaleya mahsulotlariga',
    tugma: 'Xarid qilish',
    rasm: '',
    link: '/chegirmalar',
    faol: true,
  },
  marquee: { faol: true, items: [] },
  category_images: {},
  telegram: { enabled: false, token: '', chatId: '', username: '' },
  dokon_nomi: 'TEZ BOZOR',
  telefon: '',
  whatsapp: '',
  yetkazish_narxi: 20000,
  banners: [],
  cards: [],
  couriers: [],
};

export const DEFAULT_BANNER = {
  sarlavha: 'Chegirma 30% gacha',
  matn: 'Choy, kofe va bakaleya mahsulotlariga',
  chegirma: '-30%',
  rasm: '',
  link: '/chegirmalar',
  faol: true,
  fon_rang: '#0AAD0A',
  yozuv_rang: 'oq',
  tartib: 1,
};

const DEFAULT_SKLAD = 20;

let db = null;
/** Masofaviy bazaga yozilmagan o'zgarishlar bor-yo'qligi. */
let remoteDirty = false;

/** Chegirmali mahsulotlardan boshlang'ich begushiy qator tayyorlanadi. */
function defaultMarquee(products) {
  const chegirmali = products
    .filter((p) => Number(p.eski_narx) > Number(p.narx))
    .slice(0, 8);
  return {
    faol: true,
    items: chegirmali.map((p, i) => ({
      id: i + 1,
      product_id: p.id,
      chegirma: Math.round((1 - Number(p.narx) / Number(p.eski_narx)) * 100),
      eski_narx: Number(p.eski_narx),
      narx: Number(p.narx),
      tartib: i + 1,
      faol: true,
    })),
  };
}

function freshDb() {
  // Admin panelda qo'shilgan mahsulotlar ham kod bilan birga keladi (seed-admin.js).
  const products = [...SEED_PRODUCTS, ...ADMIN_PRODUCTS].map((p) => ({
    sklad: DEFAULT_SKLAD,
    ...p,
  }));
  const cards = ADMIN_CARDS.map((c) => ({ faol: true, ...c }));
  return {
    products,
    orders: [],
    reviews: [],
    admins: [],
    admin_sessions: [],
    settings: {
      ...JSON.parse(JSON.stringify(DEFAULT_SETTINGS)),
      cards,
      marquee: defaultMarquee(products),
      banners: [{ id: 1, ...DEFAULT_BANNER }],
    },
    nextOrder: 1041,
    nextMarquee: (defaultMarquee(products).items.length || 0) + 1,
    nextBanner: 2,
    nextCard: Math.max(0, ...cards.map((c) => Number(c.id) || 0)) + 1,
    nextCourier: 1,
    nextReview: 1,
    nextAdmin: 1,
  };
}

function normalize(parsed) {
  db = {
    products: Array.isArray(parsed.products) ? parsed.products : [],
    orders: Array.isArray(parsed.orders) ? parsed.orders : [],
    reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
    admins: Array.isArray(parsed.admins) ? parsed.admins : [],
    admin_sessions: Array.isArray(parsed.admin_sessions) ? parsed.admin_sessions : [],
    settings: {
      ...DEFAULT_SETTINGS,
      ...(parsed.settings || {}),
      banner: { ...DEFAULT_SETTINGS.banner, ...(parsed.settings?.banner || {}) },
    },
    nextOrder: Number(parsed.nextOrder) || 1041,
    nextMarquee: Number(parsed.nextMarquee) || 1,
    nextBanner: Number(parsed.nextBanner) || 1,
    nextCard: Number(parsed.nextCard) || 1,
    nextCourier: Number(parsed.nextCourier) || 1,
    nextReview: Number(parsed.nextReview) || 1,
    nextAdmin: Number(parsed.nextAdmin) || 1,
  };
  return db;
}

/** Repo bilan kelgan baza nusxasi — Railway'da volume bo'sh bo'lganda bir marta ko'chiriladi. */
const SEED_DB_FILE = path.join(import.meta.dirname, 'data', 'seed-db.json');

function seeddanKochir() {
  try {
    if (fs.existsSync(DB_FILE) || !fs.existsSync(SEED_DB_FILE)) return false;
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.copyFileSync(SEED_DB_FILE, DB_FILE);
    return true;
  } catch (error) {
    console.warn('[baza] seed nusxalanmadi:', error.message);
    return false;
  }
}

function loadFile() {
  try {
    normalize(JSON.parse(fs.readFileSync(DB_FILE, 'utf8')));
  } catch {
    if (seeddanKochir()) {
      normalize(JSON.parse(fs.readFileSync(DB_FILE, 'utf8')));
      return migrate();
    }
    db = freshDb();
    save();
    return db;
  }

  return migrate();
}

/** Eski bazalarni yangi maydonlar bilan to'ldiradi. */
function migrate() {
  // Sklad maydoni bo'lmagan eski mahsulotlarga boshlang'ich son beriladi.
  let ozgardi = false;
  for (const p of db.products) {
    const son = Number(p.sklad);
    if (p.sklad === null || p.sklad === undefined || !Number.isFinite(son)) {
      p.sklad = DEFAULT_SKLAD;
      ozgardi = true;
    } else if (son < 0) {
      p.sklad = 0;
      ozgardi = true;
    }
  }
  if (!db.settings.marquee || !Array.isArray(db.settings.marquee.items)) {
    db.settings.marquee = defaultMarquee(db.products);
    db.nextMarquee = db.settings.marquee.items.length + 1;
    ozgardi = true;
  }
  // Bir marta: chegirmali mahsulotlardan boshlang'ich qator to'ldiriladi.
  if (!db.settings.marquee_seeded) {
    if (!db.settings.marquee.items.length) {
      db.settings.marquee = defaultMarquee(db.products);
      db.nextMarquee = db.settings.marquee.items.length + 1;
    }
    db.settings.marquee_seeded = true;
    ozgardi = true;
  }
  if (!db.settings.category_images) {
    db.settings.category_images = {};
    ozgardi = true;
  }
  // Ko'p bannerlar: eski yagona banner birinchi banner sifatida ko'chiriladi.
  if (!Array.isArray(db.settings.banners)) {
    db.settings.banners = db.settings.banner ? [{ id: 1, ...DEFAULT_BANNER, ...db.settings.banner }] : [];
    db.nextBanner = db.settings.banners.length + 1;
    ozgardi = true;
  }
  for (const banner of db.settings.banners) {
    if (!banner.id) {
      banner.id = db.nextBanner || 1;
      db.nextBanner = banner.id + 1;
      ozgardi = true;
    }
  }
  if (!Array.isArray(db.settings.cards)) {
    db.settings.cards = [];
    ozgardi = true;
  }
  if (!Array.isArray(db.settings.couriers)) {
    db.settings.couriers = [];
    ozgardi = true;
  }
  // Bir marta: yetkazib berish narxi 20 000 so'm qilib belgilanadi.
  if (!db.settings.yetkazish_seeded) {
    if (!Number(db.settings.yetkazish_narxi)) db.settings.yetkazish_narxi = 20000;
    db.settings.yetkazish_seeded = true;
    ozgardi = true;
  }
  if (ozgardi) save();
  return db;
}

export function getDb() {
  return db || loadFile();
}

/**
 * Birinchi so'rovdan oldin chaqiriladi. Masofaviy baza sozlangan bo'lsa
 * (Vercel) ma'lumot o'sha yerdan o'qiladi — fayl tizimi vaqtinchalik.
 */
export async function initDb() {
  if (db) return db;
  if (remoteBormi) {
    const raw = await remoteGet();
    if (raw) {
      normalize(JSON.parse(raw));
      migrate();
      return db;
    }
    db = freshDb();
    save();
    await flushRemote();
    return db;
  }
  return loadFile();
}

/** Masofaviy bazaga yozilmagan o'zgarishlarni yuboradi (javob yuborishdan oldin). */
export async function flushRemote() {
  if (!remoteBormi || !remoteDirty || !db) return;
  const json = JSON.stringify(db);
  remoteDirty = false;
  try {
    await remoteSet(json);
  } catch (error) {
    remoteDirty = true;
    console.warn('[baza] masofaviy yozish:', error.message);
  }
}

export function save() {
  remoteDirty = true;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmp = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(db, null, 1));
    fs.renameSync(tmp, DB_FILE);
  } catch (error) {
    // Vercel'da fayl yozilmasa ham masofaviy baza ishlayveradi.
    console.warn('[baza] faylga yozilmadi:', error.message);
  }
}

export function nextProductId() {
  const products = getDb().products;
  return products.reduce((max, p) => Math.max(max, Number(p.id) || 0), 0) + 1;
}
