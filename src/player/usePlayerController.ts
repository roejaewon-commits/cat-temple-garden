import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import { useGame } from '../store/gameStore';
import { getWorldBuild } from '../world/worldData';
import { playJump, playSplash } from '../audio/sound';
import { damp, lerpAngle } from '../utils/math';
import { moveAndCollide } from './collision';
import { playerState, runtime } from './playerState';
import { keys } from './useKeyboard';

export const WALK_SPEED = 4.5;
export const SPRINT_SPEED = 7.5;
export const GRAVITY = 28;
export const JUMP_HEIGHT = 1.3;
const JUMP_V = Math.sqrt(2 * GRAVITY * JUMP_HEIGHT);
const COYOTE_MS = 110;
const BUFFER_MS = 130;

/** 이동·질주·점프·중력·낙하 복귀 */
export function usePlayerController(group: React.RefObject<THREE.Group>) {
  const { world, spawn } = getWorldBuild();
  const runId = useGame((s) => s.runId);
  const lastGround = useRef(-1e9);
  const safeTimer = useRef(0);

  useEffect(() => {
    const p = playerState;
    p.pos.set(...spawn);
    p.vel.set(0, 0, 0);
    p.lastSafe.set(...spawn);
    p.facing = 0;
    p.yaw = 0;
    p.pitch = 0.35;
  }, [runId, spawn]);

  useFrame((_, rawDt) => {
    const phase = useGame.getState().phase;
    if (phase === 'paused') return;
    const dt = Math.min(rawDt, 0.05);
    const active = phase === 'playing';
    const p = playerState;
    if (active) runtime.elapsed += dt * 1000;

    // 카메라 기준 이동 방향
    let ix = 0, iz = 0;
    if (active) {
      if (keys.forward) iz += 1;
      if (keys.back) iz -= 1;
      if (keys.right) ix += 1;
      if (keys.left) ix -= 1;
    }
    const sy = Math.sin(p.yaw), cy = Math.cos(p.yaw);
    let wx = -sy * iz + cy * ix;
    let wz = -cy * iz - sy * ix;
    const len = Math.hypot(wx, wz);
    if (len > 0) { wx /= len; wz /= len; }
    const speed = keys.sprint ? SPRINT_SPEED : WALK_SPEED;
    const k = damp(p.onGround ? 14 : 6, dt);
    p.vel.x += (wx * speed - p.vel.x) * k;
    p.vel.z += (wz * speed - p.vel.z) * k;

    // 점프 (코요테 타임 + 입력 버퍼)
    const now = performance.now();
    if (p.onGround) lastGround.current = now;
    if (active && keys.jumpPressedAt > 0 && now - keys.jumpPressedAt < BUFFER_MS && now - lastGround.current < COYOTE_MS) {
      p.vel.y = JUMP_V;
      keys.jumpPressedAt = -1;
      lastGround.current = -1e9;
      playJump();
    }
    p.vel.y = Math.max(p.vel.y - GRAVITY * dt, -40);
    p.onGround = moveAndCollide(world, p.pos, p.vel, dt);
    p.speed = Math.hypot(p.vel.x, p.vel.z);

    if (len > 0) p.facing = lerpAngle(p.facing, Math.atan2(-wx, -wz), damp(12, dt));

    // 물에 빠지거나 맵 아래로 떨어지면 마지막 안전 지점으로 복귀
    const inWater = world.isWater(Math.floor(p.pos.x), Math.floor(p.pos.y + 0.2), Math.floor(p.pos.z));
    if (inWater || p.pos.y < -8) {
      if (inWater) playSplash();
      p.pos.copy(p.lastSafe);
      p.vel.set(0, 0, 0);
    } else if (p.onGround) {
      safeTimer.current += dt;
      const below = Math.floor(p.pos.y - 0.5);
      if (safeTimer.current > 0.25 && world.isSolid(Math.floor(p.pos.x), below, Math.floor(p.pos.z))) {
        p.lastSafe.copy(p.pos);
        safeTimer.current = 0;
      }
    }

    if (group.current) {
      group.current.position.copy(p.pos);
      group.current.rotation.y = p.facing;
    }
  });
}
