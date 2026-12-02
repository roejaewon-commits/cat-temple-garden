import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mulberry32 } from '../utils/math';

const COUNT = 150;

/** 반딧불: 연못·풀숲 주변에 모여 사인파로 떠다니며 깜빡임 */
export function Fireflies() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const data = useMemo(() => {
    const rnd = mulberry32(77);
    // 연못, 벚나무 숲, 대나무 숲 입구, 사원 앞에 밀집
    const spots: [number, number, number][] = [[24, 58, 15], [74, 62, 12], [34, 36, 8], [48, 50, 14], [20, 84, 12]];
    return Array.from({ length: COUNT }, () => {
      const [cx, cz, r] = spots[Math.floor(rnd() * spots.length)];
      const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * r;
      return {
        x: cx + Math.cos(a) * d, z: cz + Math.sin(a) * d, y: 6.6 + rnd() * 2.8,
        ph: rnd() * 100, sp: 0.4 + rnd() * 0.6, amp: 0.4 + rnd() * 0.8,
      };
    });
  }, []);
  const geo = useMemo(() => new THREE.BoxGeometry(0.09, 0.09, 0.09), []);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 3.4, 0.9), toneMapped: false }), []);
  const m = useMemo(() => new THREE.Matrix4(), []);

  useLayoutEffect(() => {
    ref.current!.frustumCulled = false;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const mesh = ref.current!;
    for (let i = 0; i < COUNT; i++) {
      const f = data[i];
      const tt = t * f.sp + f.ph;
      const blink = Math.max(0, Math.sin(tt * 2.3)) ** 2;
      const s = 0.25 + blink;
      m.makeScale(s, s, s);
      m.setPosition(f.x + Math.sin(tt * 0.7) * f.amp, f.y + Math.sin(tt * 1.3) * 0.4, f.z + Math.cos(tt * 0.6) * f.amp);
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={ref} args={[geo, mat, COUNT]} />;
}
