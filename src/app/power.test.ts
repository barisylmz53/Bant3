import { describe, expect, it } from 'vitest';
import {
  MAX_SPEED,
  MIN_SPEED,
  fractionFromSpeed,
  powerPercent,
  speedFromFraction,
  stepPower,
} from './power';

describe('güç eşlemesi', () => {
  it('uçlar ve %50', () => {
    expect(speedFromFraction(0)).toBe(MIN_SPEED);
    expect(speedFromFraction(1)).toBe(MAX_SPEED);
    // %50 orta-yumuşak bir vuruş: ~2,4 m/s
    expect(speedFromFraction(0.5)).toBeCloseTo(2.375, 6);
  });

  it('gidiş-dönüş tutarlı ve sınırlı', () => {
    for (const f of [0, 0.1, 0.33, 0.5, 0.77, 1]) {
      expect(fractionFromSpeed(speedFromFraction(f))).toBeCloseTo(f, 9);
    }
    expect(speedFromFraction(-1)).toBe(MIN_SPEED);
    expect(fractionFromSpeed(99)).toBe(1);
  });

  it('yüzde adımı', () => {
    const s = speedFromFraction(0.4);
    expect(powerPercent(stepPower(s, 1))).toBe(41);
    expect(powerPercent(stepPower(s, -10))).toBe(30);
    expect(stepPower(MAX_SPEED, 5)).toBe(MAX_SPEED);
  });
});
