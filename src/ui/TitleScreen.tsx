import { useGame } from '../store/gameStore';
import { formatTime } from '../utils/math';

export function TitleScreen({ onStart }: { onStart: () => void }) {
  const best = useGame((s) => s.bestTime);
  return (
    <div className="screen title-screen">
      <div className="card">
        <p className="subtitle">해 질 녘 사원 정원 산책</p>
        <h1>노을 사원의 장화 고양이</h1>
        <p className="desc">장화 신은 고양이를 데리고 정원 곳곳에 숨은 <b>영혼의 구슬 7개</b>를 모아 보세요.</p>
        <button className="primary" onClick={onStart} autoFocus>
          시작하기
        </button>
        <div className="best">최고 기록: {best === null ? '—' : formatTime(best)}</div>
        <ul className="keys">
          <li><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> / 방향키 이동</li>
          <li><kbd>마우스</kbd> 시점 회전 · <kbd>휠</kbd> 카메라 거리</li>
          <li><kbd>Shift</kbd> 질주 · <kbd>Space</kbd> 점프</li>
          <li><kbd>Esc</kbd> / <kbd>P</kbd> 일시정지</li>
        </ul>
      </div>
    </div>
  );
}
