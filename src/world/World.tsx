import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getAtlasTexture } from './blocks';
import { CHUNK, meshChunk } from './chunkMesher';
import { SIZE_X, SIZE_Z } from './VoxelWorld';
import { getWorldBuild } from './worldData';

const W = 64;

/** 반복되는 물결 높이 함수 (주기가 텍스처 크기에 딱 맞아 이음매 없음) */
const wave = (x: number, y: number) => {
  const a = (Math.PI * 2) / W;
  return (
    Math.sin(x * a * 2 + Math.sin(y * a * 3) * 1.5) * 0.5 +
    Math.sin(y * a * 4 + Math.sin(x * a * 2) * 2) * 0.35 +
    Math.sin((x + y) * a * 5) * 0.15
  );
};

/** 픽셀풍 물 텍스처 + 노멀맵 (태양 반사로 반짝임) */
function makeWaterTextures() {
  const color = document.createElement('canvas');
  const normal = document.createElement('canvas');
  color.width = color.height = normal.width = normal.height = W;
  const cc = color.getContext('2d')!, nc = normal.getContext('2d')!;
  const ci = cc.createImageData(W, W), ni = nc.createImageData(W, W);
  for (let y = 0; y < W; y++)
    for (let x = 0; x < W; x++) {
      // 4픽셀 단위로 양자화해 블록 느낌 유지
      const qx = Math.floor(x / 4) * 4, qy = Math.floor(y / 4) * 4;
      const h = wave(qx, qy);
      const i = (y * W + x) * 4;
      const light = h > 0.55 ? 1 : 0;
      ci.data[i] = 52 + h * 14 + light * 70;
      ci.data[i + 1] = 118 + h * 18 + light * 70;
      ci.data[i + 2] = 168 + h * 20 + light * 50;
      ci.data[i + 3] = 255;
      const dx = wave(qx + 4, qy) - wave(qx - 4, qy);
      const dy = wave(qx, qy + 4) - wave(qx, qy - 4);
      const n = new THREE.Vector3(-dx * 0.9, -dy * 0.9, 1).normalize();
      ni.data[i] = (n.x * 0.5 + 0.5) * 255;
      ni.data[i + 1] = (n.y * 0.5 + 0.5) * 255;
      ni.data[i + 2] = (n.z * 0.5 + 0.5) * 255;
      ni.data[i + 3] = 255;
    }
  cc.putImageData(ci, 0, 0);
  nc.putImageData(ni, 0, 0);
  const map = new THREE.CanvasTexture(color);
  map.colorSpace = THREE.SRGBColorSpace;
  const normalMap = new THREE.CanvasTexture(normal);
  for (const t of [map, normalMap]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
  }
  return { map, normalMap };
}

/** 청크 메시 렌더링 */
export function World() {
  const { solidMat, waterMat, chunks, water } = useMemo(() => {
    const { world } = getWorldBuild();
    const tex = getAtlasTexture();
    const water = makeWaterTextures();
    const solidMat = new THREE.MeshLambertMaterial({ map: tex, vertexColors: true });
    const waterMat = new THREE.MeshPhongMaterial({
      map: water.map,
      normalMap: water.normalMap,
      normalScale: new THREE.Vector2(0.8, 0.8),
      specular: new THREE.Color('#ffc58a'),
      shininess: 70,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    });
    const chunks: { key: string; solid: THREE.BufferGeometry | null; water: THREE.BufferGeometry | null }[] = [];
    for (let cz = 0; cz < SIZE_Z / CHUNK; cz++)
      for (let cx = 0; cx < SIZE_X / CHUNK; cx++) chunks.push({ key: `${cx},${cz}`, ...meshChunk(world, cx, cz) });
    return { solidMat, waterMat, chunks, water };
  }, []);

  // 물결이 천천히 흐름
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    water.map.offset.set(t * 0.03, t * 0.012);
    water.normalMap.offset.set(-t * 0.02, t * 0.035);
  });

  useEffect(() => {
    // 지형 메싱이 끝나면 로딩 화면 제거
    const el = document.getElementById('loading');
    if (el) {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 700);
    }
  }, []);

  return (
    <group>
      {chunks.map((c) => (
        <group key={c.key}>
          {c.solid && <mesh geometry={c.solid} material={solidMat} castShadow receiveShadow />}
          {c.water && <mesh geometry={c.water} material={waterMat} receiveShadow renderOrder={1} />}
        </group>
      ))}
    </group>
  );
}
