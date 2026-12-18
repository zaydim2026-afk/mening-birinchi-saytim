import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../../store/useStore.js';
import { faqatRaqam, chegirmaFoiz } from '../../lib/format.js';
import { productThumbUrl } from '../../three/textures.js';

function useCloseOnEscape(onClose, active) {
  useEffect(() => {
    if (!active) return undefined;
    const handler = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [active, onClose]);
}

function Backdrop({ children, onClose }) {
  return (
    <div
      className="s3d-backdrop"
      data-ui="1"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {children}
    </div>
  );
}

/* ---------------------------------- savat --------------------------------- */

export function CartPanel({ checkoutMode = '3d' }) {
  const open = useStore((s) => s.cartOpen);
  const close = useStore((s) => s.closeCart);
  const cart = useStore((s) => s.cart);
  const products = useStore((s) => s.products);
  const categories = useStore((s) => s.categories);
  const incQty = useStore((s) => s.incQty);
  const decQty = useStore((s) => s.decQty);
  const removeFromCart = useStore((s) => s.removeFromCart);
  const teleportToKassa = useStore((s) => s.teleportToKassa);
  const openKassa = useStore((s) => s.openKassa);

  useCloseOnEscape(close, open);

  const rows = useMemo(
    () =>
      cart
        .map((row) => {
          const product = products.find((p) => String(p.id) === String(row.id));
          const category = categories.find((c) => c.slug === product?.kategoriya);
          return { row, product, category };
        })
        .filter((item) => item.product),
    [cart, products, categories],
  );
  const total = rows.reduce((sum, item) => sum + Number(item.product.narx) * item.row.qty, 0);
  const count = rows.reduce((sum, item) => sum + item.row.qty, 0);

  if (!open) return null;

  return (
    <Backdrop onClose={close}>
      <aside className="s3d-sheet">
        <header className="s3d-sheet-head">
          <div>
            <h2>Savat</h2>
            <p>{count} ta mahsulot</p>
          </div>
          <button type="button" className="s3d-x" onClick={close} aria-label="Yopish">
            ✕
          </button>
        </header>

        <div className="s3d-cartlist">
          {rows.length === 0 && (
            <div className="s3d-empty">
              <div className="s3d-empty-icon">🛒</div>
              <b>Savat bo‘sh</b>
              <p>Do‘konda mahsulotga qarab, chap tugma bilan savatga qo‘shing.</p>
              <button type="button" className="s3d-primary" onClick={close}>
                Xarid qilish
              </button>
            </div>
          )}
          {rows.map(({ row, product, category }) => {
            const discount = chegirmaFoiz(product.narx, product.eski_narx);
            return (
              <div className="s3d-cartrow" key={product.id}>
                <img
                  className="s3d-thumb"
                  src={productThumbUrl(product, category)}
                  alt=""
                  loading="lazy"
                />
                <div className="s3d-cartinfo">
                  <b>{product.nom}</b>
                  <span>{category?.nom || product.kategoriya}</span>
                  <div className="s3d-cartprice">
                    {faqatRaqam(product.narx)} so'm
                    {discount > 0 && <s>{faqatRaqam(product.eski_narx)}</s>}
                  </div>
                </div>
                <div className="s3d-qty">
                  <button type="button" onClick={() => decQty(product.id)} aria-label="Kamaytirish">
                    −
                  </button>
                  <span>{row.qty}</span>
                  <button type="button" onClick={() => incQty(product.id)} aria-label="Ko‘paytirish">
                    +
                  </button>
                </div>
                <button
                  type="button"
                  className="s3d-remove"
                  onClick={() => removeFromCart(product.id)}
                  aria-label="Olib tashlash"
                >
                  🗑
                </button>
              </div>
            );
          })}
        </div>

        {rows.length > 0 && (
          <footer className="s3d-sheet-foot">
            <div className="s3d-sumline">
              <span>Mahsulotlar</span>
              <b>{faqatRaqam(total)} so'm</b>
            </div>
            <div className="s3d-sumline total">
              <span>Jami</span>
              <b>{faqatRaqam(total)} so'm</b>
            </div>
            <button
              type="button"
              className="s3d-primary big"
              onClick={() => {
                if (checkoutMode === '2d') openKassa();
                else teleportToKassa();
              }}
            >
              Kassaga o‘tish →
            </button>
            <button type="button" className="s3d-ghost" onClick={close}>
              Do‘konda davom etish
            </button>
          </footer>
        )}
      </aside>
    </Backdrop>
  );
}

/* --------------------------------- qidiruv -------------------------------- */

export function SearchModal() {
  const open = useStore((s) => s.searchOpen);
  const close = useStore((s) => s.closeSearch);
  const products = useStore((s) => s.products);
  const categories = useStore((s) => s.categories);
  const goToProduct = useStore((s) => s.goToProduct);
  const [query, setQuery] = useState('');

  useCloseOnEscape(close, open);
  useEffect(() => {
    if (open) setQuery('');
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? products.filter(
          (p) =>
            String(p.nom).toLowerCase().includes(q) ||
            String(categories.find((c) => c.slug === p.kategoriya)?.nom || '')
              .toLowerCase()
              .includes(q),
        )
      : products.filter((p) => p.mashhur).slice(0, 8);
    return list.slice(0, 9);
  }, [query, products, categories]);

  if (!open) return null;

  return (
    <Backdrop onClose={close}>
      <div className="s3d-modal s3d-search">
        <header className="s3d-modal-head">
          <div>
            <h2>Mahsulot qidirish</h2>
            <p>Nomini yozing — javon va yo‘l ko‘rsatiladi</p>
          </div>
          <button type="button" className="s3d-x" onClick={close} aria-label="Yopish">
            ✕
          </button>
        </header>
        <div className="s3d-searchbox">
          <span>🔍</span>
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Masalan: sut, non, yong‘oq..."
            inputMode="search"
          />
        </div>
        <div className="s3d-results">
          {results.map((product) => {
            const category = categories.find((c) => c.slug === product.kategoriya);
            return (
              <div className="s3d-result" key={product.id}>
                <img
                  className="s3d-thumb"
                  src={productThumbUrl(product, category)}
                  alt=""
                  loading="lazy"
                />
                <div className="s3d-result-info">
                  <b>{product.nom}</b>
                  <span>{category?.nom || product.kategoriya}</span>
                </div>
                <div className="s3d-result-price">{faqatRaqam(product.narx)} so'm</div>
                <button
                  type="button"
                  className="s3d-route-btn"
                  onClick={() => goToProduct(product.id)}
                >
                  Yo‘l ko‘rsat
                </button>
              </div>
            );
          })}
          {results.length === 0 && (
            <div className="s3d-empty small">
              <b>Topilmadi</b>
              <p>Boshqa nom bilan urinib ko‘ring.</p>
            </div>
          )}
        </div>
      </div>
    </Backdrop>
  );
}

/* -------------------------------- sozlamalar ------------------------------- */

function Toggle({ checked, onChange, label, desc }) {
  return (
    <button
      type="button"
      className={`s3d-toggle ${checked ? 'on' : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span className="s3d-switch" />
      <span className="s3d-toggle-text">
        <b>{label}</b>
        {desc && <small>{desc}</small>}
      </span>
    </button>
  );
}

function VolumeSlider({ label, value, onChange }) {
  const percent = Math.round(value * 100);
  return (
    <label className="s3d-slider">
      <span className="s3d-slider-head">
        <b>{label}</b>
        <i>{percent}%</i>
      </span>
      <input
        type="range"
        min="0"
        max="100"
        step="1"
        value={percent}
        onChange={(event) => onChange(Number(event.target.value) / 100)}
        aria-label={label}
      />
    </label>
  );
}

export function SettingsModal() {
  const open = useStore((s) => s.settingsOpen);
  const close = useStore((s) => s.closeSettings);
  const settings = useStore((s) => s.settings);
  const setSetting = useStore((s) => s.setSetting);
  const setVolume = useStore((s) => s.setVolume);
  const volumes = settings.volumes;
  const clearCart = useStore((s) => s.clearCart);
  const notify = useStore((s) => s.notify);

  useCloseOnEscape(close, open);
  if (!open) return null;

  return (
    <Backdrop onClose={close}>
      <div className="s3d-modal s3d-settings">
        <header className="s3d-modal-head">
          <div>
            <h2>Sozlamalar</h2>
            <p>Ovoz, grafika va buyurtma rejimi</p>
          </div>
          <button type="button" className="s3d-x" onClick={close} aria-label="Yopish">
            ✕
          </button>
        </header>

        <section className="s3d-section">
          <h3>Ovoz</h3>
          <Toggle
            checked={settings.sound}
            onChange={(v) => setSetting('sound', v)}
            label="Ovoz"
            desc="Umumiy ovoz va effektlar"
          />
          <VolumeSlider
            label="Umumiy ovoz"
            value={volumes.master}
            onChange={(v) => setVolume('master', v)}
          />
          <VolumeSlider
            label="Qadam tovushlari"
            value={volumes.footsteps}
            onChange={(v) => setVolume('footsteps', v)}
          />
          <VolumeSlider
            label="Savat"
            value={volumes.cart}
            onChange={(v) => setVolume('cart', v)}
          />
          <VolumeSlider
            label="Atrof-muhit"
            value={volumes.ambience}
            onChange={(v) => setVolume('ambience', v)}
          />
          <VolumeSlider
            label="Musiqa"
            value={volumes.music}
            onChange={(v) => setVolume('music', v)}
          />
          <p className="s3d-note">
            Ovoz darajalari saqlanadi. Musiqa kassir gapirganda va chek chiqayotganda pasayadi.
          </p>
        </section>

        <section className="s3d-section">
          <h3>Grafika sifati</h3>
          <div className="s3d-segment">
            {[
              { key: 'low', label: 'Past' },
              { key: 'medium', label: "O'rta" },
              { key: 'high', label: 'Yuqori' },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                className={settings.quality === item.key ? 'on' : ''}
                onClick={() => setSetting('quality', item.key)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <p className="s3d-note">
            Past sifat telefonda 60 FPS uchun: soyalar o‘chadi, piksellar zichligi kamayadi.
          </p>
        </section>

        <section className="s3d-section">
          <h3>Buyurtma rejimi</h3>
          <Toggle
            checked={settings.realMode}
            onChange={(v) => setSetting('realMode', v)}
            label="Haqiqiy buyurtma"
            desc={
              settings.realMode
                ? 'Kassadan keyin ism, telefon va manzil so‘raladi'
                : 'Demo: to‘lov olinmaydi, ma’lumot so‘ralmaydi'
            }
          />
          <p className="s3d-note">
            Demo rejimda karta raqami ham, boshqa ma’lumot ham so‘ralmaydi. Pul yechilmaydi.
          </p>
        </section>

        <section className="s3d-section">
          <h3>Boshqa</h3>
          <div className="s3d-settings-links">
            <Link to="/admin" className="s3d-ghost">
              Admin panel
            </Link>
            <button
              type="button"
              className="s3d-ghost danger"
              onClick={() => {
                clearCart();
                notify('Savat tozalandi');
              }}
            >
              Savatni tozalash
            </button>
          </div>
          <p className="s3d-note">
            W A S D – yurish · Shift – yugurish · E – kassa · Q – oxirgi mahsulotni olib tashlash ·
            ESC – pauza
          </p>
        </section>
      </div>
    </Backdrop>
  );
}

export default function Modals() {
  return (
    <>
      <CartPanel />
      <SearchModal />
      <SettingsModal />
    </>
  );
}
