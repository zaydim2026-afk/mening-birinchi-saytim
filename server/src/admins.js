import crypto from 'node:crypto';
import { getDb, save } from './store.js';

/**
 * Admin panelning 12 ta bo'limi. Ruxsat galichkalari shu kalitlar bilan saqlanadi,
 * shuning uchun kalitlar o'zgarmas bo'lishi kerak.
 */
export const BOLIMLAR = [
  { kalit: 'mahsulotlar', nom: 'Mahsulotlar' },
  { kalit: 'buyurtmalar', nom: 'Buyurtmalar' },
  { kalit: 'sklad', nom: 'Sklad' },
  { kalit: 'kartalar', nom: 'To‘lov kartalari' },
  { kalit: 'kuryerlar', nom: 'Kuryerlar' },
  { kalit: 'yetkazish', nom: 'Yetkazib berish' },
  { kalit: 'banner', nom: 'Banner / Reklama' },
  { kalit: 'marquee', nom: 'Chegirma qatori' },
  { kalit: 'hisobot', nom: 'Kunlik hisobot' },
  { kalit: 'sozlamalar', nom: 'Sozlamalar' },
  { kalit: 'otzivlar', nom: 'Otzivlar' },
  { kalit: 'adminlar', nom: 'Adminlar' },
];

export const BOLIM_KALITLARI = BOLIMLAR.map((b) => b.kalit);

/** Parol kodda ham, bazada ham ochiq saqlanmaydi — faqat scrypt hash va salt. */
export function parolHash(parol, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(String(parol), salt, 64).toString('hex');
  return { salt, hash };
}

export function parolTekshir(parol, admin) {
  if (!admin?.parol_hash || !admin?.parol_salt) return false;
  const { hash } = parolHash(parol, admin.parol_salt);
  const kirgan = Buffer.from(hash, 'hex');
  const saqlangan = Buffer.from(String(admin.parol_hash), 'hex');
  if (kirgan.length !== saqlangan.length) return false;
  return crypto.timingSafeEqual(kirgan, saqlangan);
}

/**
 * Faqat birinchi ishga tushirishda ishlatiladigan boshlang'ich parol.
 * Bazada hash ko'rinishida saqlanadi va Sozlamalarda darhol almashtiriladi.
 */
const BOSHLANGICH_PAROL = process.env.ADMIN_BOSHLANGICH_PAROL || '1234';

const SESSION_MS = 7 * 24 * 60 * 60 * 1000;

function toliqRuxsat() {
  return Object.fromEntries(BOLIM_KALITLARI.map((k) => [k, true]));
}

function tozalashRuxsat(ruxsatlar = {}) {
  const natija = {};
  for (const kalit of BOLIM_KALITLARI) natija[kalit] = ruxsatlar[kalit] === true;
  return natija;
}

/** Asosiy admin bazada bo'lmasa yaratiladi (barcha bo'limlarga ruxsat bilan). */
export function ensureAdmins() {
  const db = getDb();
  if (!Array.isArray(db.admins)) db.admins = [];
  if (!Array.isArray(db.admin_sessions)) db.admin_sessions = [];
  if (!Number(db.nextAdmin)) db.nextAdmin = 1;
  if (!db.admins.some((a) => a.asosiy)) {
    const { salt, hash } = parolHash(BOSHLANGICH_PAROL);
    db.admins.push({
      id: db.nextAdmin,
      ism: 'Asosiy admin',
      telefon: '',
      asosiy: true,
      faol: true,
      ruxsatlar: toliqRuxsat(),
      parol_salt: salt,
      parol_hash: hash,
      created_at: new Date().toISOString(),
    });
    db.nextAdmin += 1;
    save();
  }
  return db;
}

export function publicAdmin(admin) {
  if (!admin) return null;
  return {
    id: admin.id,
    ism: admin.ism,
    telefon: admin.telefon || '',
    asosiy: Boolean(admin.asosiy),
    faol: admin.faol !== false,
    ruxsatlar: admin.asosiy ? toliqRuxsat() : tozalashRuxsat(admin.ruxsatlar),
    created_at: admin.created_at,
  };
}

/** Parol bo'yicha kirish: parol qaysi adminnikiga to'g'ri kelsa, o'sha admin kiradi. */
export function kirish(parol) {
  const db = ensureAdmins();
  const admin = db.admins.find((a) => a.faol !== false && parolTekshir(parol, a));
  if (!admin) return null;
  const token = crypto.randomBytes(24).toString('hex');
  db.admin_sessions = db.admin_sessions.filter(
    (s) => Date.now() - new Date(s.created_at).getTime() < SESSION_MS,
  );
  db.admin_sessions.push({ token, admin_id: admin.id, created_at: new Date().toISOString() });
  save();
  return { token, admin };
}

