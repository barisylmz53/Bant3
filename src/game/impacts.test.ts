import { describe, expect, it } from 'vitest';
import { DEFAULT_PARAMS, MATCH_TABLE, simulate, strike, type WorldState } from '../physics';
import { impactsBetween, impactsOf } from './impacts';

const R = DEFAULT_PARAMS.radius;
const still = (x: number, y: number) => ({
  position: { x, y },
  velocity: { x: 0, y: 0 },
  angularVelocity: { x: 0, y: 0, z: 0 },
});

/** Beyaz, düz çizgide kırmızıya ve sonra banda gider */
function straightShot(speed: number) {
  const W = MATCH_TABLE.playingWidth;
  const world: WorldState = {
    time: 0,
    balls: [
      strike({ x: 0.5, y: W / 2 }, { direction: 0, speed, side: 0, height: 0 }, DEFAULT_PARAMS),
      still(0.5, W - 4 * R),
      still(1.2, W / 2),
    ],
  };
  return simulate(world, { frameEvery: 4 });
}

describe('impactsOf', () => {
  it('ıstaka, top-top ve bant çarpmalarını zaman sırasıyla verir', () => {
    const result = straightShot(3);
    const impacts = impactsOf(result, 3);
    expect(impacts[0]).toMatchObject({ time: 0, kind: 'cue' });
    expect(impacts.some((i) => i.kind === 'ball')).toBe(true);
    expect(impacts.some((i) => i.kind === 'cushion')).toBe(true);
    const times = impacts.map((i) => i.time);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    for (const i of impacts) {
      expect(i.strength).toBeGreaterThan(0);
      expect(i.strength).toBeLessThanOrEqual(1);
    }
  });

  it('sert vuruşta top-top çarpması daha şiddetli', () => {
    const soft = impactsOf(straightShot(1.5), 1.5).find((i) => i.kind === 'ball');
    const hard = impactsOf(straightShot(6), 6).find((i) => i.kind === 'ball');
    expect(soft && hard).toBeTruthy();
    expect(hard?.strength ?? 0).toBeGreaterThan(soft?.strength ?? 1);
  });

  it('deterministik: aynı simülasyon aynı listeyi verir', () => {
    expect(impactsOf(straightShot(4), 4)).toEqual(impactsOf(straightShot(4), 4));
  });
});

describe('impactsBetween', () => {
  const list = [
    { time: 0, kind: 'cue' as const, strength: 0.5 },
    { time: 0.3, kind: 'ball' as const, strength: 0.4 },
    { time: 0.9, kind: 'cushion' as const, strength: 0.2 },
  ];
  it('(from, to] aralığını verir', () => {
    expect(impactsBetween(list, -0.1, 0).map((i) => i.kind)).toEqual(['cue']);
    expect(impactsBetween(list, 0, 0.3).map((i) => i.kind)).toEqual(['ball']);
    expect(impactsBetween(list, 0.3, 2).map((i) => i.kind)).toEqual(['cushion']);
  });
  it('geri sarmada boş', () => {
    expect(impactsBetween(list, 1, 0.2)).toEqual([]);
  });
});
