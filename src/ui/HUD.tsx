import { useEffect, useState } from 'react';
import { useGame } from '../store/gameStore';
import { Compass } from './Compass';
import { OrbCounter } from './OrbCounter';
import { Timer } from './Timer';

export function HUD() {
  const notice = useGame((s) => s.notice);
  const locked = useGame((s) => s.locked);
  const phase = useGame((s) => s.phase);
  const [visibleNotice, setVisibleNotice] = useState<typeof notice>(null);

  useEffect(() => {
    if (!notice) return;
    setVisibleNotice(notice);
    const id = setTimeout(() => setVisibleNotice(null), 2400);
    return () => clearTimeout(id);
  }, [notice]);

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
      {phase === 'playing' && !locked && <div className="lock-hint">화면을 클릭하면 마우스로 시점을 돌릴 수 있어요</div>}
      {phase === 'playing' && <div className="controls-hint">WASD 이동 · Shift 질주 · Space 점프 · 휠 거리 · Esc 일시정지</div>}
    </div>
  );
}
