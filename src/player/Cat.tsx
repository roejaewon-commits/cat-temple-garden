import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { playerState } from './playerState';

const FUR = '#e8913a';
const FUR_DARK = '#c46f24';
const CREAM = '#f6dcb4';
const BOOT = '#6e2a1c';
const CUFF = '#b5532c';

function Box({ size, pos, color, rot }: { size: [number, number, number]; pos: [number, number, number]; color: string; rot?: [number, number, number] }) {
  return (
    <mesh position={pos} rotation={rot} castShadow>
      <boxGeometry args={size} />
      <meshLambertMaterial color={color} />
    </mesh>
  );
}

/** 다리 하나 (엉덩이 관절에서 회전, 아래에 장화) */
function Leg({ legRef, x, z }: { legRef: React.RefObject<THREE.Group>; x: number; z: number }) {
  return (
    <group ref={legRef} position={[x, 0.4, z]}>
      <Box size={[0.14, 0.22, 0.14]} pos={[0, -0.1, 0]} color={FUR} />
      <Box size={[0.18, 0.06, 0.18]} pos={[0, -0.2, 0]} color={CUFF} />
      <Box size={[0.16, 0.18, 0.16]} pos={[0, -0.3, 0]} color={BOOT} />
      <Box size={[0.16, 0.08, 0.26]} pos={[0, -0.36, -0.05]} color={BOOT} />
    </group>
  );
}

/** 장화 신은 고양이 블록 모델 + 걷기 애니메이션 (원점 = 발바닥 중심, 앞 = -z) */
export function Cat() {
  const body = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const tail = useRef<THREE.Group>(null);
  const tailTip = useRef<THREE.Group>(null);
  const earL = useRef<THREE.Mesh>(null);
  const earR = useRef<THREE.Mesh>(null);
  const legs = [useRef<THREE.Group>(null), useRef<THREE.Group>(null), useRef<THREE.Group>(null), useRef<THREE.Group>(null)];
  const root = useRef<THREE.Group>(null);
  const phase = useRef(0);
  const time = useRef(0);

  useFrame(({ clock }, dt) => {
    time.current += dt;
    // 착지 찌그러짐 · 점프 늘어남 · 질주 기울기
    if (root.current) {
      const sinceLand = clock.elapsedTime - playerState.landAt;
      const sinceJump = clock.elapsedTime - playerState.jumpAt;
      let sq = 0;
      if (sinceLand < 0.25) sq = -Math.sin((sinceLand / 0.25) * Math.PI) * 0.22 * playerState.landImpact;
      if (sinceJump < 0.2) sq += Math.sin((sinceJump / 0.2) * Math.PI) * 0.12;
      root.current.scale.set(1 - sq * 0.6, 1 + sq, 1 - sq * 0.6);
      const lean = playerState.sprinting && playerState.onGround ? -0.12 : 0;
      root.current.rotation.x += (lean - root.current.rotation.x) * Math.min(1, dt * 8);
    }
    const t = time.current;
    const moving = Math.min(playerState.speed / 4.5, 1.6);
    phase.current += dt * (4 + playerState.speed * 1.9);
    const s = Math.sin(phase.current);
    const air = !playerState.onGround;
    const swing = air ? 0 : s * 0.75 * Math.min(moving, 1);
    const tuck = air ? 0.6 : 0;
    // 대각선 다리끼리 같은 위상
    legs[0].current && (legs[0].current.rotation.x = swing - tuck);
    legs[3].current && (legs[3].current.rotation.x = swing + tuck);
    legs[1].current && (legs[1].current.rotation.x = -swing - tuck);
    legs[2].current && (legs[2].current.rotation.x = -swing + tuck);
    if (body.current) body.current.position.y = Math.abs(Math.cos(phase.current)) * 0.05 * Math.min(moving, 1);
    if (tail.current) {
      tail.current.rotation.z = Math.sin(t * 2.2) * 0.35;
      tail.current.rotation.x = -0.5 - moving * 0.35;
    }
    if (tailTip.current) tailTip.current.rotation.x = -0.5 + Math.sin(t * 2.2 + 1) * 0.25;
    if (head.current) head.current.rotation.x = air ? -0.15 : Math.sin(phase.current * 2) * 0.03 * moving;
    // 가끔 귀를 쫑긋
    const twitch = Math.max(0, Math.sin(t * 0.9) - 0.94) * 6;
    if (earL.current) earL.current.rotation.z = 0.15 + twitch;
    if (earR.current) earR.current.rotation.z = -0.15 - Math.max(0, Math.sin(t * 0.9 + 2) - 0.94) * 6;
  });

  return (
    <group ref={root}>
      <Leg legRef={legs[0]} x={-0.14} z={-0.22} />
      <Leg legRef={legs[1]} x={0.14} z={-0.22} />
      <Leg legRef={legs[2]} x={-0.14} z={0.22} />
      <Leg legRef={legs[3]} x={0.14} z={0.22} />
      <group ref={body}>
        {/* 몸통 */}
        <Box size={[0.44, 0.36, 0.78]} pos={[0, 0.56, 0]} color={FUR} />
        <Box size={[0.3, 0.06, 0.5]} pos={[0, 0.37, -0.02]} color={CREAM} />
        <Box size={[0.46, 0.06, 0.12]} pos={[0, 0.66, 0.1]} color={FUR_DARK} />
        <Box size={[0.46, 0.06, 0.12]} pos={[0, 0.66, 0.3]} color={FUR_DARK} />
        {/* 머리 */}
        <group ref={head} position={[0, 0.82, -0.44]}>
          <Box size={[0.48, 0.4, 0.4]} pos={[0, 0.02, 0]} color={FUR} />
          <Box size={[0.22, 0.12, 0.08]} pos={[0, -0.08, -0.22]} color={CREAM} />
          <Box size={[0.06, 0.04, 0.03]} pos={[0, -0.03, -0.27]} color="#e27a8a" />
          <Box size={[0.08, 0.1, 0.02]} pos={[-0.12, 0.06, -0.205]} color="#2b6b3a" />
          <Box size={[0.08, 0.1, 0.02]} pos={[0.12, 0.06, -0.205]} color="#2b6b3a" />
          <Box size={[0.03, 0.08, 0.01]} pos={[-0.12, 0.06, -0.217]} color="#111" />
          <Box size={[0.03, 0.08, 0.01]} pos={[0.12, 0.06, -0.217]} color="#111" />
          <Box size={[0.48, 0.06, 0.1]} pos={[0, 0.2, 0.05]} color={FUR_DARK} />
          <mesh ref={earL} position={[-0.15, 0.27, 0.02]} castShadow>
            <boxGeometry args={[0.13, 0.16, 0.08]} />
            <meshLambertMaterial color={FUR} />
          </mesh>
          <mesh ref={earR} position={[0.15, 0.27, 0.02]} castShadow>
            <boxGeometry args={[0.13, 0.16, 0.08]} />
            <meshLambertMaterial color={FUR} />
          </mesh>
        </group>
        {/* 꼬리 (두 마디) */}
        <group ref={tail} position={[0, 0.64, 0.38]}>
          <Box size={[0.1, 0.1, 0.34]} pos={[0, 0, 0.16]} color={FUR} />
          <group ref={tailTip} position={[0, 0, 0.32]}>
            <Box size={[0.1, 0.1, 0.3]} pos={[0, 0, 0.14]} color={FUR_DARK} />
          </group>
        </group>
      </group>
    </group>
  );
}
