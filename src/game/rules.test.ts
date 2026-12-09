import { describe, expect, it } from 'vitest';
import type { Cushion, SimulationEvent } from '../physics';
import { describeOutcome, evaluateShot } from './rules';

let clock = 0;
const c = (ball: number, cushion: Cushion = 'top'): SimulationEvent => ({
  type: 'ballCushion',
  time: ++clock,
  ball,
  cushion,
});
const hit = (a: number, b: number): SimulationEvent => ({ type: 'ballBall', time: ++clock, a, b });

describe('evaluateShot (beyaz = 0)', () => {
  it('ilk topa değdikten sonra 3 bant ve ikinci top: sayı', () => {
    const o = evaluateShot([hit(0, 2), c(0), c(0), c(0), hit(0, 1)], 0);
    expect(o).toMatchObject({ scored: true, ballsHit: [2, 1], cushionsBeforeSecond: 3 });
  });

  it('önce 3 bant, sonra iki top (bant önce): sayı', () => {
    expect(evaluateShot([c(0), c(0), c(0), hit(0, 1), hit(0, 2)], 0).scored).toBe(true);
  });

  it('ikinci topa 2 bantla değmek sayı değil; sonraki bantlar sayılmaz', () => {
    const o = evaluateShot([hit(0, 1), c(0), c(0), hit(0, 2), c(0), c(0)], 0);
    expect(o).toMatchObject({ scored: false, cushionsBeforeSecond: 2, totalCushions: 4 });
  });

  it('tek topa değmek sayı değil', () => {
    expect(evaluateShot([c(0), hit(0, 1), c(0), c(0), c(0), hit(0, 1)], 0)).toMatchObject({
      scored: false,
      ballsHit: [1],
    });
  });

  it('obje topların birbirine veya banda çarpması sayılmaz', () => {
    const o = evaluateShot([hit(0, 1), c(1), c(1), c(1), hit(1, 2), c(0), hit(0, 2)], 0);
    expect(o).toMatchObject({ scored: false, cushionsBeforeSecond: 1 });
  });

  it('ıstaka topu sarı (1) olduğunda da doğru sayar; a/b sırası önemsiz', () => {
    expect(evaluateShot([hit(0, 1), c(1), c(1), c(1), hit(1, 2)], 1).scored).toBe(true);
  });

  it('aynı topa tekrar değmek ikinci top sayılmaz', () => {
    expect(evaluateShot([hit(0, 1), c(0), c(0), c(0), hit(0, 1)], 0).scored).toBe(false);
  });

  it('açıklama metinleri', () => {
    expect(describeOutcome(evaluateShot([hit(0, 1), c(0), c(0), c(0), hit(0, 2)], 0))).toBe(
      'Sayı! (3 bant)',
    );
    expect(describeOutcome(evaluateShot([], 0))).toBe('Sayı değil: 0 topa değdi, 0 bant');
  });
});
