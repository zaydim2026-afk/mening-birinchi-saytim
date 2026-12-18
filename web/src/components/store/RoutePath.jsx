import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import { useStore } from '../../store/useStore.js';
import { buildPlacements, aisleCenterX } from '../../three/layout.js';
import { playerState } from '../../three/playerState.js';

export default function RoutePath() {
  const routeTarget = useStore((s) => s.routeTarget);
  const products = useStore((s) => s.products);
  const categories = useStore((s) => s.categories);
  const lineRef = useRef(null);
  const ringRef = useRef(null);
  const lastUpdate = useRef(0);

  const placements = useMemo(
    () => buildPlacements(products, categories),
    [products, categories],
  );
  const target = routeTarget
    ? placements.find((p) => String(p.product.id) === String(routeTarget))
    : null;

  const points = useMemo(() => {
    if (!target) return [];
    const face = Number(target.product.polka?.qator ?? target.category?.qator ?? 0);
    const aisleX = aisleCenterX(face);
    return [
      new THREE.Vector3(playerState.x, 0.045, playerState.z),
      new THREE.Vector3(playerState.x, 0.045, 8.4),
      new THREE.Vector3(aisleX, 0.045, 8.4),
      new THREE.Vector3(aisleX, 0.045, target.z),
      new THREE.Vector3(target.x + (target.side ? 0.55 : -0.55), 0.045, target.z),
    ];
  }, [target]);

  useFrame(({ clock }, delta) => {
    if (!target) return;
    if (lineRef.current?.material) {
      const material = lineRef.current.material;
      material.dashOffset = (material.dashOffset || 0) - delta * 1.6;
    }
    if (ringRef.current) {
      const pulse = 1 + Math.sin(clock.elapsedTime * 4) * 0.12;
      ringRef.current.scale.setScalar(pulse);
      ringRef.current.rotation.z += delta * 0.8;
    }
    const now = performance.now();
    if (lineRef.current?.geometry && now - lastUpdate.current > 220) {
      lastUpdate.current = now;
      const face = Number(target.product.polka?.qator ?? target.category?.qator ?? 0);
      const aisleX = aisleCenterX(face);
      lineRef.current.geometry.setPositions([
        playerState.x,
        0.045,
        playerState.z,
        playerState.x,
        0.045,
        8.4,
        aisleX,
        0.045,
        8.4,
        aisleX,
        0.045,
        target.z,
        target.x + (target.side ? 0.55 : -0.55),
        0.045,
        target.z,
      ]);
    }
  });

  if (!target || points.length < 2) return null;

  return (
    <group>
      <Line
        ref={lineRef}
        points={points}
        color="#FFD400"
        lineWidth={5}
        dashed
        dashSize={0.42}
        gapSize={0.28}
        transparent
        opacity={0.95}
        toneMapped={false}
      />
      <mesh ref={ringRef} position={[target.x, 0.06, target.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.42, 0.58, 32]} />
        <meshBasicMaterial color="#FFD400" transparent opacity={0.9} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[target.x, target.y + 0.25, target.z]} rotation={[0, target.yaw, 0]}>
        <ringGeometry args={[0.34, 0.44, 28]} />
        <meshBasicMaterial color="#E30613" transparent opacity={0.85} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}
