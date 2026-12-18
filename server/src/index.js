import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import AdmZip from 'adm-zip';
import { getDb, save, initDb, flushRemote } from './store.js';
import { CATEGORIES, CATEGORY_SLUGS, ORDER_STATUSES } from './data/categories.js';
import {
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  categoryCounts,
} from './products.js';
import {
  createOrder,
  listOrders,
  updateOrderStatus,
  assignCourier,
  dailyReport,
} from './orders.js';
import {
  BANKLAR,
  listCards,
  getCard,
  createCard,
  updateCard,
  deleteCard,
  publicCard,
} from './cards.js';
import {
  listCouriers,
  createCourier,
  updateCourier,
  deleteCourier,
} from './couriers.js';
import {
  storeBootstrap,
  storeStats,
  createStoreOrder,
  listStoreCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  listPromoSigns,
  createPromoSign,
  updatePromoSign,
  deletePromoSign,
} from './store3d.js';

const PORT = Number(process.env.PORT) || 4000;
/** Vercel kabi muhitlarda faqat /tmp yoziladi — aks holda API umuman ishga tushmaydi. */
const DATA_DIR = process.env.DATA_DIR || (process.env.VERCEL ? '/tmp/tezbozor-data' : '/data');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const app = express();
// ZIP import uchun katta hajm kerak (102 ta rasm)
app.use(express.json({ limit: '120mb' }));

/** Masofaviy baza sozlangan bo'lsa (Vercel) u birinchi so'rovdan oldin yuklanadi. */
app.use(async (_req, _res, next) => {
  try {
    await initDb();
    next();
  } catch (error) {
    console.warn('[baza] yuklanmadi:', error.message);
    next(error);
  }
});

/** O'zgarishlar masofaviy bazaga yozilgach javob yuboriladi. */
app.use((_req, res, next) => {
  const json = res.json.bind(res);
  res.json = (body) => flushRemote().then(() => json(body));
  next();
});

/* -------------------------------- xabarnoma ------------------------------- */

/** Bot tokeni Secrets dagi TELEGRAM_BOT_TOKEN dan olinadi; sozlamalardagi qiymat ustun turadi. */
const ADMIN_CHAT_ID = process.env.TELEGRAM_CHAT_ID || '7265050173';

function telegramConfig() {
  const t = getDb().settings.telegram || {};
  return {
    token: t.token || process.env.TELEGRAM_BOT_TOKEN || '',
    chatId: t.chatId || ADMIN_CHAT_ID,
    username: t.username || '',
  };
}

