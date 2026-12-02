import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getWorldBuild } from '../world/worldData';

/** 석등 불빛 (InstancedMesh, Bloom 대상이 되도록 HDR 색) */
export function Lanterns() {
  const { lanterns } = getWorldBuild();
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new THREE.BoxGeometry(0.62, 0.62, 0.62), []);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.7, 0.6), toneMapped: false }), []);
  const frame = useMemo(() => new THREE.MeshLambertMaterial({ color: '#3b2a20' }), []);
  const frameGeo = useMemo(() => new THREE.BoxGeometry(0.8, 0.12, 0.8), []);
  const frameRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    lanterns.forEach(([x, y, z], i) => {
      m.makeTranslation(x, y, z);
      ref.current!.setMatrixAt(i, m);
      m.makeTranslation(x, y - 0.44, z);
      frameRef.current!.setMatrixAt(i, m);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
    frameRef.current!.instanceMatrix.needsUpdate = true;
  }, [lanterns]);

  // 촛불처럼 살짝 일렁임
  useFrame(({ clock }) => {
    const f = 1 + Math.sin(clock.elapsedTime * 7) * 0.05 + Math.sin(clock.elapsedTime * 13.3) * 0.04;
    mat.color.setRGB(3.2 * f, 1.7 * f, 0.6 * f);
  });

  return (
    <>
      <instancedMesh ref={ref} args={[geo, mat, lanterns.length]} />
      <instancedMesh ref={frameRef} args={[frameGeo, frame, lanterns.length]} castShadow />
    </>
  );
}
