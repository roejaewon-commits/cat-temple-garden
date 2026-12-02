import { create } from 'zustand';
import { runtime } from '../player/playerState';
import { resetKeys } from '../player/useKeyboard';

export type Phase = 'title' | 'playing' | 'paused' | 'victory';
export type Difficulty = 'easy' | 'normal';
export const ORB_COUNT = 7;

/** 난이도별 조작 수치 */
export const DIFFICULTY: Record<Difficulty, { label: string; desc: string; jumpHeight: number; coyoteMs: number; pickRadius: number }> = {
  easy: { label: '산책', desc: '점프가 조금 더 높고 구슬을 쉽게 주워요', jumpHeight: 1.55, coyoteMs: 180, pickRadius: 1.6 },
  normal: { label: '도전', desc: '기획한 그대로의 손맛', jumpHeight: 1.3, coyoteMs: 110, pickRadius: 1.15 },
};

interface Settings {
  sensitivity: number;
  volume: number;
}

interface GameState {
  phase: Phase;
  difficulty: Difficulty;
  collected: boolean[];
  /** 재시작마다 증가 → 플레이어·구슬 초기화 신호 */
  runId: number;
  finalTime: number;
  bestTimes: Partial<Record<Difficulty, number>>;
  newRecord: boolean;
  settings: Settings;
  notice: { text: string; id: number } | null;
  /** H키 힌트 표시 (id가 바뀌면 다시 표시) */
  hint: { orb: number; id: number } | null;
  hintsUsed: number;
  /** 물에 빠져 복귀할 때 화면 페이드 신호 */
  respawnId: number;
  locked: boolean;
  startGame: () => void;
  pause: () => void;
  resume: () => void;
  toTitle: () => void;
  collectOrb: (index: number, name: string) => void;
  showHint: (orb: number) => void;
  setDifficulty: (d: Difficulty) => void;
  setSettings: (s: Partial<Settings>) => void;
  setLocked: (v: boolean) => void;
  markRespawn: () => void;
}

const BEST_KEY = 'cat-temple-best-v2';
const LEGACY_BEST_KEY = 'cat-temple-best';
const SETTINGS_KEY = 'cat-temple-settings';
const DIFF_KEY = 'cat-temple-difficulty';

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* 저장 불가 환경(시크릿 모드 등)은 무시 */
  }
}

function loadBest(): Partial<Record<Difficulty, number>> {
  const best = load<Partial<Record<Difficulty, number>>>(BEST_KEY, {});
  // 이전 버전 기록은 '도전' 기록으로 옮김
  const legacy = load<number | null>(LEGACY_BEST_KEY, null);
  if (legacy !== null && best.normal === undefined) best.normal = legacy;
  return best;
}

let noticeId = 0;

export const useGame = create<GameState>((set, get) => ({
  phase: 'title',
  difficulty: load<Difficulty>(DIFF_KEY, 'easy') === 'normal' ? 'normal' : 'easy',
  collected: Array(ORB_COUNT).fill(false),
  runId: 0,
  finalTime: 0,
  bestTimes: loadBest(),
  newRecord: false,
  settings: { sensitivity: 0.002, volume: 0.6, ...load<Partial<Settings>>(SETTINGS_KEY, {}) },
  notice: null,
  hint: null,
  hintsUsed: 0,
  respawnId: 0,
  locked: false,

  startGame: () => {
    runtime.elapsed = 0;
    resetKeys();
    set((s) => ({
      phase: 'playing',
      collected: Array(ORB_COUNT).fill(false),
      runId: s.runId + 1,
      newRecord: false,
      notice: null,
      hint: null,
      hintsUsed: 0,
    }));
  },
  pause: () => {
    if (get().phase !== 'playing') return;
    resetKeys();
    set({ phase: 'paused' });
  },
  resume: () => {
    if (get().phase !== 'paused') return;
    resetKeys();
    set({ phase: 'playing' });
  },
  toTitle: () => {
    resetKeys();
    set({ phase: 'title', notice: null, hint: null });
  },
  collectOrb: (index, name) => {
    const s = get();
    if (s.phase !== 'playing' || s.collected[index]) return;
    const collected = s.collected.slice();
    collected[index] = true;
    const count = collected.filter(Boolean).length;
    const notice = { text: `영혼의 구슬 획득! (${name}) ${count}/${ORB_COUNT}`, id: ++noticeId };
    const hint = s.hint?.orb === index ? null : s.hint;
    if (count === ORB_COUNT) {
      const t = runtime.elapsed;
      const prev = s.bestTimes[s.difficulty];
      const newRecord = prev === undefined || t < prev;
      const bestTimes = newRecord ? { ...s.bestTimes, [s.difficulty]: t } : s.bestTimes;
      if (newRecord) save(BEST_KEY, bestTimes);
      resetKeys();
      set({ collected, notice, hint: null, phase: 'victory', finalTime: t, newRecord, bestTimes });
    } else {
      set({ collected, notice, hint });
    }
  },
  showHint: (orb) => set((s) => ({ hint: { orb, id: ++noticeId }, hintsUsed: s.hintsUsed + 1 })),
  setDifficulty: (d) => {
    save(DIFF_KEY, d);
    set({ difficulty: d });
  },
  setSettings: (p) => {
    const settings = { ...get().settings, ...p };
    save(SETTINGS_KEY, settings);
    set({ settings });
  },
  setLocked: (v) => set({ locked: v }),
  markRespawn: () => set((s) => ({ respawnId: s.respawnId + 1 })),
}));
