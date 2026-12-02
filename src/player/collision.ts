import type * as THREE from 'three';
import type { VoxelWorld } from '../world/VoxelWorld';

export const PLAYER_HALF = 0.3;
export const PLAYER_HEIGHT = 1.2;
const EPS = 1e-3;

type Axis = 'x' | 'y' | 'z';

function overlapsSolid(world: VoxelWorld, p: THREE.Vector3) {
  const x0 = Math.floor(p.x - PLAYER_HALF), x1 = Math.floor(p.x + PLAYER_HALF);
  const y0 = Math.floor(p.y), y1 = Math.floor(p.y + PLAYER_HEIGHT);
  const z0 = Math.floor(p.z - PLAYER_HALF), z1 = Math.floor(p.z + PLAYER_HALF);
  for (let y = y0; y <= y1; y++)
    for (let z = z0; z <= z1; z++)
      for (let x = x0; x <= x1; x++) if (world.isSolid(x, y, z)) return { x, y, z };
  return null;
}

/** 한 축으로 이동 후 겹치면 블록 경계로 되돌린다 */
function moveAxis(world: VoxelWorld, p: THREE.Vector3, axis: Axis, delta: number): boolean {
  if (delta === 0) return false;
  p[axis] += delta;
  let hit = false;
  // 여러 블록과 겹칠 수 있으므로 해소될 때까지 반복
  for (let guard = 0; guard < 4; guard++) {
    const b = overlapsSolid(world, p);
    if (!b) break;
    hit = true;
    if (axis === 'y') p.y = delta > 0 ? b.y - PLAYER_HEIGHT - EPS : b.y + 1 + EPS;
    else p[axis] = delta > 0 ? b[axis] - PLAYER_HALF - EPS : b[axis] + 1 + PLAYER_HALF + EPS;
  }
  return hit;
}

/** AABB vs 복셀 충돌 처리. 속도를 갱신하고 접지 여부를 돌려준다 */
export function moveAndCollide(world: VoxelWorld, p: THREE.Vector3, v: THREE.Vector3, dt: number) {
  const maxMove = Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)) * dt;
  const steps = Math.max(1, Math.ceil(maxMove / 0.35));
  const h = dt / steps;
  let onGround = false;
  for (let i = 0; i < steps; i++) {
    if (moveAxis(world, p, 'y', v.y * h)) {
      if (v.y < 0) onGround = true;
      v.y = 0;
    }
    if (moveAxis(world, p, 'x', v.x * h)) v.x = 0;
    if (moveAxis(world, p, 'z', v.z * h)) v.z = 0;
  }
  return onGround;
}
