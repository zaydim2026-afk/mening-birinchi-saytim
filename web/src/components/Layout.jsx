import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useStore } from '../store/StoreContext.jsx';
import {
  CartIcon,
  GridIcon,
  HomeIcon,
  SearchIcon,
  UserIcon,
  ClockIcon,
  TruckIcon,
} from './Icons.jsx';

function Brand() {
  return (
    <Link to="/" className="brand" aria-label="TEZ BOZOR 24/7 bosh sahifa">
      <img src="/logo.png" alt="NOK" width="40" height="40" />
      <span>
        <span className="brand-name">
          TEZ <span>BOZOR</span> 24/7
        </span>
        <span className="brand-sub">30 daqiqada eshigingda</span>
      </span>
    </Link>
  );
}

function SearchBar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [qiymat, setQiymat] = useState('');

  useEffect(() => {
    if (location.pathname !== '/katalog') setQiymat('');
  }, [location.pathname]);

  const yuborish = (e) => {
    e.preventDefault();
    const q = qiymat.trim();
    navigate(q ? `/katalog?q=${encodeURIComponent(q)}` : '/katalog');
  };

  return (
    <form className="search" onSubmit={yuborish} role="search">
      <SearchIcon size={20} />
      <input
        value={qiymat}
        onChange={(e) => setQiymat(e.target.value)}
        placeholder="Mahsulot qidirish: JACOBS, CURTIS, TESS…"
        aria-label="Mahsulot qidirish"
      />
      {qiymat && (
        <button type="button" onClick={() => setQiymat('')} aria-label="Tozalash">
          ✕
        </button>
      )}
    </form>
  );
}

export default function Layout() {
  const { savatSoni } = useStore();
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }, [pathname]);

  return (
    <>
      <header className="hdr">
        <div className="hdr-in">
          <div className="hdr-row">
            <Brand />
            <div className="hdr-spacer" />
            <span className="speed-pill">
              <TruckIcon size={16} /> 30 daqiqada
            </span>
            <Link to="/savat" className="icon-btn" id="cart-target" aria-label="Savat">
              <CartIcon size={22} />
              {savatSoni > 0 && <span className="badge">{savatSoni}</span>}
            </Link>
          </div>
          {/* Bosh sahifada alohida jonli qidiruv bor — takrorlanmasin */}
          {pathname !== '/' && <SearchBar />}
        </div>
      </header>

      <main className="shell">
        <Outlet />
      </main>

      <nav className="bnav" aria-label="Asosiy navigatsiya">
        <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>
          <HomeIcon size={21} /> Bosh
        </NavLink>
        <NavLink to="/katalog" className={({ isActive }) => (isActive ? 'active' : '')}>
          <GridIcon size={21} /> Katalog
        </NavLink>
        <NavLink to="/savat" className={({ isActive }) => (isActive ? 'active' : '')}>
          <CartIcon size={21} /> Savat
          {savatSoni > 0 && <span className="badge">{savatSoni}</span>}
        </NavLink>
        <NavLink to="/buyurtmalar" className={({ isActive }) => (isActive ? 'active' : '')}>
          <ClockIcon size={21} /> Buyurtma
        </NavLink>
        <NavLink to="/profil" className={({ isActive }) => (isActive ? 'active' : '')}>
          <UserIcon size={21} /> Profil
        </NavLink>
        <Link
          to="/admin"
          className={`bnav-admin ${pathname.startsWith('/admin') ? 'active' : ''}`}
          aria-label="Admin panel"
        >
          <img src="/admin-icon-192.png" alt="" width="21" height="21" />
          ADMIN
        </Link>
      </nav>
    </>
  );
}
