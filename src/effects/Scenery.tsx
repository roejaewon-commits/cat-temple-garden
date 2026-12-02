import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getWorldBuild } from '../world/worldData';
import { mulberry32 } from '../utils/math';

const CENTER = new THREE.Vector3(48, 0, 48);

/** 담장 너머 원경: 겹겹이 늘어선 복셀 산 (안개에 묻혀 실루엣으로 보임) */
function Mountains() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const cols = useMemo(() => {
    const rnd = mulberry32(9);
    const out: { x: number; z: number; w: number; h: number; c: THREE.Color }[] = [];
    const layers = [
      { r: 125, amp: 11, base: 3, color: '#4a3058' },
      { r: 175, amp: 18, base: 5, color: '#634066' },
      { r: 240, amp: 26, base: 7, color: '#7d4f68' },
    ];
    layers.forEach((L, li) => {
      const n = Math.round((2 * Math.PI * L.r) / 10);
      const ph = rnd() * 10;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        // 여러 봉우리가 생기도록 사인 합성
        // 태양(북서쪽) 방향은 낮게 깎아 노을 해가 보이도록
        const sunA = Math.atan2(-0.81, -0.55);
        const sunCut = 1 - 0.85 * Math.max(0, Math.cos(a - sunA)) ** 3;
        const h = sunCut * L.base + sunCut * L.amp * Math.max(0, 0.55 * Math.sin(a * 3 + ph) + 0.35 * Math.sin(a * 7 + ph * 2) + 0.25 * Math.sin(a * 13 + li) + 0.2);
        const r = L.r + (rnd() - 0.5) * 8;
        out.push({ x: CENTER.x + Math.cos(a) * r, z: CENTER.z + Math.sin(a) * r, w: 11 + li * 3, h: Math.round(h / 3) * 3 + 2, c: new THREE.Color(L.color) });
      }
    });
    return out;
  }, []);
  const geo = useMemo(() => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), []);
  const mat = useMemo(() => new THREE.MeshLambertMaterial({ color: '#ffffff' }), []);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    cols.forEach((c, i) => {
      m.makeScale(c.w, c.h, c.w);
      m.setPosition(c.x, 0, c.z);
      ref.current!.setMatrixAt(i, m);
      ref.current!.setColorAt(i, c.c);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
    ref.current!.instanceColor!.needsUpdate = true;
  }, [cols]);

  return <instancedMesh ref={ref} args={[geo, mat, cols.length]} frustumCulled={false} />;
}

const SKY_LANTERNS = 46;

/** 노을 하늘로 천천히 떠오르는 종이 등불 */
function SkyLanterns() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const data = useMemo(() => {
    const rnd = mulberry32(31);
    return Array.from({ length: SKY_LANTERNS }, () => ({
      x: CENTER.x + (rnd() - 0.5) * 220, z: CENTER.z - 40 + (rnd() - 0.5) * 200,
      y0: rnd() * 90, sp: 0.6 + rnd() * 0.8, ph: rnd() * 10, s: 0.8 + rnd() * 0.6,
    }));
  }, []);
  const geo = useMemo(() => new THREE.BoxGeometry(0.7, 0.9, 0.7), []);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.2, 0.45), toneMapped: false }), []);
  const m = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  const sc = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const mesh = ref.current!;
    data.forEach((d, i) => {
      const y = 22 + ((d.y0 + t * d.sp) % 90);
      v.set(d.x + Math.sin(t * 0.2 + d.ph) * 3, y, d.z + Math.cos(t * 0.15 + d.ph) * 3);
      q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, t * 0.3 + d.ph);
      // 높이 올라갈수록 작아지며 사라짐
      const fade = Math.min(1, (112 - y) / 20) * Math.min(1, (y - 22) / 6);
      sc.setScalar(d.s * Math.max(0, fade));
      m.compose(v, q, sc);
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={ref} args={[geo, mat, SKY_LANTERNS]} frustumCulled={false} />;
}

const FLOWER_COLORS = ['#ffe36e', '#ff8fb1', '#f4f1ff', '#b48cff'].map((c) => new THREE.Color(c));

/** 잔디 위 작은 꽃 */
function Flowers() {
  const { flowers } = getWorldBuild();
  const heads = useRef<THREE.InstancedMesh>(null);
  const stems = useRef<THREE.InstancedMesh>(null);
  const headGeo = useMemo(() => new THREE.BoxGeometry(0.16, 0.1, 0.16), []);
  const stemGeo = useMemo(() => new THREE.BoxGeometry(0.04, 0.22, 0.04), []);
  const headMat = useMemo(() => new THREE.MeshLambertMaterial({ color: '#ffffff' }), []);
  const stemMat = useMemo(() => new THREE.MeshLambertMaterial({ color: '#4c8a33' }), []);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    flowers.forEach(([x, y, z, c], i) => {
      m.makeTranslation(x, y + 0.11, z);
      stems.current!.setMatrixAt(i, m);
      m.makeTranslation(x, y + 0.25, z);
      heads.current!.setMatrixAt(i, m);
      heads.current!.setColorAt(i, FLOWER_COLORS[c]);
    });
    heads.current!.instanceMatrix.needsUpdate = true;
    stems.current!.instanceMatrix.needsUpdate = true;
    heads.current!.instanceColor!.needsUpdate = true;
  }, [flowers]);

  return (
    <>
      <instancedMesh ref={heads} args={[headGeo, headMat, flowers.length]} />
      <instancedMesh ref={stems} args={[stemGeo, stemMat, flowers.length]} />
    </>
  );
}

export function Scenery() {
  return (
    <>
      <Mountains />
      <SkyLanterns />
      <Flowers />
    </>
  );
}
