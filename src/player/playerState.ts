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
};

/** 타이머 (일시정지 중 정지) */
export const runtime = { elapsed: 0 };
