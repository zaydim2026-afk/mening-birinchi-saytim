/**
 * Kategoriyalar — serverdagi tartib bilan bir xil. Choy-Kofe har doim birinchi.
 * Ikonkalar Icons.jsx dagi komponentlarga bog'lanadi.
 */
export const CATEGORIES = [
  { slug: 'choy-kofe', nom: 'Choy-Kofe', icon: 'cup', rasm: '/categories/choy-kofe.webp' },
  {
    slug: 'gozallik-gigiyena',
    nom: "Go'zallik va Gigiyena",
    icon: 'beauty',
    rasm: '/categories/gozallik-gigiyena.webp',
  },
  { slug: 'bakaleya', nom: 'Bakaleya', icon: 'jar', rasm: '/categories/bakaleya.webp' },
  {
    slug: 'zakuski-sneki',
    nom: 'Zakuski va Sneki',
    icon: 'chips',
    rasm: '/categories/zakuski-sneki.webp',
  },
  {
    slug: 'gosht',
    nom: "Go'sht va Go'sht mahsulotlari",
    icon: 'meat',
    rasm: '/categories/gosht.webp',
  },
  {
    slug: 'suv-ichimliklar',
    nom: 'Suv va Ichimliklar',
    icon: 'water',
    rasm: '/categories/suv-ichimliklar.webp',
  },
  {
    slug: 'souslar-ziravorlar',
    nom: 'Souslar va Ziravorlar',
    icon: 'sauce',
    rasm: '/categories/souslar-ziravorlar.webp',
  },
  {
    slug: 'yarim-tayyor',
    nom: 'Yarim tayyor mahsulotlar',
    icon: 'dumpling',
    rasm: '/categories/yarim-tayyor.webp',
  },
];

export const ORDER_STATUSES = [
  { kalit: 'tolov_kutilmoqda', nom: 'To‘lov kutilmoqda / Chek kutilmoqda' },
  { kalit: 'qabul_qilindi', nom: 'Tasdiqlandi' },
  { kalit: 'tayyorlanmoqda', nom: 'Tayyorlanmoqda' },
  { kalit: 'yolda', nom: "Kuryer yo'lda" },
  { kalit: 'yetkazildi', nom: 'Yetkazildi' },
  { kalit: 'bekor_qilindi', nom: 'Rad etildi' },
];

export function kategoriyaNom(slug) {
  return CATEGORIES.find((c) => c.slug === slug)?.nom || slug;
}
