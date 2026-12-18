/**
 * TEZ BOZOR — kategoriyalar.
 * Birinchi 8 tasi 2D katalog uchun asosiy ro'yxat; qolganlari 3D do'kon uchun qo'shildi.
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
  { slug: 'sut-mahsulotlari', nom: 'Sut mahsulotlari', rasm: '/categories/sut-mahsulotlari.svg' },
  { slug: 'yormalar', nom: 'Yormalar', rasm: '/categories/yormalar.svg' },
  { slug: 'shirinliklar', nom: 'Shirinliklar', rasm: '/categories/shirinliklar.svg' },
  { slug: 'yongoq-quritilgan', nom: "Yong'oq va quritilgan mevalar", rasm: '/categories/yongoq-quritilgan.svg' },
  { slug: 'maishiy-kimyo', nom: 'Maishiy kimyo', rasm: '/categories/maishiy-kimyo.svg' },
  { slug: 'meva-sabzavot', nom: 'Mevalar-sabzavotlar', rasm: '/categories/meva-sabzavot.svg' },
];

export const CATEGORY_SLUGS = CATEGORIES.map((c) => c.slug);

/**
 * 3D do'kondagi javon qatorlari. `qator` — javonning tomoni (0..9):
 * har bir qatorda 2 ta tomon bor (chap/o'ng). `rang` — yorliq va 3D belgi rangi.
 */
export const STORE_CATEGORIES = [
  { slug: 'sut-mahsulotlari', nom: 'Sut mahsulotlari', qisqa: 'Sut', rang: '#2F80ED', qator: 0, tartib: 1, emoji: '🥛' },
  { slug: 'suv-ichimliklar', nom: 'Ichimliklar', qisqa: 'Ichimliklar', rang: '#00A3A3', qator: 1, tartib: 2, emoji: '🥤' },
  { slug: 'yormalar', nom: 'Yormalar', qisqa: 'Yormalar', rang: '#C99A2E', qator: 2, tartib: 3, emoji: '🌾' },
  { slug: 'shirinliklar', nom: 'Shirinliklar', qisqa: 'Shirinliklar', rang: '#D6457C', qator: 3, tartib: 4, emoji: '🍫' },
  { slug: 'yongoq-quritilgan', nom: "Yong'oq va quritilgan mevalar", qisqa: "Yong'oqlar", rang: '#8A5A2B', qator: 4, tartib: 5, emoji: '🥜' },
  { slug: 'zakuski-sneki', nom: 'Zakuski va Sneki', qisqa: 'Sneklar', rang: '#E07A1F', qator: 5, tartib: 6, emoji: '🍿' },
  { slug: 'maishiy-kimyo', nom: 'Maishiy kimyo', qisqa: 'Kimyo', rang: '#4B6CB7', qator: 6, tartib: 7, emoji: '🧴' },
  { slug: 'gozallik-gigiyena', nom: "Go'zallik va Gigiyena", qisqa: 'Gigiyena', rang: '#9B51E0', qator: 7, tartib: 8, emoji: '🧼' },
  { slug: 'choy-kofe', nom: 'Choy va qahva', qisqa: 'Choy-Kofe', rang: '#6B8E23', qator: 8, tartib: 9, emoji: '🍵' },
  { slug: 'meva-sabzavot', nom: 'Mevalar-sabzavotlar', qisqa: 'Mevalar', rang: '#27AE60', qator: 9, tartib: 10, emoji: '🍎', zona: 'produce' },
];

export const ORDER_STATUSES = [
  { kalit: 'tolov_kutilmoqda', nom: 'To‘lov kutilmoqda / Chek kutilmoqda' },
  { kalit: 'qabul_qilindi', nom: 'Yangi' },
  { kalit: 'tayyorlanmoqda', nom: 'Tayyorlanmoqda' },
  { kalit: 'yolda', nom: "Yo'lda" },
  { kalit: 'yetkazildi', nom: 'Yetkazildi' },
  { kalit: 'bekor_qilindi', nom: 'Bekor qilindi' },
];
