/** Admin panelning 12 ta bo'limi — serverdagi BOLIMLAR bilan bir xil tartibda. */
export const ADMIN_BOLIMLAR = [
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

/** Asosiy admin hammaning ruxsatini ko'radi; yangi admin faqat o'z galichkalarini. */
export function bolimKorinadi(admin, kalit) {
  if (!admin) return false;
  if (kalit === 'adminlar') return Boolean(admin.asosiy);
  return admin.asosiy ? true : admin.ruxsatlar?.[kalit] === true;
}
