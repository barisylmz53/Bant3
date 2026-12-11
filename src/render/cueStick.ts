import type { Vec2 } from '../physics';
import { toPixels, type Viewport } from './viewport';

/** Istaka ölçüleri [m] (yaklaşık karambol ıstakası) */
const LENGTH = 1.42;
const TIP_WIDTH = 0.012;
const BUTT_WIDTH = 0.03;

/**
 * Istakayı, ucu topun merkezinden `distance` metre geride olacak şekilde
 * yönün tersine doğru çizer. Masanın dışına taşabilir (canvas keser).
 */
export function drawCueStick(
  ctx: CanvasRenderingContext2D,
  v: Viewport,
  ball: Vec2,
  direction: number,
  distance: number,
): void {
  const s = v.scale;
  const [bx, by] = toPixels(v, ball.x, ball.y);
  // Ekranda y aşağı: fizik yönü (cos, sin) → piksel (cos, −sin). Istaka ters yönde.
  const angle = Math.atan2(Math.sin(direction), -Math.cos(direction));
  const len = LENGTH * s;
  const w0 = Math.max(TIP_WIDTH * s, 2.5);
  const w1 = Math.max(BUTT_WIDTH * s, 6);
  const width = (u: number) => w0 + (w1 - w0) * u;

  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(angle);
  ctx.translate(distance * s, 0);

  // Gölge
  ctx.save();
  ctx.translate(len * 0.004 + 5, 7);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  taper(ctx, 0, len, (x) => width(x / len));
  ctx.fill();
  ctx.restore();

  // Bölümler: uç (mavi tebeşirli), yüksük, akçaağaç gövde, ek yeri, koyu kabza, sargı
  const parts: readonly [number, number, string | CanvasGradient][] = [
    [0, 0.006, '#3d6fb4'],
    [0.006, 0.02, '#f4efe4'],
    [0.02, 0.5, shaftGradient(ctx, w1)],
    [0.5, 0.508, '#c9b26b'],
    [0.508, 0.72, buttGradient(ctx, w1, '#5b2e17', '#2a140a')],
    [0.72, 0.9, buttGradient(ctx, w1, '#1d1d1f', '#0b0b0c')],
    [0.9, 0.985, buttGradient(ctx, w1, '#5b2e17', '#2a140a')],
    [0.985, 1, '#111'],
  ];
  for (const [a, b, fill] of parts) {
    ctx.fillStyle = fill;
    taper(ctx, a * len, b * len, (x) => width(x / len));
    ctx.fill();
  }
  // Uzunlamasına parlaklık
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0.02 * len, -w0 * 0.2);
  ctx.lineTo(0.95 * len, -w1 * 0.2);
  ctx.stroke();
  ctx.restore();
}

/** x∈[a,b] arasında, genişliği w(x) olan simetrik konik parça */
function taper(ctx: CanvasRenderingContext2D, a: number, b: number, w: (x: number) => number) {
  ctx.beginPath();
  ctx.moveTo(a, -w(a) / 2);
  ctx.lineTo(b, -w(b) / 2);
  ctx.lineTo(b, w(b) / 2);
  ctx.lineTo(a, w(a) / 2);
  ctx.closePath();
}

function shaftGradient(ctx: CanvasRenderingContext2D, w: number): CanvasGradient {
  const g = ctx.createLinearGradient(0, -w / 2, 0, w / 2);
  g.addColorStop(0, '#f6e7c4');
  g.addColorStop(0.5, '#e2c993');
  g.addColorStop(1, '#b8975a');
  return g;
}

function buttGradient(
  ctx: CanvasRenderingContext2D,
  w: number,
  light: string,
  dark: string,
): CanvasGradient {
  const g = ctx.createLinearGradient(0, -w / 2, 0, w / 2);
  g.addColorStop(0, light);
  g.addColorStop(1, dark);
  return g;
}
