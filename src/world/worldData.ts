import { B } from './blocks';
import { SIZE_X, SIZE_Z, VoxelWorld } from './VoxelWorld';
import { mulberry32 } from '../utils/math';

export type Vec3 = [number, number, number];

export interface OrbDef {
  name: string;
  pos: Vec3;
  /** H키 힌트 문구 */
  hint: string;
}

/** 오르는 길 시작점 마커 (해당 구슬을 모으기 전까지 표시) */
export interface RouteMarker {
  orb: number;
  pos: Vec3;
}

/** 가까이 가면 화면에 뜨는 안내 문구 */
export interface TipZone {
  orb: number;
  pos: Vec3;
  radius: number;
  text: string;
}

export interface WorldBuild {
  world: VoxelWorld;
  /** 석등 발광체 중심 좌표 */
  lanterns: Vec3[];
  orbs: OrbDef[];
  routes: RouteMarker[];
  tips: TipZone[];
  /** 꽃 장식 (x, y, z, 색 번호) */
  flowers: [number, number, number, number][];
  spawn: Vec3;
}

const BASE = 6; // 기본 지면 높이 (블록 y 0..5 가 채워짐, 윗면 y=6)
const HILL_C = { x: 82, z: 10 };

function hillHeight(x: number, z: number) {
  const d = Math.hypot(x - HILL_C.x, z - HILL_C.z);
  if (d < 9) return 9;
  return Math.max(0, Math.floor(9 - (d - 9) / 1.4));
}

