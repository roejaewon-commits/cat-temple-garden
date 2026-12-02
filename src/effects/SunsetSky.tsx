import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SUN_DIR } from './Lighting';

const vertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position = p.xyww; // 항상 가장 먼 곳
  }
`;

const fragment = /* glsl */ `
  uniform vec3 uSun;
  uniform float uTime;
  varying vec3 vDir;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
    return v;
  }

  void main() {
    vec3 d = normalize(vDir);
    float h = d.y;
    vec3 zenith  = vec3(0.06, 0.04, 0.20);
    vec3 upper   = vec3(0.22, 0.11, 0.38);
    vec3 mid     = vec3(0.62, 0.24, 0.36);
    vec3 horizon = vec3(0.92, 0.38, 0.16);
    vec3 below   = vec3(0.40, 0.20, 0.24);

    vec3 col;
    if (h > 0.0) {
      col = mix(horizon, mid, smoothstep(0.0, 0.12, h));
      col = mix(col, upper, smoothstep(0.1, 0.38, h));
      col = mix(col, zenith, smoothstep(0.35, 0.9, h));
    } else {
      col = mix(horizon, below, smoothstep(0.0, 0.25, -h));
    }

    // 태양 쪽 하늘이 더 밝고 따뜻하게
    float s = max(dot(d, uSun), 0.0);
    col += vec3(1.2, 0.55, 0.22) * pow(s, 6.0) * 0.35;
    col += vec3(1.2, 0.55, 0.25) * pow(s, 60.0) * 0.6;
    // 태양 원반 (HDR → Bloom)
    float disc = smoothstep(0.9975, 0.999, s);
    col = mix(col, vec3(7.0, 4.2, 2.0), disc);

    // 가로로 길게 늘어진 노을 구름
    if (h > -0.02) {
      vec2 uv = d.xz / (h + 0.18);
      float c = fbm(uv * vec2(0.9, 2.6) + vec2(uTime * 0.01, 0.0));
      c = smoothstep(0.52, 0.78, c) * smoothstep(0.55, 0.05, h);
      vec3 cloud = mix(vec3(0.30, 0.13, 0.26), vec3(1.0, 0.45, 0.28), pow(s, 3.0) + 0.25);
      col = mix(col, cloud, c * 0.8);
    }
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** 노을 스카이돔 (직접 셰이더로 색감 통제) */
export function SunsetSky() {
  const mesh = useRef<THREE.Mesh>(null);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        uniforms: { uSun: { value: SUN_DIR.clone() }, uTime: { value: 0 } },
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      }),
    [],
  );
  useFrame(({ camera, clock }) => {
    mesh.current?.position.copy(camera.position);
    mat.uniforms.uTime.value = clock.elapsedTime;
  });
  return (
    <mesh ref={mesh} material={mat} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[400, 32, 16]} />
    </mesh>
  );
}
