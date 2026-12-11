import { describe, expect, it } from 'vitest';
import { MATCH_TABLE } from './table';

describe('MATCH_TABLE', () => {
  it('oyun alanı 2:1 oranında', () => {
    expect(MATCH_TABLE.playingLength / MATCH_TABLE.playingWidth).toBeCloseTo(2, 10);
  });

  it('ölçüler metre cinsinden ve pozitif', () => {
    expect(MATCH_TABLE.playingLength).toBeGreaterThan(0);
    expect(MATCH_TABLE.playingWidth).toBeGreaterThan(0);
    expect(MATCH_TABLE.ballDiameter).toBeGreaterThan(0);
    // Top çapı metre cinsinden olmalı (61,5 mm), milimetre değil.
    expect(MATCH_TABLE.ballDiameter).toBeLessThan(0.1);
  });

  it('değiştirilemez', () => {
    expect(Object.isFrozen(MATCH_TABLE)).toBe(true);
  });
});
