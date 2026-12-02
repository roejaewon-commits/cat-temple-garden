import { useGame } from '../store/gameStore';

interface Props {
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export function PauseMenu({ onResume, onRestart, onTitle }: Props) {
  const settings = useGame((s) => s.settings);
  const setSettings = useGame((s) => s.setSettings);
  return (
    <div className="screen pause-screen">
      <div className="card">
        <h2>일시정지</h2>
        <button className="primary" onClick={onResume} autoFocus>
          계속하기
        </button>
        <button onClick={onRestart}>처음부터</button>
        <button onClick={onTitle}>타이틀로</button>
        <label className="slider">
          <span>마우스 감도</span>
          <input
            type="range" min={0.0005} max={0.005} step={0.0001} value={settings.sensitivity}
            onChange={(e) => setSettings({ sensitivity: Number(e.target.value) })}
          />
          <span className="val">{(settings.sensitivity * 1000).toFixed(1)}</span>
        </label>
        <label className="slider">
          <span>음량</span>
          <input
            type="range" min={0} max={1} step={0.05} value={settings.volume}
            onChange={(e) => setSettings({ volume: Number(e.target.value) })}
          />
          <span className="val">{Math.round(settings.volume * 100)}</span>
        </label>
      </div>
    </div>
  );
}
