import { useEffect, useMemo, useState } from 'react';
import { useStore } from '../store/useStore.js';
import { sound } from '../lib/sound.js';
import Store3D from '../components/store/Store3D.jsx';
import Hud from '../components/ui/Hud.jsx';
import PriceTag from '../components/ui/PriceTag.jsx';
import FlyLayer from '../components/ui/FlyLayer.jsx';
import Modals from '../components/ui/Modals.jsx';
import KassaOverlay from '../components/ui/KassaOverlay.jsx';
import Receipt from '../components/ui/Receipt.jsx';
import RealOrderForm from '../components/ui/RealOrderForm.jsx';
import Catalog2D from '../components/ui/Catalog2D.jsx';
import ErrorBoundary from '../components/ui/ErrorBoundary.jsx';
import { LoadingScreen, StartScreen } from '../components/ui/Screens.jsx';

function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl')),
    );
  } catch {
    return false;
  }
}

export default function Store() {
  const phase = useStore((s) => s.phase);
  const settings = useStore((s) => s.settings);
  const [crashed, setCrashed] = useState(false);
  const webgl = useMemo(() => supportsWebGL(), []);
  // WebGL ishlamasa yoki foydalanuvchi xohlasa: /?2d=1 — oddiy katalog.
  const force2D = useMemo(
    () => new URLSearchParams(window.location.search).get('2d') === '1',
    [],
  );

  useEffect(() => {
    const state = useStore.getState();
    // Admin o'zgarishlari qaytib kelganda darhol ko'rinsin.
    state.load(state.ready);
  }, []);

  useEffect(() => {
    sound.setEnabled(settings.sound);
    sound.setVolumes(settings.volumes);
    sound.setMusicEnabled(settings.music);
  }, [settings.sound, settings.music, settings.volumes]);

  useEffect(() => {
    if (phase === 'playing') sound.startScene();
    else sound.stopScene();
  }, [phase]);

  useEffect(
    () => () => {
      sound.stopScene();
    },
    [],
  );

  const fallback = !webgl || crashed || force2D;

  return (
    <div className={`s3d-root ${fallback ? 'is-fallback' : ''}`}>
      {!fallback && (
        <ErrorBoundary onError={() => setCrashed(true)} fallback={null}>
          <Store3D />
        </ErrorBoundary>
      )}

      {phase === 'playing' && fallback && <Catalog2D />}

      {phase === 'playing' && !fallback && (
        <>
          <Hud />
          <PriceTag />
          <FlyLayer />
          <Modals />
          <KassaOverlay />
          <Receipt />
          <RealOrderForm />
        </>
      )}

      {phase === 'loading' && <LoadingScreen />}
      {phase === 'start' && <StartScreen />}

      <div className="s3d-portrait">
        <div className="s3d-portrait-icon">📱</div>
        <b>Telefonni yotiqqa buring</b>
        <p>3D do‘kon gorizontal ekranda yaxshiroq ishlaydi.</p>
      </div>
    </div>
  );
}
