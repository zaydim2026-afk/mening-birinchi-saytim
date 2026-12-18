import { Suspense } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { useStore } from '../../store/useStore.js';
import Player from './Player.jsx';
import Environment from './Environment.jsx';
import Shelf from './Shelf.jsx';
import Product from './Product.jsx';
import Cashier from './Cashier.jsx';
import Cart3D from './Cart.jsx';
import RoutePath from './RoutePath.jsx';

export default function Store3D() {
  const products = useStore((s) => s.products);
  const categories = useStore((s) => s.categories);
  const promoSigns = useStore((s) => s.promoSigns);
  const quality = useStore((s) => s.settings.quality);

  const isMobile =
    typeof window !== 'undefined' &&
    (window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 900);
  const dpr = isMobile
    ? [1, 1.5]
    : quality === 'low'
      ? [1, 1]
      : quality === 'medium'
        ? [1, 1.5]
        : [1, 2];
  const shadows = quality !== 'low' && !isMobile;

  return (
    <Canvas
      className="s3d-canvas"
      shadows={shadows}
      dpr={dpr}
      camera={{ fov: 68, near: 0.08, far: 130, position: [0, 1.65, 27] }}
      gl={{ antialias: quality !== 'low', powerPreference: 'high-performance', alpha: false }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.1;
        gl.outputColorSpace = THREE.SRGBColorSpace;
      }}
    >
      <color attach="background" args={['#dfe7ee']} />
      <fog attach="fog" args={['#dfe7ee', 24, 68]} />
      <ambientLight intensity={0.85} />
      <hemisphereLight args={['#ffffff', '#c4ccd4', 0.6]} />
      <directionalLight
        position={[10, 18, 16]}
        intensity={1.6}
        castShadow={shadows}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-28}
        shadow-camera-right={28}
        shadow-camera-top={28}
        shadow-camera-bottom={-28}
        shadow-camera-near={1}
        shadow-camera-far={80}
        shadow-bias={-0.0008}
      />
      <Suspense fallback={null}>
        <Environment promoSigns={promoSigns} />
        <Shelf categories={categories} />
        <Product products={products} categories={categories} />
        <Cashier />
        <Cart3D />
        <RoutePath />
        <Player />
      </Suspense>
    </Canvas>
  );
}
