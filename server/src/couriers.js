import { getDb, save } from './store.js';

export function listCouriers() {
  return getDb().settings.couriers || [];
}

export function getCourier(id) {
  return listCouriers().find((c) => String(c.id) === String(id)) || null;
}

export function createCourier(input) {
  const db = getDb();
  const ism = String(input.ism ?? '').trim();
  const telefon = String(input.telefon ?? '').replace(/[^\d+]/g, '');
  if (!ism) throw new Error('Kuryer ismini kiriting');
  if (telefon.replace(/\D/g, '').length < 9) throw new Error('Kuryer telefonini kiriting');
  const courier = {
    id: db.nextCourier || 1,
    ism,
    telefon,
    faol: input.faol !== false,
    created_at: new Date().toISOString(),
  };
  db.nextCourier = courier.id + 1;
  db.settings.couriers.push(courier);
  save();
  return courier;
}

export function updateCourier(id, patch) {
  const courier = getCourier(id);
  if (!courier) return null;
  if (patch.ism !== undefined && String(patch.ism).trim()) courier.ism = String(patch.ism).trim();
  if (patch.telefon !== undefined) {
    const telefon = String(patch.telefon).replace(/[^\d+]/g, '');
    if (telefon.replace(/\D/g, '').length >= 9) courier.telefon = telefon;
  }
  if (patch.faol !== undefined) courier.faol = patch.faol === true;
  save();
  return courier;
}

export function deleteCourier(id) {
  const db = getDb();
  const oldin = db.settings.couriers.length;
  db.settings.couriers = db.settings.couriers.filter((c) => String(c.id) !== String(id));
  if (db.settings.couriers.length === oldin) return false;
  // Kuryer o'chirilsa, unga biriktirilgan buyurtmalar bo'shatiladi.
  for (const order of db.orders) {
    if (String(order.kuryer_id) === String(id)) {
      order.kuryer_id = null;
      order.kuryer_ism = '';
      order.kuryer_telefon = '';
    }
  }
  save();
  return true;
}
