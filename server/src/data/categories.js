/**
 * TEZ BOZOR — 8 ta kategoriya. Tartib o'zgarmas: Choy-Kofe har doim birinchi.
 */
export const CATEGORIES = [
  { slug: 'choy-kofe', nom: 'Choy-Kofe', rasm: '/categories/choy-kofe.webp' },
  { slug: 'gozallik-gigiyena', nom: "Go'zallik va Gigiyena", rasm: '/categories/gozallik-gigiyena.webp' },
  { slug: 'bakaleya', nom: 'Bakaleya', rasm: '/categories/bakaleya.webp' },
  { slug: 'zakuski-sneki', nom: 'Zakuski va Sneki', rasm: '/categories/zakuski-sneki.webp' },
  { slug: 'gosht', nom: "Go'sht va Go'sht mahsulotlari", rasm: '/categories/gosht.webp' },
  { slug: 'suv-ichimliklar', nom: 'Suv va Ichimliklar', rasm: '/categories/suv-ichimliklar.webp' },
  { slug: 'souslar-ziravorlar', nom: 'Souslar va Ziravorlar', rasm: '/categories/souslar-ziravorlar.webp' },
  { slug: 'yarim-tayyor', nom: 'Yarim tayyor mahsulotlar', rasm: '/categories/yarim-tayyor.webp' },
];

export const CATEGORY_SLUGS = CATEGORIES.map((c) => c.slug);

export const ORDER_STATUSES = [
  { kalit: 'tolov_kutilmoqda', nom: 'To‘lov kutilmoqda / Chek kutilmoqda' },
  { kalit: 'qabul_qilindi', nom: 'Tasdiqlandi' },
  { kalit: 'tayyorlanmoqda', nom: 'Tayyorlanmoqda' },
  { kalit: 'yolda', nom: "Kuryer yo'lda" },
  { kalit: 'yetkazildi', nom: 'Yetkazildi' },
  { kalit: 'bekor_qilindi', nom: 'Rad etildi' },
];
