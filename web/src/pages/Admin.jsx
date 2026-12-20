import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftIcon, ChevronRightIcon } from '../components/Icons.jsx';
import { adminApi, adminToken, setAdminToken } from '../lib/api.js';
import { ADMIN_BOLIMLAR, bolimKorinadi } from '../lib/adminSections.js';
import ProductAdmin from './admin/ProductAdmin.jsx';
import AdminOrders from './admin/AdminOrders.jsx';
import AdminDashboard from './admin/AdminDashboard.jsx';
import AdminSettings from './admin/AdminSettings.jsx';
import AdminSklad from './admin/AdminSklad.jsx';
import AdminBanner from './admin/AdminBanner.jsx';
import AdminMarquee from './admin/AdminMarquee.jsx';
import AdminCards from './admin/AdminCards.jsx';
import AdminCouriers from './admin/AdminCouriers.jsx';
import AdminDelivery from './admin/AdminDelivery.jsx';
import AdminReviews from './admin/AdminReviews.jsx';
import AdminAdmins from './admin/AdminAdmins.jsx';

const BOLIMLAR = {
  mahsulotlar: ProductAdmin,
  buyurtmalar: AdminOrders,
  sklad: AdminSklad,
  kartalar: AdminCards,
  kuryerlar: AdminCouriers,
  yetkazish: AdminDelivery,
  banner: AdminBanner,
  marquee: AdminMarquee,
  hisobot: AdminDashboard,
  sozlamalar: AdminSettings,
  otzivlar: AdminReviews,
  adminlar: AdminAdmins,
};

/** Parol serverdagi hash bilan tekshiriladi — kodda saqlanmaydi. */
function Kirish({ onKirgan }) {
  const [parol, setParol] = useState('');
  const [xato, setXato] = useState('');
  const [busy, setBusy] = useState(false);

  const yubor = async (e) => {
    e.preventDefault();
    if (!parol.trim()) {
      setXato('Parolni kiriting');
      return;
    }
    setBusy(true);
    setXato('');
    try {
      const res = await adminApi.post('/api/admin/login', { parol: parol.trim() });
      setAdminToken(res.token);
      onKirgan(res.admin);
    } catch (err) {
      setXato(err.message);
      setParol('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <div className="adm-card adm-kirish">
        <img src="/admin-logo.png" alt="NOK ADMIN" className="adm-kirish-logo" />
        <b style={{ fontSize: 16 }}>Admin panel</b>
        <p className="hint" style={{ margin: '6px 0 12px' }}>
          Parolni kiriting
        </p>
        <form onSubmit={yubor} className="form">
          <label className="field">
            <span>Parol</span>
            <input
              type="password"
              value={parol}
              onChange={(e) => setParol(e.target.value)}
              placeholder="••••"
              autoFocus
            />
          </label>
          {xato && <div className="notice">{xato}</div>}
          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Tekshirilmoqda…' : 'Kirish'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function Admin() {
  const [admin, setAdmin] = useState(null);
  const [tekshirilmoqda, setTekshirilmoqda] = useState(Boolean(adminToken()));
  const [tab, setTab] = useState('mahsulotlar');

  useEffect(() => {
    if (!adminToken()) return;
    adminApi
      .get('/api/admin/me')
      .then((res) => setAdmin(res.admin))
      .catch(() => setAdmin(null))
      .finally(() => setTekshirilmoqda(false));
  }, []);

  // Token muddati tugasa yoki chiqilsa — qayta parol so'raladi.
  useEffect(() => {
    const chiq = () => setAdmin(null);
    window.addEventListener('tezbozor:admin-chiqish', chiq);
    return () => window.removeEventListener('tezbozor:admin-chiqish', chiq);
  }, []);

  // Ruxsati yo'q bo'lim ochiq qolmasin.
  useEffect(() => {
    if (!admin || bolimKorinadi(admin, tab)) return;
    const birinchi = ADMIN_BOLIMLAR.find((b) => bolimKorinadi(admin, b.kalit));
    if (birinchi) setTab(birinchi.kalit);
  }, [admin, tab]);

  const chiqish = async () => {
    try {
      await adminApi.post('/api/admin/logout', {});
    } catch {
      // token allaqachon yaroqsiz bo'lsa ham chiqamiz
    }
    setAdminToken('');
    setAdmin(null);
  };

  if (tekshirilmoqda) {
    return (
      <div className="page">
        <p className="hint center mt20">Tekshirilmoqda…</p>
      </div>
    );
  }

  if (!admin) return <Kirish onKirgan={setAdmin} />;

  const korinadigan = ADMIN_BOLIMLAR.filter((b) => bolimKorinadi(admin, b.kalit));
  const Komponent = BOLIMLAR[tab];

  return (
    <div className="page">
      <div className="adm-top">
        <img src="/admin-logo.png" alt="NOK ADMIN" className="adm-logo" width="46" height="46" />
        <div className="adm-top-title">
          <h1 className="page-title">Admin panel</h1>
          <p className="page-sub">
            {admin.ism} · {admin.asosiy ? 'Asosiy admin' : 'Admin'}
          </p>
        </div>
        <div className="adm-top-actions">
          <button type="button" className="btn btn-ghost adm-btn" onClick={chiqish}>
            Chiqish
          </button>
          <Link to="/" className="btn btn-ghost adm-btn">
            <ArrowLeftIcon size={18} /> Bosh sahifa
          </Link>
        </div>
      </div>

      <nav className="adm-menu" aria-label="Admin bo‘limlari">
        {korinadigan.map((b) => (
          <button
            key={b.kalit}
            type="button"
            className={`adm-menu-item ${tab === b.kalit ? 'on' : ''}`}
            onClick={() => setTab(b.kalit)}
          >
            <span>{b.nom}</span>
            <ChevronRightIcon size={16} className="chev" />
          </button>
        ))}
      </nav>

      {Komponent && <Komponent admin={admin} />}
    </div>
  );
}
