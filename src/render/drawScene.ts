import type { AimPrediction } from '../game/aim';
import type { ContactPrediction } from '../game/contact';
import type { TableSpec, Vec2, WorldState } from '../physics';
import { drawCueStick } from './cueStick';
import { fitTable, toPixels, type Viewport } from './viewport';

/** Top renkleri: 0 beyaz, 1 sarı, 2 kırmızı */
export const BALL_COLORS = ['#f6f3ea', '#f3c623', '#d1262d'] as const;
const BALL_SHADES = ['#b9b3a3', '#b8860b', '#7d0f14'] as const;

const CLOTH = '#1f5fa0';
const CLOTH_EDGE = '#164a80';
const CUSHION = '#1a5590';
const RAIL_LIGHT = '#7a4a2a';
const RAIL_DARK = '#3d2213';
const DIAMOND = '#f1e9d6';

export interface Overlay {
  /** Top izleri (metre cinsinden noktalar), top indeksine göre */
  readonly trails?: readonly (readonly [number, number][])[];
  /** Geometrik nişan tahmini (hayalet top, hedefin gidişi) */
  readonly aim?: AimPrediction;
  /** Temas sonrası gerçek fizikle yönler (varsa geometrik 90° tahmininin yerine) */
  readonly contact?: ContactPrediction;
  /** Fizik simülasyonuyla hesaplanan ıstaka topu yolu (antrenman önizlemesi) */
  readonly path?: readonly Vec2[];
  /** Istaka: hangi top, yön [rad] ve uç ile top arasındaki boşluk [m] */
  readonly cue?: { readonly ball: number; readonly direction: number; readonly gap: number };
}

/** Mantıksal (CSS piksel) boyuta göre görüş alanı. Kenarda ahşap bant için yer bırakır. */
export function viewportFor(width: number, height: number, table: TableSpec): Viewport {
  const margin = Math.round(
    Math.min(width / table.playingLength, height / table.playingWidth) * 0.1,
  );
  return fitTable(table, width, height, margin);
}

/**
 * Masayı, topları ve yardımcı çizimleri çizer. Fizik durumunu yalnızca okur.
 * ctx, mantıksal piksel biriminde olmalıdır (DPR ölçeği çağıran tarafından verilir).
 */
export function drawScene(
  ctx: CanvasRenderingContext2D,
  size: { readonly width: number; readonly height: number },
  table: TableSpec,
  world?: WorldState,
  overlay: Overlay = {},
): Viewport {
  const v = viewportFor(size.width, size.height, table);
  ctx.clearRect(0, 0, size.width, size.height);
  drawTable(ctx, v, table);
  if (!world) return v;

  const r = (table.ballDiameter / 2) * v.scale;
  drawTrails(ctx, v, overlay.trails);
  if (overlay.path) drawPath(ctx, v, overlay.path);
  if (overlay.aim) drawAim(ctx, v, r, world, overlay.aim, overlay.contact);
  world.balls.forEach((b, i) => {
    drawBall(ctx, v, b.position, r, i);
  });
  const cue = overlay.cue;
  const cueBall = cue ? world.balls[cue.ball] : undefined;
  if (cue && cueBall) {
    drawCueStick(ctx, v, cueBall.position, cue.direction, table.ballDiameter / 2 + cue.gap);
  }
  return v;
}

function drawTable(ctx: CanvasRenderingContext2D, v: Viewport, table: TableSpec): void {
  const s = v.scale;
  const w = table.playingLength * s;
  const h = table.playingWidth * s;
  const m = v.margin;
  const x0 = v.offsetX;
  const y0 = v.offsetY;

  // Gölge ve ahşap çerçeve
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = m * 0.8;
  ctx.shadowOffsetY = m * 0.25;
  const wood = ctx.createLinearGradient(0, y0 - m, 0, y0 + h + m);
  wood.addColorStop(0, RAIL_LIGHT);
  wood.addColorStop(0.5, RAIL_DARK);
  wood.addColorStop(1, RAIL_LIGHT);
  ctx.fillStyle = wood;
  roundRect(ctx, x0 - m, y0 - m, w + 2 * m, h + 2 * m, m * 0.45);
  ctx.fill();
  ctx.restore();

  // Ahşabın üstünde ince parlaklık
  ctx.strokeStyle = 'rgba(255,220,180,0.18)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x0 - m + 2, y0 - m + 2, w + 2 * m - 4, h + 2 * m - 4, m * 0.42);
  ctx.stroke();

  // Bant lastiği (oyun alanının hemen dışı)
  const c = Math.max(table.cushionHeight * s * 0.55, 4);
  ctx.fillStyle = CUSHION;
  ctx.fillRect(x0 - c, y0 - c, w + 2 * c, h + 2 * c);

  // Çuha: ortası aydınlık, kenarlar koyu
  const light = ctx.createRadialGradient(
    x0 + w / 2,
    y0 + h / 2,
    h * 0.1,
    x0 + w / 2,
    y0 + h / 2,
    w * 0.62,
  );
  light.addColorStop(0, CLOTH);
  light.addColorStop(1, CLOTH_EDGE);
  ctx.fillStyle = light;
  ctx.fillRect(x0, y0, w, h);

  // Bant burnu gölgesi
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x0 + 1, y0 + 1, w - 2, h - 2);

  // Elmaslar: uzun bantta 1/8, kısa bantta 1/4 aralıkla
  const mid = (m + c) / 2;
  const d = Math.max(m * 0.09, 2);
  ctx.fillStyle = DIAMOND;
  for (let k = 1; k < 8; k++) {
    const x = x0 + (w * k) / 8;
    diamond(ctx, x, y0 - mid, d);
    diamond(ctx, x, y0 + h + mid, d);
  }
  for (let k = 1; k < 4; k++) {
    const y = y0 + (h * k) / 4;
    diamond(ctx, x0 - mid, y, d);
    diamond(ctx, x0 + w + mid, y, d);
  }

  // Açılış noktaları: L/4, L/2, 3L/4
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  for (const fx of [0.25, 0.5, 0.75]) {
    const [sx, sy] = toPixels(v, table.playingLength * fx, table.playingWidth / 2);
    ctx.beginPath();
    ctx.arc(sx, sy, 1.8, 0, 2 * Math.PI);
    ctx.fill();
  }
}

