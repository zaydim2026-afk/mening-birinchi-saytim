import { useEffect, useState } from 'react';
import { useStore } from '../../store/useStore.js';
import Minimap from './Minimap.jsx';
import Joystick from './Joystick.jsx';

function IconSearch() {
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2.2">
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.5 15.5 21 21" strokeLinecap="round" />
    </svg>
  );
}

function IconSettings() {
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.2 5.2l2.1 2.1M16.7 16.7l2.1 2.1M18.8 5.2l-2.1 2.1M7.3 16.7l-2.1 2.1" strokeLinecap="round" />
    </svg>
  );
}

function IconFullscreen() {
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2.2">
      <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconSound({ muted }) {
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 9h4l5-4v14l-5-4H4z" strokeLinejoin="round" />
      {muted ? (
        <path d="M17 9l4 6M21 9l-4 6" strokeLinecap="round" />
      ) : (
        <path d="M17 8.5a5 5 0 0 1 0 7M19.5 6a8 8 0 0 1 0 12" strokeLinecap="round" />
      )}
    </svg>
  );
}

function IconCart() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h8.2a2 2 0 0 0 2-1.6L21 8H6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="9.5" cy="20" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="17.5" cy="20" r="1.4" fill="currentColor" stroke="none" />
    </svg>
  );
}

export default function Hud() {
  const settings = useStore((s) => s.settings);
  const setSetting = useStore((s) => s.setSetting);
  const cart = useStore((s) => s.cart);
  const nearKassa = useStore((s) => s.nearKassa);
  const hoveredId = useStore((s) => s.hoveredId);
  const openCart = useStore((s) => s.openCart);
  const openSearch = useStore((s) => s.openSearch);
  const openSettings = useStore((s) => s.openSettings);
  const openKassa = useStore((s) => s.openKassa);
  const toast = useStore((s) => s.toast);
  const cartOpen = useStore((s) => s.cartOpen);
  const searchOpen = useStore((s) => s.searchOpen);
  const settingsOpen = useStore((s) => s.settingsOpen);
  const kassaOpen = useStore((s) => s.kassaOpen);
  const receiptOpen = useStore((s) => s.receiptOpen);
  const realFormOpen = useStore((s) => s.realFormOpen);
  const [locked, setLocked] = useState(false);

  const isTouch =
    typeof window !== 'undefined' &&
    (window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0);
  const count = cart.reduce((sum, row) => sum + row.qty, 0);
  const overlayOpen = cartOpen || searchOpen || settingsOpen || kassaOpen || receiptOpen || realFormOpen;

  useEffect(() => {
    const onChange = () => setLocked(Boolean(document.pointerLockElement));
    document.addEventListener('pointerlockchange', onChange);
    onChange();
    return () => document.removeEventListener('pointerlockchange', onChange);
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  };

  let hint = 'W A S D – yurish · Sichqoncha – qarash · Chap tugma – mahsulot olish · E – kassa';
  if (isTouch) hint = 'Chap joystick – yurish · Ekranni suring – qarash · Mahsulotga bosing';
  if (hoveredId) hint = isTouch ? 'Mahsulotga bosing – savatga' : 'Bosing – savatga · Q – olib tashlash';
  else if (nearKassa && count > 0) hint = isTouch ? 'Kassa yonidasiz – "Kassaga" tugmasini bosing' : 'E – kassa';

  return (
    <div className={`s3d-hud ${isTouch ? 'touch' : ''}`}>
      <div className="s3d-topleft" data-ui="1">
        <div className="s3d-topbtns">
          <button type="button" className="s3d-iconbtn" onClick={openSearch} title="Qidiruv" aria-label="Qidiruv">
            <IconSearch />
          </button>
          <button type="button" className="s3d-iconbtn" onClick={openSettings} title="Sozlamalar" aria-label="Sozlamalar">
            <IconSettings />
          </button>
          <button type="button" className="s3d-iconbtn" onClick={toggleFullscreen} title="To‘liq ekran" aria-label="To‘liq ekran">
            <IconFullscreen />
          </button>
          <button
            type="button"
            className={`s3d-iconbtn ${settings.sound ? '' : 'muted'}`}
            onClick={() => setSetting('sound', !settings.sound)}
            title={settings.sound ? 'Ovozni o‘chirish' : 'Ovozni yoqish'}
            aria-label="Ovoz"
          >
            <IconSound muted={!settings.sound} />
          </button>
        </div>
        <Minimap />
      </div>

      <button type="button" className="s3d-cartbtn" onClick={openCart} data-ui="1" aria-label="Savat">
        <IconCart />
        <span>Savat</span>
        {count > 0 && <b className="s3d-cartbadge">{count}</b>}
      </button>

      {!overlayOpen && <div className="s3d-crosshair" aria-hidden="true" />}

      {!isTouch && !locked && !overlayOpen && (
        <button
          type="button"
          className="s3d-resume"
          data-ui="1"
          onClick={() => window.dispatchEvent(new Event('tezbozor:lock'))}
        >
          Davom etish uchun bosing
        </button>
      )}

      {!overlayOpen && <div className="s3d-hintbar">{hint}</div>}

      {isTouch && nearKassa && count > 0 && !overlayOpen && (
        <button type="button" className="s3d-kassabtn" data-ui="1" onClick={openKassa}>
          Kassaga
        </button>
      )}

      {isTouch && <Joystick />}

      {toast && (
        <div className="s3d-toast" data-ui="1">
          {toast.text}
        </div>
      )}
    </div>
  );
}
