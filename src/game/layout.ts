import {
  DEFAULT_PARAMS,
  MATCH_TABLE,
  strike,
  vec2,
  type PhysicsParams,
  type TableSpec,
  type WorldState,
} from '../physics';

/** Top sırası: 0 = beyaz (ıstaka topu), 1 = sarı, 2 = kırmızı. */
export const BALL_NAMES = ['beyaz', 'sarı', 'kırmızı'] as const;

/** Beyazın sarıya yan uzaklığı açılış dizilimi için [m] (yaklaşık, kurala göre kesinleşecek). */
export const OPENING_SIDE_OFFSET = 0.182;

/**
 * Açılış dizilimi: kırmızı alt nokta (3L/4), sarı üst nokta (L/4),
 * beyaz üst nokta hizasında sarının yanında. Tüm toplar durgun.
 */
export function openingLayout(
  table: TableSpec = MATCH_TABLE,
  params: PhysicsParams = DEFAULT_PARAMS,
): WorldState {
  const L = table.playingLength;
  const W = table.playingWidth;
  const still = (x: number, y: number) =>
    strike(vec2(x, y), { direction: 0, speed: 0, side: 0, height: 0 }, params);
  return {
    time: 0,
    balls: [
      still(L / 4, W / 2 - OPENING_SIDE_OFFSET),
      still(L / 4, W / 2),
      still((3 * L) / 4, W / 2),
    ],
  };
}
