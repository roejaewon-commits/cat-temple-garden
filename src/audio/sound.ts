/**
 * 효과음·배경음을 Web Audio로 즉석 합성한다 (음원 파일 없이 동작, 번들 크기 절약).
 */
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let echo: GainNode | null = null;
let volume = 0.6;
let bgmTimer: number | null = null;

function ensure(): AudioContext | null {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = volume;
    master.connect(ctx.destination);
    // 은은한 메아리 (피드백 딜레이)
    const delay = ctx.createDelay(1);
    delay.delayTime.value = 0.32;
    const fb = ctx.createGain();
    fb.gain.value = 0.35;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2200;
    echo = ctx.createGain();
    echo.gain.value = 0.5;
    echo.connect(delay);
    delay.connect(lp);
    lp.connect(fb);
    fb.connect(delay);
    lp.connect(master);
  } catch {
    ctx = null;
  }
  return ctx;
}

/** 사용자 입력(클릭) 이후 호출해 오디오를 깨운다 */
export function unlockAudio() {
  const c = ensure();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
}

export function setVolume(v: number) {
  volume = v;
  if (master && ctx) master.gain.setTargetAtTime(v, ctx.currentTime, 0.05);
}

function tone(freq: number, start: number, dur: number, type: OscillatorType, gain: number, toEcho = true) {
  const c = ensure();
  if (!c || !master) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(gain, start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g);
  g.connect(master);
  if (toEcho && echo) g.connect(echo);
  o.start(start);
  o.stop(start + dur + 0.05);
}

export function playPickup() {
  const c = ensure();
  if (!c) return;
  const t = c.currentTime;
  [784, 988, 1175, 1568].forEach((f, i) => tone(f, t + i * 0.07, 0.6, 'sine', 0.22));
  tone(392, t, 0.8, 'triangle', 0.12);
}

export function playJump() {
  const c = ensure();
  if (!c || !master) return;
  const t = c.currentTime;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = 'square';
  o.frequency.setValueAtTime(300, t);
  o.frequency.exponentialRampToValueAtTime(620, t + 0.09);
  g.gain.setValueAtTime(0.05, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + 0.15);
}

export function playLand(impact: number) {
  noiseBurst(0.12, 380, 0.12 + impact * 0.25);
}

export function playHint() {
  const c = ensure();
  if (!c) return;
  const t = c.currentTime;
  tone(660, t, 0.35, 'sine', 0.1);
  tone(880, t + 0.09, 0.45, 'sine', 0.08);
}

export function playSplash() {
  noiseBurst(0.35, 900, 0.25);
}

export function playFirework() {
  noiseBurst(1.2, 600, 0.45);
  const c = ensure();
  if (c) [1400, 1800, 2200].forEach((f, i) => tone(f + Math.random() * 300, c.currentTime + 0.15 + i * 0.12, 0.25, 'sine', 0.04));
}

function noiseBurst(dur: number, cutoff: number, gain: number) {
  const c = ensure();
  if (!c || !master) return;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  const src = c.createBufferSource();
  src.buffer = buf;
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = cutoff;
  const g = c.createGain();
  g.gain.value = gain;
  src.connect(lp);
  lp.connect(g);
  g.connect(master);
  src.start();
}

/** 5음계(펜타토닉)로 천천히 뜯는 배경음 */
const SCALE = [293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
export function startBgm() {
  if (bgmTimer !== null) return;
  const step = () => {
    const c = ensure();
    if (c && c.state === 'running') {
      const t = c.currentTime;
      const f = SCALE[Math.floor(Math.random() * SCALE.length)];
      tone(f, t, 1.6, 'triangle', 0.07);
      if (Math.random() < 0.3) tone(f / 2, t, 2.4, 'sine', 0.06);
    }
    bgmTimer = window.setTimeout(step, 600 + Math.random() * 900);
  };
  step();
}

export function stopBgm() {
  if (bgmTimer !== null) clearTimeout(bgmTimer);
  bgmTimer = null;
}
