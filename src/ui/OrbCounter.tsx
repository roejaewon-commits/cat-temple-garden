import { ORB_COUNT, useGame } from '../store/gameStore';

export function OrbCounter() {
  const collected = useGame((s) => s.collected);
  const n = collected.filter(Boolean).length;
  return (
    <div className="orb-counter panel" aria-label={`구슬 ${n}/${ORB_COUNT}`}>
      {collected.map((c, i) => (
        <span key={i} className={c ? 'dot on' : 'dot'} />
      ))}
      <span className="count">
        {n}/{ORB_COUNT}
      </span>
    </div>
  );
}
