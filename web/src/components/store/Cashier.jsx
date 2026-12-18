import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useStore } from '../../store/useStore.js';
import { checkoutSignTexture, bubbleTexture, badgeTexture } from '../../three/textures.js';

function CashierCharacter() {
  const cashier = useStore((s) => s.cashier);
  const thanked = useStore((s) => Boolean(s.scan?.thanked));
  const bodyRef = useRef(null);
  const headRef = useRef(null);
  const armRef = useRef(null);
  const bubbleRef = useRef(null);
  const badge = useMemo(
    () => badgeTexture(cashier?.ism || 'Kassir', cashier?.id || 'K-01'),
    [cashier?.ism, cashier?.id],
  );
  const bubble = useMemo(() => bubbleTexture('Rahmat!'), []);

  useFrame(({ clock, camera }) => {
    const t = clock.elapsedTime;
    if (headRef.current) headRef.current.rotation.x = Math.sin(t * 1.7) * 0.07;
    if (bodyRef.current) bodyRef.current.position.y = 1.02 + Math.sin(t * 1.7) * 0.008;
    if (armRef.current) {
      armRef.current.rotation.z = thanked
        ? -2.1 + Math.sin(t * 9) * 0.3
        : -0.12 + Math.sin(t * 1.1) * 0.07;
    }
    if (bubbleRef.current) {
      bubbleRef.current.visible = thanked;
      bubbleRef.current.lookAt(camera.position);
    }
  });

  return (
    <group position={[0, 0, 13.35]}>
      {[-0.12, 0.12].map((x) => (
        <mesh key={x} position={[x, 0.36, 0]} castShadow>
          <capsuleGeometry args={[0.075, 0.5, 4, 8]} />
          <meshStandardMaterial color="#2c3238" roughness={0.7} />
        </mesh>
      ))}
      <mesh position={[-0.12, 0.08, 0.06]} castShadow>
        <boxGeometry args={[0.16, 0.12, 0.3]} />
        <meshStandardMaterial color="#1f2328" roughness={0.6} />
      </mesh>
      <mesh position={[0.12, 0.08, 0.06]} castShadow>
        <boxGeometry args={[0.16, 0.12, 0.3]} />
        <meshStandardMaterial color="#1f2328" roughness={0.6} />
      </mesh>
      <group ref={bodyRef} position={[0, 1.02, 0]}>
        <mesh castShadow>
          <capsuleGeometry args={[0.21, 0.46, 4, 12]} />
          <meshStandardMaterial color="#E30613" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.02, 0.2]}>
          <planeGeometry args={[0.22, 0.11]} />
          <meshBasicMaterial map={badge} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.2, 0.2]}>
          <boxGeometry args={[0.1, 0.02, 0.02]} />
          <meshStandardMaterial color="#FFD400" />
        </mesh>
      </group>
      <group ref={headRef} position={[0, 1.62, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.17, 16, 14]} />
          <meshStandardMaterial color="#f0c49d" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.11, -0.02]}>
          <sphereGeometry args={[0.175, 16, 12, 0, Math.PI * 2, 0, Math.PI / 1.8]} />
          <meshStandardMaterial color="#3b2a1c" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.16, 0]}>
          <cylinderGeometry args={[0.18, 0.18, 0.08, 14]} />
          <meshStandardMaterial color="#E30613" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.14, 0.15]}>
          <boxGeometry args={[0.24, 0.03, 0.16]} />
          <meshStandardMaterial color="#E30613" roughness={0.6} />
        </mesh>
        {[-0.06, 0.06].map((x) => (
          <mesh key={x} position={[x, 0.02, 0.155]}>
            <sphereGeometry args={[0.018, 8, 8]} />
            <meshStandardMaterial color="#2c3238" />
          </mesh>
        ))}
        <mesh position={[0, -0.05, 0.16]} rotation={[0, 0, 0]}>
          <boxGeometry args={[0.08, 0.012, 0.012]} />
          <meshStandardMaterial color="#8b4a3a" />
        </mesh>
      </group>
      <group position={[-0.24, 1.28, 0]}>
        <mesh position={[0, -0.2, 0]} rotation={[0, 0, 0.12]} castShadow>
          <capsuleGeometry args={[0.055, 0.32, 4, 8]} />
          <meshStandardMaterial color="#E30613" roughness={0.65} />
        </mesh>
        <mesh position={[0.02, -0.4, 0.02]}>
          <sphereGeometry args={[0.055, 10, 8]} />
          <meshStandardMaterial color="#f0c49d" roughness={0.7} />
        </mesh>
      </group>
      <group ref={armRef} position={[0.24, 1.28, 0]}>
        <mesh position={[0, -0.2, 0]} castShadow>
          <capsuleGeometry args={[0.055, 0.32, 4, 8]} />
          <meshStandardMaterial color="#E30613" roughness={0.65} />
        </mesh>
        <mesh position={[0, -0.4, 0.02]}>
          <sphereGeometry args={[0.055, 10, 8]} />
          <meshStandardMaterial color="#f0c49d" roughness={0.7} />
        </mesh>
      </group>
      <mesh ref={bubbleRef} position={[0, 2.25, 0]} visible={false}>
        <planeGeometry args={[0.95, 0.48]} />
        <meshBasicMaterial map={bubble} transparent toneMapped={false} />
      </mesh>
    </group>
  );
}

