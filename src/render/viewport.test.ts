import { describe, expect, it } from 'vitest';
import { MATCH_TABLE } from '../physics';
import { fitTable, toPixels } from './viewport';

describe('fitTable', () => {
  it('en-boy oranını korur ve masayı ortalar', () => {
    const v = fitTable(MATCH_TABLE, 1000, 600, 20);
    const w = MATCH_TABLE.playingLength * v.scale;
    const h = MATCH_TABLE.playingWidth * v.scale;
    expect(w / h).toBeCloseTo(2, 10);
    expect(w).toBeLessThanOrEqual(1000 - 40 + 1e-9);
    expect(h).toBeLessThanOrEqual(600 - 40 + 1e-9);
    expect(v.offsetX + w / 2).toBeCloseTo(500, 9);
    expect(v.offsetY + h / 2).toBeCloseTo(300, 9);
  });

  it('köşe noktalarını doğru piksele çevirir', () => {
    const v = fitTable(MATCH_TABLE, 1000, 600, 20);
    expect(toPixels(v, 0, 0)).toEqual([v.offsetX, v.offsetY]);
    const [x, y] = toPixels(v, MATCH_TABLE.playingLength, MATCH_TABLE.playingWidth);
    expect(x).toBeCloseTo(1000 - v.offsetX, 9);
    expect(y).toBeCloseTo(600 - v.offsetY, 9);
  });

  it('sıfır boyutlu canvas için negatif ölçek üretmez', () => {
    const v = fitTable(MATCH_TABLE, 0, 0);
    expect(v.scale).toBe(0);
  });
});
