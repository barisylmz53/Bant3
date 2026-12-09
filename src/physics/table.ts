/**
 * Masa ölçüleri (SI: metre). Yalnızca veri; fizik hesabı içermez.
 * Ölçüler maç masası oyun alanıdır (UMB). Kaynak ve gerekçe: docs/PHYSICS.md.
 */
export interface TableSpec {
  /** Oyun alanı uzunluğu, bant burunları arası [m] */
  readonly playingLength: number;
  /** Oyun alanı genişliği [m] */
  readonly playingWidth: number;
  /** Top çapı [m] */
  readonly ballDiameter: number;
  /** Bant burnunun çuhadan yüksekliği [m]; top yarıçapı ile çapı arasında olmalı */
  readonly cushionHeight: number;
}

export const MATCH_TABLE: TableSpec = Object.freeze({
  playingLength: 2.84,
  playingWidth: 1.42,
  ballDiameter: 0.0615,
  cushionHeight: 0.037,
});
