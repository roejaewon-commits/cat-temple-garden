/** 게임 캔버스에 Pointer Lock 요청 (실패해도 게임은 계속, 클릭으로 재시도) */
export function requestLock() {
  const canvas = document.querySelector('canvas');
  if (!canvas || document.pointerLockElement === canvas) return;
  try {
    const r = canvas.requestPointerLock() as unknown;
    if (r && typeof (r as Promise<void>).catch === 'function') (r as Promise<void>).catch(() => {});
  } catch {
    /* 브라우저가 거부하면 화면 클릭 안내로 대체 */
  }
}

export function exitLock() {
  if (document.pointerLockElement) document.exitPointerLock();
}

export const isLocked = () => !!document.pointerLockElement;
