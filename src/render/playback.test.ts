import { describe, expect, it } from 'vitest';
import { DEFAULT_PARAMS as P, simulate, strike, vec2 } from '../physics';
import { frameAt, trailUntil } from './playback';

const result = simulate(
  { time: 0, balls: [strike(vec2(0.5, 0.7), { direction: 0, speed: 1, side: 0, height: 0 }, P)] },
  { frameEvery: 10 },
);

describe('frameAt', () => {
  it('kayıtlı frame zamanında o frame ile aynı konumu verir', () => {
    const f = result.frames[5];
    expect(f).toBeDefined();
    if (!f) return;
    expect(frameAt(result, f.time).balls[0]?.position.x).toBeCloseTo(
      f.balls[0]?.position.x ?? 0,
      12,
    );
  });

  it('iki frame arasında konumu doğrusal interpole eder', () => {
    const [a, b] = [result.frames[3], result.frames[4]];
    if (!a || !b) throw new Error('frame yok');
    const mid = frameAt(result, (a.time + b.time) / 2).balls[0]?.position.x ?? 0;
    expect(mid).toBeCloseTo(
      ((a.balls[0]?.position.x ?? 0) + (b.balls[0]?.position.x ?? 0)) / 2,
      12,
    );
  });

  it('aralık dışında ilk veya son frame döner', () => {
    expect(frameAt(result, -1)).toBe(result.frames[0]);
    expect(frameAt(result, 1e6)).toBe(result.final);
  });
});

describe('trailUntil', () => {
  it('iz, başlangıçtan şu anki konuma kadar ilerler', () => {
    const pts = trailUntil(result, 0, 0.5);
    expect(pts.length).toBeGreaterThan(2);
    expect(pts[0]?.[0]).toBeCloseTo(0.5, 12);
    expect(pts.at(-1)?.[0]).toBeCloseTo(frameAt(result, 0.5).balls[0]?.position.x ?? 0, 12);
  });
});
