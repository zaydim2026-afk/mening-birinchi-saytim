/**
 * TEZ BOZOR — 3D do'kon API mantiqi: kategoriyalar, promo lavhalar, kassa buyurtmalari.
 */
import { getDb, save } from './store.js';
import { getProduct } from './products.js';

const PROMO_COLORS = ['red', 'yellow', 'dark'];
const PAYMENT_NAMES = {
  karta: 'Karta',
  naqd: 'Naqd pul',
  click: 'Click',
  payme: 'Payme',
};

function toNumber(value, fallback = 0) {
  const n = Number(String(value ?? '').replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? Math.round(n) : fallback;
}

function text(value) {
  return String(value ?? '').trim();
}

function slugify(value) {
  const asos = String(value ?? '')
    .toLowerCase()
    .replace(/[‘’'`ʻ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return asos || `kategoriya-${Date.now()}`;
}

function sortedCategories() {
  return [...getDb().categories].sort(
    (a, b) => (Number(a.tartib) || 0) - (Number(b.tartib) || 0),
  );
}

export function listStoreCategories() {
  return sortedCategories();
}

export function createCategory(input) {
  const db = getDb();
  const nom = text(input.nom);
  if (!nom) throw new Error('Kategoriya nomi kerak');
  let slug = text(input.slug) || slugify(nom);
  if (db.categories.some((c) => c.slug === slug)) slug = `${slug}-${Date.now().toString(36)}`;
  const category = {
    slug,
    nom,
    qisqa: text(input.qisqa) || nom,
    rang: text(input.rang) || '#E30613',
    qator: Math.min(9, Math.max(0, toNumber(input.qator, 0))),
    tartib: toNumber(input.tartib, db.categories.length + 1),
    zona: input.zona === 'produce' ? 'produce' : 'aisle',
    emoji: text(input.emoji) || '🛒',
  };
  db.categories.push(category);
  save();
  return category;
}

export function updateCategory(slug, patch) {
  const category = getDb().categories.find((c) => c.slug === slug);
  if (!category) return null;
  if (patch.nom !== undefined) category.nom = text(patch.nom) || category.nom;
  if (patch.qisqa !== undefined) category.qisqa = text(patch.qisqa) || category.nom;
  if (patch.rang !== undefined) category.rang = text(patch.rang) || category.rang;
  if (patch.qator !== undefined) {
    category.qator = Math.min(9, Math.max(0, toNumber(patch.qator, category.qator)));
  }
  if (patch.tartib !== undefined) category.tartib = toNumber(patch.tartib, category.tartib);
  if (patch.zona !== undefined) category.zona = patch.zona === 'produce' ? 'produce' : 'aisle';
  if (patch.emoji !== undefined) category.emoji = text(patch.emoji) || category.emoji;
  save();
  return category;
}

export function deleteCategory(slug) {
  const db = getDb();
  const index = db.categories.findIndex((c) => c.slug === slug);
  if (index === -1) return { ok: false, xato: 'Kategoriya topilmadi' };
  if (db.products.some((p) => p.kategoriya === slug)) {
    return { ok: false, xato: 'Kategoriyada mahsulot bor — avval ularni ko‘chiring' };
  }
  db.categories.splice(index, 1);
  save();
  return { ok: true };
}

/* ------------------------------- promo lavhalar ------------------------------ */

export function listPromoSigns() {
  return [...getDb().settings.promo_signs].sort(
    (a, b) => (Number(a.tartib) || 0) - (Number(b.tartib) || 0),
  );
}

export function createPromoSign(input) {
  const db = getDb();
  const matn = text(input.matn);
  if (!matn) throw new Error('Lavha matni kerak');
  const sign = {
    id: db.nextPromo || 1,
    matn,
    rang: PROMO_COLORS.includes(input.rang) ? input.rang : 'red',
    tartib: toNumber(input.tartib, db.settings.promo_signs.length + 1),
  };
  db.nextPromo = sign.id + 1;
  db.settings.promo_signs.push(sign);
  save();
  return sign;
}

export function updatePromoSign(id, patch) {
  const sign = getDb().settings.promo_signs.find((s) => String(s.id) === String(id));
  if (!sign) return null;
  if (patch.matn !== undefined) sign.matn = text(patch.matn) || sign.matn;
  if (patch.rang !== undefined && PROMO_COLORS.includes(patch.rang)) sign.rang = patch.rang;
  if (patch.tartib !== undefined) sign.tartib = toNumber(patch.tartib, sign.tartib);
  save();
  return sign;
}

export function deletePromoSign(id) {
  const db = getDb();
  const oldin = db.settings.promo_signs.length;
  db.settings.promo_signs = db.settings.promo_signs.filter(
    (s) => String(s.id) !== String(id),
  );
  if (db.settings.promo_signs.length === oldin) return false;
  save();
  return true;
}

/* ---------------------------------- buyurtma --------------------------------- */

function cleanPhone(value) {
  return String(value ?? '').replace(/[^\d+]/g, '');
}

function isToday(iso) {
  const d = new Date(iso);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

/**
 * Kassa buyurtmasi. Demo rejimda mijoz ma'lumoti so'ralmaydi,
 * haqiqiy rejimda ism, telefon va manzil tekshiriladi.
 */
export function createStoreOrder(input) {
  const db = getDb();
  const rejim = input.rejim === 'real' ? 'real' : 'demo';
  const items = Array.isArray(input.items) ? input.items : [];
  if (!items.length) throw new Error('Savat bo‘sh');

  const ism = text(input.ism);
  const telefon = cleanPhone(input.telefon);
  const manzil = text(input.manzil);
  if (rejim === 'real') {
    if (!ism) throw new Error('Ismingizni kiriting');
    if (telefon.replace(/\D/g, '').length < 9) throw new Error('Telefon raqamini to‘g‘ri kiriting');
    if (!manzil) throw new Error('Manzilni kiriting');
  }

  const qatorlar = [];
  for (const item of items) {
    const product = getProduct(item.id);
    if (!product || product.bor_yoqligi === false) continue;
    const qty = Math.max(1, Math.min(99, toNumber(item.qty, 1)));
    const sklad = Math.max(0, toNumber(product.sklad, 0));
    if (sklad <= 0) throw new Error(`${product.nom} tugadi`);
    if (qty > sklad) throw new Error(`${product.nom} — skladda faqat ${sklad} ta qoldi`);
    qatorlar.push({
      id: product.id,
      nom: product.nom,
      rasm: product.rasm || '',
      narx: Number(product.narx) || 0,
      birlik: product.birlik || '',
      qty,
    });
  }
  if (!qatorlar.length) throw new Error('Savatdagi mahsulotlar tugagan');

  const tolov = Object.keys(PAYMENT_NAMES).includes(input.tolov) ? input.tolov : 'naqd';
  const summa = qatorlar.reduce((total, row) => total + row.narx * row.qty, 0);
  const now = new Date().toISOString();
  const order = {
    id: db.nextOrder,
    raqam: `TB-${db.nextOrder}`,
    ism: ism || 'Mehmon',
    telefon,
    manzil: manzil || "Do'kondan olib ketish",
    tolov,
    tolov_nom: PAYMENT_NAMES[tolov],
    tolov_holati: 'demo',
    rejim,
    manba: '3d',
    kassir: db.settings.cashier?.ism || 'Kassir',
    items: qatorlar,
    summa,
    yetkazish: 0,
    jami: summa,
    holat: 'qabul_qilindi',
    created_at: now,
    updated_at: now,
  };
  db.nextOrder += 1;
  db.orders.unshift(order);
  for (const row of qatorlar) {
    const product = getProduct(row.id);
    if (product) product.sklad = Math.max(0, (Number(product.sklad) || 0) - row.qty);
  }
  save();
  return order;
}

export function storeStats() {
  const orders = getDb().orders;
  const today = orders.filter((o) => isToday(o.created_at));
  const topMap = new Map();
  for (const order of orders) {
    for (const item of order.items || []) {
      const row = topMap.get(item.nom) || { nom: item.nom, qty: 0, summa: 0 };
      row.qty += Number(item.qty) || 0;
      row.summa += (Number(item.narx) || 0) * (Number(item.qty) || 0);
      topMap.set(item.nom, row);
    }
  }
  return {
    bugun_savdo: today.reduce((sum, o) => sum + Number(o.jami || 0), 0),
    bugun_buyurtma: today.length,
    jami_buyurtma: orders.length,
    yangi: orders.filter((o) => o.holat === 'qabul_qilindi').length,
    top: [...topMap.values()].sort((a, b) => b.qty - a.qty).slice(0, 6),
    oxirgi: orders.slice(0, 5),
  };
}

export function storeBootstrap() {
  const db = getDb();
  return {
    products: db.products,
    categories: sortedCategories(),
    promoSigns: listPromoSigns(),
    cashier: db.settings.cashier || { ism: 'Kassir', id: 'K-01' },
    settings: {
      dokon_nomi: db.settings.dokon_nomi || 'TEZ BOZOR',
      demo: db.settings.store3d?.demo !== false,
    },
  };
}
