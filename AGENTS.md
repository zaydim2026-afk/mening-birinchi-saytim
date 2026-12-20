# TEZ BOZOR

O'zbekcha supermarket / tez yetkazib berish ilovasi. Variant B: bitta do'kon, solishtirishsiz.

- **Shior:** 30 daqiqada eshigingda
- **Ranglar:** oq `#FFFFFF`, yashil `#0AAD0A`, chegirma sariq `#FF9500`, matn `#1A1A1A`

## Tuzilma

```
server/                 Express API + JSON baza (/data/db.json)
  src/index.js          HTTP yo'llari, admin auth, Telegram xabarnoma
  src/products.js       mahsulotlar (id, nom, rasm, narx, eski_narx, kategoriya, bor_yoqligi)
  src/orders.js         buyurtmalar va kunlik hisobot
  src/store.js          JSON fayl saqlash + birinchi seed
  src/data/seed-products.js   102 ta mahsulot (rasm fayl nomidan olingan)
web/                    React + Vite mijoz ilovasi va admin panel
  public/products/      ZIP dan kesib olingan 3D mahsulot rasmlari (WebP, shaffof fon)
```

## Ishga tushirish (sandbox)

```bash
docker compose -f docker-compose.base44.yml up -d --build
```

- Mijoz ilovasi: host 3000-port (`web` servisi, Vite dev server)
- API: faqat ichki tarmoqda `http://api:4000` (Vite `/api` proxy orqali)
- Ma'lumotlar: `tezbozor_data` nomli volume, `/data/db.json`

## Admin panel

`/admin` — pastki menyudagi yumaloq NOK ADMIN ikonkasi (profil yonida, tagida ADMIN yozuvi)
yoki manzil orqali ochiladi va parol so'raydi. Parol kodda saqlanmaydi: `server/src/admins.js`
parolni scrypt hash bilan tekshiradi, sessiya tokeni `X-Admin-Token` sarlavhasida yuboriladi
(sessionStorage). Birinchi ishga tushirishda asosiy admin `1234` paroli bilan yaratiladi
(bazada faqat hash) — Sozlamalar > "Parolni o'zgartirish" dan almashtiriladi.

Admin panelda 12 ta bo'lim tepadan pastga ustun ro'yxat bo'lib turadi: Mahsulotlar, Buyurtmalar,
Sklad, To'lov kartalari, Kuryerlar, Yetkazib berish, Banner / Reklama, Chegirma qatori,
Kunlik hisobot, Sozlamalar, Otzivlar, Adminlar.

Adminlar bo'limida asosiy admin yangi admin qo'shadi (ism, telefon, vaqtinchalik parol) va
12 bo'limning har biriga galichka bilan ruxsat beradi; ruxsat keyin ham almashtiriladi.
Galichka yo'q bo'lim yangi adminga ko'rinmaydi, server ham o'sha yo'llarga 403 qaytaradi
(`ADMIN_RUXSAT` jadvali `server/src/index.js` da). Admin qo'shish/o'chirish, ruxsat berish va
parol o'zgartirish faqat asosiy adminda. Yetkazib berish va Chegirma qatori bo'limlari umumiy
`/api/admin/settings` ni emas, o'z yo'llarini (`/api/admin/yetkazish`, `/api/admin/marquee-faol`)
ishlatadi — ruxsatlar aralashmasin.

Otzivlar: mijoz Profil sahifasida ism, telefon, 1-5 yulduz va yozuv qoldiradi
(`POST /api/reviews`). Admin panelda otziv kim yozgani bilan ko'rinadi, yangisida "Yangi"
yorlig'i turadi.

## Muhim qoidalar

- Mahsulot **nomi va grami faqat rasm fayl nomidan** olinadi:
  `JACOBS_Monarch_95g.jpg` → `JACOBS Monarch 95g`. Seed faylini qo'lda o'zgartirmang.
- Choy-Kofe — 1-kategoriya, 102 ta mahsulot. Qolgan 7 kategoriya bo'sh: admin panel orqali
  to'ldiriladi (katalogda "hozircha mahsulot yo'q" holati ko'rsatiladi).
- Buyurtma summasi serverda qayta hisoblanadi (mijoz yuborgan narxga ishonilmaydi).
- Telegram bot: `@tezyetkaz_qoqon_bot`. Token Secrets dagi `TELEGRAM_BOT_TOKEN` dan (yoki
  admin > Sozlamalar dagi qiymatdan) olinadi, kodda ochiq yozilmaydi. Yangi buyurtma admin
  chat ID siga (`TELEGRAM_CHAT_ID`, standart `7265050173`), holat o'zgarishi mijozning chat
  ID siga yuboriladi; token yo'q bo'lsa hech narsa yuborilmaydi.

## Rasm tayyorlash

ZIP dagi 102 ta JPG oq fonda edi. Ular chetdan flood-fill bilan kesilib, shaffof WebP ga
aylantirildi (`web/public/products/*.webp`, jami ~7 MB) — shu sababli mahsulot kartadan
tashqariga chiqib turadi. Yangi rasm qo'shilsa, xuddi shu usulda kesish tavsiya etiladi.
