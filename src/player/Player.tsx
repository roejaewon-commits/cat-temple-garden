import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Cat } from './Cat';
import { usePlayerController } from './usePlayerController';
import { playerState } from './playerState';
import { useGame } from '../store/gameStore';

/** 발밑 착지 지점 표시: 공중에서도 어디에 떨어질지 보여준다 */
function LandingShadow() {
  const mesh = useRef<THREE.Mesh>(null);
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    const grad = g.createRadialGradient(32, 32, 4, 32, 32, 30);
    grad.addColorStop(0, 'rgba(0,0,0,0.75)');
    grad.addColorStop(0.7, 'rgba(0,0,0,0.35)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }, []);

  useFrame(() => {
    const m = mesh.current;
    if (!m) return;
    const p = playerState;
    const h = p.pos.y - p.groundY;
    m.visible = p.groundY > -50 && h < 25;
    m.position.set(p.pos.x, p.groundY + 0.03, p.pos.z);
    const s = Math.max(0.35, 0.9 - h * 0.04);
    m.scale.set(s, s, s);
    (m.material as THREE.MeshBasicMaterial).opacity = Math.max(0.25, 0.85 - h * 0.05);
  });

  return (
    <mesh ref={mesh} rotation-x={-Math.PI / 2} renderOrder={2}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
    </mesh>
  );
}

const DUST = 48;

/** 착지·질주 때 일어나는 흙먼지 */
function Dust() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const parts = useMemo(() => Array.from({ length: DUST }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0 })), []);
  const geo = useMemo(() => new THREE.BoxGeometry(0.12, 0.12, 0.12), []);
  const mat = useMemo(() => new THREE.MeshLambertMaterial({ color: '#d9bfa0', transparent: true, opacity: 0.8 }), []);
  const st = useRef({ next: 0, lastLand: -10, cursor: 0 });
  const m = useMemo(() => new THREE.Matrix4(), []);

  const emit = (n: number, spread: number) => {
    const p = playerState;
    for (let i = 0; i < n; i++) {
      const d = parts[st.current.cursor++ % DUST];
      const a = Math.random() * Math.PI * 2;
      d.p.set(p.pos.x + Math.cos(a) * 0.25, p.pos.y + 0.05, p.pos.z + Math.sin(a) * 0.25);
      d.v.set(Math.cos(a) * spread, 0.6 + Math.random() * 0.8, Math.sin(a) * spread);
      d.life = 0.5 + Math.random() * 0.3;
    }
  };

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    if (useGame.getState().phase === 'paused') return;
    const p = playerState;
    if (p.landAt !== st.current.lastLand) {
      st.current.lastLand = p.landAt;
      emit(Math.round(6 + p.landImpact * 8), 1.2 + p.landImpact * 1.5);
    }
    if (p.sprinting && p.onGround && clock.elapsedTime > st.current.next) {
      st.current.next = clock.elapsedTime + 0.07;
      emit(1, 0.4);
    }
    const mesh = ref.current!;
    for (let i = 0; i < DUST; i++) {
      const d = parts[i];
      if (d.life > 0) {
        d.life -= dt;
        d.v.multiplyScalar(1 - 3 * dt);
        d.p.addScaledVector(d.v, dt);
      }
      const s = d.life > 0 ? Math.min(1, d.life * 2.5) : 0;
      m.makeScale(s, s, s);
      m.setPosition(d.p);
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={ref} args={[geo, mat, DUST]} frustumCulled={false} />;
}

export function Player() {
  const group = useRef<THREE.Group>(null);
  usePlayerController(group);
  return (
    <>
      <group ref={group}>
        <Cat />
      </group>
      <LandingShadow />
      <Dust />
    </>
  );
}