async function sendTelegram(chatId, text) {
  const { token } = telegramConfig();
  if (!token || !chatId) return false;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text }),
    });
    if (!res.ok) console.warn('[telegram] javob kodi', res.status);
    return res.ok;
  } catch (error) {
    console.warn('[telegram] yuborilmadi:', error.message);
    return false;
  }
}
/* Eski webhook yo'li — moslik uchun saqlanadi. Yangi yo'l: /api/telegram/webhook */
app.post('/api/telegram-webhook', async (req, res) => {
  res.json({ ok: true });
  const msg = req.body?.message;
  if (!msg?.chat?.id) return;
  const { token, chatId } = telegramConfig();
  if (!token || !chatId) return;
  if (String(msg.chat.id) === String(chatId)) return;
  await sendTelegram(chatId, `🧾 Chek keldi\nKimdan: ${msg.from?.first_name || ''} @${msg.from?.username || ''}\n${msg.text || msg.caption || ''}`);
  try {
    await fetch(`https://api.telegram.org/bot${token}/copyMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, from_chat_id: msg.chat.id, message_id: msg.message_id }),
    });
  } catch {}
});

/** Mijoz yuborgan chek rasmi admin chatiga file_id orqali qayta yuboriladi. */
async function sendTelegramPhoto(chatId, fileId, caption) {
  const { token } = telegramConfig();
  if (!token || !chatId) return false;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, photo: fileId, caption }),
    });
    if (!res.ok) console.warn('[telegram] chek rasmi javob kodi', res.status);
    return res.ok;
  } catch (error) {
    console.warn('[telegram] chek rasmi yuborilmadi:', error.message);
    return false;
  }
}

/**
 * Chek qaysi buyurtmaga tegishli ekani aniqlanadi:
 * 1) mijozning telegram_chat_id si, 2) chek izohidagi buyurtma raqami (TB-1052),
 * 3) faqat bitta to'lov kutilayotgan buyurtma bo'lsa — o'sha.
 */
function chekBuyurtmaTop(chatId, izoh = '') {
  const orders = getDb().orders;
  const chatOrders = orders.filter((o) => String(o.telegram_chat_id) === String(chatId));
  if (chatOrders.length) {
    return chatOrders.find((o) => o.holat === 'tolov_kutilmoqda') || chatOrders[0];
  }
  const raqam = String(izoh).toUpperCase().match(/TB-?\s?(\d{2,})/);
  if (raqam) {
    const topilgan = orders.find((o) => String(o.raqam).toUpperCase() === `TB-${raqam[1]}`);
    if (topilgan) return topilgan;
  }
  const kutilmoqda = orders.filter((o) => o.holat === 'tolov_kutilmoqda');
  return kutilmoqda.length === 1 ? kutilmoqda[0] : null;
}

function chekMatn(order, chatId) {
  if (!order) {
    return `🧾 Chek keldi\nBuyurtma topilmadi\nTelegram chat ID: ${chatId}`;
  }
  return [
    '🧾 Chek keldi',
    `Buyurtma: ${order.raqam}`,
    `Mijoz: ${order.ism}`,
    `Telefon: ${order.telefon}`,
    `Jami: ${order.jami} so'm`,
  ].join('\n');
}

/** Admin WhatsApp raqamiga yuboriladigan matn tayyorlanadi (Business API ulanmagan). */
function notifyWhatsApp(matn) {
  const raqam = String(getDb().settings.whatsapp || '').replace(/\D/g, '');
  if (!raqam) return false;
  console.log(`[whatsapp] admin +${raqam} uchun xabar tayyor:\n${matn}`);
  return true;
}

function orderMatn(order) {
  return [
    `🛒 Yangi buyurtma ${order.raqam}`,
    `Summa: ${order.summa} so'm + yetkazish ${order.yetkazish} so'm = ${order.jami} so'm`,
    `Mijoz: ${order.ism}, ${order.telefon}`,
    `Manzil: ${order.manzil}`,
    `To'lov: ${
      order.tolov === 'karta'
        ? `Karta (${order.tolov_karta?.bank || ''} ****${order.tolov_karta?.oxirgi4 || ''}) — Karta - tekshirish kerak`
        : 'Naqd pulda'
    }`,
    '',
    ...order.items.map((i) => `• ${i.nom} × ${i.qty} = ${i.narx * i.qty} so'm`),
  ].join('\n');
}

const HOLAT_XABAR = {
  tolov_kutilmoqda: 'Buyurtmangiz qabul qilindi — chekni Telegramga yuboring',
  qabul_qilindi: 'Buyurtmangiz qabul qilindi',
  tayyorlanmoqda: 'Buyurtmangiz Tayyorlanmoqda',
  yolda: 'Kuryer yo‘lda, 30 daqiqada eshigingizda',
  yetkazildi: 'Buyurtmangiz Yetkazildi, rahmat!',
  bekor_qilindi: 'Buyurtmangiz bekor qilindi',
};

function vaqtMatn(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const kun = String(d.getDate()).padStart(2, '0');
  const oy = String(d.getMonth() + 1).padStart(2, '0');
  const soat = String(d.getHours()).padStart(2, '0');
  const daqiqa = String(d.getMinutes()).padStart(2, '0');
  return `${kun}.${oy}.${d.getFullYear()} ${soat}:${daqiqa}`;
}

/** Admin chekni tasdiqlaganda mijozga «chek qabul qilindi» xabari boradi. */
function chekQabulXabarYubor(order) {
  const matn = [
    `✅ Chek qabul qilindi. ${order.raqam} · ${vaqtMatn(order.updated_at)}`,
    'Buyurtmangiz qabul qilindi va tayyorlanmoqda.',
  ].join('\n');
  const chatId = order.telegram_chat_id || telegramConfig().chatId;
  sendTelegram(chatId, matn).then((ok) => {
    if (ok) console.log(`[telegram] ${order.raqam} chek qabul qilindi`);
  });
}

/** Mijozning Telegram chat ID si bo'lsa o'shanga, bo'lmasa admin chat ID siga yuboriladi. */
function holatXabarYubor(order) {
  const asos = HOLAT_XABAR[order.holat];
  if (!asos) return;
  const matn = `${asos}. ${order.raqam} · ${vaqtMatn(order.updated_at)}`;
  const chatId = order.telegram_chat_id || telegramConfig().chatId;
  sendTelegram(chatId, matn).then((ok) => {
    if (ok) console.log(`[telegram] ${order.raqam} holati: ${order.holat}`);
  });
}

/* --------------------------------- public -------------------------------- */

app.get('/api/health', (_req, res) => res.json({ ok: true }));

/* ------------------------------ 3D do'kon --------------------------------- */

app.get('/api/store/bootstrap', (_req, res) => res.json(storeBootstrap()));

function storeOrderMatn(order) {
  return [
    `🛒 3D do'kon buyurtmasi ${order.raqam}`,
    `Mijoz: ${order.ism}, ${order.telefon || '—'}`,
    `Manzil: ${order.manzil}`,
    `To'lov: ${order.tolov_nom}`,
    `Jami: ${order.jami} so'm`,
    '',
    ...order.items.map((i) => `• ${i.nom} × ${i.qty} = ${i.narx * i.qty} so'm`),
  ].join('\n');
}

app.post('/api/store/orders', (req, res) => {
  try {
    const order = createStoreOrder(req.body || {});
    res.status(201).json(order);
    // Haqiqiy buyurtmada admin darhol xabardor qilinadi (Telegram bot placeholder).
    if (order.rejim === 'real') {
      sendTelegram(telegramConfig().chatId, storeOrderMatn(order)).then((ok) => {
        if (ok) console.log(`[telegram] ${order.raqam} (3D) yuborildi`);
      });
    }
  } catch (error) {
    res.status(400).json({ xato: error.message });
  }
});

app.get('/api/categories', (_req, res) => {
  const counts = categoryCounts();
  const images = getDb().settings.category_images || {};
  res.json(
    CATEGORIES.map((c) => ({ ...c, rasm: images[c.slug] || c.rasm, soni: counts[c.slug] || 0 })),
  );
});

/** Begushiy qator: faol mahsulotlar mahsulot ma'lumoti bilan boyitiladi. */
function marqueeList() {
  const marquee = getDb().settings.marquee || { faol: true, items: [] };
  return (marquee.items || [])
    .filter((i) => i.faol !== false)
    .sort((a, b) => (Number(a.tartib) || 0) - (Number(b.tartib) || 0))
    .map((i) => {
      const product = getProduct(i.product_id);
      if (!product) {
        // Matnli qator: mahsulotsiz chegirma yozuvi.
        const matn = String(i.matn ?? '').trim();
        if (!matn) return null;
        return { id: i.id, matn, tartib: Number(i.tartib) || 0 };
      }
      return {
        id: i.id,
        product_id: product.id,
        nom: product.nom,
        rasm: product.rasm,
        tavsif: product.tavsif,
        chegirma: Number(i.chegirma) || 0,
        narx: Number(i.narx) || Number(product.narx),
        eski_narx: Number(i.eski_narx) || Number(product.eski_narx) || Number(product.narx),
        tartib: Number(i.tartib) || 0,
      };
    })
    .filter(Boolean);
}

app.get('/api/marquee', (_req, res) => {
  const marquee = getDb().settings.marquee || {};
  res.json({ faol: marquee.faol !== false, items: marquee.faol === false ? [] : marqueeList() });
});

app.get('/api/settings', (_req, res) => {
  const { banner, yetkazish_narxi, whatsapp, telegram, dokon_nomi, telefon } = getDb().settings;
  res.json({
    banner,
    dokon_nomi: dokon_nomi || 'TEZ BOZOR',
    telefon: telefon || '',
    yetkazish_narxi: Number(yetkazish_narxi) || 0,
    whatsapp: whatsapp || '',
    telegram_username: telegram?.username || '',
  });
});

/* ----------------------------- to'lov kartalari --------------------------- */
/* Mijozga faqat faol kartalar va faqat bank, ega, oxirgi 4 raqam ko'rinadi. */

app.get('/api/cards', (_req, res) => {
  res.json(listCards({ faolOnly: true }).map(publicCard));
});

/** Nusxalash tugmasi uchun — raqam ekranga chiqarilmaydi, faqat clipboardga olinadi. */
app.get('/api/cards/:id/raqam', (req, res) => {
  const card = getCard(req.params.id);
  if (!card || card.faol === false) return res.status(404).json({ xato: 'Karta topilmadi' });
  return res.json({ raqam: card.raqam });
});

/* -------------------------------- bannerlar ------------------------------ */

function bannerList(faolOnly) {
  return (getDb().settings.banners || [])
    .filter((b) => !faolOnly || b.faol !== false)
    .sort((a, b) => (Number(a.tartib) || 0) - (Number(b.tartib) || 0));
}

app.get('/api/banners', (_req, res) => res.json(bannerList(true)));

/* -------------------------------- kuryerlar ------------------------------ */

/** Kuryer sahifasida ismni tanlash uchun — telefon ko'rsatilmaydi, faqat faol kuryerlar. */
app.get('/api/couriers', (_req, res) => {
  res.json(
    listCouriers()
      .filter((c) => c.faol !== false)
      .map((c) => ({ id: c.id, ism: c.ism })),
  );
});

/** Chek tasdiqlanmagan (to'lov kutilayotgan) buyurtma kuryerga ko'rinmaydi. */
app.get('/api/courier/orders', (req, res) => {
  res.json(
    listOrders({ kuryer_id: req.query.kuryer_id }).filter((o) => o.holat !== 'tolov_kutilmoqda'),
  );
});

/** Kuryer faqat o'ziga biriktirilgan buyurtma holatini Yo'lda / Yetkazildi qiladi. */
app.patch('/api/courier/orders/:id', (req, res) => {
  const { kuryer_id, holat } = req.body || {};
  const order = listOrders({}).find((o) => String(o.id) === String(req.params.id));
  if (!order) return res.status(404).json({ xato: 'Buyurtma topilmadi' });
  if (String(order.kuryer_id) !== String(kuryer_id)) {
    return res.status(403).json({ xato: 'Bu buyurtma sizga biriktirilmagan' });
  }
  if (!['yolda', 'yetkazildi'].includes(holat)) {
    return res.status(400).json({ xato: 'Holat noto‘g‘ri' });
  }
  const yangilangan = updateOrderStatus(order.id, holat);
  holatXabarYubor(yangilangan);
  return res.json(yangilangan);
});

app.get('/api/products', (req, res) => {
  const { kategoriya, q, chegirma, mashhur } = req.query;
  res.json(
    listProducts({
      kategoriya,
      q,
      chegirma: chegirma === '1' || chegirma === 'true',
      mashhur: mashhur === '1' || mashhur === 'true',
    }),
  );
});

app.get('/api/products/:id', (req, res) => {
  const product = getProduct(req.params.id);
  if (!product) return res.status(404).json({ xato: 'Mahsulot topilmadi' });
  return res.json(product);
});

app.post('/api/orders', (req, res) => {
  try {
    const order = createOrder(req.body || {});
    res.status(201).json(order);
    const matn = orderMatn(order);
    notifyWhatsApp(matn);
    sendTelegram(telegramConfig().chatId, matn).then((ok) => {
      if (ok) console.log(`[telegram] ${order.raqam} yuborildi`);
    });
    // Skladi tugagan mahsulotlar bo'lsa admin darhol ogohlantiriladi.
    const tugaganlar = order.items
      .map((item) => getProduct(item.id))
      .filter((p) => p && Number(p.sklad) <= 0)
      .map((p) => `Mahsulot tugadi: ${p.nom}`);
    if (tugaganlar.length) {
      sendTelegram(telegramConfig().chatId, tugaganlar.join('\n')).then((ok) => {
        if (ok) console.log(`[telegram] sklad tugadi: ${tugaganlar.length} ta`);
      });
    }
  } catch (error) {
    res.status(400).json({ xato: error.message });
  }
});

app.get('/api/orders', (req, res) => {
  res.json(listOrders({ telefon: req.query.telefon }));
});

app.get('/api/order-statuses', (_req, res) => res.json(ORDER_STATUSES));

/* ---------------------------- telegram webhook --------------------------- */
/* Mijoz @tezyetkaz_qoqon_bot ga chek rasmini yuboradi — rasm adminga uzatiladi. */

app.post('/api/telegram/webhook', (req, res) => {
  const update = req.body || {};
  const message = update.message || update.edited_message || {};
  const chatId = message.chat?.id;
  const photo = Array.isArray(message.photo) && message.photo.length
    ? message.photo[message.photo.length - 1].file_id
    : null;
  const hujjat =
    message.document && String(message.document.mime_type || '').startsWith('image/')
      ? message.document.file_id
      : null;
  const fileId = photo || hujjat;

  if (!fileId || !chatId) return res.json({ ok: true });

  const order = chekBuyurtmaTop(chatId, `${message.caption || ''} ${message.text || ''}`);
  if (order) {
    order.chek_file_id = fileId;
    order.chek_at = new Date().toISOString();
    save();
  }
  res.json({ ok: true });

  sendTelegramPhoto(telegramConfig().chatId, fileId, chekMatn(order, chatId)).then((ok) => {
    if (ok) console.log(`[telegram] chek keldi: ${order ? order.raqam : chatId}`);
  });
});

/* ---------------------------------- admin -------------------------------- */
/* Admin panel parolsiz ochiq (do'kon egasi tanlovi). */

app.get('/api/admin/stats', (_req, res) => {
  const products = getDb().products;
  res.json({
    ...dailyReport(),
    mahsulot_soni: products.length,
    tugagan_soni: products.filter((p) => p.bor_yoqligi === false).length,
    chegirma_soni: products.filter((p) => Number(p.eski_narx) > Number(p.narx)).length,
  });
});

app.get('/api/admin/orders', (_req, res) => res.json(listOrders({})));

app.patch('/api/admin/orders/:id', (req, res) => {
  try {
    const body = req.body || {};
    const oldin = listOrders({}).find((o) => String(o.id) === String(req.params.id));
    if (!oldin) return res.status(404).json({ xato: 'Buyurtma topilmadi' });

    // oldin.holat ni oldindan yozib olamiz: updateOrderStatus shu obyektni o'zgartiradi.
    const oldingiHolat = oldin.holat;
    let order = oldin;
    if (body.kuryer_id !== undefined) {
      order = assignCourier(req.params.id, body.kuryer_id || null);
    }
    if (body.holat !== undefined) {
      order = updateOrderStatus(req.params.id, body.holat);
      if (oldingiHolat !== body.holat) {
        // Karta to'lovida chek tasdiqlangani mijozga alohida xabar qilinadi.
        if (oldingiHolat === 'tolov_kutilmoqda' && body.holat === 'qabul_qilindi') {
          chekQabulXabarYubor(order);
        } else {
          holatXabarYubor(order);
        }
      }
    }
    return res.json(order);
  } catch (error) {
    return res.status(400).json({ xato: error.message });
  }
});

/* --------------------------- admin: kartalar ----------------------------- */

app.get('/api/admin/cards', (_req, res) => {
  res.json({ kartalar: listCards({}), banklar: BANKLAR });
});

app.post('/api/admin/cards', (req, res) => {
  try {
    res.status(201).json(createCard(req.body || {}));
  } catch (error) {
    res.status(400).json({ xato: error.message });
  }
});

app.patch('/api/admin/cards/:id', (req, res) => {
  try {
    const card = updateCard(req.params.id, req.body || {});
    if (!card) return res.status(404).json({ xato: 'Karta topilmadi' });
    return res.json(card);
  } catch (error) {
    return res.status(400).json({ xato: error.message });
  }
});

app.delete('/api/admin/cards/:id', (req, res) => {
  const ok = deleteCard(req.params.id);
  if (!ok) return res.status(404).json({ xato: 'Karta topilmadi' });
  return res.json({ ok: true });
});

/* --------------------------- admin: bannerlar ---------------------------- */

app.get('/api/admin/banners', (_req, res) => res.json(bannerList(false)));

app.post('/api/admin/banners', (req, res) => {
  const db = getDb();
  const body = req.body || {};
  const banner = {
    id: db.nextBanner || 1,
    sarlavha: String(body.sarlavha ?? '').trim(),
    matn: String(body.matn ?? '').trim(),
    chegirma: String(body.chegirma ?? '').trim(),
    rasm: String(body.rasm ?? '').trim(),
    link: String(body.link ?? '').trim() || '/chegirmalar',
    faol: body.faol !== false,
    fon_rang: String(body.fon_rang ?? '').trim() || '#FFFFFF',
    yozuv_rang: ['oq', 'qora', 'yashil'].includes(body.yozuv_rang) ? body.yozuv_rang : 'qora',
    tartib: Number(body.tartib) || (db.settings.banners.length + 1),
  };
  db.nextBanner = banner.id + 1;
  db.settings.banners.push(banner);
  save();
  res.status(201).json(banner);
});

app.patch('/api/admin/banners/:id', (req, res) => {
  const banner = (getDb().settings.banners || []).find(
    (b) => String(b.id) === String(req.params.id),
  );
  if (!banner) return res.status(404).json({ xato: 'Banner topilmadi' });
  const body = req.body || {};
  for (const key of ['sarlavha', 'matn', 'chegirma', 'rasm', 'link', 'fon_rang']) {
    if (body[key] !== undefined) banner[key] = String(body[key]).trim();
  }
  if (body.yozuv_rang !== undefined) {
    banner.yozuv_rang = ['oq', 'qora', 'yashil'].includes(body.yozuv_rang)
      ? body.yozuv_rang
      : banner.yozuv_rang;
  }
  if (body.tartib !== undefined) banner.tartib = Number(body.tartib) || banner.tartib;
  if (body.faol !== undefined) banner.faol = body.faol === true;
  save();
  return res.json(banner);
});

app.delete('/api/admin/banners/:id', (req, res) => {
  const db = getDb();
  const oldin = db.settings.banners.length;
  db.settings.banners = db.settings.banners.filter(
    (b) => String(b.id) !== String(req.params.id),
  );
  if (db.settings.banners.length === oldin) {
    return res.status(404).json({ xato: 'Banner topilmadi' });
  }
  save();
  return res.json({ ok: true });
});

/* --------------------------- admin: kuryerlar ---------------------------- */

app.get('/api/admin/couriers', (_req, res) => res.json(listCouriers()));

app.post('/api/admin/couriers', (req, res) => {
  try {
    res.status(201).json(createCourier(req.body || {}));
  } catch (error) {
    res.status(400).json({ xato: error.message });
  }
});

app.patch('/api/admin/couriers/:id', (req, res) => {
  try {
    const courier = updateCourier(req.params.id, req.body || {});
    if (!courier) return res.status(404).json({ xato: 'Kuryer topilmadi' });
    return res.json(courier);
  } catch (error) {
    return res.status(400).json({ xato: error.message });
  }
});

app.delete('/api/admin/couriers/:id', (req, res) => {
  const ok = deleteCourier(req.params.id);
  if (!ok) return res.status(404).json({ xato: 'Kuryer topilmadi' });
  return res.json({ ok: true });
});

/* ------------------------- admin: 3D do'kon --------------------------------- */

app.get('/api/admin/store/bootstrap', (_req, res) => {
  const db = getDb();
  res.json({
    products: db.products,
    categories: listStoreCategories(),
    promoSigns: listPromoSigns(),
    orders: listOrders({}),
    stats: storeStats(),
    cashier: db.settings.cashier || {},
    settings: {
      dokon_nomi: db.settings.dokon_nomi || 'TEZ BOZOR',
      demo: db.settings.store3d?.demo !== false,
    },
  });
});

app.get('/api/admin/store/stats', (_req, res) => res.json(storeStats()));

app.patch('/api/admin/store/settings', (req, res) => {
  const db = getDb();
  const body = req.body || {};
  if (body.cashier && typeof body.cashier === 'object') {
    db.settings.cashier = {
      ...(db.settings.cashier || {}),
      ...(body.cashier.ism !== undefined ? { ism: String(body.cashier.ism).trim() } : {}),
      ...(body.cashier.id !== undefined ? { id: String(body.cashier.id).trim() } : {}),
      ...(body.cashier.lavozim !== undefined
        ? { lavozim: String(body.cashier.lavozim).trim() }
        : {}),
    };
  }
  if (body.demo !== undefined) db.settings.store3d = { ...(db.settings.store3d || {}), demo: body.demo === true };
  if (body.dokon_nomi !== undefined) {
    db.settings.dokon_nomi = String(body.dokon_nomi || '').trim() || 'TEZ BOZOR';
  }
  save();
  res.json({ ok: true });
});

app.post('/api/admin/store/categories', (req, res) => {
  try {
    res.status(201).json(createCategory(req.body || {}));
  } catch (error) {
    res.status(400).json({ xato: error.message });
  }
});

app.patch('/api/admin/store/categories/:slug', (req, res) => {
  const category = updateCategory(req.params.slug, req.body || {});
  if (!category) return res.status(404).json({ xato: 'Kategoriya topilmadi' });
  return res.json(category);
});

app.delete('/api/admin/store/categories/:slug', (req, res) => {
  const result = deleteCategory(req.params.slug);
  if (!result.ok) return res.status(400).json({ xato: result.xato });
  return res.json({ ok: true });
});

app.post('/api/admin/store/promo', (req, res) => {
  try {
    res.status(201).json(createPromoSign(req.body || {}));
  } catch (error) {
    res.status(400).json({ xato: error.message });
  }
});

app.patch('/api/admin/store/promo/:id', (req, res) => {
  const sign = updatePromoSign(req.params.id, req.body || {});
  if (!sign) return res.status(404).json({ xato: 'Lavha topilmadi' });
  return res.json(sign);
});

app.delete('/api/admin/store/promo/:id', (req, res) => {
  const ok = deletePromoSign(req.params.id);
  if (!ok) return res.status(404).json({ xato: 'Lavha topilmadi' });
  return res.json({ ok: true });
});

app.post('/api/admin/products', (req, res) => {
  try {
    res.status(201).json(createProduct(req.body || {}));
  } catch (error) {
    res.status(400).json({ xato: error.message });
  }
});

app.patch('/api/admin/products/:id', (req, res) => {
  const oldin = getProduct(req.params.id);
  const product = updateProduct(req.params.id, req.body || {});
  if (!product) return res.status(404).json({ xato: 'Mahsulot topilmadi' });
  // Sklad 0 ga tushsa admin darhol ogohlantiriladi.
  if (oldin && Number(oldin.sklad) > 0 && Number(product.sklad) === 0) {
    sendTelegram(telegramConfig().chatId, `Mahsulot tugadi: ${product.nom}`).then((ok) => {
      if (ok) console.log(`[telegram] tugadi: ${product.nom}`);
    });
  }
  return res.json(product);
});

app.delete('/api/admin/products/:id', (req, res) => {
  const ok = deleteProduct(req.params.id);
  if (!ok) return res.status(404).json({ xato: 'Mahsulot topilmadi' });
  return res.json({ ok: true });
});

/** ZIP ichidagi har bir rasm nomidan mahsulot yasaydi: JACOBS_Monarch_95g.jpg -> "JACOBS Monarch 95g". */
app.post('/api/admin/products/zip', (req, res) => {
  const dataUrl = String(req.body?.dataUrl ?? '');
  const slug = CATEGORY_SLUGS.includes(req.body?.kategoriya)
    ? req.body.kategoriya
    : CATEGORY_SLUGS[0];
  const match = dataUrl.match(/^data:[^;]*;base64,(.+)$/);
  if (!match) return res.status(400).json({ xato: 'ZIP fayl yuborilmadi' });

  let entries;
  try {
    const zip = new AdmZip(Buffer.from(match[1], 'base64'));
    entries = zip.getEntries().filter((e) => {
      if (e.isDirectory) return false;
      const fayl = e.entryName.split('/').pop() || '';
      if (fayl.startsWith('._') || e.entryName.includes('__MACOSX')) return false;
      return /\.(jpe?g|png|webp)$/i.test(fayl);
    });
  } catch {
    return res.status(400).json({ xato: 'ZIP faylni o‘qib bo‘lmadi' });
  }
  if (!entries.length) return res.status(400).json({ xato: 'ZIP ichida rasm topilmadi' });

  const mavjud = new Set(getDb().products.map((p) => `${p.kategoriya}|${p.nom.toLowerCase()}`));
  const qoshildi = [];
  let otkazildi = 0;

  for (const entry of entries) {
    const fayl = entry.entryName.split('/').pop();
    const nom = fayl
      .replace(/\.[^.]+$/, '')
      .replace(/_+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!nom) {
      otkazildi += 1;
      continue;
    }
    const kalit = `${slug}|${nom.toLowerCase()}`;
    if (mavjud.has(kalit)) {
      otkazildi += 1;
      continue;
    }
    const ext = (fayl.match(/\.([^.]+)$/)?.[1] || 'jpg').toLowerCase().replace('jpeg', 'jpg');
    const saqlanadigan = `z-${Date.now()}-${crypto.randomBytes(3).toString('hex')}.${ext}`;
    fs.writeFileSync(path.join(UPLOAD_DIR, saqlanadigan), entry.getData());
    qoshildi.push(
      createProduct({ nom, kategoriya: slug, narx: 0, rasm: `/api/uploads/${saqlanadigan}` }),
    );
    mavjud.add(kalit);
  }

  return res.json({ qoshildi: qoshildi.length, otkazildi, mahsulotlar: qoshildi });
});

/* ------------------------- begushiy qator (admin) ------------------------ */

app.get('/api/admin/marquee', (_req, res) => {
  res.json(getDb().settings.marquee || { faol: true, items: [] });
});

/** Narx kiritilgan bo'lsa mahsulotning o'zi ham yangilanadi — buyurtma summasi bir xil bo'lsin. */
function marqueeNarx(productId, body) {
  if (body.narx === undefined && body.eski_narx === undefined) return;
  const patch = {};
  if (body.narx !== undefined) patch.narx = body.narx;
  if (body.eski_narx !== undefined) patch.eski_narx = body.eski_narx;
  updateProduct(productId, patch);
}

app.post('/api/admin/marquee', (req, res) => {
  const db = getDb();
  const body = req.body || {};
  const matn = String(body.matn ?? '').trim();
  // Mahsulot tanlanmasa — qatorga oddiy matn (ticker yozuvi) qo'shiladi.
  if (!body.product_id && matn) {
    const marquee = db.settings.marquee;
    const item = {
      id: db.nextMarquee || marquee.items.length + 1,
      matn,
      tartib: Number(body.tartib) || marquee.items.length + 1,
      faol: body.faol !== false,
    };
    db.nextMarquee = item.id + 1;
    marquee.items.push(item);
    save();
    return res.status(201).json(item);
  }
  const product = getProduct(body.product_id);
  if (!product) return res.status(400).json({ xato: 'Mahsulot tanlanmadi' });
  marqueeNarx(product.id, body);
  const yangi = getProduct(product.id);
  const narx = Number(body.narx) || Number(yangi.narx);
  const eski = Number(body.eski_narx) || Number(yangi.eski_narx) || narx;
  const chegirma =
    Number(body.chegirma) || Math.max(0, Math.round((1 - narx / (eski || narx)) * 100));
  const marquee = db.settings.marquee;
  const item = {
    id: db.nextMarquee || marquee.items.length + 1,
    product_id: yangi.id,
    chegirma,
    eski_narx: eski,
    narx,
    tartib: Number(body.tartib) || marquee.items.length + 1,
    faol: body.faol !== false,
  };
  db.nextMarquee = item.id + 1;
  marquee.items.push(item);
  save();
  return res.status(201).json(item);
});

app.patch('/api/admin/marquee/:id', (req, res) => {
  const body = req.body || {};
  const marquee = getDb().settings.marquee;
  const item = marquee.items.find((i) => String(i.id) === String(req.params.id));
  if (!item) return res.status(404).json({ xato: 'Qator mahsuloti topilmadi' });
  if (body.product_id !== undefined && getProduct(body.product_id)) {
    item.product_id = getProduct(body.product_id).id;
    delete item.matn;
  }
  if (body.matn !== undefined) {
    item.matn = String(body.matn).trim();
    // Mahsulot tanlanmasa, qator yozuvga aylanadi.
    if (item.matn && body.product_id === undefined) delete item.product_id;
  }
  marqueeNarx(item.product_id, body);
  if (body.chegirma !== undefined) item.chegirma = Number(body.chegirma) || 0;
  if (body.eski_narx !== undefined) item.eski_narx = Number(body.eski_narx) || item.eski_narx;
  if (body.narx !== undefined) item.narx = Number(body.narx) || item.narx;
  if (body.tartib !== undefined) item.tartib = Number(body.tartib) || item.tartib;
  if (body.faol !== undefined) item.faol = body.faol === true;
  save();
  return res.json(item);
});

app.delete('/api/admin/marquee/:id', (req, res) => {
  const marquee = getDb().settings.marquee;
  const oldin = marquee.items.length;
  marquee.items = marquee.items.filter((i) => String(i.id) !== String(req.params.id));
  if (marquee.items.length === oldin) return res.status(404).json({ xato: 'Topilmadi' });
  save();
  return res.json({ ok: true });
});

app.patch('/api/admin/settings', (req, res) => {
  const db = getDb();
  const body = req.body || {};
  if (body.banner) db.settings.banner = { ...db.settings.banner, ...body.banner };
  if (body.marquee && body.marquee.faol !== undefined) {
    db.settings.marquee.faol = Boolean(body.marquee.faol);
  }
  if (body.category_images) {
    for (const [slug, rasm] of Object.entries(body.category_images)) {
      if (CATEGORY_SLUGS.includes(slug)) db.settings.category_images[slug] = String(rasm || '');
    }
  }
  if (body.telegram) {
    const t = { ...(db.settings.telegram || {}) };
    if (body.telegram.token) t.token = String(body.telegram.token).trim();
    if (body.telegram.chatId !== undefined) t.chatId = String(body.telegram.chatId).trim();
    if (body.telegram.username !== undefined) {
      t.username = String(body.telegram.username).trim().replace(/^@/, '');
    }
    t.enabled = Boolean(t.token && t.chatId);
    db.settings.telegram = t;
  }
  if (body.dokon_nomi !== undefined) {
    db.settings.dokon_nomi = String(body.dokon_nomi || '').trim() || 'TEZ BOZOR';
  }
  if (body.telefon !== undefined) {
    db.settings.telefon = String(body.telefon || '').replace(/[^\d+]/g, '');
  }
  if (body.whatsapp !== undefined) db.settings.whatsapp = String(body.whatsapp || '').trim();
  if (body.yetkazish_narxi !== undefined) {
    db.settings.yetkazish_narxi = Math.max(0, Number(body.yetkazish_narxi) || 0);
  }
  save();
  res.json({ ok: true });
});

app.get('/api/admin/settings', (_req, res) => {
  const s = getDb().settings;
  res.json({
    banner: s.banner,
    dokon_nomi: s.dokon_nomi || 'TEZ BOZOR',
    telefon: s.telefon || '',
    marquee: s.marquee || { faol: true, items: [] },
    category_images: s.category_images || {},
    whatsapp: s.whatsapp || '',
    yetkazish_narxi: s.yetkazish_narxi || 0,
    telegram: {
      enabled: Boolean(telegramConfig().token),
      chatId: s.telegram?.chatId || ADMIN_CHAT_ID,
      username: s.telegram?.username || '',
      token: '',
      token_belirlangan: Boolean(s.telegram?.token || process.env.TELEGRAM_BOT_TOKEN),
    },
  });
});

/** Bot webhook manzili shu ilovaning o'z URL iga o'rnatiladi. */
function publicBaseUrl(req) {
  const aniq = String(process.env.PUBLIC_URL || '').trim().replace(/\/+$/, '');
  if (aniq) return aniq;
  const suffix = String(process.env.BASE44_PUBLIC_HOST_SUFFIX || '').trim();
  if (suffix) return `https://3000-${suffix}`;
  // Admin panel brauzerdan chaqiradi — o'sha sahifaning manzili eng ishonchli.
  const origin = String(req.headers.origin || '').trim().replace(/\/+$/, '');
  if (/^https?:\/\//.test(origin)) return origin;
  try {
    const referer = new URL(String(req.headers.referer || ''));
    if (referer.origin) return referer.origin;
  } catch {
    // referer yo'q — pastdagi host tekshiruvi ishlatiladi
  }
  const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https')
    .split(',')[0]
    .trim();
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '')
    .split(',')[0]
    .trim();
  return `${proto}://${host}`;
}

app.get('/api/admin/telegram-webhook-ornat', async (req, res) => {
  const { token } = telegramConfig();
  const url = `${publicBaseUrl(req)}/api/telegram/webhook`;
  if (!token) {
    return res.status(400).json({ ok: false, url, xato: 'Telegram bot tokeni topilmadi' });
  }
  try {
    const javob = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, allowed_updates: ['message'] }),
    });
    const data = await javob.json().catch(() => ({}));
    if (!javob.ok || data.ok === false) {
      return res
        .status(400)
        .json({ ok: false, url, xato: data.description || 'Webhook o‘rnatilmadi' });
    }
    console.log(`[telegram] webhook o‘rnatildi: ${url}`);
    return res.json({ ok: true, url });
  } catch (error) {
    return res.status(400).json({ ok: false, url, xato: error.message });
  }
});

