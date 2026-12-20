import { getDb, save } from './store.js';

/** Yangi otzivlar birinchi turadi — admin panelda "Yangi" yorlig'i bilan ko'rinadi. */
export function listReviews() {
  const reviews = getDb().reviews || [];
  return [...reviews].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );
}

export function createReview(body = {}) {
  const db = getDb();
  if (!Array.isArray(db.reviews)) db.reviews = [];
  if (!Number(db.nextReview)) db.nextReview = 1;

  const ism = String(body.ism || '').trim();
  const telefon = String(body.telefon || '').trim();
  const matn = String(body.matn || '').trim();
  const yulduz = Number(body.yulduz);

  if (!ism) throw new Error('Ismingizni kiriting');
  if (telefon.replace(/\D/g, '').length < 9) throw new Error('Telefon raqamini to‘g‘ri kiriting');
  if (!Number.isFinite(yulduz) || yulduz < 1 || yulduz > 5) {
    throw new Error('1 dan 5 gacha yulduz tanlang');
  }
  if (!matn) throw new Error('Otziv matnini yozing');

  const otziv = {
    id: db.nextReview,
    ism,
    telefon,
    yulduz: Math.round(yulduz),
    matn,
    yangi: true,
    created_at: new Date().toISOString(),
  };
  db.nextReview += 1;
  db.reviews.push(otziv);
  save();
  return otziv;
}

export function updateReview(id, body = {}) {
  const otziv = (getDb().reviews || []).find((r) => String(r.id) === String(id));
  if (!otziv) throw new Error('Otziv topilmadi');
  if (body.korildi !== undefined) otziv.yangi = body.korildi !== true;
  save();
  return otziv;
}

export function deleteReview(id) {
  const db = getDb();
  const oldin = db.reviews.length;
  db.reviews = db.reviews.filter((r) => String(r.id) !== String(id));
  if (db.reviews.length === oldin) throw new Error('Otziv topilmadi');
  save();
  return true;
}
