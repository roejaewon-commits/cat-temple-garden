import { useCallback, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { useGame } from './store/gameStore';
import { installKeyboard, onKeyDown } from './player/useKeyboard';
import { exitLock, isLocked, requestLock } from './utils/pointerLock';
import { setVolume, startBgm, unlockAudio } from './audio/sound';
import { World } from './world/World';
import { Player } from './player/Player';
import { ThirdPersonCamera } from './player/ThirdPersonCamera';
import { Orbs } from './objects/Orb';
import { Lanterns } from './objects/Lanterns';
import { RouteMarkers } from './objects/RouteMarkers';
import { Scenery } from './effects/Scenery';
import { SunsetSky } from './effects/SunsetSky';
import { Lighting } from './effects/Lighting';
import { Fireflies } from './effects/Fireflies';
import { SakuraPetals } from './effects/SakuraPetals';
import { Fireworks } from './effects/Fireworks';
import { PostFX } from './effects/PostFX';
import { TitleScreen } from './ui/TitleScreen';
import { HUD } from './ui/HUD';
import { PauseMenu } from './ui/PauseMenu';
import { VictoryScreen } from './ui/VictoryScreen';

function Scene() {
  return (
    <>
      <SunsetSky />
      <Lighting />
      <World />
      <Lanterns />
      <RouteMarkers />
      <Scenery />
      <Orbs />
      <Player />
      <ThirdPersonCamera />
      <Fireflies />
      <SakuraPetals />
      <Fireworks />
      <PostFX />
    </>
  );
}

/** 단계별 화면 전환 (title / playing / paused / victory) */
export default function App() {
  const phase = useGame((s) => s.phase);
  const volume = useGame((s) => s.settings.volume);

  const start = useCallback(() => {
    unlockAudio();
    startBgm();
    useGame.getState().startGame();
    requestLock();
  }, []);
  const resume = useCallback(() => {
    useGame.getState().resume();
    requestLock();
  }, []);
  const toTitle = useCallback(() => {
    exitLock();
    useGame.getState().toTitle();
  }, []);

  useEffect(() => setVolume(volume), [volume]);

  useEffect(() => {
    installKeyboard();
    const offKey = onKeyDown((code) => {
      const g = useGame.getState();
      if (code === 'Escape' || code === 'KeyP') {
        if (g.phase === 'playing') {
          g.pause();
          exitLock();
        } else if (g.phase === 'paused' && code === 'KeyP') {
          // Esc는 브라우저가 잠금 해제에 쓰므로 재개는 P 또는 버튼으로만
          resume();
        }
      }
    });
    // Pointer Lock 해제 시 자동 일시정지
    const onLockChange = () => {
      const locked = isLocked();
      const g = useGame.getState();
      if (!locked && g.locked && g.phase === 'playing') g.pause();
      g.setLocked(locked);
    };
    const onBlur = () => useGame.getState().pause();
    document.addEventListener('pointerlockchange', onLockChange);
    window.addEventListener('blur', onBlur);
    return () => {
      offKey();
      document.removeEventListener('pointerlockchange', onLockChange);
      window.removeEventListener('blur', onBlur);
    };
  }, [resume]);

  useEffect(() => {
    if (phase === 'victory') exitLock();
  }, [phase]);

  return (
    <div className="app">
      <Canvas
        shadows
        flat
        dpr={[1, 1.5]}
        gl={{ antialias: false, powerPreference: 'high-performance' }}
        camera={{ fov: 65, near: 0.1, far: 600, position: [48, 30, 100] }}
        onPointerDown={() => {
          if (useGame.getState().phase === 'playing') requestLock();
        }}
      >
        <Scene />
      </Canvas>
      {phase === 'title' && <TitleScreen onStart={start} />}
      {(phase === 'playing' || phase === 'paused' || phase === 'victory') && <HUD />}
      {phase === 'paused' && <PauseMenu onResume={resume} onRestart={start} onTitle={toTitle} />}
      {phase === 'victory' && <VictoryScreen onRestart={start} onTitle={toTitle} />}
    </div>
  );
}
