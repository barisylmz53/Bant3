import type { SimulationEvent } from '../physics';

/** 3 bant için gereken en az bant sayısı. */
export const REQUIRED_CUSHIONS = 3;

export interface ShotOutcome {
  /** Sayı oldu mu */
  readonly scored: boolean;
  /** Istaka topunun değdiği obje toplar, değme sırasıyla */
  readonly ballsHit: readonly number[];
  /** İkinci obje topa değmeden önceki bant sayısı (ikinciye değmediyse toplam) */
  readonly cushionsBeforeSecond: number;
  /** Istaka topunun vuruş boyunca toplam bant sayısı */
  readonly totalCushions: number;
}

/**
 * 3 bant sayı kuralı: ıstaka topu her iki obje topa değmeli ve ikinci obje topa
 * değmeden önce en az 3 kez banda çarpmış olmalı. Bantlar ilk topa değmeden önce
 * ya da sonra olabilir. Yalnızca ıstaka topunun olayları sayılır.
 * Olaylar zaman sırasıyla verilmelidir (simulate() bu sırayı garanti eder).
 */
export function evaluateShot(events: readonly SimulationEvent[], cueBall: number): ShotOutcome {
  const ballsHit: number[] = [];
  let total = 0;
  let beforeSecond: number | null = null;

  for (const e of events) {
    if (e.type === 'ballCushion' && e.ball === cueBall) {
      total++;
    } else if (e.type === 'ballBall' && (e.a === cueBall || e.b === cueBall)) {
      const other = e.a === cueBall ? e.b : e.a;
      if (!ballsHit.includes(other)) {
        ballsHit.push(other);
        if (ballsHit.length === 2) beforeSecond = total;
      }
    }
  }
  const cushionsBeforeSecond = beforeSecond ?? total;
  return {
    scored: beforeSecond !== null && beforeSecond >= REQUIRED_CUSHIONS,
    ballsHit,
    cushionsBeforeSecond,
    totalCushions: total,
  };
}

/** Sonucun kısa Türkçe açıklaması (arayüz için). */
export function describeOutcome(o: ShotOutcome): string {
  if (o.scored) return `Sayı! (${String(o.cushionsBeforeSecond)} bant)`;
  if (o.ballsHit.length < 2) {
    return `Sayı değil: ${String(o.ballsHit.length)} topa değdi, ${String(o.totalCushions)} bant`;
  }
  return `Sayı değil: ikinci topa ${String(o.cushionsBeforeSecond)} bantla değdi (en az ${String(REQUIRED_CUSHIONS)})`;
}
