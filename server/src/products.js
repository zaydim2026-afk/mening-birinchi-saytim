import { getDb, save, nextProductId } from './store.js';
import { CATEGORY_SLUGS } from './data/categories.js';

function toNumber(value, fallback = 0) {
  const n = Number(String(value ?? '').replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? Math.round(n) : fallback;
}

function normalizeText(value) {
  return String(value ?? '').trim();
}

function categorySlugs() {
  const cats = getDb().categories;
  const slugs = Array.isArray(cats) ? cats.map((c) => c.slug).filter(Boolean) : [];
  return slugs.length ? slugs : CATEGORY_SLUGS;
}

const PRODUCT_TYPES = ['box', 'bottle', 'can', 'bag'];

function normalizePolka(value, base) {
  const src = value && typeof value === 'object' ? value : base || {};
  return {
    qator: Math.min(9, Math.max(0, toNumber(src.qator, 0))),
    javon: Math.min(4, Math.max(0, toNumber(src.javon, 0))),
    joy: Math.min(31, Math.max(0, toNumber(src.joy, 0))),
  };
}

export function listProducts({ kategoriya, q, chegirma, mashhur } = {}) {
  const products = getDb().products;
  let list = products;
  if (kategoriya) list = list.filter((p) => p.kategoriya === kategoriya);
  if (chegirma) list = list.filter((p) => Number(p.eski_narx) > Number(p.narx));
  if (mashhur) list = list.filter((p) => p.mashhur === true);
  const query = normalizeText(q).toLowerCase();
  if (query) list = list.filter((p) => String(p.nom).toLowerCase().includes(query));
  return list;
}

export function getProduct(id) {
  return getDb().products.find((p) => String(p.id) === String(id)) || null;
}

export function createProduct(input) {
  const db = getDb();
  const nom = normalizeText(input.nom);
  if (!nom) throw new Error('Mahsulot nomi kerak');
  const slugs = categorySlugs();
  const kategoriya = slugs.includes(input.kategoriya) ? input.kategoriya : slugs[0];
  const narx = toNumber(input.narx);
  const eski = toNumber(input.eski_narx, 0);
  const product = {
    id: nextProductId(),
    nom,
    rasm: normalizeText(input.rasm) || '',
    narx,
    eski_narx: eski > narx ? eski : null,
    kategoriya,
    birlik: normalizeText(input.birlik) || '1 dona',
    turi: PRODUCT_TYPES.includes(input.turi) ? input.turi : 'box',
    rang: normalizeText(input.rang) || '#E30613',
    polka: normalizePolka(input.polka, null),
    sklad: Math.min(1000, Math.max(0, toNumber(input.sklad, 20))),
    bor_yoqligi: input.bor_yoqligi !== false,
    mashhur: input.mashhur === true,
    tavsif: normalizeText(input.tavsif) || 'Original qadoq. 30 daqiqada eshigingizda.',
  };
  db.products.push(product);
  save();
  return product;
}

export function updateProduct(id, patch) {
  const product = getProduct(id);
  if (!product) return null;
  if (patch.nom !== undefined) product.nom = normalizeText(patch.nom) || product.nom;
  if (patch.rasm !== undefined) product.rasm = normalizeText(patch.rasm);
  if (patch.kategoriya !== undefined && categorySlugs().includes(patch.kategoriya)) {
    product.kategoriya = patch.kategoriya;
  }
  if (patch.birlik !== undefined) product.birlik = normalizeText(patch.birlik) || product.birlik;
  if (patch.turi !== undefined && PRODUCT_TYPES.includes(patch.turi)) product.turi = patch.turi;
  if (patch.rang !== undefined) product.rang = normalizeText(patch.rang) || product.rang;
  if (patch.polka !== undefined) product.polka = normalizePolka(patch.polka, product.polka);
  if (patch.narx !== undefined) product.narx = toNumber(patch.narx, product.narx);
  if (patch.eski_narx !== undefined) {
    const eski = toNumber(patch.eski_narx, 0);
    product.eski_narx = eski > product.narx ? eski : null;
  }
  if (patch.sklad !== undefined) {
    product.sklad = Math.min(1000, Math.max(0, toNumber(patch.sklad, Number(product.sklad) || 0)));
  }
  if (patch.bor_yoqligi !== undefined) product.bor_yoqligi = patch.bor_yoqligi === true;
  if (patch.mashhur !== undefined) product.mashhur = patch.mashhur === true;
  if (patch.tavsif !== undefined) product.tavsif = normalizeText(patch.tavsif);
  if (Number(product.eski_narx) <= Number(product.narx)) product.eski_narx = null;
  save();
  return product;
}

export function deleteProduct(id) {
  const db = getDb();
  const index = db.products.findIndex((p) => String(p.id) === String(id));
  if (index === -1) return false;
  db.products.splice(index, 1);
  save();
  return true;
}

export function categoryCounts() {
  const counts = {};
  for (const p of getDb().products) {
    counts[p.kategoriya] = (counts[p.kategoriya] || 0) + 1;
  }
  return counts;
}
