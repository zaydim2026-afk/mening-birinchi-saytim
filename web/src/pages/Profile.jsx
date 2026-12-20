import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../store/StoreContext.jsx';
import { useApi } from '../lib/useApi.js';
import { api } from '../lib/api.js';
import { faqatRaqam, sanaVaqt, telefonKorinish } from '../lib/format.js';
import { ORDER_STATUSES } from '../lib/categories.js';
import {
  ChevronRightIcon,
  ClockIcon,
  HeartIcon,
  PercentIcon,
  PhoneIcon,
  PinIcon,
  StarIcon,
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
  const [otziv, setOtziv] = useState({ ism: '', telefon: telefon || '', matn: '' });
  const [yulduz, setYulduz] = useState(0);
  const [otzivBusy, setOtzivBusy] = useState(false);

  useEffect(() => {
    if (!telefon) return;
    setOtziv((o) => (o.telefon ? o : { ...o, telefon }));
  }, [telefon]);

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

  const otzivYubor = async (e) => {
    e.preventDefault();
    if (otzivBusy) return;
    setOtzivBusy(true);
    try {
      await api.post('/api/reviews', {
        ism: otziv.ism,
        telefon: otziv.telefon || telefon,
        yulduz,
        matn: otziv.matn,
      });
      xabar('Otzivingiz yuborildi. Rahmat!');
      setOtziv({ ism: '', telefon: otziv.telefon || telefon, matn: '' });
      setYulduz(0);
    } catch (err) {
      xabar(err.message, true);
    } finally {
      setOtzivBusy(false);
    }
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

      <div className="form">
        <b style={{ fontSize: 15 }}>Otziv qoldirish</b>
        <p className="hint" style={{ margin: '4px 0 10px' }}>
          Xizmatimiz haqida fikringizni yozib qoldiring.
        </p>
        <form onSubmit={otzivYubor} className="form">
          <label className="field">
            <span>Ism</span>
            <input
              value={otziv.ism}
              onChange={(e) => setOtziv({ ...otziv, ism: e.target.value })}
              placeholder="Ismingiz"
            />
          </label>
          <label className="field">
            <span>Telefon</span>
            <input
              value={otziv.telefon}
              onChange={(e) => setOtziv({ ...otziv, telefon: e.target.value })}
              placeholder="+998 90 123 45 67"
              inputMode="tel"
            />
          </label>
          <div className="otziv-stars otziv-stars-pick">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                type="button"
                key={n}
                className={`otziv-star ${n <= yulduz ? 'on' : ''}`}
                onClick={() => setYulduz(n)}
                aria-label={`${n} yulduz`}
              >
                <StarIcon size={26} filled={n <= yulduz} />
              </button>
            ))}
          </div>
          <label className="field">
            <span>Yozuv</span>
            <textarea
              rows={3}
              value={otziv.matn}
              onChange={(e) => setOtziv({ ...otziv, matn: e.target.value })}
              placeholder="Fikringizni yozing"
            />
          </label>
          <button type="submit" className="btn btn-primary btn-block" disabled={otzivBusy}>
            {otzivBusy ? 'Yuborilmoqda…' : 'Otziv yuborish'}
          </button>
        </form>
      </div>

      <p className="hint center mt20">TEZ BOZOR 24/7 · 30 daqiqada eshigingda</p>
    </div>
  );
}
