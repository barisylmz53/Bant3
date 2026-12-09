import type { ImpactKind } from '../game/impacts';
import { getSettings } from './settings';

/**
 * Oyun sesleri. Dosya yok: hepsi WebAudio ile anında üretilir (lisans sorunu yok,
 * indirme yok). iOS Safari sesi ancak bir dokunuştan sonra açar: `unlockAudio`
 * ilk dokunuşta çağrılır.
 */

type Ctx = AudioContext;
let ctx: Ctx | null = null;
let noise: AudioBuffer | null = null;

function context(): Ctx | null {
  if (ctx) return ctx;
  // Eski Safari yalnızca önekli sürümü sunar; tür bilgisi her ikisini de isteğe bağlı say.
  const w = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  const Ctor = w.AudioContext ?? w.webkitAudioContext;
  if (!Ctor) return null;
  try {
    ctx = new Ctor();
  } catch {
    return null;
  }
  // Kısa beyaz gürültü tamponu: çarpma "tık"larının ham maddesi
  const len = Math.floor(ctx.sampleRate * 0.2);
  noise = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = noise.getChannelData(0);
  let seed = 12345;
  for (let i = 0; i < len; i++) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    data[i] = (seed / 1073741824 - 1) * (1 - i / len);
  }
  return ctx;
}

/** İlk kullanıcı dokunuşunda çağrılır: iOS'ta ses kilidini açar. */
export function unlockAudio(): void {
  const c = context();
  if (!c) return;
  if (c.state === 'suspended') void c.resume();
  // iOS: dokunuş içinde sessiz bir ses çalmak kilidi kalıcı açar
  const src = c.createBufferSource();
  src.buffer = c.createBuffer(1, 1, c.sampleRate);
  src.connect(c.destination);
  src.start();
}

/** Ses profili: gürültü süzgeci, tonal bileşen ve sönüm süresi */
const PROFILES: Record<
  ImpactKind,
  { filter: BiquadFilterType; freq: number; q: number; tone: number; decay: number; gain: number }
> = {
  // Istaka ucu (deri) topa: kısa, tahtamsı "tok"
  cue: { filter: 'bandpass', freq: 1800, q: 1.2, tone: 520, decay: 0.05, gain: 0.55 },
  // Fildişi/fenolik toplar: parlak, kısa "tık"
  ball: { filter: 'highpass', freq: 2500, q: 0.7, tone: 3100, decay: 0.035, gain: 0.8 },
  // Lastik bant: boğuk "güm"
  cushion: { filter: 'lowpass', freq: 500, q: 0.8, tone: 140, decay: 0.09, gain: 0.7 },
};

/** Çarpma sesi çalar; şiddet 0..1. Ses kapalıysa ya da WebAudio yoksa bir şey yapmaz. */
export function playImpact(kind: ImpactKind, strength: number): void {
  if (!getSettings().sound) return;
  const c = context();
  if (!c || !noise || c.state !== 'running') return;
  const p = PROFILES[kind];
  const now = c.currentTime;
  // Algılanan ses yüksekliği yaklaşık logaritmik: zayıf çarpmalar da duyulsun
  const level = p.gain * Math.pow(strength, 0.6);

  const out = c.createGain();
  out.gain.setValueAtTime(level, now);
  out.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);
  out.connect(c.destination);

  const src = c.createBufferSource();
  src.buffer = noise;
  const filter = c.createBiquadFilter();
  filter.type = p.filter;
  filter.frequency.value = p.freq;
  filter.Q.value = p.q;
  src.connect(filter).connect(out);
  src.start(now);
  src.stop(now + p.decay + 0.02);

  const osc = c.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(p.tone * (0.9 + 0.2 * strength), now);
  const toneGain = c.createGain();
  toneGain.gain.value = 0.5;
  osc.connect(toneGain).connect(out);
  osc.start(now);
  osc.stop(now + p.decay + 0.02);
}
