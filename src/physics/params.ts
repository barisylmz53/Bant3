/**
 * Fizik parametreleri (SI). Varsayılanlar literatürdeki tipik değerlerdir ve
 * Faz 5'te kalibre edilecektir. Kaynaklar ve gerekçeler: docs/PHYSICS.md.
 */
export interface PhysicsParams {
  /** Top kütlesi [kg] */
  readonly mass: number;
  /** Top yarıçapı [m] */
  readonly radius: number;
  /** Yerçekimi ivmesi [m/s²] */
  readonly gravity: number;
  /** Top-çuha kayma sürtünme katsayısı [-] */
  readonly muSlide: number;
  /** Yuvarlanma direnci katsayısı [-] */
  readonly muRoll: number;
  /** Dikey eksen (ωz) spin sönüm katsayısı [-] */
  readonly muSpin: number;
  /** Top-top normal restitüsyon katsayısı [-] */
  readonly ballRestitution: number;
  /** Top-top yüzey sürtünmesi (throw) [-] */
  readonly ballFriction: number;
  /** Top-bant normal restitüsyon katsayısı [-] */
  readonly cushionRestitution: number;
  /** Top-bant sürtünme katsayısı [-] */
  readonly cushionFriction: number;
}

export const DEFAULT_PARAMS: PhysicsParams = Object.freeze({
  mass: 0.21,
  radius: 0.0615 / 2,
  gravity: 9.81,
  muSlide: 0.2,
  muRoll: 0.01,
  muSpin: 0.0137,
  ballRestitution: 0.95,
  ballFriction: 0.05,
  cushionRestitution: 0.85,
  cushionFriction: 0.15,
});

/** Atalet momenti katsayısı: dolu küre için I = (2/5) m R². */
export const INERTIA_FACTOR = 2 / 5;
