import { useSyncExternalStore } from 'react';

const PRESS_SOUND_KEY = 'doutrace.site.pressSound';
export type PressKind = 'down' | 'up';

const listeners = new Set<() => void>();

export function getPressSound(): boolean {
  try {
    return window.localStorage?.getItem(PRESS_SOUND_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setPressSound(on: boolean): void {
  try {
    window.localStorage?.setItem(PRESS_SOUND_KEY, on ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
  for (const listener of [...listeners]) listener();
}

export function usePressSound(): boolean {
  return useSyncExternalStore(
    listener => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getPressSound,
    () => false
  );
}

function makeSeed(input: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type AudioContextCtor = new () => AudioContext;
let audioCtx: AudioContext | null = null;

function synthesize(kind: PressKind): void {
  const Ctor = (window.AudioContext ??
    (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext) as
    | AudioContextCtor
    | undefined;
  if (!Ctor) return;
  audioCtx ??= new Ctor();
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  const ctx = audioCtx;
  const t = ctx.currentTime;
  const len = 0.05;
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * len), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  const rnd = makeSeed(kind);
  for (let i = 0; i < data.length; i += 1) {
    data[i] = (rnd() * 2 - 1) * (1 - i / data.length) ** 2;
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = kind === 'down' ? 650 : 1700;
  band.Q.value = 1.1;
  const noiseGain = ctx.createGain();
  noiseGain.gain.value = 0.32;
  noise.connect(band).connect(noiseGain).connect(ctx.destination);
  noise.start(t);

  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(kind === 'down' ? 150 : 320, t);
  osc.frequency.exponentialRampToValueAtTime(kind === 'down' ? 90 : 520, t + 0.07);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.2, t);
  gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.09);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.1);
}

export function playPress(kind: PressKind, force = false): void {
  if (!force && !getPressSound()) return;
  try {
    synthesize(kind);
  } catch {
    // AudioContext optional
  }
}