/** 사원 정원 맵 생성 */
function buildWorld(): WorldBuild {
  const w = new VoxelWorld();
  const rnd = mulberry32(20261202);
  const lanterns: Vec3[] = [];
  const ground = (x: number, z: number) => w.surfaceHeight(x, z);

  // ── 1. 지형 ───────────────────────────────────────────
  for (let z = 0; z < SIZE_Z; z++) {
    for (let x = 0; x < SIZE_X; x++) {
      const h = BASE + hillHeight(x, z);
      for (let y = 0; y < h; y++) {
        w.setBlock(x, y, z, y === h - 1 ? B.GRASS : y >= h - 4 ? B.DIRT : B.STONE);
      }
    }
  }

  const setTop = (x: number, z: number, id: number) => w.setBlock(x, ground(x, z) - 1, z, id);

  /** 석등: 받침 돌 + 불빛 + 기와 지붕 */
  const lantern = (x: number, z: number, baseY = ground(x, z)) => {
    w.setBlock(x, baseY, z, B.STONE);
    w.setBlock(x, baseY + 1, z, B.LANTERN_LIGHT);
    w.setBlock(x, baseY + 2, z, B.ROOF);
    lanterns.push([x + 0.5, baseY + 1.5, z + 0.5]);
  };

  /** 벚나무(또는 초록 나무) */
  const tree = (x: number, z: number, trunkH: number, r: number, ry: number, leaf: number = B.SAKURA) => {
    const g = ground(x, z);
    for (let y = 0; y < trunkH; y++) w.setBlock(x, g + y, z, B.LOG);
    const cy = g + trunkH;
    const R = Math.ceil(r);
    const RY = Math.ceil(ry);
    for (let dy = -RY; dy <= RY; dy++)
      for (let dz = -R; dz <= R; dz++)
        for (let dx = -R; dx <= R; dx++) {
          const e = (dx * dx + dz * dz) / (r * r) + (dy * dy) / (ry * ry);
          if (e < 1 && rnd() > 0.07 && w.getBlock(x + dx, cy + dy, z + dz) === B.AIR) {
            w.setBlock(x + dx, cy + dy, z + dz, leaf);
          }
        }
  };

  // ── 2. 외곽 담장 (회벽 + 기와) ───────────────────────────
  for (let z = 0; z < SIZE_Z; z++)
    for (let x = 0; x < SIZE_X; x++) {
      if (x !== 0 && z !== 0 && x !== SIZE_X - 1 && z !== SIZE_Z - 1) continue;
      const g = ground(x, z);
      w.setBlock(x, g, z, B.PLASTER);
      w.setBlock(x, g + 1, z, B.PLASTER);
      w.setBlock(x, g + 2, z, B.ROOF);
    }

  // ── 3. 광장과 길 ───────────────────────────────────────
  for (let z = 37; z <= 92; z++) for (let x = 45; x <= 51; x++) setTop(x, z, B.PATH);
  for (let z = 68; z <= 84; z++) for (let x = 38; x <= 58; x++) setTop(x, z, B.STONE_BRICK);
  for (let z = 82; z <= 84; z++) for (let x = 59; x <= 84; x++) setTop(x, z, B.PATH);
  // 대나무 숲 입구로 가는 길
  for (let z = 33; z <= 40; z++) for (let x = 29; x <= 32; x++) setTop(x, z, B.PATH);
  for (let z = 38; z <= 40; z++) for (let x = 33; x <= 44; x++) setTop(x, z, B.PATH);

  // ── 4. 정문 (붉은 문) ──────────────────────────────────
  {
    const z = 86;
    w.fill(43, 6, z, 43, 12, z, B.RED_WOOD);
    w.fill(53, 6, z, 53, 12, z, B.RED_WOOD);
    w.fill(41, 12, z, 55, 12, z, B.RED_WOOD);
    w.fill(43, 10, z, 53, 10, z, B.RED_WOOD);
    w.fill(40, 13, z, 56, 13, z, B.ROOF);
    w.setBlock(48, 11, z, B.PLANKS);
    lantern(41, 84);
    lantern(55, 84);
  }

  // ── 5. 연못 · 징검다리 · 나무 다리 ─────────────────────────
  const PC = { x: 24, z: 58, rx: 11, rz: 9 };
  for (let z = 40; z < 80; z++)
    for (let x = 4; x < 44; x++) {
      const e = ((x - PC.x) / PC.rx) ** 2 + ((z - PC.z) / PC.rz) ** 2;
      if (e < 1) {
        w.setBlock(x, 3, z, B.SAND);
        w.setBlock(x, 4, z, B.WATER);
        w.setBlock(x, 5, z, B.WATER);
      } else if (e < 1.35) {
        setTop(x, z, B.SAND);
      }
    }
  // 징검다리 (2×2 이끼 돌, 지면보다 한 칸 높음)
  for (const sx of [31, 27, 23, 19, 15]) w.fill(sx, 3, 61, sx + 1, 6, 62, B.MOSSY);
  // 나무 다리 (가운데가 한 칸 솟은 아치형)
  for (let x = 13; x <= 35; x++) {
    const arch = x >= 19 && x <= 29 ? 1 : 0;
    const dy = BASE + arch;
    for (let z = 52; z <= 54; z++) w.setBlock(x, dy, z, B.PLANKS);
    if (x >= 14 && x <= 34) {
      w.setBlock(x, dy, 51, B.RED_WOOD);
      w.setBlock(x, dy, 55, B.RED_WOOD);
      if (x % 3 === 0) {
        w.setBlock(x, dy + 1, 51, B.RED_WOOD);
        w.setBlock(x, dy + 1, 55, B.RED_WOOD);
      }
    }
  }
  lantern(37, 58);
  lantern(37, 65);
  lantern(11, 50);

  // ── 6. 벚나무 숲 ──────────────────────────────────────
  tree(74, 62, 5, 4.6, 2.6); // 큰 벚나무 (3번 구슬)
  tree(82, 54, 4, 3.4, 2.2);
  tree(66, 70, 4, 3.2, 2.0);
  tree(78, 75, 4, 3.4, 2.2);
  tree(64, 53, 4, 3.0, 2.0);
  tree(40, 46, 4, 3.0, 2.0);
  tree(57, 46, 4, 3.0, 2.0);
  tree(35, 78, 4, 3.0, 2.0);
  tree(62, 78, 4, 3.0, 2.0);
  tree(8, 74, 5, 3.4, 2.2);
  tree(14, 86, 4, 3.0, 2.0, B.LEAVES);
  tree(28, 88, 4, 3.0, 2.0);
  tree(70, 90, 4, 3.0, 2.0, B.LEAVES);
  tree(66, 40, 4, 3.0, 2.0, B.LEAVES);
  // 큰 벚나무 주변 덤불
  for (const [bx, bz] of [[70, 66], [71, 66], [77, 65], [77, 66], [70, 59], [71, 58], [76, 58]]) {
    w.setBlock(bx, ground(bx, bz), bz, B.LEAVES);
  }

  // ── 7. 석등 길 (점점 높아지는 둑길) + 끊긴 틈 + 4번 구슬 단 ───────
  const causewayTop = (z: number) => (z >= 77 ? 7 : z >= 69 ? 8 : z >= 61 ? 9 : 10);
  for (let z = 43; z <= 84; z++) {
    const top = causewayTop(z);
    w.fill(85, BASE, z, 89, top - 1, z, B.STONE_BRICK);
  }
  for (const lz of [81, 73, 65, 57, 49]) {
    lantern(85, lz, causewayTop(lz));
    lantern(89, lz, causewayTop(lz));
  }
  // z 39..42 는 4칸 틈 (질주 점프 필요)
  w.fill(85, BASE, 33, 89, 9, 38, B.STONE_BRICK);
  lantern(85, 33, 10);
  lantern(89, 33, 10);

  // ── 8. 사원 본당 ──────────────────────────────────────
  w.fill(33, BASE, 15, 63, 30, 37, B.AIR);
  w.fill(34, BASE, 16, 62, BASE + 1, 36, B.STONE_BRICK); // 기단 (윗면 8)
  w.fill(44, BASE, 37, 52, BASE, 37, B.STONE_BRICK); // 앞 계단
  w.fill(39, 7, 20, 57, 7, 30, B.PLANKS); // 마루
  for (let y = 8; y <= 12; y++)
    for (let z = 19; z <= 31; z++)
      for (let x = 38; x <= 58; x++) {
        const edgeX = x === 38 || x === 58;
        const edgeZ = z === 19 || z === 31;
        if (!edgeX && !edgeZ) continue;
        const pillar = (edgeZ && (x - 38) % 4 === 0) || (edgeX && (z - 19) % 4 === 0);
        w.setBlock(x, y, z, pillar || y === 12 ? B.RED_WOOD : B.PLASTER);
      }
  w.fill(46, 8, 31, 50, 10, 31, B.AIR); // 정문 입구
  // 계단식 기와 지붕 (한 층씩 안으로 1칸 → 연속 점프로 오름)
  for (let k = 0; ; k++) {
    const x0 = 35 + k, x1 = 61 - k, z0 = 16 + k, z1 = 34 - k;
    if (z0 > z1 || x0 > x1) break;
    w.fill(x0, 13 + k, z0, x1, 13 + k, z1, B.ROOF);
  }
  // 지붕으로 오르는 나무 상자 계단
  for (let i = 0; i < 6; i++) {
    const x = 61 - i;
    w.fill(x, 8, 35, x, 8 + i, 36, B.CRATE);
  }
  lantern(43, 35, 8);
  lantern(53, 35, 8);

  // ── 9. 대나무 숲 미로 ─────────────────────────────────
  const MX = 4, MZ = 6, CW = 8, CH = 11;
  const mx1 = MX + CW * 3, mz1 = MZ + CH * 3;
  w.fill(MX, BASE, MZ, mx1, BASE + 4, mz1, B.BAMBOO);
  const visited = new Set<number>();
  const key = (i: number, j: number) => j * CW + i;
  const carveCell = (i: number, j: number) => w.fill(MX + 3 * i + 1, BASE, MZ + 3 * j + 1, MX + 3 * i + 2, BASE + 4, MZ + 3 * j + 2, B.AIR);
  const adj: number[][] = Array.from({ length: CW * CH }, () => []);
  const stack: [number, number][] = [[CW - 1, CH - 2]];
  visited.add(key(CW - 1, CH - 2));
  carveCell(CW - 1, CH - 2);
  while (stack.length) {
    const [i, j] = stack[stack.length - 1];
    const nbrs = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const)
      .map(([di, dj]) => [i + di, j + dj] as [number, number])
      .filter(([ni, nj]) => ni >= 0 && nj >= 0 && ni < CW && nj < CH && !visited.has(key(ni, nj)));
    if (!nbrs.length) {
      stack.pop();
      continue;
    }
    const [ni, nj] = nbrs[Math.floor(rnd() * nbrs.length)];
    visited.add(key(ni, nj));
    carveCell(ni, nj);
    // 두 칸 사이 벽 허물기
    if (ni !== i) {
      const wx = MX + 3 * Math.max(i, ni);
      w.fill(wx, BASE, MZ + 3 * j + 1, wx, BASE + 4, MZ + 3 * j + 2, B.AIR);
    } else {
      const wz = MZ + 3 * Math.max(j, nj);
      w.fill(MX + 3 * i + 1, BASE, wz, MX + 3 * i + 2, BASE + 4, wz, B.AIR);
    }
    adj[key(i, j)].push(key(ni, nj));
    adj[key(ni, nj)].push(key(i, j));
    stack.push([ni, nj]);
  }
  // 입구 (동쪽 벽)
  const entJ = CH - 2;
  w.fill(mx1, BASE, MZ + 3 * entJ + 1, mx1, BASE + 4, MZ + 3 * entJ + 2, B.AIR);
  lantern(31, 31);
  lantern(31, 38);
  // 입구에서 가장 먼 칸에 구슬
  const dist = new Map<number, number>([[key(CW - 1, entJ), 0]]);
  const queue = [key(CW - 1, entJ)];
  let far = queue[0];
  while (queue.length) {
    const c = queue.shift()!;
    for (const n of adj[c]) {
      if (dist.has(n)) continue;
      dist.set(n, dist.get(c)! + 1);
      if (dist.get(n)! > dist.get(far)!) far = n;
      queue.push(n);
    }
  }
  const farI = far % CW, farJ = Math.floor(far / CW);
  const mazeOrb: Vec3 = [MX + 3 * farI + 2, BASE + 1, MZ + 3 * farJ + 2];
  // 대나무 꼭대기 잎
  for (let z = MZ; z <= mz1; z++)
    for (let x = MX; x <= mx1; x++)
      if (w.getBlock(x, BASE + 4, z) === B.BAMBOO && rnd() < 0.35) w.setBlock(x, BASE + 5, z, B.LEAVES);

  // ── 10. 뒷산 종루 + 발판 ───────────────────────────────
  {
    const top = BASE + 9; // 15
    // 발판 (x, z, 윗면 높이) — 2×2 돌기둥
    const plats: [number, number, number][] = [
      [88, 14, 16], [88, 10, 17], [88, 6, 18], [88, 2, 19], [84, 2, 20],
      [78, 2, 20], // ← 4칸 틈: 질주 점프
      [74, 2, 21], [74, 6, 22], [74, 10, 22], [77, 10, 22],
    ];
    for (const [px, pz, pt] of plats) {
      const g = Math.min(ground(px, pz), ground(px + 1, pz + 1));
      w.fill(px, g, pz, px + 1, pt - 1, pz + 1, B.MOSSY);
    }
    // 종루
    w.fill(80, 22, 8, 84, 22, 12, B.PLANKS);
    for (const [cx, cz] of [[80, 8], [84, 8], [80, 12], [84, 12]]) w.fill(cx, top, cz, cx, 27, cz, B.RED_WOOD);
    for (let k = 0; k < 4; k++) w.fill(79 + k, 28 + k, 7 + k, 85 - k, 28 + k, 13 - k, B.ROOF);
    w.fill(82, 26, 10, 82, 27, 10, B.BRONZE); // 종
    lantern(76, 16);
    lantern(86, 15);
  }

  // ── 11. 기타 장식 ─────────────────────────────────────
  lantern(44, 66);
  lantern(52, 66);
  lantern(60, 88);
  lantern(36, 88);

  const orbs: OrbDef[] = [
    { name: '정문 앞 광장', pos: [48.5, 7, 75.5], hint: '정문을 지나 곧장 북쪽 광장 한가운데에 있어요.' },
    { name: '연못 징검다리', pos: [24, 8, 62], hint: '연못 동쪽 물가에서 이끼 낀 돌을 Space로 하나씩 건너뛰세요. 가운데 돌 위에 있어요.' },
    { name: '큰 벚나무 아래', pos: [72.5, 7, 64.5], hint: '동쪽 벚나무 숲에서 가장 큰 나무의 가지 아래를 살펴보세요.' },
    { name: '석등 길 끝', pos: [87.5, 11, 35.5], hint: '정문 오른쪽 길 끝의 석등 돌길에 올라 북쪽으로! 마지막 4칸 틈은 Shift(질주)+Space로 넘으세요.' },
    { name: '사원 지붕 위', pos: [48.5, 24, 25.5], hint: '사원 앞 오른쪽의 나무 상자 계단으로 처마에 오른 뒤, 계단식 기와지붕을 한 칸씩 점프하세요.' },
    { name: '대나무 숲 미로', pos: mazeOrb, hint: '사원 서쪽 대나무 숲 미로의 동쪽 입구로 들어가 가장 깊은 곳까지. 나침반 마커를 따라가세요.' },
    { name: '뒷산 종루', pos: [82.5, 24, 10.5], hint: '북동쪽 언덕 위, 종루 동쪽의 낮은 돌기둥부터 밟고 돌아 올라가세요. 북쪽 4칸 틈은 질주 점프!' },
  ];

  const routes: RouteMarker[] = [
    { orb: 1, pos: [34.5, 6, 61.5] },
    { orb: 3, pos: [87.5, 6, 86] },
    { orb: 4, pos: [62.5, 8, 35.5] },
    { orb: 5, pos: [30.5, 6, 35] },
    { orb: 6, pos: [89, 16, 15] },
  ];

  const tips: TipZone[] = [
    { orb: 1, pos: [33, 6, 62], radius: 5, text: '돌 위로 Space 점프! 물에 빠지면 마지막으로 서 있던 곳으로 돌아와요' },
    { orb: 3, pos: [87.5, 6, 86], radius: 4, text: '석등 길 입구 — 계단을 점프로 올라 북쪽 끝까지 가세요' },
    { orb: 3, pos: [87.5, 10, 44.5], radius: 3, text: '4칸 틈! Shift(질주)를 누른 채 달리다 Space로 멀리 뛰세요' },
    { orb: 4, pos: [60, 8, 36], radius: 6, text: '나무 상자를 밟고 처마로! 지붕은 한 칸씩 점프해 꼭대기까지' },
    { orb: 5, pos: [30.5, 6, 35], radius: 4, text: '대나무 숲 미로 입구 — 나침반의 구슬 마커를 따라가세요' },
    { orb: 6, pos: [88.5, 15, 15.5], radius: 4.5, text: '돌기둥을 하나씩 밟고 종루를 돌아 올라가세요' },
    { orb: 6, pos: [84.5, 20, 2.5], radius: 2.5, text: '4칸 틈! Shift + Space 질주 점프로 서쪽 기둥까지' },
    { orb: 6, pos: [77.5, 22, 10.5], radius: 2.5, text: '마지막! 종루 바닥으로 점프해 종 아래의 구슬을 얻으세요' },
  ];

  // 잔디 위 꽃 장식
  const flowers: [number, number, number, number][] = [];
  for (let z = 1; z < SIZE_Z - 1; z++)
    for (let x = 1; x < SIZE_X - 1; x++) {
      const g = ground(x, z);
      if (w.getBlock(x, g - 1, z) !== B.GRASS || rnd() > 0.07) continue;
      flowers.push([x + 0.2 + rnd() * 0.6, g, z + 0.2 + rnd() * 0.6, Math.floor(rnd() * 4)]);
    }

  return { world: w, lanterns, orbs, routes, tips, flowers, spawn: [48.5, BASE, 91.5] };
}

let cached: WorldBuild | null = null;
export function getWorldBuild(): WorldBuild {
  if (!cached) cached = buildWorld();
  return cached;
}
