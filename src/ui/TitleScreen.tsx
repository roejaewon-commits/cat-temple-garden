import { DIFFICULTY, type Difficulty, useGame } from '../store/gameStore';
import { formatTime } from '../utils/math';

export function TitleScreen({ onStart }: { onStart: () => void }) {
  const best = useGame((s) => s.bestTimes);
  const difficulty = useGame((s) => s.difficulty);
  const setDifficulty = useGame((s) => s.setDifficulty);
  return (
    <div className="screen title-screen">
      <div className="card">
        <p className="subtitle">해 질 녘 사원 정원 산책</p>
        <h1>노을 사원의 장화 고양이</h1>
        <p className="desc">장화 신은 고양이를 데리고 정원 곳곳에 숨은 <b>영혼의 구슬 7개</b>를 모아 보세요.</p>
        <div className="difficulty" role="radiogroup" aria-label="난이도">
          {(Object.keys(DIFFICULTY) as Difficulty[]).map((d) => (
            <button
              key={d}
              role="radio"
              aria-checked={difficulty === d}
              className={difficulty === d ? 'diff on' : 'diff'}
              onClick={() => setDifficulty(d)}
            >
              <b>{DIFFICULTY[d].label}</b>
              <span>{DIFFICULTY[d].desc}</span>
              <small>최고 {best[d] === undefined ? '—' : formatTime(best[d]!)}</small>
            </button>
          ))}
        </div>
        <button className="primary" onClick={onStart} autoFocus>
          시작하기
        </button>
        <ul className="keys">
          <li><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> / 방향키 이동 · <kbd>Shift</kbd> 질주 · <kbd>Space</kbd> 점프</li>
          <li><kbd>마우스</kbd> 시점 · <kbd>Q</kbd><kbd>E</kbd> 시점 회전 · <kbd>휠</kbd> 거리</li>
          <li><kbd>H</kbd> 힌트 · <kbd>Esc</kbd> / <kbd>P</kbd> 일시정지</li>
          <li className="tip">Space를 짧게 누르면 낮게, 길게 누르면 높게 뛰어요</li>
        </ul>
      </div>
    </div>
  );
}
