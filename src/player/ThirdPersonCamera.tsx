import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useGame } from '../store/gameStore';
import { getWorldBuild } from '../world/worldData';
import { clamp, damp } from '../utils/math';
import { playerState } from './playerState';

const PITCH_MIN = -0.35;
const PITCH_MAX = 1.25;
const DIST_MIN = 2.5;
const DIST_MAX = 9;

const VICTORY_CAM = new THREE.Vector3(48.5, 21, 66);
const VICTORY_LOOK = new THREE.Vector3(48.5, 27, 22);

/** 3인칭 마우스 시점 + 벽 회피. 타이틀·축하 화면의 연출 카메라도 담당 */
export function ThirdPersonCamera() {
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const { world } = getWorldBuild();
  const curDist = useRef(5);
  const look = useRef(new THREE.Vector3());
  const titleT = useRef(0);
  const blend = useRef(0);
  const tmp = useRef({ target: new THREE.Vector3(), dir: new THREE.Vector3(), want: new THREE.Vector3() });

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (document.pointerLockElement !== gl.domElement) return;
      if (useGame.getState().phase !== 'playing') return;
      const sens = useGame.getState().settings.sensitivity;
      playerState.yaw -= e.movementX * sens;
      playerState.pitch = clamp(playerState.pitch + e.movementY * sens, PITCH_MIN, PITCH_MAX);
    };
    const onWheel = (e: WheelEvent) => {
      if (useGame.getState().phase !== 'playing') return;
      playerState.dist = clamp(playerState.dist + Math.sign(e.deltaY) * 0.5, DIST_MIN, DIST_MAX);
    };
    document.addEventListener('mousemove', onMove);
    gl.domElement.addEventListener('wheel', onWheel, { passive: true });
    return () => {
      document.removeEventListener('mousemove', onMove);
      gl.domElement.removeEventListener('wheel', onWheel);
    };
  }, [gl]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const phase = useGame.getState().phase;
    const { target, dir, want } = tmp.current;

    if (phase === 'title' || phase === 'victory') blend.current = 0;
    if (phase === 'title') {
      // 정원 위를 천천히 도는 시네마틱 카메라
      titleT.current += dt * 0.06;
      const a = titleT.current;
      want.set(48 + Math.sin(a) * 46, 26 + Math.sin(a * 0.7) * 4, 50 + Math.cos(a) * 46);
      camera.position.lerp(want, damp(2, dt));
      look.current.lerp(target.set(48, 10, 42), damp(2, dt));
      camera.lookAt(look.current);
      return;
    }
    if (phase === 'victory') {
      camera.position.lerp(VICTORY_CAM, damp(0.9, dt));
      look.current.lerp(VICTORY_LOOK, damp(1.2, dt));
      camera.lookAt(look.current);
      return;
    }

    const p = playerState;
    target.set(p.pos.x, p.pos.y + 1.1, p.pos.z);
    const cp = Math.cos(p.pitch);
    dir.set(Math.sin(p.yaw) * cp, Math.sin(p.pitch), Math.cos(p.yaw) * cp);

    // 플레이어 → 카메라 방향으로 복셀 레이 진행, 블록에 가리면 거리 단축
    let allowed = p.dist;
    for (let t = 0.3; t <= p.dist; t += 0.1) {
      const x = target.x + dir.x * t, y = target.y + dir.y * t, z = target.z + dir.z * t;
      if (world.isSolid(Math.floor(x), Math.floor(y), Math.floor(z))) {
        allowed = Math.max(0.6, t - 0.3);
        break;
      }
    }
    if (allowed < curDist.current) curDist.current = allowed;
    else curDist.current += (allowed - curDist.current) * damp(4, dt);

    want.copy(target).addScaledVector(dir, curDist.current);
    // 타이틀에서 넘어올 때는 부드럽게, 이후에는 바로 따라감
    blend.current = Math.min(1, blend.current + dt * 0.8);
    const follow = blend.current < 1 ? damp(2 + blend.current * 10, dt) : 1;
    camera.position.lerp(want, follow);
    look.current.copy(target);
    camera.lookAt(target);
  });

  return null;
}
