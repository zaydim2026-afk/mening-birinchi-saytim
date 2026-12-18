import { useMemo, useState } from 'react';
import { useStore } from '../../store/useStore.js';
import { faqatRaqam, chegirmaFoiz } from '../../lib/format.js';
import { productThumbUrl } from '../../three/textures.js';
import { CartPanel } from './Modals.jsx';
import KassaOverlay from './KassaOverlay.jsx';
import Receipt from './Receipt.jsx';
import RealOrderForm from './RealOrderForm.jsx';

export default function Catalog2D() {
  const products = useStore((s) => s.products);
  const categories = useStore((s) => s.categories);
  const cart = useStore((s) => s.cart);
  const storeName = useStore((s) => s.storeName);
  const addToCart = useStore((s) => s.addToCart);
  const openCart = useStore((s) => s.openCart);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState('all');

  const count = cart.reduce((sum, row) => sum + row.qty, 0);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products
      .filter((p) => p.bor_yoqligi !== false)
      .filter((p) => (active === 'all' ? true : p.kategoriya === active))
      .filter((p) => (q ? String(p.nom).toLowerCase().includes(q) : true))
      .slice(0, 160);
  }, [products, query, active]);

  return (
    <div className="s3d-catalog">
      <header className="s3d-catalog-head">
        <div className="s3d-catalog-brand">
          <img src="/logo.svg" alt="" />
          <div>
            <b>{storeName}</b>
            <span>2D katalog · 3D rejim mavjud emas</span>
          </div>
        </div>
        <button type="button" className="s3d-cartbtn" onClick={openCart}>
          🛒 Savat
          {count > 0 && <b className="s3d-cartbadge">{count}</b>}
        </button>
      </header>

      <div className="s3d-catalog-note">
        Bu qurilmada WebGL ishlamaydi, shuning uchun oddiy katalog ko‘rsatilmoqda. Savat va kassa
        bir xil ishlaydi.
      </div>

      <div className="s3d-catalog-tools">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Mahsulot qidirish..."
          inputMode="search"
        />
        <div className="s3d-chips">
          <button
            type="button"
            className={active === 'all' ? 'on' : ''}
            onClick={() => setActive('all')}
          >
            Hammasi
          </button>
          {categories.map((category) => (
            <button
              type="button"
              key={category.slug}
              className={active === category.slug ? 'on' : ''}
              onClick={() => setActive(category.slug)}
              style={active === category.slug ? { background: category.rang, borderColor: category.rang } : undefined}
            >
              {category.qisqa || category.nom}
            </button>
          ))}
        </div>
      </div>

      <main className="s3d-grid">
        {list.map((product) => {
          const category = categories.find((c) => c.slug === product.kategoriya);
          const discount = chegirmaFoiz(product.narx, product.eski_narx);
          return (
            <article className="s3d-card" key={product.id}>
              {discount > 0 && <span className="s3d-card-badge">-{discount}%</span>}
              <img src={productThumbUrl(product, category)} alt="" loading="lazy" />
              <div className="s3d-card-body">
                <b>{product.nom}</b>
                <span className="s3d-card-cat">{category?.nom || product.kategoriya}</span>
                <div className="s3d-card-price">
                  <b>{faqatRaqam(product.narx)} so'm</b>
                  {discount > 0 && <s>{faqatRaqam(product.eski_narx)}</s>}
                </div>
                <button
                  type="button"
                  className="s3d-primary"
                  disabled={Number(product.sklad) <= 0}
                  onClick={() => addToCart(product.id, null)}
                >
                  {Number(product.sklad) <= 0 ? 'Tugadi' : 'Savatga'}
                </button>
              </div>
            </article>
          );
        })}
        {list.length === 0 && (
          <div className="s3d-empty">
            <b>Mahsulot topilmadi</b>
            <p>Boshqa nom yoki kategoriyani tanlab ko‘ring.</p>
          </div>
        )}
      </main>

      <CartPanel checkoutMode="2d" />
      <KassaOverlay />
      <Receipt />
      <RealOrderForm />
    </div>
  );
}
