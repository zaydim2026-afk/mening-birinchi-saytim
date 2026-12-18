# TEZ BOZOR

O'zbekcha supermarket va tez yetkazib berish ilovasi — **30 daqiqada eshigingda**.

Bitta do'kon uchun (Variant B): narx solishtirish yo'q, faqat o'z narximiz.

## Nimalar bor

- **Bosh sahifa** — "Chegirma 30% gacha" banneri, qidiruv, 8 ta kategoriya (Choy-Kofe birinchi), mashhur mahsulotlar
- **Katalog** — kategoriya bo'yicha filtrlash, qidiruv, 3D mahsulot kartalari
- **Mahsulot sahifasi** — katta 3D rasm, tavsif, miqdor +/-, "Savatga qo'shish"
- **Savat va buyurtma** — miqdorni o'zgartirish, o'chirish, yetkazish 0 so'm, Naqd/Karta formasi
- **Buyurtmalarim** — Tasdiqlandi → Tayyorlanmoqda → Kuryer yo'lda → Yetkazildi (yoki Rad etildi)
- **Chegirmalar, Sevimlilar, Profil** — eski narx chizilgan kartalar, yurak bosilganlar, telefon va manzillar
- **Admin panel** (`/admin`) — mahsulot qo'shish/o'chirish, narx va chegirma, kategoriya, "Tugadi", buyurtma holati, kunlik hisobot, banner, Telegram/WhatsApp xabarnoma

## Ishga tushirish

```bash
docker compose -f docker-compose.base44.yml up -d
```

- Ilova: http://localhost:3000
- API: `server/` (Express, `/data/db.json`)
- Admin paroli: `.env.base44-defaults` → `ADMIN_PASSWORD` (dev: `tezbozor`)

Batafsil: [AGENTS.md](./AGENTS.md)

## Mahsulotlar

Choy-Kofe kategoriyasida **102 ta mahsulot**. Nom va gram faqat rasm fayl nomidan olinadi
(`JACOBS_Monarch_95g.jpg` → `JACOBS Monarch 95g`). Rasmlar ZIP dan shaffof WebP qilib
kesilgan (`web/public/products/`), shuning uchun mahsulot kartadan tashqariga chiqib turadi.
