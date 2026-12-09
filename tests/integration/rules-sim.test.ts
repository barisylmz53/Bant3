import { describe, expect, it } from 'vitest';
import { openingLayout } from '../../src/game/layout';
import { applyShot, newMatch } from '../../src/game/match';
import { evaluateShot } from '../../src/game/rules';
import { DEFAULT_PARAMS as P, simulate, strike, type WorldState } from '../../src/physics';

/**
 * Gerçek simülasyonla kural kontrolü. Vuruşlar açılış diziliminden yön taramasıyla
 * bulundu; fizik modeli bilerek değişirse golden testler gibi güncellenmelidir.
 */
function shoot(deg: number, speed: number, side: number, height: number): WorldState {
  const w = openingLayout();
  const [cue, yellow, red] = w.balls;
  if (!cue || !yellow || !red) throw new Error('dizilim eksik');
  const shot = { direction: (deg * Math.PI) / 180, speed, side, height };
  return { time: 0, balls: [strike(cue.position, shot, P), yellow, red] };
}

describe('3 bant kuralı, gerçek simülasyon', () => {
  it('önce kırmızı, 3 bant, sonra sarı: sayı ve oyuncu devam eder', () => {
    const r = simulate(shoot(44, 5.5, -0.3, 0.1), { frameEvery: 100000 });
    const o = evaluateShot(r.events, 0);
    expect(o).toMatchObject({ scored: true, ballsHit: [2, 1], cushionsBeforeSecond: 3 });
    expect(applyShot(newMatch(), o)).toMatchObject({ current: 0, scores: [1, 0] });
  });

  it('5 bantlı sayı', () => {
    const o = evaluateShot(simulate(shoot(109, 5.5, -0.3, 0.1), { frameEvery: 100000 }).events, 0);
    expect(o).toMatchObject({ scored: true, ballsHit: [1, 2], cushionsBeforeSecond: 5 });
  });

  it('düz vuruş (0°) sayı değil ve sıra geçer', () => {
    const o = evaluateShot(simulate(shoot(0, 3, 0, 0), { frameEvery: 100000 }).events, 0);
    expect(o.scored).toBe(false);
    expect(applyShot(newMatch(), o)).toMatchObject({ current: 1, scores: [0, 0] });
  });

  it('kural, olay listesindeki bant ve top temaslarıyla tutarlı', () => {
    const r = simulate(shoot(44, 5.5, -0.3, 0.1), { frameEvery: 100000 });
    const cueEvents = r.events.filter(
      (e) =>
        (e.type === 'ballCushion' && e.ball === 0) ||
        (e.type === 'ballBall' && (e.a === 0 || e.b === 0)),
    );
    const secondIndex = cueEvents.findIndex(
      (e, i) => e.type === 'ballBall' && cueEvents.slice(0, i).some((p) => p.type === 'ballBall'),
    );
    const cushions = cueEvents.slice(0, secondIndex).filter((e) => e.type === 'ballCushion').length;
    expect(cushions).toBeGreaterThanOrEqual(3);
  });
});
