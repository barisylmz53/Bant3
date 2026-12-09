import type { TableSpec, WorldState } from '../physics';
import { fitTable, toPixels, type Viewport } from './viewport';

const CLOTH = '#1f6f4a';
const RAIL = '#5a3a22';
const SPOT = 'rgba(255,255,255,0.35)';
export const BALL_COLORS = ['#f4f1e8', '#f2c230', '#c9302c'] as const;

export interface Overlay {
  /** Nişan çizgisi: ıstaka topu ve yön [rad] */
  readonly aim?: { readonly ball: number; readonly direction: number; readonly length: number };
  /** Top izleri (metre cinsinden noktalar), top indeksine göre */
  readonly trails?: readonly (readonly [number, number][])[];
}

export function viewportFor(ctx: CanvasRenderingContext2D, table: TableSpec): Viewport {
  return fitTable(table, ctx.canvas.width, ctx.canvas.height);
}

/** Masayı ve (verildiyse) topları çizer. Fizik durumunu yalnızca okur. */
export function drawScene(
  ctx: CanvasRenderingContext2D,
  table: TableSpec,
  world?: WorldState,
  overlay: Overlay = {},
): void {
  const { width, height } = ctx.canvas;
  const v = viewportFor(ctx, table);
  const w = table.playingLength * v.scale;
  const h = table.playingWidth * v.scale;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = RAIL;
  ctx.fillRect(v.offsetX - v.margin, v.offsetY - v.margin, w + 2 * v.margin, h + 2 * v.margin);
  ctx.fillStyle = CLOTH;
  ctx.fillRect(v.offsetX, v.offsetY, w, h);

  // Noktalar (spot): L/4, L/2, 3L/4
  ctx.fillStyle = SPOT;
  for (const fx of [0.25, 0.5, 0.75]) {
    const [sx, sy] = toPixels(v, table.playingLength * fx, table.playingWidth / 2);
    ctx.beginPath();
    ctx.arc(sx, sy, 2, 0, 2 * Math.PI);
    ctx.fill();
  }
  if (!world) return;

  const r = (table.ballDiameter / 2) * v.scale;
  overlay.trails?.forEach((pts, i) => {
    if (pts.length < 2) return;
    ctx.strokeStyle = BALL_COLORS[i] ?? '#fff';
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    pts.forEach(([x, y], k) => {
      const [px, py] = toPixels(v, x, y);
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.globalAlpha = 1;
  });

  const aim = overlay.aim;
  const cue = aim ? world.balls[aim.ball] : undefined;
  if (aim && cue) {
    const [x0, y0] = toPixels(v, cue.position.x, cue.position.y);
    const [x1, y1] = toPixels(
      v,
      cue.position.x + Math.cos(aim.direction) * aim.length,
      cue.position.y + Math.sin(aim.direction) * aim.length,
    );
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  world.balls.forEach((b, i) => {
    const [px, py] = toPixels(v, b.position.x, b.position.y);
    ctx.fillStyle = BALL_COLORS[i] ?? '#fff';
    ctx.beginPath();
    ctx.arc(px, py, r, 0, 2 * Math.PI);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
  });
}
