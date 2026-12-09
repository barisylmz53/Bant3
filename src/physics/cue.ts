import type { BallState } from './ball';
import { INERTIA_FACTOR, type PhysicsParams } from './params';
import { fromAngle, vec3, type Vec2 } from './vec';

/**
 * Istaka vuruşu. Istaka yatay kabul edilir (masse ve squirt Faz 5'te).
 */
export interface Shot {
  /** Vuruş yönü [rad], +x ekseninden saat yönünün tersine */
  readonly direction: number;
  /** Topun vuruş sonrası ilk hızı [m/s] */
  readonly speed: number;
  /**
   * Yatay vuruş noktası, yarıçap cinsinden [-]. + = sağ falso (vuran kişinin sağı).
   * Sağ falso yukarıdan bakınca saat yönünün tersine spin (ωz > 0) üretir.
   */
  readonly side: number;
  /** Dikey vuruş noktası, yarıçap cinsinden [-]. + = üst (takip), − = alt (geri). */
  readonly height: number;
}

/** Istaka ucunun merkezden en fazla uzaklığı (yarıçap cinsinden); ötesi kaçırma (miscue). */
export const MAX_TIP_OFFSET = 0.5;

/** Bu yükseklikte vurulan top kaymadan yuvarlanmaya başlar: b = 2/5. */
export const NATURAL_ROLL_HEIGHT = INERTIA_FACTOR;

export function validateShot(shot: Shot): void {
  const { direction, speed, side, height } = shot;
  if (![direction, speed, side, height].every(Number.isFinite)) {
    throw new RangeError('Vuruş değerleri sonlu sayılar olmalı');
  }
  if (speed < 0) throw new RangeError(`Hız negatif olamaz: ${String(speed)}`);
  if (Math.hypot(side, height) > MAX_TIP_OFFSET + 1e-12) {
    throw new RangeError(`Vuruş noktası merkezden en fazla ${String(MAX_TIP_OFFSET)}R olabilir`);
  }
}

/**
 * Vuruş sonrası top durumu. Darbe J = m·V ıstaka ekseni boyunca, merkezden
 * (side·R, height·R) uzaklıkta uygulanır: ω = (r × J) / I, I = (2/5) m R².
 * Böylece |ω| = (5 V / 2R) · ofset.
 */
export function strike(position: Vec2, shot: Shot, params: PhysicsParams): BallState {
  validateShot(shot);
  const d = fromAngle(shot.direction);
  const k = shot.speed / (INERTIA_FACTOR * params.radius);
  // Yatay spin ekseni: hareket yönünün solu (ẑ × d).
  const angularVelocity = vec3(-d.y * k * shot.height, d.x * k * shot.height, k * shot.side);
  return {
    position,
    velocity: { x: d.x * shot.speed, y: d.y * shot.speed },
    angularVelocity,
  };
}