app.post('/api/admin/telegram-test', async (_req, res) => {
  const { chatId, token } = telegramConfig();
  if (!token || !chatId) {
    return res.status(400).json({ xato: 'Telegram token va chat ID kiriting' });
  }
  const ok = await sendTelegram(chatId, 'TEZ BOZOR: test xabar ✅');
  if (!ok) return res.status(400).json({ xato: 'Telegram xabar yuborilmadi' });
  return res.json({ ok: true });
});

app.post('/api/admin/upload', (req, res) => {
  const dataUrl = String(req.body?.dataUrl ?? '');
  const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/);
  if (!match) return res.status(400).json({ xato: 'Faqat rasm yuklash mumkin' });
  const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
  const name = `p-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
  fs.writeFileSync(path.join(UPLOAD_DIR, name), Buffer.from(match[2], 'base64'));
  return res.json({ rasm: `/api/uploads/${name}` });
});

app.use('/api/uploads', express.static(UPLOAD_DIR, { maxAge: '7d' }));

app.use((error, _req, res, _next) => {
  res.status(500).json({ xato: `Baza yuklanmadi: ${error.message}` });
});

app.use((_req, res) => res.status(404).json({ xato: 'Topilmadi' }));

app.listen(PORT, '0.0.0.0', () => {
  console.log(`TEZ BOZOR API ${PORT}-portda ishga tushdi`);
});
