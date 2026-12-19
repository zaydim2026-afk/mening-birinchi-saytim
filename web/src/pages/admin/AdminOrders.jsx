import { useEffect, useMemo, useState } from 'react';
import { adminApi, api } from '../../lib/api.js';
import { ORDER_STATUSES } from '../../lib/categories.js';
import { faqatRaqam, sanaVaqt, telefonKorinish } from '../../lib/format.js';
import { CheckIcon, TelegramIcon, WhatsAppIcon } from '../../components/Icons.jsx';

function xabarMatni(order) {
  return [
    `TEZ BOZOR 24/7 — buyurtma № ${order.raqam}`,
    `Mijoz: ${order.ism}`,
    `Telefon: ${order.telefon}`,
    `Manzil: ${order.manzil}`,
    `To’lov: ${
      order.tolov === 'karta'
        ? `Karta (${order.tolov_karta?.bank || ''} ****${order.tolov_karta?.oxirgi4 || ''})`
        : 'Naqd'
    }`,
    ...order.items.map((i) => `• ${i.nom} × ${i.qty} = ${i.narx * i.qty} so’m`),
    `Yetkazish: ${faqatRaqam(order.yetkazish)} so’m`,
    `Jami: ${faqatRaqam(order.jami)} so’m`,
  ].join('\n');
}