function drawTrails(ctx: CanvasRenderingContext2D, v: Viewport, trails: Overlay['trails']): void {
  trails?.forEach((pts, i) => {
    if (pts.length < 2) return;
    ctx.strokeStyle = BALL_COLORS[i] ?? '#fff';
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach(([x, y], k) => {
      const [px, py] = toPixels(v, x, y);
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.globalAlpha = 1;
  });
}

function drawPath(ctx: CanvasRenderingContext2D, v: Viewport, pts: readonly Vec2[]): void {
  if (pts.length < 2) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(120,230,255,0.75)';
  ctx.lineWidth = 2;
  ctx.setLineDash([2, 5]);
  ctx.lineCap = 'round';
  ctx.beginPath();
  pts.forEach((p, k) => {
    const [x, y] = toPixels(v, p.x, p.y);
    if (k === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
  ctx.restore();
}

function drawAim(
  ctx: CanvasRenderingContext2D,
  v: Viewport,
  r: number,
  world: WorldState,
  aim: AimPrediction,
  contact?: ContactPrediction,
): void {
  ctx.save();
  // Istaka topunun düz yolu
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([3, 5]);
  ctx.beginPath();
  aim.path.forEach((p, k) => {
    const [x, y] = toPixels(v, p.x, p.y);
    if (k === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
  ctx.setLineDash([]);

  for (const c of aim.cushions) {
    const [x, y] = toPixels(v, c.x, c.y);
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.45, 0, 2 * Math.PI);
    ctx.stroke();
  }

  const hit = aim.hit;
  const target = hit ? world.balls[hit.ball] : undefined;
  if (hit && target) {
    const [gx, gy] = toPixels(v, hit.ghost.x, hit.ghost.y);
    const [tx, ty] = toPixels(v, target.position.x, target.position.y);
    const len = (0.12 + 0.3 * hit.fullness) * v.scale;

    // Hedef topun gidişi: dolu vuruşta uzun, ince vuruşta kısa
    const color = BALL_COLORS[hit.ball] ?? '#fff';
    const real = contact?.ball === hit.ball ? contact : undefined;
    const od = real?.objectDirection ?? hit.objectDirection;
    const ox = od.x;
    const oy = -od.y;
    const grad = ctx.createLinearGradient(tx, ty, tx + ox * len, ty + oy * len);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tx + ox * r, ty + oy * r);
    ctx.lineTo(tx + ox * len, ty + oy * len);
    ctx.stroke();

    // Istaka topunun temas sonrası yolu: fizikle (takip/geri dönüşü ve falso dahil, kıvrılır)
    const cl = (0.08 + 0.25 * (1 - hit.fullness)) * v.scale;
    const cx = hit.cueDirection.x;
    const cy = -hit.cueDirection.y;
    if (real && real.cuePath.length > 1) {
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      real.cuePath.forEach((p, k) => {
        const [x, y] = toPixels(v, p.x, p.y);
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (cx !== 0 || cy !== 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + cx * cl, gy + cy * cl);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Hayalet top
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(gx, gy, r, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawBall(ctx: CanvasRenderingContext2D, v: Viewport, p: Vec2, r: number, i: number): void {
  const [x, y] = toPixels(v, p.x, p.y);
  // Gölge: ışık tavandan, hafif sol üstten
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(x + r * 0.25, y + r * 0.35, r * 1.02, r * 0.9, 0, 0, 2 * Math.PI);
  ctx.fill();

  const base = BALL_COLORS[i] ?? '#fff';
  const shade = BALL_SHADES[i] ?? '#999';
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r * 1.05);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.22, base);
  g.addColorStop(0.75, base);
  g.addColorStop(1, shade);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
}

function diamond(ctx: CanvasRenderingContext2D, x: number, y: number, d: number): void {
  ctx.beginPath();
  ctx.moveTo(x, y - d);
  ctx.lineTo(x + d * 0.7, y);
  ctx.lineTo(x, y + d);
  ctx.lineTo(x - d * 0.7, y);
  ctx.closePath();
  ctx.fill();
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
