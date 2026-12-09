import type { TableSpec } from '../physics';
import { fitTable } from './viewport';

const CLOTH = '#1f6f4a';
const RAIL = '#5a3a22';

/** Boş masayı çizer. Fizik durumunu okumaz, yalnızca masa ölçülerini kullanır. */
export function drawTable(ctx: CanvasRenderingContext2D, table: TableSpec): void {
  const { width, height } = ctx.canvas;
  const v = fitTable(table, width, height);
  const w = table.playingLength * v.scale;
  const h = table.playingWidth * v.scale;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = RAIL;
  ctx.fillRect(v.offsetX - v.margin, v.offsetY - v.margin, w + 2 * v.margin, h + 2 * v.margin);
  ctx.fillStyle = CLOTH;
  ctx.fillRect(v.offsetX, v.offsetY, w, h);
}
