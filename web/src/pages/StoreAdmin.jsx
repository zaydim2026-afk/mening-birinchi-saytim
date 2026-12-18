import { Fragment, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../lib/api.js';
import { faqatRaqam, sanaVaqt } from '../lib/format.js';
import { productThumbUrl } from '../three/textures.js';

const PIN = '1234';
const KEY = 'tezbozor3d_admin';

const TABS = [
  { key: 'boshqaruv', label: 'Boshqaruv' },
  { key: 'mahsulotlar', label: 'Mahsulotlar' },
  { key: 'kategoriyalar', label: 'Kategoriyalar' },
  { key: 'promo', label: 'Promo lavhalar' },
  { key: 'buyurtmalar', label: 'Buyurtmalar' },
];

const TURI = [
  { key: 'box', label: 'Quti' },
  { key: 'bottle', label: 'Shisha / butilka' },
  { key: 'can', label: 'Banka' },
  { key: 'bag', label: 'Paket' },
];

const STATUSES = [
  { key: 'qabul_qilindi', label: 'Yangi' },
  { key: 'tayyorlanmoqda', label: 'Tayyorlanmoqda' },
  { key: 'yolda', label: "Yo'lda" },
  { key: 'yetkazildi', label: 'Yetkazildi' },
  { key: 'bekor_qilindi', label: 'Bekor qilindi' },
];

function PinGate({ onOk }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const submit = (event) => {
    event.preventDefault();
    if (pin.trim() !== PIN) {
      setError('PIN noto‘g‘ri');
      setPin('');
      return;
    }
    sessionStorage.setItem(KEY, '1');
    onOk();
  };
  return (
    <div className="s3d-admin-pin">
      <div className="s3d-admin-pin-card">
        <img src="/logo.svg" alt="" />
        <h1>Admin panel</h1>
        <p>3D do‘konni boshqarish uchun PIN kodni kiriting</p>
        <form onSubmit={submit}>
          <input
            autoFocus
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={pin}
            onChange={(event) => setPin(event.target.value)}
            placeholder="••••"
          />
          {error && <span className="s3d-admin-error">{error}</span>}
          <button type="submit" className="s3d-primary big">
            Kirish
          </button>
        </form>
        <Link to="/" className="s3d-admin-back">
          ← Do‘konga qaytish
        </Link>
      </div>
    </div>
  );
}

/* ------------------------------ mahsulot forma ----------------------------- */

function ProductForm({ initial, categories, onClose, onSaved }) {
  const [form, setForm] = useState({
    nom: initial?.nom || '',
    kategoriya: initial?.kategoriya || categories[0]?.slug || 'sut-mahsulotlari',
    narx: initial?.narx ? String(initial.narx) : '',
    eski_narx: initial?.eski_narx ? String(initial.eski_narx) : '',
    birlik: initial?.birlik || '1 dona',
    turi: initial?.turi || 'box',
    rang: initial?.rang || '#E30613',
    sklad: String(initial?.sklad ?? 20),
    qator: String(initial?.polka?.qator ?? 0),
    javon: String(initial?.polka?.javon ?? 0),
    joy: String(initial?.polka?.joy ?? 0),
    rasm: initial?.rasm || '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState(initial?.rasm || '');

  const set = (key, value) => setForm((old) => ({ ...old, [key]: value }));

  const upload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      setError('Rasm 6 MB dan kichik bo‘lishi kerak');
      return;
    }
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Faylni o‘qib bo‘lmadi'));
      reader.readAsDataURL(file);
    }).catch((err) => {
      setError(err.message);
      return null;
    });
    if (!dataUrl) return;
    setPreview(dataUrl);
    setBusy(true);
    try {
      const res = await adminApi.post('/api/admin/upload', { dataUrl });
      set('rasm', res.rasm);
      setPreview(res.rasm);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!form.nom.trim()) return setError('Mahsulot nomini kiriting');
    if (!String(form.narx).trim()) return setError('Narxni kiriting');
    setBusy(true);
    try {
      const payload = {
        nom: form.nom.trim(),
        kategoriya: form.kategoriya,
        narx: Number(form.narx) || 0,
        eski_narx: Number(form.eski_narx) || 0,
        birlik: form.birlik,
        turi: form.turi,
        rang: form.rang,
        sklad: Number(form.sklad) || 0,
        rasm: form.rasm,
        polka: {
          qator: Number(form.qator) || 0,
          javon: Number(form.javon) || 0,
          joy: Number(form.joy) || 0,
        },
      };
      if (initial?.id) await adminApi.patch(`/api/admin/products/${initial.id}`, payload);
      else await adminApi.post('/api/admin/products', payload);
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="s3d-admin-card s3d-admin-form" onSubmit={submit}>
      <div className="s3d-admin-cardhead">
        <b>{initial?.id ? 'Mahsulotni tahrirlash' : 'Yangi mahsulot'}</b>
        <button type="button" className="s3d-admin-x" onClick={onClose}>
          ✕
        </button>
      </div>
      <div className="s3d-admin-grid2">
        <label>
          <span>Nom</span>
          <input value={form.nom} onChange={(e) => set('nom', e.target.value)} placeholder="Sut 1.5% 1 l" />
        </label>
        <label>
          <span>Kategoriya</span>
          <select value={form.kategoriya} onChange={(e) => set('kategoriya', e.target.value)}>
            {categories.map((category) => (
              <option key={category.slug} value={category.slug}>
                {category.nom}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Narx (so‘m)</span>
          <input value={form.narx} onChange={(e) => set('narx', e.target.value)} inputMode="numeric" />
        </label>
        <label>
          <span>Eski narx (chegirma uchun)</span>
          <input
            value={form.eski_narx}
            onChange={(e) => set('eski_narx', e.target.value)}
            inputMode="numeric"
            placeholder="0"
          />
        </label>
        <label>
          <span>Hajm / og‘irlik</span>
          <input value={form.birlik} onChange={(e) => set('birlik', e.target.value)} placeholder="1 l, 500 g" />
        </label>
        <label>
          <span>Qadoq turi</span>
          <select value={form.turi} onChange={(e) => set('turi', e.target.value)}>
            {TURI.map((item) => (
              <option key={item.key} value={item.key}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Sklad soni</span>
          <input value={form.sklad} onChange={(e) => set('sklad', e.target.value)} inputMode="numeric" />
        </label>
        <label>
          <span>Yorliq rangi</span>
          <div className="s3d-admin-color">
            <input type="color" value={form.rang} onChange={(e) => set('rang', e.target.value)} />
            <input value={form.rang} onChange={(e) => set('rang', e.target.value)} />
          </div>
        </label>
      </div>

      <div className="s3d-admin-shelf">
        <b>Javondagi joyi</b>
        <div className="s3d-admin-grid3">
          <label>
            <span>Qator (0–9)</span>
            <input value={form.qator} onChange={(e) => set('qator', e.target.value)} inputMode="numeric" />
          </label>
          <label>
            <span>Qavat (0–4)</span>
            <input value={form.javon} onChange={(e) => set('javon', e.target.value)} inputMode="numeric" />
          </label>
          <label>
            <span>Slot (0–23)</span>
            <input value={form.joy} onChange={(e) => set('joy', e.target.value)} inputMode="numeric" />
          </label>
        </div>
        <p className="s3d-admin-hint">
          Qator — javon tomoni: 0 sut, 1 ichimlik, 2 yormalar, 3 shirinliklar, 4 yong‘oqlar,
          5 sneklar, 6 kimyo, 7 gigiyena, 8 choy, 9 mevalar.
        </p>
      </div>

      <label className="s3d-admin-upload">
        <span>Rasm yuklash</span>
        <input type="file" accept="image/png,image/jpeg,image/webp" onChange={upload} />
        {preview && <img src={preview} alt="" />}
      </label>

      {error && <p className="s3d-admin-error">{error}</p>}
      <div className="s3d-admin-formactions">
        <button type="submit" className="s3d-primary" disabled={busy}>
          {busy ? 'Saqlanmoqda…' : 'Saqlash'}
        </button>
        <button type="button" className="s3d-ghost" onClick={onClose}>
          Bekor qilish
        </button>
      </div>
    </form>
  );
}

/* ------------------------------- kategoriya forma --------------------------- */

function CategoryForm({ initial, onClose, onSaved }) {
  const [form, setForm] = useState({
    nom: initial?.nom || '',
    qisqa: initial?.qisqa || '',
    rang: initial?.rang || '#E30613',
    qator: String(initial?.qator ?? 0),
    tartib: String(initial?.tartib ?? 1),
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (key, value) => setForm((old) => ({ ...old, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    if (!form.nom.trim()) return setError('Nom kiriting');
    setBusy(true);
    try {
      const payload = {
        nom: form.nom.trim(),
        qisqa: form.qisqa.trim() || form.nom.trim(),
        rang: form.rang,
        qator: Number(form.qator) || 0,
        tartib: Number(form.tartib) || 1,
      };
      if (initial?.slug) await adminApi.patch(`/api/admin/store/categories/${initial.slug}`, payload);
      else await adminApi.post('/api/admin/store/categories', payload);
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="s3d-admin-card s3d-admin-form" onSubmit={submit}>
      <div className="s3d-admin-cardhead">
        <b>{initial?.slug ? 'Kategoriyani tahrirlash' : 'Yangi kategoriya'}</b>
        <button type="button" className="s3d-admin-x" onClick={onClose}>
          ✕
        </button>
      </div>
      <div className="s3d-admin-grid2">
        <label>
          <span>Nom</span>
          <input value={form.nom} onChange={(e) => set('nom', e.target.value)} />
        </label>
        <label>
          <span>Qisqa nom (yorliqda)</span>
          <input value={form.qisqa} onChange={(e) => set('qisqa', e.target.value)} />
        </label>
        <label>
          <span>Rang</span>
          <div className="s3d-admin-color">
            <input type="color" value={form.rang} onChange={(e) => set('rang', e.target.value)} />
            <input value={form.rang} onChange={(e) => set('rang', e.target.value)} />
          </div>
        </label>
        <label>
          <span>Javon qatori (0–9)</span>
          <input value={form.qator} onChange={(e) => set('qator', e.target.value)} inputMode="numeric" />
        </label>
        <label>
          <span>Tartib</span>
          <input value={form.tartib} onChange={(e) => set('tartib', e.target.value)} inputMode="numeric" />
        </label>
      </div>
      {error && <p className="s3d-admin-error">{error}</p>}
      <div className="s3d-admin-formactions">
        <button type="submit" className="s3d-primary" disabled={busy}>
          {busy ? 'Saqlanmoqda…' : 'Saqlash'}
        </button>
        <button type="button" className="s3d-ghost" onClick={onClose}>
          Bekor qilish
        </button>
      </div>
    </form>
  );
}

/* --------------------------------- promo forma ----------------------------- */

function PromoForm({ initial, onClose, onSaved }) {
  const [form, setForm] = useState({
    matn: initial?.matn || '',
    rang: initial?.rang || 'red',
    tartib: String(initial?.tartib ?? 1),
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    if (!form.matn.trim()) return setError('Lavha matnini kiriting');
    setBusy(true);
    try {
      const payload = {
        matn: form.matn.trim(),
        rang: form.rang,
        tartib: Number(form.tartib) || 1,
      };
      if (initial?.id) await adminApi.patch(`/api/admin/store/promo/${initial.id}`, payload);
      else await adminApi.post('/api/admin/store/promo', payload);
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="s3d-admin-card s3d-admin-form" onSubmit={submit}>
      <div className="s3d-admin-cardhead">
        <b>{initial?.id ? 'Lavhani tahrirlash' : 'Yangi lavha'}</b>
        <button type="button" className="s3d-admin-x" onClick={onClose}>
          ✕
        </button>
      </div>
      <div className="s3d-admin-grid2">
        <label>
          <span>Matn</span>
          <input
            value={form.matn}
            onChange={(e) => setForm({ ...form, matn: e.target.value })}
            placeholder="Super narxlar"
          />
        </label>
        <label>
          <span>Rang</span>
          <select value={form.rang} onChange={(e) => setForm({ ...form, rang: e.target.value })}>
            <option value="red">Qizil</option>
            <option value="yellow">Sariq</option>
            <option value="dark">Qora</option>
          </select>
        </label>
        <label>
          <span>Tartib</span>
          <input
            value={form.tartib}
            onChange={(e) => setForm({ ...form, tartib: e.target.value })}
            inputMode="numeric"
          />
        </label>
      </div>
      {error && <p className="s3d-admin-error">{error}</p>}
      <div className="s3d-admin-formactions">
        <button type="submit" className="s3d-primary" disabled={busy}>
          {busy ? 'Saqlanmoqda…' : 'Saqlash'}
        </button>
        <button type="button" className="s3d-ghost" onClick={onClose}>
          Bekor qilish
        </button>
      </div>
    </form>
  );
}

/* ---------------------------------- sahifa --------------------------------- */

export default function StoreAdmin() {
  const [allowed, setAllowed] = useState(() => sessionStorage.getItem(KEY) === '1');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('boshqaruv');
  const [productForm, setProductForm] = useState(null);
  const [categoryForm, setCategoryForm] = useState(null);
  const [promoForm, setPromoForm] = useState(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [openOrder, setOpenOrder] = useState(null);

  const load = () => {
    setLoading(true);
    setError('');
    adminApi
      .get('/api/admin/store/bootstrap')
      .then((result) => setData(result))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (allowed) load();
  }, [allowed]);

  const categories = data?.categories || [];
  const products = data?.products || [];
  const catBySlug = useMemo(
    () => new Map(categories.map((c) => [c.slug, c])),
    [categories],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products
      .filter((p) => (filter === 'all' ? true : p.kategoriya === filter))
      .filter((p) => (q ? String(p.nom).toLowerCase().includes(q) : true))
      .slice(0, 220);
  }, [products, query, filter]);

  if (!allowed) return <PinGate onOk={() => setAllowed(true)} />;

  const stats = data?.stats;

  return (
    <div className="s3d-admin">
      <header className="s3d-admin-head">
        <div className="s3d-admin-brand">
          <img src="/logo.svg" alt="" />
          <div>
            <b>TEZ BOZOR · Admin</b>
            <span>3D do‘kon boshqaruvi</span>
          </div>
        </div>
        <div className="s3d-admin-headactions">
          <button type="button" className="s3d-ghost" onClick={load} disabled={loading}>
            {loading ? 'Yuklanmoqda…' : 'Yangilash'}
          </button>
          <Link to="/" className="s3d-primary">
            Do‘konga qaytish
          </Link>
        </div>
      </header>

      <nav className="s3d-admin-tabs">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            className={tab === item.key ? 'on' : ''}
            onClick={() => setTab(item.key)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {error && <div className="s3d-admin-alert">{error}</div>}

      {!data && loading && <div className="s3d-admin-loading">Ma’lumotlar yuklanmoqda…</div>}

      {data && tab === 'boshqaruv' && (
        <div className="s3d-admin-stack">
          <div className="s3d-stats">
            <div className="s3d-stat">
              <span>Bugungi savdo</span>
              <b>{faqatRaqam(stats?.bugun_savdo || 0)} so'm</b>
            </div>
            <div className="s3d-stat">
              <span>Bugungi buyurtmalar</span>
              <b>{stats?.bugun_buyurtma || 0}</b>
            </div>
            <div className="s3d-stat">
              <span>Jami buyurtmalar</span>
              <b>{stats?.jami_buyurtma || 0}</b>
            </div>
            <div className="s3d-stat accent">
              <span>Yangi buyurtmalar</span>
              <b>{stats?.yangi || 0}</b>
            </div>
          </div>

          <div className="s3d-admin-cols">
            <div className="s3d-admin-card">
              <div className="s3d-admin-cardhead">
                <b>Eng ko‘p sotilgan mahsulotlar</b>
              </div>
              {(stats?.top || []).map((row) => {
                const max = Math.max(...(stats.top || []).map((r) => r.qty), 1);
                return (
                  <div className="s3d-toprow" key={row.nom}>
                    <span>{row.nom}</span>
                    <div className="s3d-topbar">
                      <i style={{ width: `${(row.qty / max) * 100}%` }} />
                    </div>
                    <b>{row.qty} ta</b>
                  </div>
                );
              })}
              {!(stats?.top || []).length && <p className="s3d-admin-hint">Hali sotuv yo‘q.</p>}
            </div>

            <div className="s3d-admin-card">
              <div className="s3d-admin-cardhead">
                <b>Oxirgi buyurtmalar</b>
              </div>
              <table className="s3d-admin-table compact">
                <thead>
                  <tr>
                    <th>Chek</th>
                    <th>Mijoz</th>
                    <th>Jami</th>
                  </tr>
                </thead>
                <tbody>
                  {(stats?.oxirgi || []).map((order) => (
                    <tr key={order.id}>
                      <td>{order.raqam}</td>
                      <td>{order.ism || 'Mehmon'}</td>
                      <td>{faqatRaqam(order.jami)} so'm</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!(stats?.oxirgi || []).length && <p className="s3d-admin-hint">Buyurtma yo‘q.</p>}
            </div>
          </div>

          <div className="s3d-admin-card">
            <div className="s3d-admin-cardhead">
              <b>Do‘kon holati</b>
            </div>
            <div className="s3d-admin-meta">
              <div>
                <span>Mahsulotlar</span>
                <b>{products.length} ta</b>
              </div>
              <div>
                <span>Kategoriyalar</span>
                <b>{categories.length} ta</b>
              </div>
              <div>
                <span>Promo lavhalar</span>
                <b>{data.promoSigns.length} ta</b>
              </div>
              <div>
                <span>Kassir</span>
                <b>{data.cashier?.ism || '—'}</b>
              </div>
            </div>
          </div>
        </div>
      )}

      {data && tab === 'mahsulotlar' && (
        <div className="s3d-admin-stack">
          <div className="s3d-admin-toolbar">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Mahsulot qidirish…"
            />
            <select value={filter} onChange={(event) => setFilter(event.target.value)}>
              <option value="all">Barcha kategoriyalar</option>
              {categories.map((category) => (
                <option key={category.slug} value={category.slug}>
                  {category.nom}
                </option>
              ))}
            </select>
            <button type="button" className="s3d-primary" onClick={() => setProductForm({})}>
              + Mahsulot qo‘shish
            </button>
          </div>

          {productForm && (
            <ProductForm
              key={productForm.id || 'new'}
              initial={productForm}
              categories={categories}
              onClose={() => setProductForm(null)}
              onSaved={() => {
                setProductForm(null);
                load();
              }}
            />
          )}

          <div className="s3d-admin-card">
            <div className="s3d-admin-cardhead">
              <b>{filtered.length} ta mahsulot</b>
            </div>
            <div className="s3d-admin-tablewrap">
              <table className="s3d-admin-table">
                <thead>
                  <tr>
                    <th>Mahsulot</th>
                    <th>Kategoriya</th>
                    <th>Narx</th>
                    <th>Sklad</th>
                    <th>Javon</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((product) => {
                    const category = catBySlug.get(product.kategoriya);
                    return (
                      <tr key={product.id}>
                        <td>
                          <div className="s3d-admin-product">
                            <img src={productThumbUrl(product, category)} alt="" loading="lazy" />
                            <div>
                              <b>{product.nom}</b>
                              <span>{product.birlik || '1 dona'}</span>
                            </div>
                          </div>
                        </td>
                        <td>{category?.nom || product.kategoriya}</td>
                        <td>
                          <b>{faqatRaqam(product.narx)}</b>
                          {Number(product.eski_narx) > Number(product.narx) && (
                            <s>{faqatRaqam(product.eski_narx)}</s>
                          )}
                        </td>
                        <td>
                          <span className={`s3d-admin-tag ${Number(product.sklad) > 0 ? 'ok' : 'bad'}`}>
                            {Number(product.sklad) || 0}
                          </span>
                        </td>
                        <td>
                          {product.polka
                            ? `${product.polka.qator}/${product.polka.javon}/${product.polka.joy}`
                            : '—'}
                        </td>
                        <td>
                          <div className="s3d-admin-actions">
                            <button type="button" onClick={() => setProductForm(product)}>
                              Tahrirlash
                            </button>
                            <button
                              type="button"
                              className="danger"
                              onClick={async () => {
                                if (!window.confirm(`${product.nom} o‘chirilsinmi?`)) return;
                                try {
                                  await adminApi.del(`/api/admin/products/${product.id}`);
                                  load();
                                } catch (err) {
                                  setError(err.message);
                                }
                              }}
                            >
                              O‘chirish
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {data && tab === 'kategoriyalar' && (
        <div className="s3d-admin-stack">
          <div className="s3d-admin-toolbar">
            <b>{categories.length} ta kategoriya</b>
            <button type="button" className="s3d-primary" onClick={() => setCategoryForm({})}>
              + Kategoriya qo‘shish
            </button>
          </div>
          {categoryForm && (
            <CategoryForm
              key={categoryForm.slug || 'new'}
              initial={categoryForm}
              onClose={() => setCategoryForm(null)}
              onSaved={() => {
                setCategoryForm(null);
                load();
              }}
            />
          )}
          <div className="s3d-admin-card">
            <div className="s3d-admin-tablewrap">
              <table className="s3d-admin-table">
                <thead>
                  <tr>
                    <th>Kategoriya</th>
                    <th>Qator</th>
                    <th>Tartib</th>
                    <th>Mahsulotlar</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {categories.map((category) => {
                    const count = products.filter((p) => p.kategoriya === category.slug).length;
                    return (
                      <tr key={category.slug}>
                        <td>
                          <div className="s3d-admin-cat">
                            <i style={{ background: category.rang }} />
                            <div>
                              <b>{category.nom}</b>
                              <span>{category.qisqa}</span>
                            </div>
                          </div>
                        </td>
                        <td>{category.qator}</td>
                        <td>{category.tartib}</td>
                        <td>{count} ta</td>
                        <td>
                          <div className="s3d-admin-actions">
                            <button type="button" onClick={() => setCategoryForm(category)}>
                              Tahrirlash
                            </button>
                            <button
                              type="button"
                              className="danger"
                              onClick={async () => {
                                if (!window.confirm(`${category.nom} o‘chirilsinmi?`)) return;
                                try {
                                  await adminApi.del(
                                    `/api/admin/store/categories/${category.slug}`,
                                  );
                                  load();
                                } catch (err) {
                                  setError(err.message);
                                }
                              }}
                            >
                              O‘chirish
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {data && tab === 'promo' && (
        <div className="s3d-admin-stack">
          <div className="s3d-admin-toolbar">
            <b>{data.promoSigns.length} ta lavha</b>
            <button type="button" className="s3d-primary" onClick={() => setPromoForm({})}>
              + Lavha qo‘shish
            </button>
          </div>
          {promoForm && (
            <PromoForm
              key={promoForm.id || 'new'}
              initial={promoForm}
              onClose={() => setPromoForm(null)}
              onSaved={() => {
                setPromoForm(null);
                load();
              }}
            />
          )}
          <div className="s3d-admin-card">
            <table className="s3d-admin-table">
              <thead>
                <tr>
                  <th>Matn</th>
                  <th>Rang</th>
                  <th>Tartib</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.promoSigns.map((sign) => (
                  <tr key={sign.id}>
                    <td>
                      <b>{sign.matn}</b>
                    </td>
                    <td>
                      <span className={`s3d-promo-dot ${sign.rang}`} />
                      {sign.rang}
                    </td>
                    <td>{sign.tartib}</td>
                    <td>
                      <div className="s3d-admin-actions">
                        <button type="button" onClick={() => setPromoForm(sign)}>
                          Tahrirlash
                        </button>
                        <button
                          type="button"
                          className="danger"
                          onClick={async () => {
                            if (!window.confirm('Lavha o‘chirilsinmi?')) return;
                            try {
                              await adminApi.del(`/api/admin/store/promo/${sign.id}`);
                              load();
                            } catch (err) {
                              setError(err.message);
                            }
                          }}
                        >
                          O‘chirish
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {data && tab === 'buyurtmalar' && (
        <div className="s3d-admin-stack">
          <div className="s3d-admin-toolbar">
            <b>{data.orders.length} ta buyurtma</b>
          </div>
          <div className="s3d-admin-card">
            <div className="s3d-admin-tablewrap">
              <table className="s3d-admin-table">
                <thead>
                  <tr>
                    <th>Chek</th>
                    <th>Sana</th>
                    <th>Mijoz</th>
                    <th>Mahsulot</th>
                    <th>Jami</th>
                    <th>To‘lov</th>
                    <th>Holat</th>
                  </tr>
                </thead>
                <tbody>
                  {data.orders.map((order) => (
                    <Fragment key={order.id}>
                      <tr>
                        <td>
                          <button
                            type="button"
                            className="s3d-admin-link"
                            onClick={() => setOpenOrder(openOrder === order.id ? null : order.id)}
                          >
                            {order.raqam}
                          </button>
                        </td>
                        <td>{sanaVaqt(order.created_at)}</td>
                        <td>
                          <b>{order.ism || 'Mehmon'}</b>
                          <br />
                          <span className="s3d-admin-muted">{order.telefon || '—'}</span>
                        </td>
                        <td>{(order.items || []).reduce((sum, i) => sum + i.qty, 0)} ta</td>
                        <td>
                          <b>{faqatRaqam(order.jami)} so'm</b>
                        </td>
                        <td>{order.tolov_nom || order.tolov || '—'}</td>
                        <td>
                          <select
                            value={order.holat}
                            onChange={async (event) => {
                              const holat = event.target.value;
                              try {
                                await adminApi.patch(`/api/admin/orders/${order.id}`, { holat });
                                load();
                              } catch (err) {
                                setError(err.message);
                              }
                            }}
                          >
                            {!STATUSES.some((status) => status.key === order.holat) && (
                              <option value={order.holat}>{order.holat}</option>
                            )}
                            {STATUSES.map((status) => (
                              <option key={status.key} value={status.key}>
                                {status.label}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                      {openOrder === order.id && (
                        <tr key={`${order.id}-items`} className="s3d-admin-orderitems">
                          <td colSpan={7}>
                            <div className="s3d-admin-items">
                              {(order.items || []).map((item, index) => (
                                <div key={`${item.id}-${index}`}>
                                  <span>{item.nom}</span>
                                  <b>
                                    {item.qty} × {faqatRaqam(item.narx)}
                                  </b>
                                </div>
                              ))}
                              {order.manzil && <p>Manzil: {order.manzil}</p>}
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
            {data.orders.length === 0 && (
              <p className="s3d-admin-hint">Hali buyurtma yo‘q. Do‘konda kassada xarid qiling.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
