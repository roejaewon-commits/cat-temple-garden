import * as THREE from 'three';

/** 매 프레임 바뀌는 플레이어·카메라 상태 (React 렌더 없이 공유) */
export const playerState = {
  pos: new THREE.Vector3(),
  vel: new THREE.Vector3(),
  onGround: false,
  /** 수평 이동 속도 (애니메이션용) */
  speed: 0,
  /** 캐릭터가 바라보는 각도 */
  facing: 0,
  /** 카메라 방위각·고도각·거리 */
  yaw: 0,
  pitch: 0.35,
  dist: 5,
  lastSafe: new THREE.Vector3(),
  /** 발 아래 지면 높이 (착지 그림자용) */
  groundY: 0,
  sprinting: false,
  /** 마지막 착지 시각(초)과 세기 — 착지 연출·먼지 */
  landAt: -10,
  landImpact: 0,
  /** 마지막 점프 시각(초) */
  jumpAt: -10,
  /** 카메라가 벽에 밀려 아주 가까울 때 캐릭터를 숨김 */
  camClose: false,
};

/** 타이머 (일시정지 중 정지) */
export const runtime = { elapsed: 0 };
