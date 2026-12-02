/** WASD·방향키·Shift·Space 입력 상태 (전역 하나) */
export const keys = {
  forward: false,
  back: false,
  left: false,
  right: false,
  sprint: false,
  jump: false,
  camLeft: false,
  camRight: false,
  /** 점프 버퍼: 키를 누른 시각 */
  jumpPressedAt: -1,
};

const MAP: Record<string, keyof typeof keys | undefined> = {
  KeyW: 'forward', ArrowUp: 'forward',
  KeyS: 'back', ArrowDown: 'back',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'sprint', ShiftRight: 'sprint',
  Space: 'jump',
  KeyQ: 'camLeft',
  KeyE: 'camRight',
};

export function resetKeys() {
  keys.forward = keys.back = keys.left = keys.right = keys.sprint = keys.jump = keys.camLeft = keys.camRight = false;
  keys.jumpPressedAt = -1;
}

let installed = false;
type Handler = (code: string, e: KeyboardEvent) => void;
const extraHandlers = new Set<Handler>();

/** 일시정지 등 화면 단위 단축키를 등록 */
export function onKeyDown(fn: Handler) {
  extraHandlers.add(fn);
  return () => {
    extraHandlers.delete(fn);
  };
}

export function installKeyboard() {
  if (installed) return;
  installed = true;
  window.addEventListener('keydown', (e) => {
    const k = MAP[e.code];
    if (k) {
      if (k === 'jump' && !keys.jump) keys.jumpPressedAt = performance.now();
      (keys[k] as boolean) = true;
      if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    }
    extraHandlers.forEach((fn) => fn(e.code, e));
  });
  window.addEventListener('keyup', (e) => {
    const k = MAP[e.code];
    if (k) (keys[k] as boolean) = false;
  });
  window.addEventListener('blur', resetKeys);
}
