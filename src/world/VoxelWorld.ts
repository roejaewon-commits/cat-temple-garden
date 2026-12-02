import { B, BLOCKS } from './blocks';

export const SIZE_X = 96;
export const SIZE_Y = 40;
export const SIZE_Z = 96;

/** 복셀 그리드 저장·조회 */
export class VoxelWorld {
  readonly data = new Uint8Array(SIZE_X * SIZE_Y * SIZE_Z);

  inBounds(x: number, y: number, z: number) {
    return x >= 0 && y >= 0 && z >= 0 && x < SIZE_X && y < SIZE_Y && z < SIZE_Z;
  }

  getBlock(x: number, y: number, z: number): number {
    if (!this.inBounds(x, y, z)) return B.AIR;
    return this.data[(y * SIZE_Z + z) * SIZE_X + x];
  }

  setBlock(x: number, y: number, z: number, id: number) {
    if (!this.inBounds(x, y, z)) return;
    this.data[(y * SIZE_Z + z) * SIZE_X + x] = id;
  }

  fill(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, id: number) {
    for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++)
      for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++)
        for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) this.setBlock(x, y, z, id);
  }

  /** 충돌 판정용. 맵 가장자리 바깥(수평)은 보이지 않는 벽으로 취급 */
  isSolid(x: number, y: number, z: number): boolean {
    if (x < 0 || z < 0 || x >= SIZE_X || z >= SIZE_Z) return true;
    if (y < 0 || y >= SIZE_Y) return false;
    return BLOCKS[this.getBlock(x, y, z)].solid;
  }

  isWater(x: number, y: number, z: number) {
    return this.getBlock(x, y, z) === B.WATER;
  }

  /** (x,z) 열에서 가장 높은 고체 블록 윗면 높이 */
  surfaceHeight(x: number, z: number): number {
    for (let y = SIZE_Y - 1; y >= 0; y--) {
      const id = this.getBlock(x, y, z);
      if (id !== B.AIR) return y + 1;
    }
    return 0;
  }
}
