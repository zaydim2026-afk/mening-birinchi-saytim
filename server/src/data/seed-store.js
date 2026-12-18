/**
 * TEZ BOZOR — 3D do'kon uchun demo katalog (104 mahsulot, 8 bo'lim + meva-sabzavot).
 * Narxlar O'zbekiston bozoridagi real narxlarga yaqin: 5 000 — 80 000 so'm.
 * `polka` — javondagi joy: qator (javon tomoni), javon (qavat 0..4), joy (slot 0..23).
 */
import { STORE_CATEGORIES } from './categories.js';

let seq = 0;
/** p(nom, kategoriya, narx, birlik, turi, rang, eski_narx, mashhur) */
const p = (nom, kategoriya, narx, birlik, turi, rang, eski = null, mashhur = false) => ({
  id: 1001 + seq++,
  nom,
  kategoriya,
  narx,
  birlik,
  turi,
  rang,
  eski_narx: eski && eski > narx ? eski : null,
  rasm: '',
  sklad: 24,
  bor_yoqligi: true,
  mashhur,
  tavsif: 'Original qadoq. 30 daqiqada eshigingizda.',
});

const RAW = [
  /* ------------------------------ sut mahsulotlari ----------------------------- */
  p('Sut 1.5% 1 l', 'sut-mahsulotlari', 11990, '1 l', 'bottle', '#3B82F6', 14990, true),
  p('Sut 3.2% 1 l', 'sut-mahsulotlari', 13490, '1 l', 'bottle', '#2563EB', null, true),
  p('Qatiq 0.5 l', 'sut-mahsulotlari', 8990, '500 ml', 'bottle', '#60A5FA'),
  p('Tvorog 200 g', 'sut-mahsulotlari', 14990, '200 g', 'box', '#93C5FD'),
  p('Smetana 15% 400 g', 'sut-mahsulotlari', 19990, '400 g', 'box', '#DBEAFE', 23990),
  p('Kefir 0.9 l', 'sut-mahsulotlari', 12990, '900 ml', 'bottle', '#1D4ED8'),
  p('Ayran 0.5 l', 'sut-mahsulotlari', 7490, '500 ml', 'bottle', '#38BDF8'),
  p('Pishloq Rossiyskiy 200 g', 'sut-mahsulotlari', 32990, '200 g', 'box', '#FBBF24', 39990),
  p('Tvorogli sir 250 g', 'sut-mahsulotlari', 24990, '250 g', 'box', '#FDE68A'),
  p('Yogurt mevali 130 g', 'sut-mahsulotlari', 6990, '130 g', 'can', '#F472B6'),
  p("Sariyog' 200 g", 'sut-mahsulotlari', 29990, '200 g', 'box', '#FCD34D', 34990),
  p('Suzma 300 g', 'sut-mahsulotlari', 16990, '300 g', 'box', '#E0F2FE'),

  /* -------------------------------- ichimliklar -------------------------------- */
  p('Pepsi 1.5 l', 'suv-ichimliklar', 14990, '1.5 l', 'bottle', '#1E3A8A', 17990, true),
  p('Coca-Cola 1.5 l', 'suv-ichimliklar', 15990, '1.5 l', 'bottle', '#DC2626', null, true),
  p('Fanta 1 l', 'suv-ichimliklar', 11990, '1 l', 'bottle', '#F97316'),
  p('Aqua 1.5 l', 'suv-ichimliklar', 6990, '1.5 l', 'bottle', '#38BDF8'),
  p('Hydrolife 1.5 l', 'suv-ichimliklar', 7490, '1.5 l', 'bottle', '#0EA5E9'),
  p('Lipton Ice Tea 0.5 l', 'suv-ichimliklar', 8990, '500 ml', 'bottle', '#F59E0B'),
  p('Nescafe Gold 95 g', 'suv-ichimliklar', 49990, '95 g', 'box', '#78350F', 57990),
  p('Coca-Cola 0.5 l', 'suv-ichimliklar', 7990, '500 ml', 'bottle', '#B91C1C'),
  p('Sprite 1 l', 'suv-ichimliklar', 11990, '1 l', 'bottle', '#16A34A'),
  p('Energetik Flash 0.45 l', 'suv-ichimliklar', 12990, '450 ml', 'can', '#111827'),
  p('Sharbat Sok 1 l', 'suv-ichimliklar', 18990, '1 l', 'box', '#F97316', 22990),
  p('Mineral suv 0.5 l', 'suv-ichimliklar', 5490, '500 ml', 'bottle', '#7DD3FC'),

  /* --------------------------------- yormalar ---------------------------------- */
  p('Guruch Lazer 1 kg', 'yormalar', 18990, '1 kg', 'bag', '#FDE68A', 22990, true),
  p('Guruch Devzira 1 kg', 'yormalar', 32990, '1 kg', 'bag', '#FCD34D'),
  p('Makaron 400 g', 'yormalar', 7990, '400 g', 'bag', '#FBBF24'),
  p('Un Oliy 2 kg', 'yormalar', 15990, '2 kg', 'bag', '#FEF3C7'),
  p('Grechka 800 g', 'yormalar', 16990, '800 g', 'bag', '#A16207'),
  p("No'xat 1 kg", 'yormalar', 14990, '1 kg', 'bag', '#CA8A04'),
  p('Loviya 500 g', 'yormalar', 12990, '500 g', 'bag', '#B45309'),
  p('Suli yormasi 400 g', 'yormalar', 9990, '400 g', 'bag', '#D97706'),
  p('Manna yormasi 500 g', 'yormalar', 7490, '500 g', 'bag', '#FDE047'),
  p('Perlovka 800 g', 'yormalar', 10990, '800 g', 'bag', '#EAB308'),
  p('Tuz 1 kg', 'yormalar', 5000, '1 kg', 'bag', '#E5E7EB'),
  p('Shakar 1 kg', 'yormalar', 12490, '1 kg', 'bag', '#F8FAFC', 13990),

  /* ------------------------------- shirinliklar -------------------------------- */
  p('Snickers 50 g', 'shirinliklar', 7990, '50 g', 'box', '#78350F', null, true),
  p('Twix 55 g', 'shirinliklar', 8490, '55 g', 'box', '#A16207'),
  p('Milka 90 g', 'shirinliklar', 18990, '90 g', 'box', '#7C3AED', 22990),
  p('Alpen Gold 80 g', 'shirinliklar', 16990, '80 g', 'box', '#1E40AF'),
  p('Raffaello 150 g', 'shirinliklar', 39990, '150 g', 'box', '#FEF3C7', 46990, true),
  p('Kinder Surprise 20 g', 'shirinliklar', 14990, '20 g', 'box', '#F59E0B'),
  p('Oreo 154 g', 'shirinliklar', 22990, '154 g', 'box', '#1F2937'),
  p('Choco Pie 168 g', 'shirinliklar', 19990, '168 g', 'box', '#7F1D1D'),
  p('Napoleon torti 300 g', 'shirinliklar', 27990, '300 g', 'box', '#FDE68A'),
  p('Pechenye 400 g', 'shirinliklar', 21990, '400 g', 'bag', '#D97706'),
  p('Vafel 200 g', 'shirinliklar', 9990, '200 g', 'bag', '#FBBF24'),
  p('Marmelad 250 g', 'shirinliklar', 13990, '250 g', 'bag', '#F472B6'),

  /* ------------------------ yong'oq va quritilgan mevalar ---------------------- */
  p("Yong'oq 500 g", 'yongoq-quritilgan', 44990, '500 g', 'bag', '#92400E', 52990, true),
  p('Bodom 500 g', 'yongoq-quritilgan', 52990, '500 g', 'bag', '#B45309'),
  p('Pistashka 250 g', 'yongoq-quritilgan', 48990, '250 g', 'bag', '#65A30D'),
  p('Kaju 250 g', 'yongoq-quritilgan', 42990, '250 g', 'bag', '#D97706', 49990),
  p('Mayiz 500 g', 'yongoq-quritilgan', 24990, '500 g', 'bag', '#A16207'),
  p("O'rik quritilgan 500 g", 'yongoq-quritilgan', 29990, '500 g', 'bag', '#EA580C'),
  p('Xurmo 500 g', 'yongoq-quritilgan', 26990, '500 g', 'bag', '#B45309'),
  p("O'rik danagi 250 g", 'yongoq-quritilgan', 18990, '250 g', 'bag', '#C2410C'),
  p("Kungaboqar urug'i 300 g", 'yongoq-quritilgan', 12990, '300 g', 'bag', '#57534E'),
  p('Funduk 250 g', 'yongoq-quritilgan', 38990, '250 g', 'bag', '#7C2D12'),
  p("Qovoq urug'i 300 g", 'yongoq-quritilgan', 16990, '300 g', 'bag', '#365314'),
  p("Sultan urug'i 300 g", 'yongoq-quritilgan', 15990, '300 g', 'bag', '#A3A3A3'),

  /* ---------------------------------- sneklar ---------------------------------- */
  p("Lay's 80 g", 'zakuski-sneki', 12990, '80 g', 'bag', '#FACC15', null, true),
  p('Pringles 165 g', 'zakuski-sneki', 34990, '165 g', 'can', '#DC2626', 39990),
  p('Cheetos 80 g', 'zakuski-sneki', 11990, '80 g', 'bag', '#F97316'),
  p('Chitos 80 g', 'zakuski-sneki', 10990, '80 g', 'bag', '#EF4444'),
  p('Krabs 80 g', 'zakuski-sneki', 10990, '80 g', 'bag', '#F59E0B'),
  p('Popkorn 70 g', 'zakuski-sneki', 8990, '70 g', 'bag', '#FEF3C7'),
  p('Suxari 100 g', 'zakuski-sneki', 7490, '100 g', 'bag', '#D97706'),
  p('Perepelka 100 g', 'zakuski-sneki', 6990, '100 g', 'bag', '#B45309'),
  p('Nuts mix 150 g', 'zakuski-sneki', 22990, '150 g', 'bag', '#92400E', 26990),
  p('Batonchik 40 g', 'zakuski-sneki', 5990, '40 g', 'box', '#7C3AED'),
  p('Kraker 200 g', 'zakuski-sneki', 9990, '200 g', 'bag', '#F59E0B'),
  p('Pishloqli sharchalar 90 g', 'zakuski-sneki', 13990, '90 g', 'bag', '#FDE047'),

  /* ------------------------------ maishiy kimyo -------------------------------- */
  p('Ariel 3 kg', 'maishiy-kimyo', 62990, '3 kg', 'box', '#16A34A', 74990, true),
  p('Tide 1.5 kg', 'maishiy-kimyo', 34990, '1.5 kg', 'box', '#F97316'),
  p('Fairy 500 ml', 'maishiy-kimyo', 19990, '500 ml', 'bottle', '#22C55E', 23990),
  p('Sif 1 l', 'maishiy-kimyo', 14990, '1 l', 'bottle', '#0EA5E9'),
  p('Domestos 750 ml', 'maishiy-kimyo', 21990, '750 ml', 'bottle', '#1D4ED8'),
  p('Pemolux 400 g', 'maishiy-kimyo', 12990, '400 g', 'can', '#FACC15'),
  p('Gubka 3 dona', 'maishiy-kimyo', 6990, '3 dona', 'box', '#FDE047'),
  p('Salfetka 100 dona', 'maishiy-kimyo', 7490, '100 dona', 'box', '#E5E7EB'),
  p('Paket 30 dona', 'maishiy-kimyo', 5490, '30 dona', 'box', '#94A3B8'),
  p('Folga 10 m', 'maishiy-kimyo', 9990, '10 m', 'box', '#CBD5E1'),
  p("Qo'lqop 100 dona", 'maishiy-kimyo', 13990, '100 dona', 'box', '#60A5FA'),
  p('Tozalash vositasi 500 ml', 'maishiy-kimyo', 17990, '500 ml', 'bottle', '#8B5CF6'),

  /* --------------------------------- gigiyena ---------------------------------- */
  p('Colgate 100 ml', 'gozallik-gigiyena', 18990, '100 ml', 'box', '#DC2626', 22990, true),
  p('Blend-a-med 100 ml', 'gozallik-gigiyena', 21990, '100 ml', 'box', '#1E40AF'),
  p('Safeguard sovun 90 g', 'gozallik-gigiyena', 6990, '90 g', 'box', '#0EA5E9'),
  p('Head & Shoulders 400 ml', 'gozallik-gigiyena', 42990, '400 ml', 'bottle', '#1D4ED8', 49990),
  p('Gillette 2 dona', 'gozallik-gigiyena', 24990, '2 dona', 'box', '#334155'),
  p('Rexona dezodorant', 'gozallik-gigiyena', 27990, '150 ml', 'can', '#0F766E'),
  p("Tualet qog'ozi 8 dona", 'gozallik-gigiyena', 22990, '8 dona', 'box', '#F1F5F9'),
  p("Hojatxona sovuni 300 ml", 'gozallik-gigiyena', 14990, '300 ml', 'bottle', '#7C3AED'),
  p('Tish cho‘tkasi', 'gozallik-gigiyena', 9990, '1 dona', 'box', '#22D3EE'),
  p('Yuz kremi 50 ml', 'gozallik-gigiyena', 31990, '50 ml', 'can', '#F9A8D4'),
  p('Bolalar tagligi 30 dona', 'gozallik-gigiyena', 39990, '30 dona', 'box', '#A7F3D0'),
  p('Sochiq 1 dona', 'gozallik-gigiyena', 19990, '1 dona', 'box', '#FBCFE8'),

  /* ------------------------------ meva-sabzavot -------------------------------- */
  p('Olma 1 kg', 'meva-sabzavot', 14990, '1 kg', 'box', '#DC2626', null, true),
  p('Banan 1 kg', 'meva-sabzavot', 17990, '1 kg', 'box', '#FACC15'),
  p('Pomidor 1 kg', 'meva-sabzavot', 12990, '1 kg', 'box', '#EF4444'),
  p('Bodring 1 kg', 'meva-sabzavot', 9990, '1 kg', 'box', '#22C55E'),
  p('Kartoshka 1 kg', 'meva-sabzavot', 6490, '1 kg', 'bag', '#CA8A04'),
  p('Piyoz 1 kg', 'meva-sabzavot', 5490, '1 kg', 'bag', '#D97706'),
  p('Limon 500 g', 'meva-sabzavot', 11990, '500 g', 'box', '#FDE047'),
  p('Uzum 1 kg', 'meva-sabzavot', 19990, '1 kg', 'box', '#7C3AED'),
];

const FACE = Object.fromEntries(STORE_CATEGORIES.map((c) => [c.slug, c.qator]));
const counters = {};
export const SEED_STORE_PRODUCTS = RAW.map((product) => {
  const index = (counters[product.kategoriya] = (counters[product.kategoriya] ?? -1) + 1);
  return {
    ...product,
    polka: {
      qator: FACE[product.kategoriya] ?? 0,
      javon: Math.floor(index / 24) % 5,
      joy: index % 24,
    },
  };
});

export const PROMO_SIGNS = [
  { id: 1, matn: 'Har kuni ochiqmiz', rang: 'red', tartib: 1 },
  { id: 2, matn: 'Super narxlar', rang: 'yellow', tartib: 2 },
  { id: 3, matn: 'Chegirma', rang: 'red', tartib: 3 },
  { id: 4, matn: 'Yangi mahsulotlar', rang: 'yellow', tartib: 4 },
  { id: 5, matn: '30 daqiqada eshigingda', rang: 'red', tartib: 5 },
];

export const DEFAULT_CASHIER = {
  ism: 'Dilnoza Karimova',
  lavozim: 'Kassir',
  id: 'K-07',
};
