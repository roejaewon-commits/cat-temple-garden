import { useEffect, useRef, useState } from 'react';
import { useGame } from '../store/gameStore';
import { playerState } from '../player/playerState';
import { getWorldBuild } from '../world/worldData';
import { onKeyDown } from '../player/useKeyboard';
import { playHint } from '../audio/sound';
import { Compass } from './Compass';
import { OrbCounter } from './OrbCounter';
import { Timer } from './Timer';

const { orbs, tips } = getWorldBuild();

/** 가장 가까운 미수집 구슬 번호 */
function nearestOrb(collected: boolean[]) {
  const p = playerState.pos;
  let best = -1, bestD = Infinity;
  orbs.forEach((o, i) => {
    if (collected[i]) return;
    const d = Math.hypot(o.pos[0] - p.x, o.pos[1] - p.y, o.pos[2] - p.z);
    if (d < bestD) { bestD = d; best = i; }
  });
  return best;
}

/** 근처 안내 문구 (해당 구슬을 아직 못 모았을 때만) */
function TipLine() {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    let current = '';
    const tick = () => {
      const { collected, phase } = useGame.getState();
      const p = playerState.pos;
      let text = '';
      if (phase === 'playing') {
        let bestD = Infinity;
        for (const t of tips) {
          if (collected[t.orb]) continue;
          const d = Math.hypot(t.pos[0] - p.x, (t.pos[1] - p.y) * 1.5, t.pos[2] - p.z);
          if (d < t.radius && d < bestD) { bestD = d; text = t.text; }
        }
      }
      if (text !== current && el.current) {
        current = text;
        el.current.textContent = text;
        el.current.classList.toggle('show', !!text);
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, []);
  return <div ref={el} className="tip-line" aria-live="polite" />;
}

export function HUD() {
  const notice = useGame((s) => s.notice);
  const hint = useGame((s) => s.hint);
  const locked = useGame((s) => s.locked);
  const phase = useGame((s) => s.phase);
  const respawnId = useGame((s) => s.respawnId);
  const [visibleNotice, setVisibleNotice] = useState<typeof notice>(null);
  const [visibleHint, setVisibleHint] = useState<typeof hint>(null);
  const [fade, setFade] = useState(0);

  useEffect(() => {
    if (!notice) return;
    setVisibleNotice(notice);
    const id = setTimeout(() => setVisibleNotice(null), 2400);
    return () => clearTimeout(id);
  }, [notice]);

  useEffect(() => {
    setVisibleHint(hint);
    if (!hint) return;
    const id = setTimeout(() => setVisibleHint(null), 7000);
    return () => clearTimeout(id);
  }, [hint]);

  useEffect(() => {
    if (respawnId) setFade(respawnId);
  }, [respawnId]);

  // H: 가장 가까운 구슬 힌트
  useEffect(
    () =>
      onKeyDown((code) => {
        const g = useGame.getState();
        if (code !== 'KeyH' || g.phase !== 'playing') return;
        const i = nearestOrb(g.collected);
        if (i >= 0) {
          g.showHint(i);
          playHint();
        }
      }),
    [],
  );

  return (
    <div className="hud">
      <Compass />
      <Timer />
      <OrbCounter />
      {visibleNotice && (
        <div key={visibleNotice.id} className="notice">
          {visibleNotice.text}
        </div>
      )}
      {visibleHint && (
        <div key={visibleHint.id} className="hint-panel panel">
          <span className="hint-title">💡 {orbs[visibleHint.orb].name}</span>
          <span>{orbs[visibleHint.orb].hint}</span>
        </div>
      )}
      <TipLine />
      {fade > 0 && <div key={fade} className="respawn-fade" />}
      {phase === 'playing' && !locked && <div className="lock-hint">화면을 클릭하면 마우스로 시점을 돌릴 수 있어요 (드래그 또는 Q/E도 가능)</div>}
      {phase === 'playing' && <div className="controls-hint">WASD 이동 · Shift 질주 · Space 점프 · Q/E 시점 · H 힌트 · Esc 일시정지</div>}
    </div>
  );
}
