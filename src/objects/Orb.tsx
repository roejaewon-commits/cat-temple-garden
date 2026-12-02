import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { DIFFICULTY, useGame } from '../store/gameStore';
import { playerState } from '../player/playerState';
import { playPickup } from '../audio/sound';
import { ORBS } from './orbPositions';

const ABSORB_TIME = 0.45;

const coreGeo = new THREE.IcosahedronGeometry(0.28, 2);
const haloGeo = new THREE.IcosahedronGeometry(0.5, 2);
const beamGeo = new THREE.CylinderGeometry(0.06, 0.18, 7, 8, 1, true);

/** 영혼의 구슬: 발광·부유·흡수 연출 */
function Orb({ index }: { index: number }) {
  const def = ORBS[index];
  const group = useRef<THREE.Group>(null);
  const absorb = useRef(-1);
  const start = useMemo(() => new THREE.Vector3(...def.pos), [def]);
  const mats = useMemo(
    () => ({
      core: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 3.4, 4.5), toneMapped: false }),
      halo: new THREE.MeshBasicMaterial({
        color: new THREE.Color(0.5, 1.2, 1.8), transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
      }),
      beam: new THREE.MeshBasicMaterial({
        color: new THREE.Color(0.4, 0.9, 1.3), transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
      }),
    }),
    [],
  );
  const runId = useGame((s) => s.runId);

  useEffect(() => {
    absorb.current = -1;
    if (group.current) {
      group.current.visible = true;
      group.current.scale.setScalar(1);
      group.current.position.copy(start);
    }
  }, [runId, start]);

  useFrame(({ clock }, dt) => {
    const g = group.current;
    if (!g) return;
    const { phase, collected, collectOrb, difficulty } = useGame.getState();
    const pick = DIFFICULTY[difficulty].pickRadius;
    if (absorb.current >= 0) {
      // 고양이 쪽으로 빨려 들어가며 작아짐
      absorb.current += dt;
      const k = Math.min(absorb.current / ABSORB_TIME, 1);
      const to = playerState.pos;
      g.position.lerp(new THREE.Vector3(to.x, to.y + 0.6, to.z), k * 0.5);
      g.scale.setScalar(1 - k);
      if (k >= 1) g.visible = false;
      return;
    }
    if (collected[index]) {
      g.visible = false;
      return;
    }
    const t = clock.elapsedTime + index;
    g.position.set(start.x, start.y + Math.sin(t * 1.8) * 0.15, start.z);
    g.rotation.y = t * 0.8;
    const pulse = 1 + Math.sin(t * 3) * 0.08;
    g.children[1].scale.setScalar(pulse);

    if (phase === 'playing') {
      const p = playerState.pos;
      const dx = p.x - g.position.x, dy = p.y + 0.6 - g.position.y, dz = p.z - g.position.z;
      if (dx * dx + dy * dy + dz * dz < pick * pick) {
        absorb.current = 0;
        playPickup();
        collectOrb(index, def.name);
      }
    }
  });

  return (
    <group ref={group} position={start}>
      <mesh geometry={coreGeo} material={mats.core} />
      <mesh geometry={haloGeo} material={mats.halo} />
      <mesh geometry={beamGeo} material={mats.beam} position={[0, 3.3, 0]} />
    </group>
  );
}

export function Orbs() {
  return (
    <>
      {ORBS.map((_, i) => (
        <Orb key={i} index={i} />
      ))}
    </>
  );
}
