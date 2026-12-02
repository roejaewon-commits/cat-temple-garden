import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGame } from '../store/gameStore';
import { getWorldBuild } from '../world/worldData';

/** 아래를 가리키는 화살표(블록 3단) */
function makeChevron() {
  const g = new THREE.BufferGeometry();
  const boxes: THREE.BufferGeometry[] = [
    new THREE.BoxGeometry(0.5, 0.14, 0.14).translate(0, 0.28, 0),
    new THREE.BoxGeometry(0.32, 0.14, 0.14).translate(0, 0.14, 0),
    new THREE.BoxGeometry(0.14, 0.14, 0.14).translate(0, 0, 0),
  ];
  const pos: number[] = [], norm: number[] = [], idx: number[] = [];
  let off = 0;
  for (const b of boxes) {
    const p = b.attributes.position.array, n = b.attributes.normal.array, ix = b.index!.array;
    pos.push(...p); norm.push(...n);
    for (const i of ix) idx.push(i + off);
    off += b.attributes.position.count;
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  g.setIndex(idx);
  return g;
}

/** 오르는 길 시작점: 빛나는 화살표 + 바닥 고리 (해당 구슬을 모으면 사라짐) */
export function RouteMarkers() {
  const { routes } = getWorldBuild();
  const groups = useRef<(THREE.Group | null)[]>([]);
  const res = useMemo(
    () => ({
      chevron: makeChevron(),
      ring: new THREE.RingGeometry(0.45, 0.6, 24).rotateX(-Math.PI / 2),
      arrowMat: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 2.0, 0.7), toneMapped: false }),
      ringMat: new THREE.MeshBasicMaterial({
        color: new THREE.Color(2.0, 1.3, 0.4), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
      }),
    }),
    [],
  );

  useFrame(({ clock }) => {
    const { collected, phase } = useGame.getState();
    const t = clock.elapsedTime;
    routes.forEach((r, i) => {
      const g = groups.current[i];
      if (!g) return;
      g.visible = phase !== 'title' && phase !== 'victory' && !collected[r.orb];
      const arrow = g.children[0];
      arrow.position.y = 1.9 + Math.sin(t * 3 + i) * 0.18;
      arrow.rotation.y = t * 1.2;
      const ring = g.children[1];
      const k = (t * 0.8 + i * 0.3) % 1;
      ring.scale.setScalar(0.7 + k * 0.9);
      (ring as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>).material.opacity = 0.8 * (1 - k);
    });
  });

  return (
    <>
      {routes.map((r, i) => (
        <group key={i} ref={(el) => (groups.current[i] = el)} position={r.pos}>
          <mesh geometry={res.chevron} material={res.arrowMat} />
          <mesh geometry={res.ring} material={res.ringMat.clone()} position={[0, 0.04, 0]} />
        </group>
      ))}
    </>
  );
}
