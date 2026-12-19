import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { ORDER_STATUSES } from '../lib/categories.js';
import { faqatRaqam, sanaVaqt, telefonKorinish } from '../lib/format.js';
import { TruckIcon } from '../components/Icons.jsx';

const KEY = 'tezbozor_kuryer';

function xaritaHavola(manzil) {
  return `https://yandex.com/maps/?text=${encodeURIComponent(manzil || '')}`;
}

/** Kuryer sahifasi — PIN siz, faqat o'ziga biriktirilgan buyurtmalar. */
export default function Courier() {
  const [kuryerlar, setKuryerlar] = useState([]);
  const [kuryerId, setKuryerId] = useState(() => localStorage.getItem(KEY) || '');
  const [orders, setOrders] = useState([]);
  const [xabar, setXabar] = useState('');

  useEffect(() => {
    api
      .get('/api/couriers')
      .then((res) => setKuryerlar(Array.isArray(res) ? res : []))
      .catch((err) => setXabar(err.message));
  }, []);

  const yukla = useCallback(() => {
    if (!kuryerId) return;
    api
      .get(`/api/courier/orders?kuryer_id=${encodeURIComponent(kuryerId)}`)
      .then((res) => setOrders(Array.isArray(res) ? res : []))
      .catch((err) => setXabar(err.message));
  }, [kuryerId]);

  useEffect(() => {
    yukla();
    if (!kuryerId) return undefined;
    const t = setInterval(yukla, 5000);
    return () => clearInterval(t);
  }, [kuryerId, yukla]);

  const tanla = (id) => {
    localStorage.setItem(KEY, String(id));
    setKuryerId(String(id));
  };

  const chiqish = () => {
    localStorage.removeItem(KEY);
    setKuryerId('');
    setOrders([]);
  };

  const holatQoy = async (order, holat) => {
    if (order.holat === holat) return;
    try {
      const updated = await api.patch(`/api/courier/orders/${order.id}`, {
        kuryer_id: Number(kuryerId),
        holat,
      });
      setOrders((old) => old.map((o) => (o.id === updated.id ? updated : o)));
      setXabar(`${order.raqam}: ${ORDER_STATUSES.find((s) => s.kalit === holat)?.nom} ✓`);
    } catch (err) {
      setXabar(err.message);
    }
  };

  const kuryer = kuryerlar.find((k) => String(k.id) === String(kuryerId));

  if (!kuryerId) {
    return (
      <main className="shell">
        <div className="page">
          <div className="page-top">
            <div>
              <h1 className="page-title">Kuryer</h1>
              <p className="page-sub">O‘zingizni tanlang</p>
            </div>
          </div>

          {xabar && <div className="notice">{xabar}</div>}
          {kuryerlar.length === 0 && (
            <p className="hint mt14">
              Hozircha kuryer qo‘shilmagan. Admin panel → Kuryerlar bo‘limidan qo‘shing.
            </p>
          )}

          <div className="form mt14">
            {kuryerlar.map((k) => (
              <button
                key={k.id}
                type="button"
                className="courier-pick"
                onClick={() => tanla(k.id)}
              >
                <span className="courier-ava">{k.ism.slice(0, 2).toUpperCase()}</span>
                <b>{k.ism}</b>
                <span className="muted small">Kirish</span>
              </button>
            ))}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="shell">
      <div className="page">
        <div className="page-top">
          <div>
            <h1 className="page-title">Kuryer</h1>
            <p className="page-sub">
              {kuryer?.ism || 'Kuryer'} · {orders.length} ta buyurtma
            </p>
          </div>
          <button type="button" className="mini-btn" onClick={chiqish}>
            Chiqish
          </button>
        </div>

        {xabar && <div className="notice mt14">{xabar}</div>}

        {orders.length === 0 && (
          <div className="adm-card mt14">
            <p className="hint">Sizga biriktirilgan buyurtma yo‘q.</p>
          </div>
        )}

        <div className="mt14">
          {orders.map((order) => (
            <article className="adm-card" key={order.id}>
              <div className="between">
                <div>
                  <b style={{ fontSize: 15 }}>№ {order.raqam}</b>
                  <p className="hint">{sanaVaqt(order.created_at)}</p>
                </div>
                <span className={`status-pill ${order.holat}`}>
                  {ORDER_STATUSES.find((s) => s.kalit === order.holat)?.nom || order.holat}
                </span>
              </div>

              <div className="courier-sum">
                <b>{faqatRaqam(order.jami)} so’m</b>
                <span className="muted small">
                  {order.tolov === 'karta' ? 'Karta - tekshirish kerak' : 'Naqd pulda'}
                </span>
              </div>

              <div className="mt8" style={{ fontSize: 13.5, lineHeight: 1.6 }}>
                <a href={`tel:${order.telefon}`} className="courier-tel">
                  {telefonKorinish(order.telefon)}
                </a>
                <br />
                <span className="muted">{order.manzil}</span>
              </div>

              <div className="row mt8" style={{ flexWrap: 'wrap' }}>
                <a
                  className="mini-btn"
                  href={xaritaHavola(order.manzil)}
                  target="_blank"
                  rel="noreferrer"
                >
                  Xaritada ochish
                </a>
                <a className="mini-btn green" href={`tel:${order.telefon}`}>
                  Qo‘ng‘iroq qilish
                </a>
              </div>

              <div className="ocard-items">
                {order.items.map((i) => `${i.nom} × ${i.qty}`).join(' · ')}
              </div>

              <div className="status-picker">
                <button
                  type="button"
                  className={order.holat === 'yolda' ? 'on' : ''}
                  onClick={() => holatQoy(order, 'yolda')}
                >
                  Yo‘lda
                </button>
                <button
                  type="button"
                  className={order.holat === 'yetkazildi' ? 'on' : ''}
                  onClick={() => holatQoy(order, 'yetkazildi')}
                >
                  Yetkazildi
                </button>
              </div>
            </article>
          ))}
        </div>

        <p className="hint center mt20">
          <TruckIcon size={14} /> TEZ BOZOR 24/7 kuryer paneli
        </p>
      </div>
    </main>
  );
}
