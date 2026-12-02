import { useEffect, useRef } from 'react';
import { runtime } from '../player/playerState';
import { formatTime } from '../utils/math';

export function Timer() {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      if (el.current) el.current.textContent = formatTime(runtime.elapsed);
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, []);
  return <div ref={el} className="timer panel" />;
}
