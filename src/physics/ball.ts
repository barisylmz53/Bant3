import type { Vec2, Vec3 } from './vec';

/**
 * Hareket fazları.
 * - sliding: temas noktası çuhaya göre kayıyor
 * - rolling: kaymadan yuvarlanıyor
 * - spinning: yerinde, yalnızca dikey eksende dönüyor
 * - stationary: tamamen durgun
 */
export type MotionPhase = 'sliding' | 'rolling' | 'spinning' | 'stationary';

/**
 * Tek topun durumu. Masa düzlemi x-y, z yukarı.
 * Açısal hız sağ el kuralına göre: ωz > 0 yukarıdan bakınca saat yönünün tersi.
 */
export interface BallState {
  /** Merkez konumu [m] */
  readonly position: Vec2;
  /** Merkez doğrusal hızı [m/s] */
  readonly velocity: Vec2;
  /** Açısal hız [rad/s] */
  readonly angularVelocity: Vec3;
}
