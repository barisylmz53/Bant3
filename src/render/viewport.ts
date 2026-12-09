import type { TableSpec } from '../physics';

/** Metre → piksel dönüşümü. Birim dönüşümü yalnızca render katmanında yapılır. */
export interface Viewport {
  /** Piksel / metre */
  readonly scale: number;
  /** Oyun alanının canvas içindeki sol üst köşesi [px] */
  readonly offsetX: number;
  readonly offsetY: number;
  /** Bant ve çerçeve için oyun alanı etrafındaki boşluk [px] */
  readonly margin: number;
}

/**
 * Oyun alanını, en-boy oranını koruyarak verilen canvas boyutuna sığdırır.
 */
export function fitTable(
  table: TableSpec,
  canvasWidth: number,
  canvasHeight: number,
  margin = 24,
): Viewport {
  const usableW = Math.max(canvasWidth - 2 * margin, 0);
  const usableH = Math.max(canvasHeight - 2 * margin, 0);
  const scale = Math.min(usableW / table.playingLength, usableH / table.playingWidth);
  const offsetX = (canvasWidth - table.playingLength * scale) / 2;
  const offsetY = (canvasHeight - table.playingWidth * scale) / 2;
  return { scale, offsetX, offsetY, margin };
}

export function toPixels(v: Viewport, xMeters: number, yMeters: number): [number, number] {
  return [v.offsetX + xMeters * v.scale, v.offsetY + yMeters * v.scale];
}
