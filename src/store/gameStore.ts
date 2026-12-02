import { create } from 'zustand';
import { runtime } from '../player/playerState';
import { resetKeys } from '../player/useKeyboard';

export type Phase = 'title' | 'playing' | 'paused' | 'victory';
export const ORB_COUNT = 7;

interface Settings {
  sensitivity: number;
  volume: number;
}

interface GameState {
  phase: Phase;
  collected: boolean[];
  /** 재시작마다 증가 → 플레이어·구슬 초기화 신호 */
  runId: number;
  finalTime: number;
  bestTime: number | null;
  newRecord: boolean;
  settings: Settings;
  notice: { text: string; id: number } | null;
  locked: boolean;
  startGame: () => void;
  pause: () => void;
  resume: () => void;
  toTitle: () => void;
  collectOrb: (index: number, name: string) => void;
  setSettings: (s: Partial<Settings>) => void;
  setLocked: (v: boolean) => void;
}

const BEST_KEY = 'cat-temple-best';
const SETTINGS_KEY = 'cat-temple-settings';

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

let noticeId = 0;

export const useGame = create<GameState>((set, get) => ({
  phase: 'title',
  collected: Array(ORB_COUNT).fill(false),
  runId: 0,
  finalTime: 0,
  bestTime: load<number | null>(BEST_KEY, null),
  newRecord: false,
  settings: { sensitivity: 0.002, volume: 0.6, ...load<Partial<Settings>>(SETTINGS_KEY, {}) },
  notice: null,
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
    set({ phase: 'title', notice: null });
  },
  collectOrb: (index, name) => {
    const s = get();
    if (s.phase !== 'playing' || s.collected[index]) return;
    const collected = s.collected.slice();
    collected[index] = true;
    const count = collected.filter(Boolean).length;
    const notice = { text: `영혼의 구슬 획득! (${name}) ${count}/${ORB_COUNT}`, id: ++noticeId };
    if (count === ORB_COUNT) {
      const t = runtime.elapsed;
      const newRecord = s.bestTime === null || t < s.bestTime;
      if (newRecord) save(BEST_KEY, t);
      resetKeys();
      set({ collected, notice, phase: 'victory', finalTime: t, newRecord, bestTime: newRecord ? t : s.bestTime });
    } else {
      set({ collected, notice });
    }
  },
  setSettings: (p) => {
    const settings = { ...get().settings, ...p };
    save(SETTINGS_KEY, settings);
    set({ settings });
  },
  setLocked: (v) => set({ locked: v }),
}));
