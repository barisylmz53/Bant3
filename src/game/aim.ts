import type { TableSpec, Vec2, WorldState } from '../physics';

/**
 * Nişan yardımı: ıstaka topunun düz çizgide nereye gideceğinin geometrik tahmini.
 * Falso, kayma ve sürtünme yok sayılır (yalnızca yön). Bantta ayna yansıması
 * kullanılır. Gerçek yol için fizik simülasyonu ayrıca gösterilebilir.
 */
export interface AimHit {
  /** Çarpılacak topun indeksi */
  readonly ball: number;
  /** Temas anında ıstaka topunun merkezi (hayalet top) [m] */
  readonly ghost: Vec2;
  /**
   * Doluluk: 1 tam dolu (merkezden), 0 en ince (sıyırma).
   * Topların önden görünüşünde örtüşen kısmın çapa oranı: 1 − |e| / 2R.
   */
  readonly fullness: number;
  /** Kesme açısı [rad]: gelen yön ile hedef topun gideceği yön arası */
  readonly cutAngle: number;
  /** Hedef top, ıstaka topunun gidiş yönüne göre hangi taraftan vuruluyor */
  readonly side: 'left' | 'right' | 'center';
  /** Hedef topun temas sonrası yönü (birim) */
  readonly objectDirection: Vec2;
  /** Istaka topunun temas sonrası yaklaşık yönü (falsosuz, 90° kuralı; birim) */
  readonly cueDirection: Vec2;
}

export interface AimPrediction {
  /** Istaka topu merkezinin izlediği kırık çizgi [m]; ilk nokta başlangıç */
  readonly path: readonly Vec2[];
  /** Yol üzerindeki bant temas noktaları (top merkezi) */
  readonly cushions: readonly Vec2[];
  readonly hit: AimHit | null;
}

export interface AimOptions {
  /** Topa çarpmadan önce izin verilen en fazla bant sayısı */
  readonly maxCushions?: number;
  /** Bant yoksa ya da top bulunmazsa en uzun yol [m] */
  readonly maxLength?: number;
  /** İlk banttan sonra gösterilecek en uzun yol [m] (yalnızca yönü belli etmek için) */
  readonly afterCushionLength?: number;
}

const EPS = 1e-9;

export function predictAim(
  world: WorldState,
  cueIndex: number,
  direction: number,
  table: TableSpec,
  options: AimOptions = {},
): AimPrediction {
  const maxCushions = options.maxCushions ?? 1;
  const maxLength = options.maxLength ?? 6;
  const afterCushion = options.afterCushionLength ?? Infinity;
  const cue = world.balls[cueIndex];
  if (!cue) throw new RangeError(`Top yok: ${String(cueIndex)}`);

  const R = table.ballDiameter / 2;
  let p = cue.position;
  let d: Vec2 = { x: Math.cos(direction), y: Math.sin(direction) };
  const path: Vec2[] = [p];
  const cushions: Vec2[] = [];
  let remaining = maxLength;

  for (let bounce = 0; bounce <= maxCushions; bounce++) {
    const ball = firstBall(world, cueIndex, p, d, R);
    const wall = firstWall(p, d, R, table);
    const tBall = ball?.t ?? Infinity;
    if (tBall <= wall.t && tBall <= remaining && ball) {
      const ghost = { x: p.x + d.x * tBall, y: p.y + d.y * tBall };
      path.push(ghost);
      return { path, cushions, hit: describeHit(world, ball.index, ghost, d, R) };
    }
    if (wall.t > remaining || bounce === maxCushions) {
      const t = Math.min(wall.t, remaining);
      path.push({ x: p.x + d.x * t, y: p.y + d.y * t });
      return { path, cushions, hit: null };
    }
    p = { x: p.x + d.x * wall.t, y: p.y + d.y * wall.t };
    path.push(p);
    cushions.push(p);
    remaining = Math.min(remaining - wall.t, afterCushion);
    d = wall.axis === 'x' ? { x: -d.x, y: d.y } : { x: d.x, y: -d.y };
  }
  return { path, cushions, hit: null };
}

/** Doluluk sınıfı: ekranda gösterilecek kaba ölçek (metni arayüz katmanı çevirir) */
export type FullnessClass = 'full' | '3/4' | '1/2' | '1/4' | 'thin';

export function fullnessClass(fullness: number): FullnessClass {
  if (fullness > 0.94) return 'full';
  if (fullness > 0.66) return '3/4';
  if (fullness > 0.4) return '1/2';
  if (fullness > 0.15) return '1/4';
  return 'thin';
}

function firstBall(
  world: WorldState,
  cueIndex: number,
  p: Vec2,
  d: Vec2,
  R: number,
): { index: number; t: number } | null {
  let best: { index: number; t: number } | null = null;
  const reach = 2 * R;
  world.balls.forEach((b, i) => {
    if (i === cueIndex) return;
    const wx = b.position.x - p.x;
    const wy = b.position.y - p.y;
    const along = wx * d.x + wy * d.y;
    const perp2 = wx * wx + wy * wy - along * along;
    if (along <= 0 || perp2 >= reach * reach) return;
    const t = along - Math.sqrt(reach * reach - perp2);
    if (t < -EPS) return; // zaten temas hâlinde/iç içe: yok say
    if (!best || t < best.t) best = { index: i, t: Math.max(t, 0) };
  });
  return best;
}

function firstWall(p: Vec2, d: Vec2, R: number, table: TableSpec): { t: number; axis: 'x' | 'y' } {
  const tx =
    d.x > EPS ? (table.playingLength - R - p.x) / d.x : d.x < -EPS ? (R - p.x) / d.x : Infinity;
  const ty =
    d.y > EPS ? (table.playingWidth - R - p.y) / d.y : d.y < -EPS ? (R - p.y) / d.y : Infinity;
  return tx <= ty ? { t: Math.max(tx, 0), axis: 'x' } : { t: Math.max(ty, 0), axis: 'y' };
}

function describeHit(world: WorldState, index: number, ghost: Vec2, d: Vec2, R: number): AimHit {
  const target = world.balls[index];
  if (!target) throw new RangeError(`Top yok: ${String(index)}`);
  const nx = target.position.x - ghost.x;
  const ny = target.position.y - ghost.y;
  const nl = Math.hypot(nx, ny) || 1;
  const n = { x: nx / nl, y: ny / nl };
  // Gelen yönün hedef merkezinden sapması (işaretli): d × (hedef − hayalet)
  const cross = d.x * ny - d.y * nx;
  const offset = Math.min(Math.abs(cross) / (2 * R), 1);
  const cosCut = Math.min(Math.max(d.x * n.x + d.y * n.y, -1), 1);
  const along = d.x * n.x + d.y * n.y;
  const tx = d.x - along * n.x;
  const ty = d.y - along * n.y;
  const tl = Math.hypot(tx, ty);
  return {
    ball: index,
    ghost,
    fullness: 1 - offset,
    cutAngle: Math.acos(cosCut),
    // Hedef merkezi gidiş yönünün solundaysa top sağından vurulur.
    side: offset < 0.02 ? 'center' : cross > 0 ? 'right' : 'left',
    objectDirection: n,
    cueDirection: tl > 1e-6 ? { x: tx / tl, y: ty / tl } : { x: 0, y: 0 },
  };
}
