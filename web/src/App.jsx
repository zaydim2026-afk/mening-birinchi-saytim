import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Empty from './components/Empty.jsx';
import Catalog from './pages/Catalog.jsx';
import ProductPage from './pages/ProductPage.jsx';
import Cart from './pages/Cart.jsx';
import Checkout from './pages/Checkout.jsx';
import Orders from './pages/Orders.jsx';
import Discounts from './pages/Discounts.jsx';
import Favorites from './pages/Favorites.jsx';
import Profile from './pages/Profile.jsx';
import Courier from './pages/Courier.jsx';
import StoreAdmin from './pages/StoreAdmin.jsx';
import { BoxIcon } from './components/Icons.jsx';

function NotFound() {
  return (
    <Empty
      icon={<BoxIcon size={34} />}
      title="Sahifa topilmadi"
      text="Bu sahifa mavjud emas yoki ko’chirilgan."
      action="Bosh sahifaga"
      to="/"
    />
  );
}

export default function App() {
  return (
    <Routes>
      {/* Admin panel — PIN bilan himoyalangan */}
      <Route path="/admin" element={<StoreAdmin />} />

      {/* Kuryer sahifasi — admin panelidan alohida, PIN siz */}
      <Route path="/kuryer" element={<Courier />} />

      <Route element={<Layout />}>
        {/* Bosh sahifa — oddiy do'kon: kategoriyalar, mahsulotlar, savat */}
        <Route path="/" element={<Catalog />} />
        <Route path="/katalog" element={<Catalog />} />
        <Route path="/katalog/:slug" element={<Catalog />} />
        <Route path="/mahsulot/:id" element={<ProductPage />} />
        <Route path="/savat" element={<Cart />} />
        <Route path="/buyurtma" element={<Checkout />} />
        <Route path="/buyurtmalar" element={<Orders />} />
        <Route path="/chegirmalar" element={<Discounts />} />
        <Route path="/sevimlilar" element={<Favorites />} />
        <Route path="/profil" element={<Profile />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
