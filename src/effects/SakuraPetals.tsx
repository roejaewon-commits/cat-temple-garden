import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { playerState } from '../player/playerState';
import { useGame } from '../store/gameStore';

const COUNT = 300;
const RADIUS = 20;
const WIND = new THREE.Vector3(0.7, 0, 0.35);

/** 벚꽃잎: 바람 방향으로 회전하며 낙하, 바닥에 닿으면 플레이어 주변에서 재사용 */
export function SakuraPetals() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const camera = useThree((s) => s.camera);
  const geo = useMemo(() => new THREE.PlaneGeometry(0.14, 0.1), []);
  const mat = useMemo(
    () => new THREE.MeshLambertMaterial({ color: '#ffc0d4', side: THREE.DoubleSide, emissive: new THREE.Color('#5a2234') }),
    [],
  );
  const petals = useMemo(
    () => Array.from({ length: COUNT }, () => ({ pos: new THREE.Vector3(1e4, 0, 0), rot: new THREE.Euler(), spin: new THREE.Vector3(), fall: 1 })),
    [],
  );
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), s: new THREE.Vector3(1, 1, 1), c: new THREE.Vector3() }), []);

  useLayoutEffect(() => {
    ref.current!.frustumCulled = false;
  }, []);

  const respawn = (p: (typeof petals)[number], center: THREE.Vector3, top: boolean) => {
    const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * RADIUS;
    p.pos.set(center.x + Math.cos(a) * d, center.y + (top ? 9 + Math.random() * 5 : Math.random() * 14), center.z + Math.sin(a) * d);
    p.rot.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    p.spin.set((Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4);
    p.fall = 0.7 + Math.random() * 0.7;
  };

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const phase = useGame.getState().phase;
    const { m, q, s, c } = tmp;
    if (phase === 'playing' || phase === 'paused') c.copy(playerState.pos);
    else c.set(camera.position.x, Math.max(4, camera.position.y - 14), camera.position.z);
    const t = clock.elapsedTime;
    const mesh = ref.current!;
    for (let i = 0; i < COUNT; i++) {
      const p = petals[i];
      const far = Math.abs(p.pos.x - c.x) > RADIUS + 4 || Math.abs(p.pos.z - c.z) > RADIUS + 4;
      if (far || p.pos.y < c.y - 3) respawn(p, c, !far);
      if (phase !== 'paused') {
        p.pos.x += (WIND.x + Math.sin(t + i) * 0.3) * dt;
        p.pos.z += (WIND.z + Math.cos(t * 0.8 + i) * 0.3) * dt;
        p.pos.y -= p.fall * dt;
        p.rot.x += p.spin.x * dt;
        p.rot.y += p.spin.y * dt;
        p.rot.z += p.spin.z * dt;
      }
      q.setFromEuler(p.rot);
      m.compose(p.pos, q, s);
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={ref} args={[geo, mat, COUNT]} />;
}
