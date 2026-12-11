import type { SimulationResult, WorldState } from '../physics';

/** Ses ve titreşim için çarpma türü */
export type ImpactKind = 'cue' | 'ball' | 'cushion';

export interface Impact {
  /** Simülasyon zamanı [s] */
  readonly time: number;
  readonly kind: ImpactKind;
  /** 0..1: çarpma hızına göre şiddet */
  readonly strength: number;
}

/** Bu hızda ve üstünde çarpma tam şiddette sayılır [m/s] */
const FULL_SPEED = 5;
/** Bundan zayıf çarpmalar duyulmaz */
const MIN_STRENGTH = 0.02;
/** En sert vuruş hızı [m/s] (ıstaka sesi için) */
const MAX_CUE_SPEED = 8;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/**
 * Simülasyon olaylarından çarpma listesi: ıstaka vuruşu (t = 0), top-top ve top-bant.
 * Şiddet, çarpmadan hemen önceki frame'deki hızdan hesaplanır (top-topta göreli hız).
 * Saf fonksiyon: aynı simülasyon her zaman aynı listeyi verir.
 */
export function impactsOf(result: SimulationResult, cueSpeed: number): Impact[] {
  const out: Impact[] = [{ time: 0, kind: 'cue', strength: clamp01(cueSpeed / MAX_CUE_SPEED) }];
  for (const e of result.events) {
    if (e.type === 'ballBall') {
      const f = frameBefore(result.frames, e.time);
      const a = f.balls[e.a]?.velocity;
      const b = f.balls[e.b]?.velocity;
      if (!a || !b) continue;
      push(out, e.time, 'ball', Math.hypot(a.x - b.x, a.y - b.y));
    } else if (e.type === 'ballCushion') {
      const v = frameBefore(result.frames, e.time).balls[e.ball]?.velocity;
      if (!v) continue;
      push(out, e.time, 'cushion', Math.hypot(v.x, v.y));
    }
  }
  return out;
}

function push(out: Impact[], time: number, kind: ImpactKind, speed: number) {
  const strength = clamp01(speed / FULL_SPEED);
  if (strength >= MIN_STRENGTH) out.push({ time, kind, strength });
}

/** Zamanı t'den kesin olarak küçük son frame (çarpma öncesi hızlar) */
function frameBefore(frames: readonly WorldState[], t: number): WorldState {
  const first = frames[0];
  const last = frames.at(-1);
  if (!first || !last) throw new Error('Simülasyon frame içermiyor');
  if (first.time >= t) return first;
  if (last.time < t) return last;
  // Değişmez: time(lo) < t ≤ time(hi)
  let lo = 0;
  let hi = frames.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if ((frames[mid]?.time ?? 0) < t) lo = mid;
    else hi = mid;
  }
  return frames[lo] ?? first;
}

/**
 * Oynatma (from, to] aralığına düşen çarpmalar. Oynatma ileri giderken her kare
 * çağrılır; geri sarmada (to ≤ from) boş döner.
 */
export function impactsBetween(impacts: readonly Impact[], from: number, to: number): Impact[] {
  if (to <= from) return [];
  return impacts.filter((i) => i.time > from && i.time <= to);
}
