import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { useStore } from '../../store/useStore.js';

/** Pastki qismdagi savat modeli — parkovka va o'yinchi savati uchun. */
export function CartModel({ filled = 0, colors = [], scale = 1 }) {
  const metal = <meshStandardMaterial color="#8b939c" metalness={0.75} roughness={0.35} />;
  const dark = <meshStandardMaterial color="#3d434a" metalness={0.6} roughness={0.45} />;
  const accent = <meshStandardMaterial color="#E30613" metalness={0.35} roughness={0.4} />;
  const slots = [
    [-0.16, 0.47, -0.24],
    [0.16, 0.47, -0.24],
    [-0.16, 0.47, 0.02],
    [0.16, 0.47, 0.02],
    [-0.16, 0.47, 0.28],
    [0.16, 0.47, 0.28],
    [-0.16, 0.63, -0.1],
    [0.16, 0.63, -0.1],
    [-0.16, 0.63, 0.16],
    [0.16, 0.63, 0.16],
  ];
  const count = Math.min(filled, slots.length);
  return (
    <group scale={scale}>
      <mesh position={[0, 0.34, 0]} castShadow>
        <boxGeometry args={[0.64, 0.05, 0.94]} />
        {metal}
      </mesh>
      {[-0.3, 0.3].map((x) =>
        [-0.44, 0.44].map((z) => (
          <mesh key={`${x}-${z}`} position={[x, 0.57, z]} castShadow>
            <boxGeometry args={[0.035, 0.44, 0.035]} />
            {metal}
          </mesh>
        )),
      )}
      {[-0.31, 0.31].map((x) => (
        <mesh key={`rail-${x}`} position={[x, 0.79, 0]} castShadow>
          <boxGeometry args={[0.045, 0.045, 0.94]} />
          {metal}
        </mesh>
      ))}
      {[-0.45, 0.45].map((z) => (
        <mesh key={`railz-${z}`} position={[0, 0.79, z]} castShadow>
          <boxGeometry args={[0.66, 0.045, 0.045]} />
          {metal}
        </mesh>
      ))}
      {[-0.2, 0, 0.2].map((z) => (
        <mesh key={`bar-${z}`} position={[-0.31, 0.58, z]}>
          <boxGeometry args={[0.03, 0.36, 0.03]} />
          {dark}
        </mesh>
      ))}
      <mesh position={[0, 0.94, 0.5]} castShadow>
        <boxGeometry args={[0.64, 0.05, 0.05]} />
        {accent}
      </mesh>
      {[-0.26, 0.26].map((x) => (
        <mesh key={`handle-${x}`} position={[x, 0.87, 0.47]} rotation={[0.4, 0, 0]}>
          <boxGeometry args={[0.035, 0.2, 0.035]} />
          {metal}
        </mesh>
      ))}
      {[-0.26, 0.26].map((x) =>
        [-0.34, 0.34].map((z) => (
          <mesh key={`wheel-${x}-${z}`} position={[x, 0.07, z]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.06, 0.06, 0.04, 10]} />
            {dark}
          </mesh>
        )),
      )}
      {slots.slice(0, count).map((position, index) => (
        <mesh
          key={index}
          position={position}
          rotation={[0, (index % 3) * 0.3 - 0.3, 0]}
          castShadow
        >
          <boxGeometry args={[0.19, 0.24, 0.15]} />
          <meshStandardMaterial color={colors[index % Math.max(1, colors.length)] || '#E30613'} roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

/** O'yinchi oldidagi savat — kamera ostida turadi va mahsulot bilan to'ladi. */
export default function Cart3D() {
  const group = useRef(null);
  const { camera } = useThree();
  const cart = useStore((s) => s.cart);
  const products = useStore((s) => s.products);
  const hidden = useStore(
    (s) => s.cartOpen || s.searchOpen || s.settingsOpen || s.kassaOpen || s.receiptOpen,
  );

  useEffect(() => {
    const node = group.current;
    if (!node) return undefined;
    camera.add(node);
    return () => camera.remove(node);
  }, [camera]);

  const count = cart.reduce((sum, row) => sum + row.qty, 0);
  const colors = cart
    .map((row) => products.find((p) => String(p.id) === String(row.id))?.rang)
    .filter(Boolean);

  return (
    <group ref={group} position={[0.62, -0.62, -1.05]} rotation={[0.08, -0.34, 0]} visible={!hidden}>
      <CartModel filled={count} colors={colors} scale={0.62} />
    </group>
  );
}
