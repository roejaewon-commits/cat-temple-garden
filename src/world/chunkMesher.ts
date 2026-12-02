import * as THREE from 'three';
import { B, BLOCKS, tileUV } from './blocks';
import { SIZE_Y, VoxelWorld } from './VoxelWorld';

export const CHUNK = 16;

interface Face {
  dir: [number, number, number];
  kind: 'top' | 'side' | 'bottom';
  corners: { pos: [number, number, number]; uv: [number, number] }[];
}

const FACES: Face[] = [
  { dir: [-1, 0, 0], kind: 'side', corners: [
    { pos: [0, 1, 0], uv: [0, 1] }, { pos: [0, 0, 0], uv: [0, 0] }, { pos: [0, 1, 1], uv: [1, 1] }, { pos: [0, 0, 1], uv: [1, 0] }] },
  { dir: [1, 0, 0], kind: 'side', corners: [
    { pos: [1, 1, 1], uv: [0, 1] }, { pos: [1, 0, 1], uv: [0, 0] }, { pos: [1, 1, 0], uv: [1, 1] }, { pos: [1, 0, 0], uv: [1, 0] }] },
  { dir: [0, -1, 0], kind: 'bottom', corners: [
    { pos: [1, 0, 1], uv: [1, 0] }, { pos: [0, 0, 1], uv: [0, 0] }, { pos: [1, 0, 0], uv: [1, 1] }, { pos: [0, 0, 0], uv: [0, 1] }] },
  { dir: [0, 1, 0], kind: 'top', corners: [
    { pos: [0, 1, 1], uv: [1, 1] }, { pos: [1, 1, 1], uv: [0, 1] }, { pos: [0, 1, 0], uv: [1, 0] }, { pos: [1, 1, 0], uv: [0, 0] }] },
  { dir: [0, 0, -1], kind: 'side', corners: [
    { pos: [1, 0, 0], uv: [0, 0] }, { pos: [0, 0, 0], uv: [1, 0] }, { pos: [1, 1, 0], uv: [0, 1] }, { pos: [0, 1, 0], uv: [1, 1] }] },
  { dir: [0, 0, 1], kind: 'side', corners: [
    { pos: [0, 0, 1], uv: [0, 0] }, { pos: [1, 0, 1], uv: [1, 0] }, { pos: [0, 1, 1], uv: [0, 1] }, { pos: [1, 1, 1], uv: [1, 1] }] },
];

const AO_LEVELS = [0.45, 0.65, 0.83, 1];
const WATER_DROP = 0.14;

class Builder {
  positions: number[] = [];
  normals: number[] = [];
  uvs: number[] = [];
  colors: number[] = [];
  indices: number[] = [];

  toGeometry(): THREE.BufferGeometry | null {
    if (!this.indices.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    g.setIndex(this.indices);
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}

/**
 * 청크 하나의 메시 생성: 보이는 면만 모아(면 컬링) 하나의 지오메트리로 합친다.
 * 꼭짓점 AO(구석 어둡게)로 블록 입체감을 살린다.
 */
export function meshChunk(world: VoxelWorld, cx: number, cz: number) {
  const solid = new Builder();
  const water = new Builder();
  const opaqueAt = (x: number, y: number, z: number) => BLOCKS[world.getBlock(x, y, z)].opaque;

  for (let y = 0; y < SIZE_Y; y++)
    for (let z = cz * CHUNK; z < (cz + 1) * CHUNK; z++)
      for (let x = cx * CHUNK; x < (cx + 1) * CHUNK; x++) {
        const id = world.getBlock(x, y, z);
        const def = BLOCKS[id];
        if (!def.render) continue;
        const isWater = id === B.WATER;
        const waterTop = isWater && world.getBlock(x, y + 1, z) !== B.WATER;

        for (const face of FACES) {
          const [dx, dy, dz] = face.dir;
          const nid = world.getBlock(x + dx, y + dy, z + dz);
          if (isWater) {
            if (nid !== B.AIR) continue;
          } else if (BLOCKS[nid].opaque) continue;

          const out = isWater ? water : solid;
          const tile = face.kind === 'top' ? def.top : face.kind === 'bottom' ? def.bottom : def.side;
          const [u0, v0, u1, v1] = tileUV(tile);
          const ndx = out.positions.length / 3;
          const ao: number[] = [];

          for (const c of face.corners) {
            let py = y + c.pos[1];
            if (waterTop && c.pos[1] === 1) py -= WATER_DROP;
            out.positions.push(x + c.pos[0], py, z + c.pos[2]);
            out.normals.push(dx, dy, dz);
            if (isWater) {
              // 물은 전용 반복 텍스처를 월드 좌표로 입힘 (흐르는 물결 애니메이션용)
              const wx = x + c.pos[0], wz = z + c.pos[2];
              if (dy !== 0) out.uvs.push(wx * 0.25, wz * 0.25);
              else out.uvs.push((dx !== 0 ? wz : wx) * 0.25, py * 0.25);
            } else out.uvs.push(c.uv[0] ? u1 : u0, c.uv[1] ? v1 : v0);

            let level = 3;
            if (!isWater) {
              // 면 법선 방향 이웃 평면에서 이 꼭짓점을 둘러싼 3칸 검사
              const axes = [0, 1, 2].filter((a) => face.dir[a] === 0);
              const s = axes.map((a) => (c.pos[a] === 1 ? 1 : -1));
              const base = [x + dx, y + dy, z + dz];
              const o1 = [...base]; o1[axes[0]] += s[0];
              const o2 = [...base]; o2[axes[1]] += s[1];
              const oc = [...base]; oc[axes[0]] += s[0]; oc[axes[1]] += s[1];
              const side1 = opaqueAt(o1[0], o1[1], o1[2]) ? 1 : 0;
              const side2 = opaqueAt(o2[0], o2[1], o2[2]) ? 1 : 0;
              const corner = opaqueAt(oc[0], oc[1], oc[2]) ? 1 : 0;
              level = side1 && side2 ? 0 : 3 - (side1 + side2 + corner);
            }
            ao.push(level);
            const b = AO_LEVELS[level];
            out.colors.push(b, b, b);
          }
          // AO 이방성 보정: 더 어두운 대각선으로 삼각형을 나눈다
          if (ao[0] + ao[3] > ao[1] + ao[2]) {
            out.indices.push(ndx, ndx + 1, ndx + 3, ndx, ndx + 3, ndx + 2);
          } else {
            out.indices.push(ndx, ndx + 1, ndx + 2, ndx + 2, ndx + 1, ndx + 3);
          }
        }
      }
  return { solid: solid.toGeometry(), water: water.toGeometry() };
}
