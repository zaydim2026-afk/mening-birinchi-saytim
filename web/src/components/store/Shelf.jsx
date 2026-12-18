import { useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { STORE, aisleCenterX } from '../../three/layout.js';
import { aisleSignTexture, boardTexture, pegboardTexture } from '../../three/textures.js';

function box(w, h, d, x, y, z) {
  const geometry = new THREE.BoxGeometry(w, h, d);
  geometry.translate(x, y, z);
  return geometry;
}

function AisleSign({ category, x, z, y = 3.14, width = 2.7 }) {
  const texture = useMemo(() => aisleSignTexture(category), [category]);
  return (
    <group position={[x, y, z]}>
      <mesh>
        <planeGeometry args={[width, width * 0.375]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
      <mesh rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[width, width * 0.375]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
      {[-width * 0.34, width * 0.34].map((offset) => (
        <mesh key={offset} position={[offset, width * 0.22, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.36, 6]} />
          <meshStandardMaterial color="#8b929a" metalness={0.6} roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
}

function EndCap({ x, color }) {
  return (
    <group position={[x, 0, 6.6]}>
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.2, 0.84, 1.05]} />
        <meshStandardMaterial color="#e9e4d8" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.9, -0.44]}>
        <boxGeometry args={[3.2, 1.0, 0.08]} />
        <meshStandardMaterial color="#c9ced6" roughness={0.6} metalness={0.2} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[-0.95 + i * 0.95, 0.94, 0.12]} castShadow>
          <boxGeometry args={[0.62, 0.34, 0.36]} />
          <meshStandardMaterial color={color} roughness={0.55} />
        </mesh>
      ))}
      {[0, 1, 2].map((i) => (
        <mesh key={`b-${i}`} position={[-0.95 + i * 0.95, 0.5, 0.18]} castShadow>
          <boxGeometry args={[0.6, 0.26, 0.34]} />
          <meshStandardMaterial color={color} roughness={0.55} />
        </mesh>
      ))}
    </group>
  );
}

function Pegboard({ x, color }) {
  const texture = useMemo(() => pegboardTexture(), []);
  const items = useMemo(
    () => [
      { x: -1.2, y: 1.66, w: 0.24, h: 0.32 },
      { x: -0.7, y: 1.6, w: 0.3, h: 0.4 },
      { x: -0.1, y: 1.68, w: 0.22, h: 0.3 },
      { x: 0.5, y: 1.58, w: 0.32, h: 0.42 },
      { x: 1.1, y: 1.66, w: 0.24, h: 0.34 },
    ],
    [],
  );
  return (
    <group position={[x, 0, 6.72]}>
      <mesh position={[0, 2.05, 0]}>
        <boxGeometry args={[3.4, 1.35, 0.06]} />
        <meshStandardMaterial map={texture} color="#ffffff" roughness={0.7} />
      </mesh>
      {items.map((item, index) => (
        <group key={index} position={[item.x, item.y, 0.12]}>
          <mesh position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.2, 6]} />
            <meshStandardMaterial color="#c7ccd2" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[item.w, item.h, 0.05]} />
            <meshStandardMaterial color={color} roughness={0.5} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export default function Shelf({ categories }) {
  const frameGeometry = useMemo(() => {
    const parts = [];
    for (const rowX of STORE.rowX) {
      const z = (STORE.shelfStartZ + STORE.shelfEndZ) / 2;
      const length = STORE.shelfEndZ - STORE.shelfStartZ;
      parts.push(box(0.06, STORE.shelfH, length, rowX, STORE.shelfH / 2, z));
      parts.push(box(1.36, 0.2, length, rowX, STORE.shelfH - 0.1, z));
      parts.push(box(1.36, 0.14, length, rowX, 0.07, z));
      for (let bay = 0; bay <= STORE.bays; bay += 1) {
        const bz = STORE.shelfStartZ + bay * STORE.bayW;
        parts.push(box(0.07, STORE.shelfH, 0.07, rowX - 0.66, STORE.shelfH / 2, bz));
        parts.push(box(0.07, STORE.shelfH, 0.07, rowX + 0.66, STORE.shelfH / 2, bz));
      }
    }
    const merged = mergeGeometries(parts, false);
    parts.forEach((part) => part.dispose());
    return merged;
  }, []);

  const boardGeometry = useMemo(() => {
    const parts = [];
    for (const rowX of STORE.rowX) {
      const z = (STORE.shelfStartZ + STORE.shelfEndZ) / 2;
      const length = STORE.shelfEndZ - STORE.shelfStartZ;
      for (const levelY of STORE.levelY) {
        parts.push(box(1.36, 0.055, length, rowX, levelY, z));
      }
    }
    const merged = mergeGeometries(parts, false);
    parts.forEach((part) => part.dispose());
    return merged;
  }, []);

  const railGeometry = useMemo(() => {
    const parts = [];
    for (const rowX of STORE.rowX) {
      const z = (STORE.shelfStartZ + STORE.shelfEndZ) / 2;
      const length = STORE.shelfEndZ - STORE.shelfStartZ;
      for (const levelY of STORE.levelY) {
        parts.push(box(0.035, 0.075, length, rowX - 0.69, levelY + 0.045, z));
        parts.push(box(0.035, 0.075, length, rowX + 0.69, levelY + 0.045, z));
      }
    }
    const merged = mergeGeometries(parts, false);
    parts.forEach((part) => part.dispose());
    return merged;
  }, []);

  const produceSign = useMemo(
    () => boardTexture("Mevalar-sabzavotlar", '#27AE60', '#FFFFFF'),
    [],
  );
  const bulkSign = useMemo(
    () => boardTexture("Yong'oq va quritilgan mevalar", '#8A5A2B', '#FFFFFF'),
    [],
  );

  return (
    <group>
      <mesh geometry={frameGeometry} castShadow receiveShadow>
        <meshStandardMaterial color="#b7bec7" roughness={0.55} metalness={0.25} />
      </mesh>
      <mesh geometry={boardGeometry} castShadow receiveShadow>
        <meshStandardMaterial color="#efe9dc" roughness={0.8} />
      </mesh>
      <mesh geometry={railGeometry}>
        <meshStandardMaterial color="#f3f5f7" roughness={0.5} metalness={0.1} />
      </mesh>

      {STORE.rowX.map((rowX, rowIndex) => (
        <group key={rowX}>
          <EndCap x={rowX} color={categories[(rowIndex * 2) % Math.max(1, categories.length)]?.rang || '#E30613'} />
          <Pegboard x={rowX} color={categories[(rowIndex * 2 + 1) % Math.max(1, categories.length)]?.rang || '#FFD400'} />
        </group>
      ))}

      {categories.map((category) => (
        <group key={category.slug}>
          <AisleSign category={category} x={aisleCenterX(category.qator)} z={5.2} />
          <AisleSign category={category} x={aisleCenterX(category.qator)} z={-11} />
        </group>
      ))}

      <group position={[-15.4, 2.55, 16.8]} rotation={[0, 0.12, 0]}>
        <mesh>
          <planeGeometry args={[4.4, 1.7]} />
          <meshBasicMaterial map={produceSign} toneMapped={false} />
        </mesh>
      </group>
      <group position={[13.4, 2.55, 17.2]} rotation={[0, -0.12, 0]}>
        <mesh>
          <planeGeometry args={[4.6, 1.8]} />
          <meshBasicMaterial map={bulkSign} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}
