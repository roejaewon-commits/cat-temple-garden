import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { getAtlasTexture } from './blocks';
import { CHUNK, meshChunk } from './chunkMesher';
import { SIZE_X, SIZE_Z } from './VoxelWorld';
import { getWorldBuild } from './worldData';

/** 청크 메시 렌더링 */
export function World() {
  const { solidMat, waterMat, chunks } = useMemo(() => {
    const { world } = getWorldBuild();
    const tex = getAtlasTexture();
    const solidMat = new THREE.MeshLambertMaterial({ map: tex, vertexColors: true });
    const waterMat = new THREE.MeshLambertMaterial({
      map: tex, transparent: true, opacity: 0.72, depthWrite: false, color: new THREE.Color('#bfe2ff'),
    });
    const chunks: { key: string; solid: THREE.BufferGeometry | null; water: THREE.BufferGeometry | null }[] = [];
    for (let cz = 0; cz < SIZE_Z / CHUNK; cz++)
      for (let cx = 0; cx < SIZE_X / CHUNK; cx++) chunks.push({ key: `${cx},${cz}`, ...meshChunk(world, cx, cz) });
    return { solidMat, waterMat, chunks };
  }, []);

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
