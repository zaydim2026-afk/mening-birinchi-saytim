import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../store/StoreContext.jsx';
import { useApi } from '../lib/useApi.js';
import { faqatRaqam, sanaVaqt, telefonKorinish } from '../lib/format.js';
import { ORDER_STATUSES } from '../lib/categories.js';
import {
  ChevronRightIcon,
  ClockIcon,
  HeartIcon,
  PercentIcon,
  PhoneIcon,
  PinIcon,
  TrashIcon,
  UserIcon,
} from '../components/Icons.jsx';

export default function Profile() {
  const {
    telefon,
    telefonSaqla,
    manzillar,
    manzilQoshish,
    manzilOchirish,
    sevimli,
    xabar,
  } = useStore();
  const [tel, setTel] = useState(telefon || '+998 ');
  const [manzil, setManzil] = useState('');
  const [ochiq, setOchiq] = useState(null);

  const { data: orders } = useApi(
    telefon ? `/api/orders?telefon=${encodeURIComponent(telefon)}` : '/api/orders?telefon=__yoq__',
  );

  const telSaqla = (e) => {
    e.preventDefault();
    if (tel.replace(/\D/g, '').length < 9) return xabar('Telefon raqamini to’g’ri kiriting', true);
    telefonSaqla(tel);
    return xabar('Telefon saqlandi');
  };

  const manzilQosh = (e) => {
    e.preventDefault();
    if (!manzil.trim()) return;
    manzilQoshish(manzil.trim());
    setManzil('');
    return xabar('Manzil saqlandi');
  };

  return (
    <div className="page">
      <div className="prof-head">
        <span className="prof-avatar">
          <UserIcon size={30} />
        </span>
        <div>
          <div className="prof-name">Mening profilim</div>
          <div className="prof-phone">
            {telefon ? telefonKorinish(telefon) : 'Telefon kiritilmagan'}
          </div>
        </div>
      </div>

      <form className="form" onSubmit={telSaqla}>
        <label className="field" style={{ marginBottom: 10 }}>
          <span>Telefon raqam</span>
          <input
            value={tel}
            onChange={(e) => setTel(e.target.value)}
            placeholder="+998 90 123 45 67"
            inputMode="tel"
          />
        </label>
        <button type="submit" className="btn btn-primary btn-block">
          <PhoneIcon size={18} /> Saqlash
        </button>
      </form>

      <div className="menu">
        <Link to="/buyurtmalar" className="menu-item">
          <span className="menu-ico">
            <ClockIcon size={19} />
          </span>
          Buyurtma tarixi
          <span className="muted small">{orders?.length ? `${orders.length} ta` : ''}</span>
          <ChevronRightIcon size={17} className="chev" />
        </Link>
        <Link to="/chegirmalar" className="menu-item">
          <span className="menu-ico sariq">
            <PercentIcon size={19} />
          </span>
          Chegirmalar
          <ChevronRightIcon size={17} className="chev" />
        </Link>
        <Link to="/sevimlilar" className="menu-item">
          <span className="menu-ico qizil">
            <HeartIcon size={19} />
          </span>
          Sevimlilar
          <span className="muted small">{sevimli.length ? `${sevimli.length} ta` : ''}</span>
          <ChevronRightIcon size={17} className="chev" />
        </Link>
      </div>

      <div className="form">
        <div className="between" style={{ marginBottom: 8 }}>
          <b style={{ fontSize: 15 }}>Mening buyurtmalarim</b>
          <span className="muted small">{orders?.length ? `${orders.length} ta` : ''}</span>
        </div>

        {!telefon && (
          <p className="hint">Telefon raqamingizni saqlang — buyurtmalar shu yerda ko’rinadi.</p>
        )}
        {telefon && orders && orders.length === 0 && (
          <p className="hint">Hozircha buyurtma yo’q.</p>
        )}

        {(orders || []).map((o) => (
          <div className={`my-order ${ochiq === o.id ? 'on' : ''}`} key={o.id}>
            <button
              type="button"
              className="my-order-head"
              onClick={() => setOchiq(ochiq === o.id ? null : o.id)}
            >
              <div className="my-order-num">
                <b>№ {o.raqam}</b>
                <span className="ocard-date">{sanaVaqt(o.created_at)}</span>
              </div>
              <div className="my-order-sum">
                <b>{faqatRaqam(o.jami)} so’m</b>
                <span className={`status-pill ${o.holat}`}>
                  {ORDER_STATUSES.find((s) => s.kalit === o.holat)?.nom || o.holat}
                </span>
              </div>
              <ChevronRightIcon size={16} className={`chev ${ochiq === o.id ? 'open' : ''}`} />
            </button>

            {ochiq === o.id && (
              <div className="my-order-body">
                {o.items.map((i) => (
                  <div className="my-order-row" key={i.id}>
                    <span>
                      {i.nom} × {i.qty}
                    </span>
                    <b>{faqatRaqam(i.narx * i.qty)} so’m</b>
                  </div>
                ))}
                <div className="my-order-row">
                  <span>Yetkazish</span>
                  <b>{faqatRaqam(o.yetkazish)} so’m</b>
                </div>
                <div className="my-order-row">
                  <span>Holat vaqti</span>
                  <b>{sanaVaqt(o.updated_at)}</b>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="form">
        <div className="between" style={{ marginBottom: 4 }}>
          <b style={{ fontSize: 15 }}>Manzillarim</b>
          <span className="muted small">{manzillar.length} ta</span>
        </div>
        {manzillar.length === 0 && (
          <p className="hint">Hozircha manzil yo’q. Buyurtmada kiritilgan manzil shu yerda saqlanadi.</p>
        )}
        {manzillar.map((m) => (
          <div className="addr" key={m}>
            <PinIcon size={18} />
            <div style={{ flex: 1 }}>
              <b>Manzil</b>
              {m}
            </div>
            <button
              type="button"
              className="crow-del"
              onClick={() => manzilOchirish(m)}
              aria-label="Manzilni o’chirish"
            >
              <TrashIcon size={15} />
            </button>
          </div>
        ))}
        <form onSubmit={manzilQosh} className="row mt8">
          <input
            className="mini-input"
            style={{ flex: 1, width: 'auto' }}
            value={manzil}
            onChange={(e) => setManzil(e.target.value)}
            placeholder="Yangi manzil"
          />
          <button type="submit" className="mini-btn green">
            Qo’shish
          </button>
        </form>
      </div>

      <p className="hint center mt20">TEZ BOZOR 24/7 · 30 daqiqada eshigingda</p>
    </div>
  );
}
