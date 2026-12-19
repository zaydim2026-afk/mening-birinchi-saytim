import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftIcon } from '../components/Icons.jsx';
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

const TABS = [
  { kalit: 'mahsulotlar', nom: 'Mahsulotlar' },
  { kalit: 'buyurtmalar', nom: 'Buyurtmalar' },
  { kalit: 'sklad', nom: 'Sklad' },
  { kalit: 'kartalar', nom: 'To‘lov kartalari' },
  { kalit: 'kuryerlar', nom: 'Kuryerlar' },
  { kalit: 'yetkazish', nom: 'Yetkazib berish' },
  { kalit: 'banner', nom: 'Banner / Reklama' },
  { kalit: 'marquee', nom: 'Chegirma qatori' },
  { kalit: 'hisobot', nom: 'Kunlik hisobot' },
  { kalit: 'sozlamalar', nom: 'Sozlamalar' },
];

const PIN = '1234';
const PIN_KEY = 'tezbozor_admin_pin_ok';

export default function Admin() {
  const [tab, setTab] = useState('mahsulotlar');
  const [ruxsat, setRuxsat] = useState(() => sessionStorage.getItem(PIN_KEY) === '1');
  const [pin, setPin] = useState('');
  const [xato, setXato] = useState('');

  const kirish = (e) => {
    e.preventDefault();
    if (pin.trim() !== PIN) {
      setXato('PIN noto‘g‘ri');
      setPin('');
      return;
    }
    sessionStorage.setItem(PIN_KEY, '1');
    setXato('');
    setRuxsat(true);
  };

  if (!ruxsat) {
    return (
      <div className="page">
        <div className="adm-card" style={{ maxWidth: 360, margin: '48px auto' }}>
          <b style={{ fontSize: 16 }}>Admin panel</b>
          <p className="hint" style={{ margin: '6px 0 12px' }}>
            PIN kodni kiriting
          </p>
          <form onSubmit={kirish} className="form">
            <label className="field">
              <span>PIN</span>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="••••"
                autoFocus
              />
            </label>
            {xato && <div className="notice">{xato}</div>}
            <button type="submit" className="btn btn-primary btn-block">
              Kirish
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="adm-top">
        <img src="/logo.png" alt="NOK" className="adm-logo" width="46" height="46" />
        <div className="adm-top-title">
          <h1 className="page-title">Admin panel</h1>
          <p className="page-sub">TEZ BOZOR 24/7 boshqaruvi</p>
        </div>
        <div className="adm-top-actions">
          <Link to="/" className="btn btn-ghost adm-btn">
            <ArrowLeftIcon size={18} /> Bosh sahifaga qaytish
          </Link>
        </div>
      </div>

      <div className="adm-tabs">
        {TABS.map((t) => (
          <button
            key={t.kalit}
            type="button"
            className={`chip ${tab === t.kalit ? 'on' : ''}`}
            onClick={() => setTab(t.kalit)}
          >
            {t.nom}
          </button>
        ))}
      </div>

      {tab === 'mahsulotlar' && <ProductAdmin />}
      {tab === 'buyurtmalar' && <AdminOrders />}
      {tab === 'sklad' && <AdminSklad />}
      {tab === 'kartalar' && <AdminCards />}
      {tab === 'kuryerlar' && <AdminCouriers />}
      {tab === 'yetkazish' && <AdminDelivery />}
      {tab === 'banner' && <AdminBanner />}
      {tab === 'marquee' && <AdminMarquee />}
      {tab === 'hisobot' && <AdminDashboard />}
      {tab === 'sozlamalar' && <AdminSettings />}
    </div>
  );
}
