import { useEffect, useState } from 'react';
import { DIFFICULTY, useGame } from '../store/gameStore';
import { formatTime } from '../utils/math';

export function VictoryScreen({ onRestart, onTitle }: { onRestart: () => void; onTitle: () => void }) {
  const finalTime = useGame((s) => s.finalTime);
  const difficulty = useGame((s) => s.difficulty);
  const best = useGame((s) => s.bestTimes[s.difficulty]);
  const hintsUsed = useGame((s) => s.hintsUsed);
  const newRecord = useGame((s) => s.newRecord);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setShow(true), 3000);
    return () => clearTimeout(id);
  }, []);

  if (!show) return <div className="victory-banner">영혼의 구슬 7개를 모두 모았습니다!</div>;
  return (
    <div className="screen victory-screen">
      <div className="card">
        <p className="subtitle">축하합니다!</p>
        <h2>사원에 불꽃이 피어올랐어요</h2>
        <div className="result">
          <div>
            <span>클리어 시간</span>
            <b>{formatTime(finalTime)}</b>
          </div>
          <div>
            <span>최고 기록</span>
            <b>{best === undefined ? '—' : formatTime(best)}</b>
          </div>
        </div>
        <div className="meta">
          난이도 {DIFFICULTY[difficulty].label} · 힌트 {hintsUsed}회 사용
        </div>
        {newRecord && <div className="record">🎉 최고 기록 갱신!</div>}
        <button className="primary" onClick={onRestart} autoFocus>
          다시하기
        </button>
        <button onClick={onTitle}>타이틀로</button>
      </div>
    </div>
  );
}
