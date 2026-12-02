import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { playerState } from '../player/playerState';
import { useGame } from '../store/gameStore';

/** 노을 태양 방향 (북서쪽 낮은 하늘) — 하늘 셰이더와 공유 */
export const SUN_DIR = new THREE.Vector3(-0.55, 0.2, -0.81).normalize();
export const FOG_COLOR = new THREE.Color('#b8646a');

/** 태양광(그림자) · 반구광 · 안개 */
export function Lighting() {
  const sun = useRef<THREE.DirectionalLight>(null);
  const scene = useThree((s) => s.scene);

  useEffect(() => {
    scene.fog = new THREE.FogExp2(FOG_COLOR, 0.0075);
    scene.add(sun.current!.target);
    return () => {
      scene.fog = null;
    };
  }, [scene]);

  // 그림자 카메라가 플레이어(또는 타이틀에선 맵 중앙)를 따라다님
  useFrame(() => {
    const l = sun.current;
    if (!l) return;
    const phase = useGame.getState().phase;
    const c = phase === 'playing' || phase === 'paused' ? playerState.pos : new THREE.Vector3(48, 8, 48);
    const fx = Math.round(c.x), fz = Math.round(c.z);
    l.target.position.set(fx, c.y, fz);
    l.position.set(fx + SUN_DIR.x * 60, c.y + SUN_DIR.y * 60, fz + SUN_DIR.z * 60);
    const wide = phase === 'title' || phase === 'victory';
    const r = wide ? 60 : 32;
    const cam = l.shadow.camera;
    if (cam.right !== r) {
      cam.left = -r; cam.right = r; cam.top = r; cam.bottom = -r;
      cam.updateProjectionMatrix();
    }
  });

  return (
    <>
      <directionalLight
        ref={sun}
        color="#ffb27a"
        intensity={2.3}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={160}
        shadow-bias={-0.0006}
        shadow-normalBias={0.04}
      />
      <hemisphereLight args={['#9d8ae0', '#6b4636', 1.05]} />
      <ambientLight color="#ffd9c4" intensity={0.15} />
    </>
  );
}
