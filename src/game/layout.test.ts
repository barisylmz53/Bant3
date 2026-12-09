import { describe, expect, it } from 'vitest';
import { DEFAULT_PARAMS, MATCH_TABLE, isStopped, validateWorld } from '../physics';
import { openingLayout } from './layout';

describe('openingLayout', () => {
  it('üç durgun top, masa içinde ve üst üste değil', () => {
    const w = openingLayout();
    expect(w.balls).toHaveLength(3);
    expect(() => {
      validateWorld(w, DEFAULT_PARAMS, MATCH_TABLE);
    }).not.toThrow();
    expect(isStopped(w, DEFAULT_PARAMS)).toBe(true);
  });

  it('kırmızı alt noktada, sarı üst noktada', () => {
    const [, yellow, red] = openingLayout().balls;
    expect(red?.position.x).toBeCloseTo((3 * MATCH_TABLE.playingLength) / 4, 12);
    expect(yellow?.position.x).toBeCloseTo(MATCH_TABLE.playingLength / 4, 12);
  });
});
