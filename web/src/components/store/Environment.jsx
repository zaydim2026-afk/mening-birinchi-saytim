import { useMemo } from 'react';
import * as THREE from 'three';
import { STORE, PRODUCE_TABLES, BULK_BINS } from '../../three/layout.js';
import {
  floorTexture,
  streetTexture,
  promoTexture,
  boardTexture,
} from '../../three/textures.js';
import { CartModel } from './Cart.jsx';

function WindowFrame({ x }) {
  return (
    <mesh position={[x, 1.55, 31.32]}>
      <boxGeometry args={[0.12, 2.9, 0.12]} />
      <meshStandardMaterial color="#6d747c" metalness={0.6} roughness={0.4} />
    </mesh>
  );
}

function PromoSign({ sign, x, y, z }) {
  const texture = useMemo(() => promoTexture(sign), [sign]);
  return (
    <group position={[x, y, z]}>
      <mesh>
        <planeGeometry args={[3.1, 1.26]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
      <mesh rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[3.1, 1.26]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
      {[-1.1, 1.1].map((offset) => (
        <mesh key={offset} position={[offset, 0.9, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.5, 6]} />
          <meshStandardMaterial color="#8b929a" metalness={0.6} roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
}

function ProduceTable({ table }) {
  const crates = [
    { color: '#DC2626', fruit: '#EF4444', dx: -0.9, dz: -0.6 },
    { color: '#FACC15', fruit: '#FDE047', dx: 0.9, dz: -0.6 },
    { color: '#22C55E', fruit: '#4ADE80', dx: -0.9, dz: 0.6 },
    { color: '#F97316', fruit: '#FB923C', dx: 0.9, dz: 0.6 },
  ];
  return (
    <group position={[table.x, 0, table.z]}>
      <mesh position={[0, 0.84, 0]} castShadow receiveShadow>
        <boxGeometry args={[table.w, 0.12, table.d]} />
        <meshStandardMaterial color="#b98455" roughness={0.8} />
      </mesh>
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}-${sz}`} position={[sx * (table.w / 2 - 0.18), 0.42, sz * (table.d / 2 - 0.18)]} castShadow>
            <boxGeometry args={[0.1, 0.84, 0.1]} />
            <meshStandardMaterial color="#8a6238" roughness={0.85} />
          </mesh>
        )),
      )}
      <mesh position={[0, 0.3, 0]}>
        <boxGeometry args={[table.w - 0.3, 0.08, table.d - 0.3]} />
        <meshStandardMaterial color="#9a6f43" roughness={0.85} />
      </mesh>
      {crates.map((crate, index) => (
        <group key={index} position={[crate.dx, 1.02, crate.dz]}>
          <mesh castShadow>
            <boxGeometry args={[1.0, 0.36, 0.72]} />
            <meshStandardMaterial color={crate.color} roughness={0.75} />
          </mesh>
          {[-0.26, 0, 0.26].map((offset, i) => (
            <mesh key={i} position={[offset, 0.24, 0]} castShadow>
              <sphereGeometry args={[0.13, 10, 8]} />
              <meshStandardMaterial color={crate.fruit} roughness={0.6} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function BulkBins() {
  const labels = useMemo(
    () => [
      boardTexture("Yong'oq", '#3b2a1c', '#F5E6C8'),
      boardTexture('Mayiz', '#3b2a1c', '#F5E6C8'),
      boardTexture("O'rik", '#3b2a1c', '#F5E6C8'),
      boardTexture('Bodom', '#3b2a1c', '#F5E6C8'),
    ],
    [],
  );
  const bins = [
    { dx: -2.2, dz: -1.6, fill: '#8A5A2B' },
    { dx: 0, dz: -1.6, fill: '#A16207' },
    { dx: 2.2, dz: -1.6, fill: '#C2410C' },
    { dx: -2.2, dz: 1.4, fill: '#B45309' },
    { dx: 0, dz: 1.4, fill: '#92400E' },
    { dx: 2.2, dz: 1.4, fill: '#CA8A04' },
  ];
  return (
    <group position={[BULK_BINS.x, 0, BULK_BINS.z]}>
      {bins.map((bin, index) => (
        <group key={index} position={[bin.dx, 0, bin.dz]}>
          <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.9, 0.9, 1.4]} />
            <meshStandardMaterial color="#8a6238" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.92, 0]}>
            <boxGeometry args={[1.7, 0.12, 1.2]} />
            <meshStandardMaterial color={bin.fill} roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.55, 0.71]}>
            <planeGeometry args={[1.1, 0.42]} />
            <meshBasicMaterial map={labels[index % labels.length]} toneMapped={false} />
          </mesh>
          <mesh position={[0.6, 1.05, 0.2]} rotation={[0.4, 0, 0.2]}>
            <cylinderGeometry args={[0.07, 0.07, 0.5, 8]} />
            <meshStandardMaterial color="#c9ced6" metalness={0.8} roughness={0.3} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function FridgeWall() {
  const items = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        x: -16 + (i % 9) * 4,
        y: 0.9 + Math.floor(i / 9) * 0.9,
        color: ['#DBEAFE', '#93C5FD', '#FDE68A', '#E0F2FE'][i % 4],
      })),
    [],
  );
  return (
    <group position={[0, 0, -30.4]}>
      <mesh position={[0, 0.4, 0]}>
        <boxGeometry args={[38, 0.8, 1.1]} />
        <meshStandardMaterial color="#3d434a" roughness={0.6} metalness={0.3} />
      </mesh>
      {items.map((item, index) => (
        <mesh key={index} position={[item.x, item.y, 0.1]} castShadow>
          <boxGeometry args={[0.42, 0.5, 0.3]} />
          <meshStandardMaterial color={item.color} roughness={0.5} />
        </mesh>
      ))}
      {[0, 1, 2, 3].map((i) => (
        <group key={i}>
          <mesh position={[-15 + i * 10, 1.55, 0.55]}>
            <boxGeometry args={[9.4, 2.7, 0.05]} />
            <meshStandardMaterial
              color="#cfeaff"
              transparent
              opacity={0.18}
              roughness={0.08}
              metalness={0.1}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[-19.7 + i * 10, 1.55, 0.58]}>
            <boxGeometry args={[0.12, 2.8, 0.12]} />
            <meshStandardMaterial color="#2c3238" metalness={0.6} roughness={0.4} />
          </mesh>
          <mesh position={[-10.3 + i * 10, 1.55, 0.58]}>
            <boxGeometry args={[0.12, 2.8, 0.12]} />
            <meshStandardMaterial color="#2c3238" metalness={0.6} roughness={0.4} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 3.0, 0.2]}>
        <boxGeometry args={[38, 0.12, 0.2]} />
        <meshBasicMaterial color="#d8f1ff" toneMapped={false} />
      </mesh>
    </group>
  );
}

function BakeryCase() {
  const sign = useMemo(() => boardTexture('Non va pishiriqlar', '#8A5A2B', '#FFF4DA'), []);
  return (
    <group position={[13.4, 0, 25.6]}>
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.4, 1.0, 1.7]} />
        <meshStandardMaterial color="#8a6238" roughness={0.85} />
      </mesh>
      {[-1.5, -0.5, 0.5, 1.5].map((x, i) => (
        <mesh key={x} position={[x, 1.12, 0]} castShadow>
          <boxGeometry args={[0.7, 0.26, 0.5]} />
          <meshStandardMaterial color={['#D9A55A', '#C98B3F', '#E8C07A', '#B97A34'][i]} roughness={0.7} />
        </mesh>
      ))}
      <mesh position={[0, 1.65, 0.86]}>
        <boxGeometry args={[4.4, 1.4, 0.05]} />
        <meshStandardMaterial
          color="#dff2ff"
          transparent
          opacity={0.2}
          roughness={0.08}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, 2.55, 0.2]}>
        <planeGeometry args={[3.4, 0.9]} />
        <meshBasicMaterial map={sign} toneMapped={false} />
      </mesh>
    </group>
  );
}

export default function Environment({ promoSigns }) {
  const floor = useMemo(() => {
    const texture = floorTexture();
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(11, 16);
    return texture;
  }, []);
  const street = useMemo(() => streetTexture(), []);
  const entranceSign = useMemo(
    () => boardTexture("TEZ BOZOR — 30 daqiqada eshigingda", '#E30613', '#FFFFFF'),
    [],
  );

  return (
    <group>
      {/* pol */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[44, 64]} />
        <meshStandardMaterial map={floor} roughness={0.62} metalness={0.05} />
      </mesh>

      {/* shift */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, STORE.height, 0]}>
        <planeGeometry args={[44, 64]} />
        <meshStandardMaterial color="#f4f6f8" roughness={0.9} />
      </mesh>

      {/* LED panellar */}
      {[-12, -4, 4, 12].map((x) =>
        [-18, -8, 2].map((z) => (
          <group key={`${x}-${z}`} position={[x, 3.72, z]}>
            <mesh>
              <boxGeometry args={[0.42, 0.12, 6.2]} />
              <meshBasicMaterial color="#ffffff" toneMapped={false} />
            </mesh>
            <mesh position={[0, 0.08, 0]}>
              <boxGeometry args={[0.52, 0.06, 6.4]} />
              <meshStandardMaterial color="#c9ced6" metalness={0.5} roughness={0.4} />
            </mesh>
          </group>
        )),
      )}
      {[-12, -4, 4, 12].map((x) =>
        [-13, -3, 7].map((z) => (
          <mesh key={`spot-${x}-${z}`} position={[x, 3.68, z]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.16, 0.2, 0.14, 12]} />
            <meshStandardMaterial color="#e8ebee" emissive="#fff8e6" emissiveIntensity={0.8} />
          </mesh>
        )),
      )}

      {/* devorlar */}
      <mesh position={[0, 1.9, -31.4]}>
        <boxGeometry args={[44, 3.8, 0.2]} />
        <meshStandardMaterial color="#e9edf1" roughness={0.9} />
      </mesh>
      {[-21.4, 21.4].map((x) => (
        <mesh key={x} position={[x, 1.9, 0]}>
          <boxGeometry args={[0.2, 3.8, 64]} />
          <meshStandardMaterial color="#eef1f4" roughness={0.9} />
        </mesh>
      ))}

      {/* old devor: vitrinalar va kirish */}
      <mesh position={[0, 3.35, 31.4]}>
        <boxGeometry args={[44, 0.9, 0.22]} />
        <meshStandardMaterial color="#e9edf1" roughness={0.85} />
      </mesh>
      {[-12.2, 12.2].map((x) => (
        <mesh key={`glass-${x}`} position={[x, 1.55, 31.36]}>
          <boxGeometry args={[18.4, 2.9, 0.05]} />
          <meshStandardMaterial
            color="#d7f0ff"
            transparent
            opacity={0.18}
            roughness={0.06}
            metalness={0.1}
            depthWrite={false}
          />
        </mesh>
      ))}
      {[-21, -17.5, -14, -10.5, -7, -3.5, 3.5, 7, 10.5, 14, 17.5, 21].map((x) => (
        <WindowFrame key={x} x={x} />
      ))}
      {[-3.1, 3.1].map((x) => (
        <mesh key={`door-${x}`} position={[x, 1.55, 31.32]}>
          <boxGeometry args={[0.16, 3.1, 0.18]} />
          <meshStandardMaterial color="#5d646c" metalness={0.6} roughness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, 3.05, 31.32]}>
        <boxGeometry args={[6.4, 0.14, 0.2]} />
        <meshStandardMaterial color="#5d646c" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 29.4]}>
        <planeGeometry args={[6, 2.2]} />
        <meshStandardMaterial color="#5d646c" roughness={0.9} />
      </mesh>
      <group position={[0, 3.25, 30.9]}>
        <mesh>
          <planeGeometry args={[9.6, 1.0]} />
          <meshBasicMaterial map={entranceSign} toneMapped={false} />
        </mesh>
      </group>

      {/* ko'cha manzarasi */}
      <mesh position={[0, 10, 43]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[94, 30]} />
        <meshBasicMaterial map={street} toneMapped={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 37]}>
        <planeGeometry args={[44, 14]} />
        <meshStandardMaterial color="#5c646b" roughness={0.95} />
      </mesh>

      {/* ustunlar */}
      {[-20, 20].flatMap((x) =>
        [-20, 0, 20].map((z) => (
          <mesh key={`col-${x}-${z}`} position={[x, 1.9, z]} castShadow receiveShadow>
            <cylinderGeometry args={[0.5, 0.5, 3.8, 14]} />
            <meshStandardMaterial color="#b9bec4" roughness={0.85} />
          </mesh>
        )),
      )}

      {/* osma reklama lavhalari */}
      {promoSigns.slice(0, 5).map((sign, index) => (
        <PromoSign
          key={sign.id}
          sign={sign}
          x={-12 + index * 6}
          y={2.95}
          z={9.6}
        />
      ))}

      <FridgeWall />
      <BulkBins />
      <BakeryCase />
      {PRODUCE_TABLES.map((table) => (
        <ProduceTable key={table.z} table={table} />
      ))}

      {/* kirish yonidagi savatlar */}
      {[
        [-9.8, 25.4, 0.2],
        [-11.6, 25.3, -0.1],
        [-13.4, 25.5, 0.3],
        [9.8, 25.5, -0.2],
        [11.6, 25.4, 0.15],
      ].map(([x, z, rot], index) => (
        <group key={index} position={[x, 0, z]} rotation={[0, rot, 0]}>
          <CartModel filled={0} scale={0.95} />
        </group>
      ))}

      {/* yo'laklardagi mahsulotli savatlar */}
      <group position={[-12, 0, 1.5]} rotation={[0, 0.5, 0]}>
        <CartModel filled={5} colors={['#3B82F6', '#DC2626', '#FACC15', '#22C55E']} scale={0.95} />
      </group>
      <group position={[4, 0, -16]} rotation={[0, -0.7, 0]}>
        <CartModel filled={4} colors={['#F97316', '#8B5CF6', '#16A34A', '#E30613']} scale={0.95} />
      </group>

      {/* kassa yorug'ligi */}
      <pointLight position={[0, 3.2, 16]} intensity={12} distance={18} color="#fff3d6" />
      <pointLight position={[0, 3.2, -8]} intensity={10} distance={22} color="#ffffff" />
    </group>
  );
}
