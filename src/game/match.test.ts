import { describe, expect, it } from 'vitest';
import { applyShot, currentCueBall, newMatch } from './match';
import type { ShotOutcome } from './rules';

const point: ShotOutcome = {
  scored: true,
  ballsHit: [1, 2],
  cushionsBeforeSecond: 3,
  totalCushions: 3,
};
const miss: ShotOutcome = {
  scored: false,
  ballsHit: [1],
  cushionsBeforeSecond: 1,
  totalCushions: 1,
};

describe('maç durumu', () => {
  it('Oyuncu 1 beyazla başlar', () => {
    const m = newMatch();
    expect(m.current).toBe(0);
    expect(currentCueBall(m)).toBe(0);
  });

  it('sayıda aynı oyuncu devam eder, seri artar', () => {
    const m = applyShot(applyShot(newMatch(), point), point);
    expect(m).toMatchObject({ current: 0, scores: [2, 0], run: 2, innings: 1 });
  });

  it('kaçırınca sıra geçer, ıstaka topu sarı olur, seri sıfırlanır', () => {
    const m = applyShot(applyShot(newMatch(), point), miss);
    expect(m).toMatchObject({ current: 1, scores: [1, 0], run: 0, innings: 2 });
    expect(currentCueBall(m)).toBe(1);
  });

  it('hedef sayıya ulaşan kazanır, sonra durum değişmez', () => {
    const won = applyShot(applyShot(newMatch(2), point), point);
    expect(won.winner).toBe(0);
    expect(applyShot(won, miss)).toBe(won);
  });
});
