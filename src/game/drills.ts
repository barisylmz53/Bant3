import {
  DEFAULT_PARAMS,
  strike,
  vec2,
  type Cushion,
  type PhysicsParams,
  type Shot,
  type Vec2,
  type WorldState,
} from '../physics';

/**
 * Antrenman atış rehberi. Her atışın top dizilimi, fizik motorunda sayı yaptığı
 * doğrulanmış bir önerilen vuruşu ve beyaz topun ilk bantlarının deseni vardır.
 * Dizilimler `tests/integration/drills.test.ts` ile doğrulanır. Metinler arayüzde (i18n).
 */
export type DrillId = 'turnike' | 'efekare' | 'brikol' | 'tersFalso';

export interface Drill {
  readonly id: DrillId;
  /** Beyaz (ıstaka), sarı, kırmızı topun yerleri [m] */
  readonly layout: readonly [Vec2, Vec2, Vec2];
  /** Önerilen vuruş: bu dizilimden sayı yaptığı test edilmiştir */
  readonly shot: Shot;
  /** İlk değilen şey: 'ball' (önce top) ya da 'cushion' (önce bant, brikol) */
  readonly first: 'ball' | 'cushion';
  /** Beyaz topun ilk üç bandı, sırasıyla */
  readonly cushions: readonly [Cushion, Cushion, Cushion];
  /** Türkçe adın tanımı kaynakla doğrulandı mı, yoksa yaklaşık mı */
  readonly confidence: 'sourced' | 'approximate';
}

const deg = (d: number) => (d * Math.PI) / 180;

export const DRILLS: readonly Drill[] = [
  {
    // Turnike (masayı dolaşma): uzun → kısa → karşı uzun bant.
    id: 'turnike',
    layout: [vec2(0.5, 0.4), vec2(0.409, 0.095), vec2(0.8, 1.1)],
    shot: { direction: deg(65), speed: 5, side: 0.3, height: 0.1 },
    first: 'ball',
    cushions: ['top', 'right', 'bottom'],
    confidence: 'sourced',
  },
  {
    // Efekare (double the rail): uzun → karşı uzun → ilk uzun bant.
    id: 'efekare',
    layout: [vec2(1.4, 0.3), vec2(2.131, 1.238), vec2(1.1, 0.9)],
    shot: { direction: deg(113), speed: 6, side: -0.3, height: 0.1 },
    first: 'ball',
    cushions: ['top', 'bottom', 'top'],
    confidence: 'sourced',
  },
  {
    // Brikol: önce bant, üç banttan sonra iki top.
    id: 'brikol',
    layout: [vec2(0.9, 0.5), vec2(2.583, 0.407), vec2(2.467, 0.268)],
    shot: { direction: deg(54), speed: 5, side: 0.3, height: 0.1 },
    first: 'cushion',
    cushions: ['top', 'right', 'bottom'],
    confidence: 'sourced',
  },
  {
    // Ters falso: önce kısa bant, ters falso çıkış açısını daraltır.
    id: 'tersFalso',
    layout: [vec2(1.9, 0.6), vec2(1.593, 0.096), vec2(2.6, 0.7)],
    shot: { direction: deg(10), speed: 5.5, side: -0.4, height: 0.1 },
    first: 'ball',
    cushions: ['right', 'top', 'bottom'],
    confidence: 'approximate',
  },
];

export function drillById(id: DrillId): Drill {
  const d = DRILLS.find((x) => x.id === id);
  if (!d) throw new RangeError(`Atış yok: ${id}`);
  return d;
}

/** Atışın başlangıç dizilimi: üç top durgun */
export function drillWorld(d: Drill, params: PhysicsParams = DEFAULT_PARAMS): WorldState {
  const still = (p: Vec2) => strike(p, { direction: 0, speed: 0, side: 0, height: 0 }, params);
  return { time: 0, balls: d.layout.map(still) };
}
