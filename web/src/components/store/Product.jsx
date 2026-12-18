import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useStore } from '../../store/useStore.js';
import { buildPlacements } from '../../three/layout.js';
import { buildProductAtlas } from '../../three/textures.js';

const SHAPES = {
  box: () => new THREE.BoxGeometry(0.42, 0.6, 0.3),
  bag: () => new THREE.BoxGeometry(0.46, 0.56, 0.2),
  bottle: () => new THREE.CylinderGeometry(0.13, 0.14, 0.56, 10),
  can: () => new THREE.CylinderGeometry(0.12, 0.12, 0.36, 12),
};

const VERTEX = /* glsl */ `
uniform vec2 uCell;
attribute vec2 aUvOffset;
varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vLocalNormal;
varying float vFogDepth;
void main() {
  vUv = uv * uCell + aUvOffset;
  vLocalNormal = normal;
  vec3 transformed = position;
  #ifdef USE_INSTANCING
    vec4 worldPos = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
  #else
    vec4 worldPos = modelMatrix * vec4(transformed, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * normal);
  #endif
  vec4 mvPosition = viewMatrix * worldPos;
  vFogDepth = -mvPosition.z;
  gl_Position = projectionMatrix * mvPosition;
}
`;

const FRAGMENT = /* glsl */ `
uniform sampler2D uAtlas;
uniform vec3 uFogColor;
uniform float uFogNear;
uniform float uFogFar;
uniform vec3 uLightDir;
uniform float uFull;
varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vLocalNormal;
varying float vFogDepth;
void main() {
  vec4 tex = texture2D(uAtlas, vUv);
  float front = smoothstep(0.45, 0.8, abs(vLocalNormal.z));
  float labelMix = mix(front, 1.0, uFull);
  vec3 side = vec3(0.87, 0.89, 0.91);
  vec3 base = mix(side, tex.rgb, labelMix);
  float ndl = max(dot(normalize(vNormalW), normalize(uLightDir)), 0.0);
  float light = 0.74 + 0.3 * ndl + 0.06 * max(vNormalW.y, 0.0);
  vec3 col = base * light;
  float fog = smoothstep(uFogNear, uFogFar, vFogDepth);
  col = mix(col, uFogColor, fog);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

function makeMaterial(atlasTexture, full) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uAtlas: { value: atlasTexture },
      uCell: { value: new THREE.Vector2(1 / 16, 1 / 16) },
      uFogColor: { value: new THREE.Color('#dfe7ee') },
      uFogNear: { value: 24 },
      uFogFar: { value: 68 },
      uLightDir: { value: new THREE.Vector3(0.35, 0.9, 0.55).normalize() },
      uFull: { value: full ? 1 : 0 },
    },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
  });
}

export default function Product({ products, categories }) {
  const { camera, gl } = useThree();
  const setHovered = useStore((s) => s.setHovered);
  const addToCart = useStore((s) => s.addToCart);
  const hoveredId = useStore((s) => s.hoveredId);
  const meshes = useRef({});

  const placements = useMemo(() => buildPlacements(products, categories), [products, categories]);
  const atlas = useMemo(() => buildProductAtlas(products, categories), [products, categories]);

  const groups = useMemo(() => {
    const map = new Map();
    for (const placement of placements) {
      if (!map.has(placement.shape)) map.set(placement.shape, []);
      map.get(placement.shape).push(placement);
    }
    return [...map.entries()].map(([shape, items]) => ({
      shape,
      items,
      geometry: SHAPES[shape](),
      material: makeMaterial(atlas.texture, shape === 'bottle' || shape === 'can'),
    }));
  }, [placements, atlas]);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    for (const group of groups) {
      const mesh = meshes.current[group.shape];
      if (!mesh) continue;
      group.items.forEach((placement, index) => {
        dummy.position.set(placement.x, placement.y, placement.z);
        dummy.rotation.set(0, placement.yaw, 0);
        dummy.scale.setScalar(placement.scale);
        dummy.updateMatrix();
        mesh.setMatrixAt(index, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }, [groups]);

  useEffect(() => {
    return () => {
      for (const group of groups) {
        group.geometry.dispose();
        group.material.dispose();
      }
    };
  }, [groups]);

  useEffect(() => {
    return () => atlas.texture.dispose();
  }, [atlas]);

  const pickRef = useRef({ last: 0, ray: new THREE.Raycaster(), center: new THREE.Vector3(), tmp: new THREE.Vector3() });

  const pick = (raycaster) => {
    const ray = raycaster.ray;
    const { center, tmp } = pickRef.current;
    let best = null;
    let bestDist = Infinity;
    for (const placement of placements) {
      center.set(placement.x, placement.y, placement.z);
      const along = tmp.copy(center).sub(ray.origin).dot(ray.direction);
      if (along < 0.5 || along > 7) continue;
      // Javon ortidan mahsulot olib bo'lmasin: mahsulot o'yinchiga qaragan bo'lsin.
      if (placement.row >= 0) {
        const facing = placement.side ? 1 : -1;
        if ((camera.position.x - placement.x) * facing < 0.15) continue;
      } else if (camera.position.z < placement.z - 0.2) {
        continue;
      }
      const dx = ray.origin.x + ray.direction.x * along - center.x;
      const dy = ray.origin.y + ray.direction.y * along - center.y;
      const dz = ray.origin.z + ray.direction.z * along - center.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (dist < 0.5 * placement.scale && along < bestDist) {
        best = placement;
        bestDist = along;
      }
    }
    return best;
  };

  useFrame(() => {
    const state = useStore.getState();
    if (state.phase !== 'playing' || state.cartOpen || state.searchOpen || state.settingsOpen || state.kassaOpen || state.receiptOpen) {
      if (state.hoveredId) setHovered(null, null);
      return;
    }
    const now = performance.now();
    if (now - pickRef.current.last < 90) return;
    pickRef.current.last = now;
    pickRef.current.ray.setFromCamera({ x: 0, y: 0 }, camera);
    const hit = pick(pickRef.current.ray);
    if (!hit) {
      setHovered(null, null);
      return;
    }
    const point = new THREE.Vector3(hit.x, hit.y + 0.38, hit.z).project(camera);
    const x = Math.max(90, Math.min(window.innerWidth - 90, (point.x * 0.5 + 0.5) * window.innerWidth));
    const y = Math.max(90, Math.min(window.innerHeight - 20, (-point.y * 0.5 + 0.5) * window.innerHeight));
    setHovered(hit.product.id, { x, y });
  });

  useEffect(() => {
    const onMouseDown = (event) => {
      if (event.button !== 0 || !document.pointerLockElement) return;
      const state = useStore.getState();
      if (state.phase !== 'playing' || state.kassaOpen || state.receiptOpen) return;
      if (!state.hoveredId) return;
      addToCart(state.hoveredId, {
        x: window.innerWidth / 2,
        y: window.innerHeight / 2 - 30,
      });
    };
    window.addEventListener('mousedown', onMouseDown);
    return () => window.removeEventListener('mousedown', onMouseDown);
  }, [addToCart]);

  useEffect(() => {
    const el = gl.domElement;
    let start = null;
    const raycaster = new THREE.Raycaster();

    const onDown = (event) => {
      if (event.pointerType !== 'touch') return;
      start = { x: event.clientX, y: event.clientY, t: performance.now() };
    };
    const onUp = (event) => {
      if (event.pointerType !== 'touch' || !start) return;
      const moved = Math.hypot(event.clientX - start.x, event.clientY - start.y);
      const elapsed = performance.now() - start.t;
      start = null;
      if (moved > 16 || elapsed > 600) return;
      const state = useStore.getState();
      if (state.phase !== 'playing' || state.kassaOpen || state.receiptOpen) return;
      raycaster.setFromCamera(
        new THREE.Vector2(
          (event.clientX / window.innerWidth) * 2 - 1,
          -(event.clientY / window.innerHeight) * 2 + 1,
        ),
        camera,
      );
      const hit = pick(raycaster);
      if (hit) {
        addToCart(hit.product.id, { x: event.clientX, y: event.clientY });
      }
    };
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointerup', onUp);
    return () => {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointerup', onUp);
    };
  }, [addToCart, camera, gl]);

  const hovered = hoveredId
    ? placements.find((p) => String(p.product.id) === String(hoveredId))
    : null;

  return (
    <group>
      {groups.map((group) => (
        <instancedMesh
          key={group.shape}
          ref={(mesh) => {
            meshes.current[group.shape] = mesh;
          }}
          args={[group.geometry, group.material, group.items.length]}
          castShadow
          receiveShadow
        />
      ))}
      {hovered && (
        <mesh
          position={[hovered.x, hovered.y, hovered.z]}
          rotation={[0, hovered.yaw, 0]}
          renderOrder={3}
        >
          <ringGeometry args={[0.3, 0.4, 28]} />
          <meshBasicMaterial
            color="#FFD400"
            transparent
            opacity={0.95}
            side={THREE.DoubleSide}
            depthTest={false}
          />
        </mesh>
      )}
    </group>
  );
}
