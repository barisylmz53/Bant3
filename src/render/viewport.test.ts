import { describe, expect, it } from 'vitest';
import { MATCH_TABLE } from '../physics';
import { fitTable, toMeters, toPixels } from './viewport';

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

  it('fizikte y yukarı, ekranda aşağı: (0,0) sol alt köşeye düşer', () => {
    const v = fitTable(MATCH_TABLE, 1000, 600, 20);
    const [x0, y0] = toPixels(v, 0, 0);
    expect(x0).toBeCloseTo(v.offsetX, 9);
    expect(y0).toBeCloseTo(600 - v.offsetY, 9);
    const [x1, y1] = toPixels(v, MATCH_TABLE.playingLength, MATCH_TABLE.playingWidth);
    expect(x1).toBeCloseTo(1000 - v.offsetX, 9);
    expect(y1).toBeCloseTo(v.offsetY, 9);
  });

  it('toMeters, toPixels işleminin tersidir', () => {
    const v = fitTable(MATCH_TABLE, 960, 520);
    const [px, py] = toPixels(v, 1.234, 0.567);
    const [x, y] = toMeters(v, px, py);
    expect(x).toBeCloseTo(1.234, 12);
    expect(y).toBeCloseTo(0.567, 12);
  });

  it('sıfır boyutlu canvas için negatif ölçek üretmez', () => {
    expect(fitTable(MATCH_TABLE, 0, 0).scale).toBe(0);
  });
});
