import * as THREE from 'three';
import { mulberry32 } from '../utils/math';

/** 블록 ID */
export const B = {
  AIR: 0,
  GRASS: 1,
  DIRT: 2,
  STONE: 3,
  STONE_BRICK: 4,
  PATH: 5,
  PLANKS: 6,
  LOG: 7,
  RED_WOOD: 8,
  ROOF: 9,
  SAKURA: 10,
  BAMBOO: 11,
  WATER: 12,
  PLASTER: 13,
  SAND: 14,
  MOSSY: 15,
  BRONZE: 16,
  LEAVES: 17,
  CRATE: 18,
  /** 석등 불빛 자리: 충돌은 하지만 메시로 그리지 않음(Lanterns.tsx가 발광체를 그림) */
  LANTERN_LIGHT: 19,
} as const;

/** 아틀라스 타일 번호 */
const T = {
  grassTop: 0, grassSide: 1, dirt: 2, stone: 3, stoneBrick: 4, path: 5, planks: 6, logSide: 7,
  logTop: 8, redWood: 9, roof: 10, sakura: 11, bamboo: 12, water: 13, plaster: 14, sand: 15,
  mossy: 16, bronze: 17, leaves: 18, crate: 19,
};

export const ATLAS_COLS = 8;
export const ATLAS_ROWS = 3;
const TILE = 16;

export interface BlockDef {
  top: number;
  side: number;
  bottom: number;
  solid: boolean;
  /** 이웃 면을 가리는 불투명 블록인지 */
  opaque: boolean;
  /** 메시로 그리는지 */
  render: boolean;
}

const def = (top: number, side = top, bottom = top, extra: Partial<BlockDef> = {}): BlockDef => ({
  top, side, bottom, solid: true, opaque: true, render: true, ...extra,
});

export const BLOCKS: BlockDef[] = [];
BLOCKS[B.AIR] = def(0, 0, 0, { solid: false, opaque: false, render: false });
BLOCKS[B.GRASS] = def(T.grassTop, T.grassSide, T.dirt);
BLOCKS[B.DIRT] = def(T.dirt);
BLOCKS[B.STONE] = def(T.stone);
BLOCKS[B.STONE_BRICK] = def(T.stoneBrick);
BLOCKS[B.PATH] = def(T.path, T.dirt, T.dirt);
BLOCKS[B.PLANKS] = def(T.planks);
BLOCKS[B.LOG] = def(T.logTop, T.logSide, T.logTop);
BLOCKS[B.RED_WOOD] = def(T.redWood);
BLOCKS[B.ROOF] = def(T.roof);
BLOCKS[B.SAKURA] = def(T.sakura);
BLOCKS[B.BAMBOO] = def(T.bamboo);
BLOCKS[B.WATER] = def(T.water, T.water, T.water, { solid: false, opaque: false });
BLOCKS[B.PLASTER] = def(T.plaster);
BLOCKS[B.SAND] = def(T.sand);
BLOCKS[B.MOSSY] = def(T.mossy);
BLOCKS[B.BRONZE] = def(T.bronze);
BLOCKS[B.LEAVES] = def(T.leaves);
BLOCKS[B.CRATE] = def(T.crate);
BLOCKS[B.LANTERN_LIGHT] = def(0, 0, 0, { opaque: false, render: false });

/** 타일 번호 → 아틀라스 UV 사각형 (텍셀 반 칸 안쪽으로 줄여 번짐 방지) */
export function tileUV(tile: number): [number, number, number, number] {
  const col = tile % ATLAS_COLS;
  const row = Math.floor(tile / ATLAS_COLS);
  const w = ATLAS_COLS * TILE;
  const h = ATLAS_ROWS * TILE;
  const pad = 0.5;
  const u0 = (col * TILE + pad) / w;
  const u1 = ((col + 1) * TILE - pad) / w;
  // 캔버스는 위에서 아래, UV는 아래에서 위
  const v1 = 1 - (row * TILE + pad) / h;
  const v0 = 1 - ((row + 1) * TILE - pad) / h;
  return [u0, v0, u1, v1];
}

type RGB = [number, number, number];
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

