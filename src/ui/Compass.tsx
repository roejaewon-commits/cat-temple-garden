import { useEffect, useRef } from 'react';
import { playerState } from '../player/playerState';
import { useGame } from '../store/gameStore';
import { ORBS } from '../objects/orbPositions';

const HALF_FOV = 100; // 띠에 보이는 좌우 각도
const HALF_W = 210; // 띠 절반 폭(px)
const LABELS: [number, string][] = [[0, '북'], [45, '북동'], [90, '동'], [135, '남동'], [180, '남'], [225, '남서'], [270, '서'], [315, '북서']];
const TICKS = Array.from({ length: 24 }, (_, i) => i * 15).filter((a) => a % 45 !== 0);

const rel = (angle: number, heading: number) => ((((angle - heading) % 360) + 540) % 360) - 180;

/** 상단 나침반: 방위 + 가장 가까운 미수집 구슬 방향·거리 */
export function Compass() {
  const labelRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const tickRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const marker = useRef<HTMLDivElement>(null);
  const markerText = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let raf = 0;
    const place = (el: HTMLElement | null, r: number) => {
      if (!el) return;
      const vis = Math.abs(r) <= HALF_FOV;
      el.style.opacity = vis ? String(1 - Math.abs(r) / HALF_FOV / 1.4) : '0';
      el.style.transform = `translateX(${(r / HALF_FOV) * HALF_W}px) translateX(-50%)`;
    };
    const tick = () => {
      const heading = ((-playerState.yaw * 180) / Math.PI + 3600) % 360;
      LABELS.forEach(([a], i) => place(labelRefs.current[i], rel(a, heading)));
      TICKS.forEach((a, i) => place(tickRefs.current[i], rel(a, heading)));

      // 가장 가까운 미수집 구슬
      const { collected } = useGame.getState();
      const p = playerState.pos;
      let best = -1, bestD = Infinity;
      ORBS.forEach((o, i) => {
        if (collected[i]) return;
        const d = Math.hypot(o.pos[0] - p.x, o.pos[1] - p.y, o.pos[2] - p.z);
        if (d < bestD) { bestD = d; best = i; }
      });
      if (marker.current && markerText.current) {
        if (best < 0) {
          marker.current.style.opacity = '0';
        } else {
          const o = ORBS[best].pos;
          const ang = (Math.atan2(o[0] - p.x, -(o[2] - p.z)) * 180) / Math.PI;
          let r = rel(ang, heading);
          let arrow = '';
          if (r > HALF_FOV) { r = HALF_FOV; arrow = ' ▶'; }
          if (r < -HALF_FOV) { r = -HALF_FOV; arrow = '◀ '; }
          marker.current.style.opacity = '1';
          marker.current.style.transform = `translateX(${(r / HALF_FOV) * HALF_W}px) translateX(-50%)`;
          const dy = o[1] - (p.y + 1);
          const height = dy > 1.5 ? ` ▲${Math.round(dy)}` : dy < -1.5 ? ` ▼${Math.round(-dy)}` : '';
          markerText.current.textContent = `${arrow.startsWith('◀') ? arrow : ''}${Math.round(bestD)}m${height}${arrow.startsWith(' ') ? arrow : ''}`;
          markerText.current.title = dy > 1.5 ? '구슬이 위쪽에 있어요' : '';
        }
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="compass panel">
      <div className="compass-center" />
      {TICKS.map((_, i) => (
        <span key={`t${i}`} ref={(el) => (tickRefs.current[i] = el)} className="tick" />
      ))}
      {LABELS.map(([, l], i) => (
        <span key={l} ref={(el) => (labelRefs.current[i] = el)} className={l.length === 1 ? 'label major' : 'label'}>
          {l}
        </span>
      ))}
      <div ref={marker} className="orb-marker">
        <span className="gem" />
        <span ref={markerText} className="dist" />
      </div>
    </div>
  );
}
