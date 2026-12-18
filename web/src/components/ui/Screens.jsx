import { useEffect, useState } from 'react';
import { useStore } from '../../store/useStore.js';
import { sound } from '../../lib/sound.js';

export function LoadingScreen() {
  const ready = useStore((s) => s.ready);
  const loadError = useStore((s) => s.loadError);
  const load = useStore((s) => s.load);
  const [progress, setProgress] = useState(8);

  useEffect(() => {
    const timer = setInterval(() => {
      setProgress((value) => (value >= 92 ? value : value + Math.random() * 9));
    }, 180);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!ready) return undefined;
    setProgress(100);
    const timer = setTimeout(() => useStore.setState({ phase: 'start' }), 420);
    return () => clearTimeout(timer);
  }, [ready]);

  return (
    <div className="s3d-screen s3d-loading">
      <div className="s3d-loading-card">
        <img src="/logo.svg" alt="TEZ BOZOR" className="s3d-logo" />
        <h1>TEZ BOZOR</h1>
        <p className="s3d-slogan">30 daqiqada eshigingda</p>
        <div className="s3d-progress">
          <span style={{ width: `${Math.min(100, progress)}%` }} />
        </div>
        <div className="s3d-loading-row">
          <span>{loadError ? 'Xatolik yuz berdi' : 'Do‘kon yuklanmoqda...'}</span>
          <b>{Math.round(Math.min(100, progress))}%</b>
        </div>
        {loadError && (
          <div className="s3d-loaderror">
            <p>{loadError}</p>
            <button type="button" className="s3d-primary" onClick={() => load()}>
              Qayta urinish
            </button>
          </div>
        )}
        <div className="s3d-loading-badges">
          <span>3D do‘kon</span>
          <span>1-bosqich</span>
          <span>Demo</span>
        </div>
      </div>
    </div>
  );
}

export function StartScreen() {
  const start = useStore((s) => s.start);
  const storeName = useStore((s) => s.storeName);
  const products = useStore((s) => s.products);
  const isTouch =
    typeof window !== 'undefined' &&
    (window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0);

  const enter = () => {
    sound.init();
    start();
    if (!isTouch) {
      window.dispatchEvent(new Event('tezbozor:lock'));
    }
  };

  return (
    <div className="s3d-screen s3d-start">
      <div className="s3d-start-glow" />
      <div className="s3d-start-card">
        <div className="s3d-start-brand">
          <img src="/logo.svg" alt="" className="s3d-logo" />
          <div>
            <span className="s3d-start-kicker">Virtual supermarket</span>
            <h1>{storeName}</h1>
            <p>30 daqiqada eshigingda</p>
          </div>
        </div>

        <button type="button" className="s3d-enter" onClick={enter}>
          <span>Do‘konga kirish</span>
          <small>3D xarid · {products.length} mahsulot</small>
        </button>

        <div className="s3d-hintpanel">
          {isTouch ? (
            <>
              <div className="s3d-hintrow">
                <kbd>Joystick</kbd>
                <span>Chap joystick – yurish</span>
              </div>
              <div className="s3d-hintrow">
                <kbd>Suring</kbd>
                <span>Ekranni surish – qarash</span>
              </div>
              <div className="s3d-hintrow">
                <kbd>Bosing</kbd>
                <span>Mahsulotga bosing – savatga</span>
              </div>
            </>
          ) : (
            <>
              <div className="s3d-hintrow">
                <kbd>W</kbd>
                <kbd>A</kbd>
                <kbd>S</kbd>
                <kbd>D</kbd>
                <span>– yurish</span>
              </div>
              <div className="s3d-hintrow">
                <kbd>Sichqoncha</kbd>
                <span>– qarash</span>
              </div>
              <div className="s3d-hintrow">
                <kbd>Chap tugma</kbd>
                <span>– mahsulot olish</span>
              </div>
              <div className="s3d-hintrow">
                <kbd>E</kbd>
                <span>– kassa</span>
              </div>
            </>
          )}
        </div>

        <p className="s3d-start-note">
          Demo rejim: pul yechilmaydi, karta ma’lumotlari so‘ralmaydi.
        </p>
      </div>
    </div>
  );
}
