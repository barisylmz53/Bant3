import { describe, expect, it } from 'vitest';
import { MATCH_TABLE, simulate, vec2 } from '../physics';
import { openingLayout } from './layout';
import { ballAt, clampToTable, placeBall } from './placement';

const R = MATCH_TABLE.ballDiameter / 2;

describe('topları yerleştirme', () => {
  it('masa dışındaki noktayı top kenara değecek şekilde içeri alır', () => {
    expect(clampToTable(vec2(-1, 5))).toEqual(vec2(R, MATCH_TABLE.playingWidth - R));
  });

  it('en yakın topu erişim mesafesi içinde bulur', () => {
    const w = openingLayout();
    const red = w.balls[2]?.position ?? vec2(0, 0);
    expect(ballAt(w, vec2(red.x + 0.02, red.y), 0.05)).toBe(2);
    expect(ballAt(w, vec2(1.4, 0.2), 0.05)).toBeNull();
  });

  it('topu boş yere koyar, durgun bırakır ve diğerlerine dokunmaz', () => {
    const w = openingLayout();
    const moved = placeBall(w, 2, vec2(2, 1));
    expect(moved?.balls[2]?.position).toEqual(vec2(2, 1));
    expect(moved?.balls[2]?.velocity).toEqual(vec2(0, 0));
    expect(moved?.balls[0]).toBe(w.balls[0]);
    // Yeni dizilim geçerli: simülasyon hemen durur.
    if (!moved) throw new Error('yerleşmedi');
    expect(simulate(moved).stopped).toBe(true);
  });

  it('başka bir topla çakışan yere koymaz', () => {
    const w = openingLayout();
    const yellow = w.balls[1]?.position ?? vec2(0, 0);
    expect(placeBall(w, 2, vec2(yellow.x + 1.5 * R, yellow.y))).toBeNull();
    expect(placeBall(w, 2, vec2(yellow.x + 2 * R + 1e-6, yellow.y))).not.toBeNull();
  });

  it('kendi eski yerine yakın koymak serbesttir', () => {
    const w = openingLayout();
    const red = w.balls[2]?.position ?? vec2(0, 0);
    expect(placeBall(w, 2, vec2(red.x + 0.01, red.y))).not.toBeNull();
  });
});