/** 16×16 픽셀 텍스처 아틀라스를 코드로 그린다 (외부 이미지 없음) */
function paintAtlas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_COLS * TILE;
  canvas.height = ATLAS_ROWS * TILE;
  const ctx = canvas.getContext('2d')!;
  const rnd = mulberry32(1234);

  const tile = (index: number, fn: (x: number, y: number) => RGB) => {
    const ox = (index % ATLAS_COLS) * TILE;
    const oy = Math.floor(index / ATLAS_COLS) * TILE;
    const img = ctx.createImageData(TILE, TILE);
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const [r, g, b] = fn(x, y);
        const i = (y * TILE + x) * 4;
        img.data[i] = Math.max(0, Math.min(255, r));
        img.data[i + 1] = Math.max(0, Math.min(255, g));
        img.data[i + 2] = Math.max(0, Math.min(255, b));
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, ox, oy);
  };
  const noisy = (c: RGB, amt: number): RGB => {
    const k = 1 + (rnd() - 0.5) * amt;
    return [c[0] * k, c[1] * k, c[2] * k];
  };
  const pick = (cs: RGB[]) => cs[Math.floor(rnd() * cs.length)];

  const grass = [hex('#5f9e3a'), hex('#6aab41'), hex('#558f33'), hex('#74b54a')];
  const dirt = [hex('#7a5235'), hex('#86603f'), hex('#6c4a2f'), hex('#8f6a48')];

  tile(T.grassTop, () => noisy(pick(grass), 0.12));
  // 잔디 옆면: 윗줄은 풀, 아래는 흙 (들쭉날쭉한 경계)
  const edge = Array.from({ length: TILE }, () => 3 + Math.floor(rnd() * 3));
  tile(T.grassSide, (x, y) => (y < edge[x] ? noisy(pick(grass), 0.12) : noisy(pick(dirt), 0.12)));
  tile(T.dirt, () => noisy(pick(dirt), 0.15));
  tile(T.stone, () => noisy(pick([hex('#8d8d93'), hex('#7f7f86'), hex('#9a9aa0'), hex('#86868c')]), 0.1));
  tile(T.stoneBrick, (x, y) => {
    const row = Math.floor(y / 4);
    const off = row % 2 ? 4 : 0;
    const mortar = y % 4 === 3 || (x + off) % 8 === 7;
    return mortar ? noisy(hex('#5e5b60'), 0.1) : noisy(pick([hex('#a3a0a6'), hex('#9a979e'), hex('#adaab0')]), 0.08);
  });
  tile(T.path, () => noisy(pick([hex('#b8a98f'), hex('#a8997e'), hex('#c4b79c'), hex('#9b8c73')]), 0.12));
  tile(T.planks, (x, y) => {
    if (y % 4 === 3) return noisy(hex('#7a5530'), 0.08);
    const seam = (y >> 2) % 2 ? x === 5 : x === 12;
    return seam ? noisy(hex('#80592f'), 0.05) : noisy(pick([hex('#b98a52'), hex('#b0834c'), hex('#c29258')]), 0.06);
  });
  tile(T.logSide, (x) => noisy(x % 4 === 0 ? hex('#4a3020') : pick([hex('#5f3e28'), hex('#6a4630'), hex('#56392a')]), 0.1));
  tile(T.logTop, (x, y) => {
    const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
    if (d > 6.5) return noisy(hex('#5a3a26'), 0.1);
    return noisy(Math.floor(d) % 2 ? hex('#b58a5a') : hex('#a27848'), 0.06);
  });
  tile(T.redWood, (x) => noisy(x % 5 === 0 ? hex('#8e1f17') : pick([hex('#c4342a'), hex('#b82e25'), hex('#cc3c30')]), 0.07));
  tile(T.roof, (x, y) => {
    const row = Math.floor(y / 4);
    const off = row % 2 ? 2 : 0;
    const groove = y % 4 === 0 || (x + off) % 4 === 0;
    return groove ? noisy(hex('#262a3a'), 0.08) : noisy(pick([hex('#3f4760'), hex('#454e69'), hex('#3a425a')]), 0.07);
  });
  tile(T.sakura, () =>
    rnd() < 0.08 ? noisy(hex('#fff2f6'), 0.05) : noisy(pick([hex('#f4a7c0'), hex('#f7b6cb'), hex('#e993b0'), hex('#fbc4d4')]), 0.06),
  );
  tile(T.bamboo, (x, y) => {
    if (y % 8 === 0) return noisy(hex('#4f7a2a'), 0.05);
    const shade = x < 3 ? 0.8 : x > 12 ? 0.85 : 1;
    const c = pick([hex('#8cbf4a'), hex('#83b545'), hex('#94c652')]);
    return noisy([c[0] * shade, c[1] * shade, c[2] * shade], 0.05);
  });
  tile(T.water, (x, y) => noisy((x + y * 3) % 11 < 2 ? hex('#6fb7d4') : pick([hex('#3a7fb0'), hex('#3576a6'), hex('#4087b8')]), 0.06));
  tile(T.plaster, (x, y) => (y === 15 || x === 0 ? noisy(hex('#d8cdb8'), 0.03) : noisy(pick([hex('#f2ead9'), hex('#eee5d2'), hex('#f6efe0')]), 0.03)));
  tile(T.sand, () => noisy(pick([hex('#d9c38f'), hex('#d0b984'), hex('#e2cd99')]), 0.08));
  tile(T.mossy, () => (rnd() < 0.4 ? noisy(pick([hex('#5f8a3c'), hex('#6b9645')]), 0.12) : noisy(pick([hex('#868a84'), hex('#7a7e78')]), 0.1)));
  tile(T.bronze, (x, y) => noisy((x + y) % 6 === 0 ? hex('#4f7c63') : pick([hex('#a97a3c'), hex('#b5853f'), hex('#9b6f37')]), 0.08));
  tile(T.leaves, () => noisy(pick([hex('#3f7d32'), hex('#4b8c3a'), hex('#356b2a'), hex('#57993f')]), 0.1));
  tile(T.crate, (x, y) => {
    const border = x === 0 || y === 0 || x === 15 || y === 15 || x === y || x === 15 - y;
    return border ? noisy(hex('#6b4626'), 0.06) : noisy(pick([hex('#a87b47'), hex('#b2844e')]), 0.06);
  });
  return canvas;
}

let atlasTexture: THREE.CanvasTexture | null = null;
export function getAtlasTexture(): THREE.CanvasTexture {
  if (atlasTexture) return atlasTexture;
  const tex = new THREE.CanvasTexture(paintAtlas());
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  atlasTexture = tex;
  return tex;
}