export function chiqish(token) {
  const db = getDb();
  const oldin = db.admin_sessions.length;
  db.admin_sessions = db.admin_sessions.filter((s) => s.token !== token);
  if (db.admin_sessions.length !== oldin) save();
}

export function tokenAdmin(token) {
  if (!token) return null;
  const db = ensureAdmins();
  const session = db.admin_sessions.find((s) => s.token === token);
  if (!session) return null;
  if (Date.now() - new Date(session.created_at).getTime() > SESSION_MS) return null;
  return (
    db.admins.find((a) => String(a.id) === String(session.admin_id) && a.faol !== false) || null
  );
}

/** Asosiy adminda hamma bo'lim bor; yangi admin faqat galichka qo'yilgan bo'limlarga kiradi. */
export function ruxsatBormi(admin, ...bolimlar) {
  if (!admin) return false;
  if (admin.asosiy) return true;
  return bolimlar.some((bolim) => admin.ruxsatlar?.[bolim] === true);
}

export function adminAuth(...bolimlar) {
  return (req, res, next) => {
    const token = String(req.headers['x-admin-token'] || '').trim();
    const admin = tokenAdmin(token);
    if (!admin) {
      return res.status(401).json({ xato: 'Parolni qayta kiriting', kirish_kerak: true });
    }
    if (bolimlar.length && !ruxsatBormi(admin, ...bolimlar)) {
      return res.status(403).json({ xato: 'Bu bo‘limga ruxsat yo‘q' });
    }
    req.admin = admin;
    return next();
  };
}

export function faqatAsosiy(req, res, next) {
  if (!req.admin?.asosiy) {
    return res.status(403).json({ xato: 'Bu amal faqat asosiy admin uchun' });
  }
  return next();
}

export function parolOzgartiradigan(admin, eski, yangi) {
  if (!parolTekshir(eski, admin)) throw new Error('Eski parol noto‘g‘ri');
  if (String(yangi || '').trim().length < 4) {
    throw new Error('Yangi parol kamida 4 belgidan bo‘lsin');
  }
  const { salt, hash } = parolHash(String(yangi).trim());
  admin.parol_salt = salt;
  admin.parol_hash = hash;
  save();
  return admin;
}

function parolTayinla(admin, parol) {
  const { salt, hash } = parolHash(String(parol).trim());
  admin.parol_salt = salt;
  admin.parol_hash = hash;
}

/** Asosiy admin yangi admin qo'shadi: ism, telefon, vaqtinchalik parol va ruxsatlar. */
export function createAdmin(body = {}) {
  const db = ensureAdmins();
  const ism = String(body.ism || '').trim();
  const telefon = String(body.telefon || '').trim();
  const parol = String(body.parol || '').trim();
  if (!ism) throw new Error('Ismni kiriting');
  if (telefon.replace(/\D/g, '').length < 9) throw new Error('Telefon raqamini to‘g‘ri kiriting');
  if (parol.length < 4) throw new Error('Vaqtinchalik parol kamida 4 belgidan bo‘lsin');
  const admin = {
    id: db.nextAdmin,
    ism,
    telefon,
    asosiy: false,
    faol: true,
    ruxsatlar: tozalashRuxsat(body.ruxsatlar),
    created_at: new Date().toISOString(),
  };
  parolTayinla(admin, parol);
  db.nextAdmin += 1;
  db.admins.push(admin);
  save();
  return admin;
}

/** Ism, telefon, ruxsatlar va (yuborilgan bo'lsa) vaqtinchalik parol yangilanadi. */
export function updateAdmin(id, body = {}) {
  const db = ensureAdmins();
  const admin = db.admins.find((a) => String(a.id) === String(id));
  if (!admin) throw new Error('Admin topilmadi');
  if (admin.asosiy) throw new Error('Asosiy adminni tahrirlash mumkin emas');
  if (body.ism !== undefined) {
    const ism = String(body.ism).trim();
    if (!ism) throw new Error('Ismni kiriting');
    admin.ism = ism;
  }
  if (body.telefon !== undefined) admin.telefon = String(body.telefon).trim();
  if (body.ruxsatlar !== undefined) admin.ruxsatlar = tozalashRuxsat(body.ruxsatlar);
  if (String(body.parol || '').trim()) parolTayinla(admin, body.parol);
  save();
  return admin;
}

export function deleteAdmin(id) {
  const db = ensureAdmins();
  const admin = db.admins.find((a) => String(a.id) === String(id));
  if (!admin) throw new Error('Admin topilmadi');
  if (admin.asosiy) throw new Error('Asosiy adminni o‘chirish mumkin emas');
  db.admins = db.admins.filter((a) => String(a.id) !== String(id));
  db.admin_sessions = db.admin_sessions.filter((s) => String(s.admin_id) !== String(id));
  save();
  return true;
}
