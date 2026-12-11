import {
  DEFAULT_PARAMS,
  MATCH_TABLE,
  strike,
  vec2,
  type PhysicsParams,
  type TableSpec,
  type Vec2,
  type WorldState,
} from '../physics';

/**
 * Antrenmanda topları elle yerleştirme ("Taşı"). Saf fonksiyonlar: yeni dünya
 * durumu döner, girdi değişmez. Yerleştirilen top durgundur.
 */

/** Noktayı, top merkezinin masada kalabileceği alana sıkıştırır. */
export function clampToTable(p: Vec2, table: TableSpec = MATCH_TABLE): Vec2 {
  const R = table.ballDiameter / 2;
  return vec2(
    Math.min(Math.max(p.x, R), table.playingLength - R),
    Math.min(Math.max(p.y, R), table.playingWidth - R),
  );
}

/** Verilen noktaya en yakın top; `reach` [m] içinde yoksa null. */
export function ballAt(world: WorldState, p: Vec2, reach: number): number | null {
  let best: number | null = null;
  let bestD = reach;
  world.balls.forEach((b, i) => {
    const d = Math.hypot(b.position.x - p.x, b.position.y - p.y);
    if (d <= bestD) {
      bestD = d;
      best = i;
    }
  });
  return best;
}

/**
 * Topu `p` noktasına koyar (masaya sıkıştırarak). Başka bir topla çakışırsa
 * null döner; çağıran taraf topu eski yerinde bırakır.
 */
export function placeBall(
  world: WorldState,
  index: number,
  p: Vec2,
  table: TableSpec = MATCH_TABLE,
  params: PhysicsParams = DEFAULT_PARAMS,
): WorldState | null {
  if (!world.balls[index]) throw new RangeError(`Top yok: ${String(index)}`);
  const pos = clampToTable(p, table);
  const minGap = table.ballDiameter;
  const overlaps = world.balls.some(
    (b, i) => i !== index && Math.hypot(b.position.x - pos.x, b.position.y - pos.y) < minGap,
  );
  if (overlaps) return null;
  const still = strike(pos, { direction: 0, speed: 0, side: 0, height: 0 }, params);
  return { time: 0, balls: world.balls.map((b, i) => (i === index ? still : b)) };
}
