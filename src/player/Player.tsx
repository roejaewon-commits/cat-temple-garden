import { useRef } from 'react';
import type * as THREE from 'three';
import { Cat } from './Cat';
import { usePlayerController } from './usePlayerController';

export function Player() {
  const group = useRef<THREE.Group>(null);
  usePlayerController(group);
  return (
    <group ref={group}>
      <Cat />
    </group>
  );
}