export default function Cashier() {
  const scan = useStore((s) => s.scan);
  const rollers = useRef([]);
  const sign = useMemo(() => checkoutSignTexture('Kassada 1 ta qoldi!'), []);

  useFrame((_, delta) => {
    if (scan?.stage !== 'scanning') return;
    for (const roller of rollers.current) {
      if (roller) roller.rotation.x += delta * 6;
    }
  });

  const scanned = scan ? scan.items.slice(0, scan.step) : [];

  return (
    <group>
      {/* konveyer */}
      <group position={[0, 0, 15.9]}>
        <mesh position={[0, 0.82, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.4, 0.14, 2.2]} />
          <meshStandardMaterial color="#2c3238" roughness={0.7} metalness={0.2} />
        </mesh>
        <mesh position={[-1.22, 0.9, 0]}>
          <boxGeometry args={[0.08, 0.2, 2.2]} />
          <meshStandardMaterial color="#c9ced6" metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh position={[1.22, 0.9, 0]}>
          <boxGeometry args={[0.08, 0.2, 2.2]} />
          <meshStandardMaterial color="#c9ced6" metalness={0.6} roughness={0.35} />
        </mesh>
        {Array.from({ length: 9 }).map((_, i) => (
          <mesh
            key={i}
            ref={(node) => {
              rollers.current[i] = node;
            }}
            position={[0, 0.9, -1 + i * 0.25]}
            rotation={[0, 0, Math.PI / 2]}
          >
            <cylinderGeometry args={[0.045, 0.045, 2.3, 8]} />
            <meshStandardMaterial color="#8b939c" metalness={0.8} roughness={0.3} />
          </mesh>
        ))}
        {[-1.05, 1.05].map((x) =>
          [-0.9, 0.9].map((z) => (
            <mesh key={`${x}-${z}`} position={[x, 0.4, z]}>
              <boxGeometry args={[0.1, 0.8, 0.1]} />
              <meshStandardMaterial color="#8b939c" metalness={0.6} roughness={0.4} />
            </mesh>
          )),
        )}
        {/* skaner */}
        <mesh position={[1.0, 1.05, 0.2]}>
          <boxGeometry args={[0.3, 0.22, 0.3]} />
          <meshStandardMaterial color="#1f2328" roughness={0.5} />
        </mesh>
        <mesh position={[1.0, 1.17, 0.2]}>
          <boxGeometry args={[0.24, 0.02, 0.24]} />
          <meshBasicMaterial color="#ff3b3b" toneMapped={false} />
        </mesh>
      </group>

      {/* kassa stoli */}
      <group position={[0, 0, 14.25]}>
        <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.8, 1.0, 0.75]} />
          <meshStandardMaterial color="#f4f6f8" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.5, 0.39]}>
          <boxGeometry args={[3.8, 1.0, 0.02]} />
          <meshStandardMaterial color="#E30613" roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.02, 0]}>
          <boxGeometry args={[3.9, 0.06, 0.82]} />
          <meshStandardMaterial color="#FFD400" roughness={0.5} />
        </mesh>
        <mesh position={[1.3, 1.2, 0]}>
          <boxGeometry args={[0.42, 0.32, 0.36]} />
          <meshStandardMaterial color="#2c3238" roughness={0.5} />
        </mesh>
        <mesh position={[1.3, 1.38, 0]} rotation={[0.4, 0, 0]}>
          <boxGeometry args={[0.36, 0.22, 0.02]} />
          <meshBasicMaterial color="#d8f1ff" toneMapped={false} />
        </mesh>
      </group>

      <CashierCharacter />

      {/* kassa lavhasi */}
      <group position={[0, 3.05, 15.3]}>
        <mesh>
          <planeGeometry args={[4.4, 1.5]} />
          <meshBasicMaterial map={sign} toneMapped={false} />
        </mesh>
        <mesh rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[4.4, 1.5]} />
          <meshBasicMaterial map={sign} toneMapped={false} />
        </mesh>
        {[-1.5, 1.5].map((x) => (
          <mesh key={x} position={[x, 0.95, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.4, 6]} />
            <meshStandardMaterial color="#8b929a" metalness={0.6} roughness={0.4} />
          </mesh>
        ))}
      </group>

      {/* lentadagi skanerlangan mahsulotlar */}
      {scanned.slice(-14).map((item, index) => (
        <mesh
          key={`${item.id}-${index}`}
          position={[-0.65 + (index % 2) * 0.55, 1.02, 14.95 + Math.floor(index / 2) * 0.34]}
          rotation={[0, (index % 3) * 0.3, 0]}
          castShadow
        >
          <boxGeometry args={[0.34, 0.28, 0.3]} />
          <meshStandardMaterial color={item.rang || '#E30613'} roughness={0.55} />
        </mesh>
      ))}
    </group>
  );
}
