import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGame } from '../store/gameStore';
import { playFirework } from '../audio/sound';

const BURSTS = 14;
const PER = 160;
const TOTAL = BURSTS * PER;
const RISE = 1.1;
const LIFE = 2.6;
const PALETTE = ['#ff5a7a', '#ffd34d', '#5ad1ff', '#9dff6a', '#d07bff', '#ff9a3d', '#ffffff'];

interface Burst {
  at: number;
  origin: THREE.Vector3;
  apex: number;
  color: THREE.Color;
  color2: THREE.Color;
  exploded: boolean;
}

/** 축하 불꽃놀이: 폭죽 14발, 약 8초 */
export function Fireworks() {
  const points = useRef<THREE.Points>(null);
  const startedAt = useRef(-1);
  const { geo, pos, col, vel, bursts } = useMemo(() => {
    const pos = new Float32Array(TOTAL * 3).fill(-1000);
    const col = new Float32Array(TOTAL * 3);
    const vel = new Float32Array(TOTAL * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const bursts: Burst[] = [];
    return { geo, pos, col, vel, bursts };
  }, []);
  const mat = useMemo(
    () =>
      new THREE.PointsMaterial({
        size: 0.55, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false,
      }),
    [],
  );

  const setup = () => {
    bursts.length = 0;
    for (let i = 0; i < BURSTS; i++) {
      const c = new THREE.Color(PALETTE[Math.floor(Math.random() * PALETTE.length)]);
      const c2 = new THREE.Color(PALETTE[Math.floor(Math.random() * PALETTE.length)]);
      bursts.push({
        at: 0.6 + i * 0.42 + Math.random() * 0.2,
        origin: new THREE.Vector3(48.5 + (Math.random() - 0.5) * 34, 14, 24 + (Math.random() - 0.5) * 16),
        apex: 30 + Math.random() * 10,
        color: c, color2: c2, exploded: false,
      });
    }
    pos.fill(-1000);
    col.fill(0);
  };

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const phase = useGame.getState().phase;
    const g = points.current;
    if (!g) return;
    if (phase !== 'victory') {
      if (startedAt.current >= 0) {
        startedAt.current = -1;
        pos.fill(-1000);
        geo.attributes.position.needsUpdate = true;
      }
      g.visible = false;
      return;
    }
    if (startedAt.current < 0) {
      startedAt.current = clock.elapsedTime;
      setup();
    }
    g.visible = true;
    const t = clock.elapsedTime - startedAt.current;

    for (let b = 0; b < BURSTS; b++) {
      const B = bursts[b];
      const lt = t - B.at;
      const base = b * PER;
      if (lt < 0) continue;
      if (lt < RISE) {
        // 올라가는 로켓 (첫 입자만 사용)
        const k = lt / RISE;
        const y = B.origin.y + (B.apex - B.origin.y) * (1 - (1 - k) * (1 - k));
        pos[base * 3] = B.origin.x; pos[base * 3 + 1] = y; pos[base * 3 + 2] = B.origin.z;
        col[base * 3] = 3; col[base * 3 + 1] = 2.2; col[base * 3 + 2] = 1.2;
        continue;
      }
      if (!B.exploded) {
        B.exploded = true;
        playFirework();
        const speed = 7 + Math.random() * 4;
        for (let i = 0; i < PER; i++) {
          const j = (base + i) * 3;
          const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u);
          const s = speed * (0.85 + Math.random() * 0.15);
          vel[j] = r * Math.cos(a) * s; vel[j + 1] = u * s; vel[j + 2] = r * Math.sin(a) * s;
          pos[j] = B.origin.x; pos[j + 1] = B.apex; pos[j + 2] = B.origin.z;
        }
      }
      const life = (lt - RISE) / LIFE;
      const fade = life >= 1 ? 0 : (1 - life) ** 1.5 * 2.4;
      for (let i = 0; i < PER; i++) {
        const j = (base + i) * 3;
        vel[j] *= 1 - 1.6 * dt; vel[j + 1] = vel[j + 1] * (1 - 1.6 * dt) - 4 * dt; vel[j + 2] *= 1 - 1.6 * dt;
        pos[j] += vel[j] * dt; pos[j + 1] += vel[j + 1] * dt; pos[j + 2] += vel[j + 2] * dt;
        const c = i % 3 === 0 ? B.color2 : B.color;
        const tw = 0.7 + Math.random() * 0.3;
        col[j] = c.r * fade * tw; col[j + 1] = c.g * fade * tw; col[j + 2] = c.b * fade * tw;
      }
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
  });

  return <points ref={points} geometry={geo} material={mat} frustumCulled={false} visible={false} />;
}
