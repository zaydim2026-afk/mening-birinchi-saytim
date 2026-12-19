import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ornatilganmi, ornatishTaklifiniOl } from '../pwa.js';

const KORISH_MS = 3000;
const CHIQISH_MS = 450;

export default function SplashScreen() {
  const { pathname } = useLocation();
  const [yoriq, setYoriq] = useState(false);
  const [yopilmoqda, setYopilmoqda] = useState(false);
  const [yopildi, setYopildi] = useState(false);

  // Mijoz 3 soniya logotipni ko'radi, keyin "logotipni bosing" yozuvi chiqadi.
  useEffect(() => {
    const t = setTimeout(() => setYoriq(true), KORISH_MS);
    return () => clearTimeout(t);
  }, []);

  // Admin panelga splash chiqmaydi.
  if (pathname.startsWith('/admin') || yopildi) return null;

  const dokonniOchish = () => {
    setYopilmoqda(true);
    setTimeout(() => setYopildi(true), CHIQISH_MS);
  };

  const logoBosildi = async () => {
    if (!yoriq) return;
    // Ilova o'rnatilgan bo'lsa — to'g'ridan-to'g'ri do'kon.
    if (ornatilganmi()) {
      dokonniOchish();
      return;
    }
    const taklif = ornatishTaklifiniOl();
    if (taklif) {
      try {
        await taklif.prompt();
        await taklif.userChoice;
      } catch {
        /* rad etildi yoki brauzer bekor qildi — baribir do'kon ochiladi */
      }
    }
    dokonniOchish();
  };

  return (
    <div className={`splash${yopilmoqda ? ' splash-out' : ''}`} role="dialog" aria-label="TEZ BOZOR 24/7">
      <button
        type="button"
        className="splash-logo"
        onClick={logoBosildi}
        disabled={!yoriq}
        aria-label={yoriq ? 'Kirish uchun logotipni bosing' : 'TEZ BOZOR 24/7'}
      >
        <img src="/logo-big.webp" alt="NOK supermarket logotipi" />
      </button>
      <p className="splash-hi">XUSH KELIBSIZ</p>
      <p className="splash-name">TEZ BOZOR 24/7</p>
      <p className={`splash-hint${yoriq ? ' on' : ''}`}>Kirish uchun logotipni bosing</p>
    </div>
  );
}