function xaritaHavola(manzil) {
  return `https://yandex.com/maps/?text=${encodeURIComponent(manzil || '')}`;
}

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [couriers, setCouriers] = useState([]);
  const [filter, setFilter] = useState('hammasi');
  const [dokon, setDokon] = useState({ whatsapp: '', telegram_username: '' });
  const [xato, setXato] = useState('');

  const yukla = () => {
    adminApi
      .get('/api/admin/orders')
      .then((res) => {
        setOrders(res);
        setXato('');
      })
      .catch((err) => setXato(err.message));
  };

  useEffect(() => {
    yukla();
    api.get('/api/settings').then(setDokon).catch(() => {});
    adminApi.get('/api/admin/couriers').then(setCouriers).catch(() => {});
    const t = setInterval(yukla, 5000);
    return () => clearInterval(t);
  }, []);

  const setHolat = async (order, holat) => {
    if (order.holat === holat) return;
    try {
      const updated = await adminApi.patch(`/api/admin/orders/${order.id}`, { holat });
      setOrders((old) => old.map((o) => (o.id === updated.id ? updated : o)));
      setXato('');
    } catch (err) {
      setXato(err.message);
    }
  };

  const setKuryer = async (order, kuryerId) => {
    try {
      const updated = await adminApi.patch(`/api/admin/orders/${order.id}`, {
        kuryer_id: kuryerId ? Number(kuryerId) : null,
      });
      setOrders((old) => old.map((o) => (o.id === updated.id ? updated : o)));
      setXato('');
    } catch (err) {
      setXato(err.message);
    }
  };

  const filtered = useMemo(
    () => (filter === 'hammasi' ? orders : orders.filter((o) => o.holat === filter)),
    [orders, filter],
  );

  const dokonRaqam = String(dokon.whatsapp || '').replace(/\D/g, '');

  return (
    <div>
      <div className="chips" style={{ marginBottom: 12 }}>
        <button
          type="button"
          className={`chip ${filter === 'hammasi' ? 'on' : ''}`}
          onClick={() => setFilter('hammasi')}
        >
          Hammasi ({orders.length})
        </button>
        {ORDER_STATUSES.map((s) => (
          <button
            key={s.kalit}
            type="button"
            className={`chip ${filter === s.kalit ? 'on' : ''}`}
            onClick={() => setFilter(s.kalit)}
          >
            {s.nom} ({orders.filter((o) => o.holat === s.kalit).length})
          </button>
        ))}
      </div>

      {xato && <div className="notice" style={{ marginBottom: 12 }}>{xato}</div>}

      {filtered.length === 0 && (
        <div className="adm-card">
          <p className="hint">Bu bo’limda buyurtma yo’q.</p>
        </div>
      )}

      {filtered.map((order) => (
        <article className="adm-card" key={order.id}>
          <div className="between">
            <div>
              <b style={{ fontSize: 15 }}>№ {order.raqam}</b>
              <p className="hint">{sanaVaqt(order.created_at)}</p>
            </div>
            <span className={`status-pill ${order.holat}`}>
              {ORDER_STATUSES.find((s) => s.kalit === order.holat)?.nom}
            </span>
          </div>

          <div className="mt8" style={{ fontSize: 13.5, lineHeight: 1.6 }}>
            <b>{order.ism}</b> ·{' '}
            <a href={`tel:${order.telefon}`} style={{ color: 'var(--green-dark)' }}>
              {telefonKorinish(order.telefon)}
            </a>
            <br />
            <span className="muted">{order.manzil}</span>
            <br />
            <span className="muted">
              To’lov: {order.tolov === 'karta' ? 'Karta' : 'Naqd'} · Yetkazish:{' '}
              {faqatRaqam(order.yetkazish)} so’m
            </span>
          </div>

          <div className="row mt8" style={{ flexWrap: 'wrap' }}>
            {order.tolov === 'karta' && order.holat === 'tolov_kutilmoqda' && (
              <span className="tag orange">Karta - chek kutilmoqda</span>
            )}
            <a
              className="mini-btn"
              href={xaritaHavola(order.manzil)}
              target="_blank"
              rel="noreferrer"
            >
              Manzilni xaritada ochish
            </a>
          </div>

          <div className="ocard-items">
            {order.items.map((i) => `${i.nom} × ${i.qty}`).join(' · ')}
          </div>

          <div className="ocard-total">
            <span>Jami</span>
            <b>{faqatRaqam(order.jami)} so’m</b>
          </div>

          <div className="row mt8" style={{ flexWrap: 'wrap' }}>
            <span className="small muted">Kuryer:</span>
            <select
              className="mini-select"
              value={order.kuryer_id || ''}
              onChange={(e) => setKuryer(order, e.target.value)}
            >
              <option value="">Tanlanmagan</option>
              {couriers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.ism}
                </option>
              ))}
            </select>
            {order.kuryer_telefon && (
              <a className="mini-btn" href={`tel:${order.kuryer_telefon}`}>
                Kuryerga qo‘ng‘iroq
              </a>
            )}
          </div>

          {order.holat === 'tolov_kutilmoqda' && (
            <button
              type="button"
              className="btn btn-primary btn-block mt14"
              onClick={() => setHolat(order, 'qabul_qilindi')}
            >
              <CheckIcon size={17} /> Chekni tasdiqlash — Tasdiqlandi
            </button>
          )}

          <div className="status-picker">
            {ORDER_STATUSES.map((s) => (
              <button
                key={s.kalit}
                type="button"
                className={order.holat === s.kalit ? 'on' : ''}
                onClick={() => setHolat(order, s.kalit)}
              >
                {s.nom}
              </button>
            ))}
          </div>

          <div className="row mt8" style={{ flexWrap: 'wrap' }}>
            <a
              className="wa-btn"
              href={`https://wa.me/${order.telefon.replace(/\D/g, '')}?text=${encodeURIComponent(
                xabarMatni(order),
              )}`}
              target="_blank"
              rel="noreferrer"
            >
              <WhatsAppIcon size={15} /> Mijozga
            </a>
            {dokonRaqam && (
              <a
                className="wa-btn"
                href={`https://wa.me/${dokonRaqam}?text=${encodeURIComponent(xabarMatni(order))}`}
                target="_blank"
                rel="noreferrer"
              >
                <WhatsAppIcon size={15} /> Adminga
              </a>
            )}
            <a
              className="tg-btn"
              href={`https://t.me/share/url?url=${encodeURIComponent('https://tezbozor.uz')}&text=${encodeURIComponent(
                xabarMatni(order),
              )}`}
              target="_blank"
              rel="noreferrer"
            >
              <TelegramIcon size={15} /> Telegram
            </a>
            <a className="mini-btn" href={`tel:${order.telefon}`}>
              Qo’ng’iroq
            </a>
          </div>
        </article>
      ))}
    </div>
  );
}
