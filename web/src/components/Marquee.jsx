import { useEffect, useRef, useState } from 'react';
import { useApi } from '../lib/useApi.js';
import { useStore } from '../store/StoreContext.jsx';
import { PlusIcon, MinusIcon, CloseIcon } from './Icons.jsx';
import { faqatRaqam, chegirmaFoiz } from '../lib/format.js';

/** Bitta mahsulotni savatga qo'shish uchun mahsulot ko'rinishi. */
function mahsulotQilib(item) {
  return {
    id: item.product_id,
    nom: item.nom,
    rasm: item.rasm,
    narx: item.narx,
    eski_narx: item.eski_narx,
    tavsif: item.tavsif,
    sklad: item.sklad,
  };
}

function MiniKarta({ item, onOchish, onQoshish }) {
  const foiz = Number(item.chegirma) || chegirmaFoiz(item.narx, item.eski_narx);
  return (
    <div
      className="mq-card"
      role="button"
      tabIndex={0}
      onClick={() => onOchish(item)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onOchish(item);
      }}
    >
      <span className="mq-media">
        {foiz > 0 && <span className="mq-badge">-{foiz}%</span>}
        {item.rasm ? <img src={item.rasm} alt="" loading="lazy" /> : null}
      </span>
      <span className="mq-info">
        <span className="mq-name">{item.nom}</span>
        <span className="mq-price">
          {faqatRaqam(item.narx)} <small>so’m</small>
        </span>
        {Number(item.eski_narx) > Number(item.narx) && (
          <s className="mq-old">{faqatRaqam(item.eski_narx)} so’m</s>
        )}
      </span>
      <span
        className="mq-add"
        role="button"
        tabIndex={0}
        aria-label={`${item.nom} savatga qo‘shish`}
        onClick={(e) => {
          e.stopPropagation();
          onQoshish(item);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.stopPropagation();
            onQoshish(item);
          }
        }}
      >
        <PlusIcon size={16} />
      </span>
    </div>
  );
}

/** Banner tagidagi begushiy qator — chegirmali kartochkalar har 3 soniyada siljiydi. */
export default function Marquee() {
  const { data, loading } = useApi('/api/marquee');
  const { qoshish } = useStore();
  const trackRef = useRef(null);
  const [tanlangan, setTanlangan] = useState(null);
  const [qty, setQty] = useState(1);

  const items = data?.items || [];

  useEffect(() => {
    const el = trackRef.current;
    if (!el || items.length < 2) return undefined;
    const timer = setInterval(() => {
      const card = el.querySelector('.mq-card');
      if (!card) return;
      const step = card.offsetWidth + 10;
      const max = el.scrollWidth - el.clientWidth;
      if (max <= 0) return;
      el.scrollTo({ left: el.scrollLeft >= max - 4 ? 0 : Math.min(max, el.scrollLeft + step), behavior: 'smooth' });
    }, 3000);
    return () => clearInterval(timer);
  }, [items.length]);

  useEffect(() => {
    if (!tanlangan) return undefined;
    const esc = (e) => {
      if (e.key === 'Escape') setTanlangan(null);
    };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [tanlangan]);

  const qosh = (item, soni = 1) => {
    qoshish(mahsulotQilib(item), soni);
    setTanlangan(null);
  };

  if (loading || data?.faol === false || !items.length) return null;

  const foiz = tanlangan
    ? Number(tanlangan.chegirma) || chegirmaFoiz(tanlangan.narx, tanlangan.eski_narx)
    : 0;

  return (
    <>
      <div className="mq">
        <div className="mq-track" ref={trackRef}>
          {items.map((item) =>
            item.matn ? (
              <span className="mq-card mq-text" key={item.id}>
                <span className="mq-info">
                  <span className="mq-name">{item.matn}</span>
                </span>
              </span>
            ) : (
              <MiniKarta
                key={item.id}
                item={item}
                onOchish={(i) => {
                  setQty(1);
                  setTanlangan(i);
                }}
                onQoshish={(i) => qosh(i, 1)}
              />
            ),
          )}
        </div>
      </div>

      {tanlangan && (
        <div className="mq-overlay" onClick={() => setTanlangan(null)}>
          <div
            className="mq-sheet"
            role="dialog"
            aria-modal="true"
            aria-label={tanlangan.nom}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="mq-close"
              aria-label="Yopish"
              onClick={() => setTanlangan(null)}
            >
              <CloseIcon size={18} />
            </button>
            <div className="mq-sheet-media">
              {tanlangan.rasm ? <img src={tanlangan.rasm} alt={tanlangan.nom} /> : null}
              {foiz > 0 && <span className="mq-badge">-{foiz}%</span>}
            </div>
            <b className="mq-sheet-name">{tanlangan.nom}</b>
            <div className="mq-sheet-price">
              <span className="price">
                {faqatRaqam(tanlangan.narx)}
                <small>so’m</small>
              </span>
              {Number(tanlangan.eski_narx) > Number(tanlangan.narx) && (
                <s className="price-old">{faqatRaqam(tanlangan.eski_narx)} so’m</s>
              )}
              {foiz > 0 && <span className="tag orange">-{foiz}%</span>}
            </div>
            <p className="mq-sheet-desc">{tanlangan.tavsif}</p>
            <div className="mq-sheet-actions">
              <div className="mq-qty">
                <button type="button" aria-label="Kamaytirish" onClick={() => setQty((q) => Math.max(1, q - 1))}>
                  <MinusIcon size={16} />
                </button>
                <b>{qty}</b>
                <button type="button" aria-label="Ko‘paytirish" onClick={() => setQty((q) => Math.min(99, q + 1))}>
                  <PlusIcon size={16} />
                </button>
              </div>
              <button
                type="button"
                className="btn btn-primary mq-sheet-add"
                onClick={() => qosh(tanlangan, qty)}
              >
                Savatga qo‘shish
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
