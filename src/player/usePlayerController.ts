import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import { DIFFICULTY, useGame } from '../store/gameStore';
import { getWorldBuild } from '../world/worldData';
import { playJump, playLand, playSplash } from '../audio/sound';
import { damp, lerpAngle } from '../utils/math';
import { moveAndCollide } from './collision';
import { playerState, runtime } from './playerState';
import { keys } from './useKeyboard';

export const WALK_SPEED = 4.5;
export const SPRINT_SPEED = 7.5;
export const GRAVITY = 28;
const BUFFER_MS = 140;
/** 점프 키를 일찍 떼면 상승 속도를 줄여 낮게 점프 */
const JUMP_CUT = 0.55;
/** 떨어질 때는 조금 더 빨리 (묵직한 착지감) */
const FALL_GRAVITY_MULT = 1.25;

/** 이동·질주·점프·중력·낙하 복귀 */
export function usePlayerController(group: React.RefObject<THREE.Group>) {
  const { world, spawn } = getWorldBuild();
  const runId = useGame((s) => s.runId);
  const lastGround = useRef(-1e9);
  const safeTimer = useRef(0);
  const jumping = useRef(false);
  const fallSpeed = useRef(0);

  useEffect(() => {
    const p = playerState;
    p.pos.set(...spawn);
    p.vel.set(0, 0, 0);
    p.lastSafe.set(...spawn);
    p.facing = 0;
    p.yaw = 0;
    p.pitch = 0.35;
  }, [runId, spawn]);

  useFrame(({ clock }, rawDt) => {
    const { phase, difficulty, markRespawn } = useGame.getState();
    if (phase === 'paused') return;
    const dt = Math.min(rawDt, 0.05);
    const active = phase === 'playing';
    const p = playerState;
    const diff = DIFFICULTY[difficulty];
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
    p.sprinting = keys.sprint && len > 0;
    const speed = p.sprinting ? SPRINT_SPEED : WALK_SPEED;
    // 지상에선 민첩하게, 공중에선 관성을 살리되 충분히 조절 가능하게
    const k = damp(p.onGround ? 16 : len > 0 ? 8 : 2, dt);
    p.vel.x += (wx * speed - p.vel.x) * k;
    p.vel.z += (wz * speed - p.vel.z) * k;

    // 점프 (코요테 타임 + 입력 버퍼)
    const now = performance.now();
    if (p.onGround) lastGround.current = now;
    if (active && keys.jumpPressedAt > 0 && now - keys.jumpPressedAt < BUFFER_MS && now - lastGround.current < diff.coyoteMs) {
      p.vel.y = Math.sqrt(2 * GRAVITY * diff.jumpHeight);
      keys.jumpPressedAt = -1;
      lastGround.current = -1e9;
      jumping.current = true;
      p.jumpAt = clock.elapsedTime;
      playJump();
    }
    if (jumping.current && !keys.jump && p.vel.y > 0) {
      p.vel.y *= JUMP_CUT;
      jumping.current = false;
    }
    if (p.vel.y <= 0) jumping.current = false;
    const g = p.vel.y < 0 ? GRAVITY * FALL_GRAVITY_MULT : GRAVITY;
    p.vel.y = Math.max(p.vel.y - g * dt, -40);
    const wasGround = p.onGround;
    const vyBefore = p.vel.y;
    p.onGround = moveAndCollide(world, p.pos, p.vel, dt);
    if (!wasGround) fallSpeed.current = Math.min(fallSpeed.current, vyBefore);
    if (p.onGround && !wasGround) {
      const impact = Math.min(1, -fallSpeed.current / 18);
      if (impact > 0.25) {
        p.landAt = clock.elapsedTime;
        p.landImpact = impact;
        playLand(impact);
      }
      fallSpeed.current = 0;
    }
    if (p.onGround) fallSpeed.current = 0;
    p.speed = Math.hypot(p.vel.x, p.vel.z);

    if (len > 0) p.facing = lerpAngle(p.facing, Math.atan2(-wx, -wz), damp(14, dt));

    // 착지 그림자용 지면 높이
    const bx = Math.floor(p.pos.x), bz = Math.floor(p.pos.z);
    let gy = -100;
    for (let y = Math.floor(p.pos.y + 0.01); y >= Math.max(0, Math.floor(p.pos.y) - 30); y--) {
      if (world.isSolid(bx, y - 1, bz) || world.isWater(bx, y - 1, bz)) { gy = y - (world.isWater(bx, y - 1, bz) ? 0.14 : 0); break; }
    }
    p.groundY = gy;

    // 물에 빠지거나 맵 아래로 떨어지면 마지막 안전 지점으로 복귀
    const inWater = world.isWater(bx, Math.floor(p.pos.y + 0.2), bz);
    if (inWater || p.pos.y < -8) {
      if (inWater) playSplash();
      p.pos.copy(p.lastSafe);
      p.vel.set(0, 0, 0);
      markRespawn();
    } else if (p.onGround) {
      safeTimer.current += dt;
      const below = Math.floor(p.pos.y - 0.5);
      if (safeTimer.current > 0.25 && world.isSolid(bx, below, bz)) {
        p.lastSafe.copy(p.pos);
        safeTimer.current = 0;
      }
    }

    if (group.current) {
      group.current.position.copy(p.pos);
      group.current.rotation.y = p.facing;
      group.current.visible = !(p.camClose && active);
    }
  });
}
