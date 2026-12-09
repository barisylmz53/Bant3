import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { evaluate, firstDescendingRoot, rootsIn } from './roots';

describe('rootsIn', () => {
  it('doğrusal ve ikinci derece kökleri bulur', () => {
    expect(rootsIn([-2, 4], 0, 10)).toEqual([0.5]);
    const r = rootsIn([6, -5, 1], 0, 10); // (t-2)(t-3)
    expect(r).toHaveLength(2);
    expect(r[0]).toBeCloseTo(2, 12);
    expect(r[1]).toBeCloseTo(3, 12);
  });

  it('dördüncü derece polinomun tüm köklerini sıralı bulur', () => {
    fc.assert(
      fc.property(
        fc.uniqueArray(fc.integer({ min: 1, max: 99 }), { minLength: 4, maxLength: 4 }),
        (ints) => {
          const rs = ints.map((i) => i / 10).sort((a, b) => a - b);
          const [a = 0, b = 0, c = 0, d = 0] = rs;
          // (t-a)(t-b)(t-c)(t-d) katsayıları
          const p = [
            a * b * c * d,
            -(a * b * c + a * b * d + a * c * d + b * c * d),
            a * b + a * c + a * d + b * c + b * d + c * d,
            -(a + b + c + d),
            1,
          ];
          const found = rootsIn(p, 0, 10);
          expect(found).toHaveLength(4);
          found.forEach((t, i) => {
            expect(t).toBeCloseTo(rs[i] ?? Number.NaN, 7);
          });
        },
      ),
      { numRuns: 200 },
    );
  });
});

describe('firstDescendingRoot', () => {
  it('yaklaşan ilk temas anını döner, uzaklaşmayı yok sayar', () => {
    // f = (t-1)(t-3): t=1'de iner, t=3'te çıkar
    expect(firstDescendingRoot([3, -4, 1], 5)).toBeCloseTo(1, 12);
    // f = (t+1)(t-1)... başlangıçta negatif ve artıyor: uzaklaşıyor
    expect(firstDescendingRoot([-1, 0, 1], 5)).toBeNull();
  });

  it('dönen kökte fonksiyon hâlâ pozitif ya da sıfırdır (temastan önce)', () => {
    const p = [1e-3, -1, 0.2];
    const t = firstDescendingRoot(p, 10);
    expect(t).not.toBeNull();
    expect(evaluate(p, t ?? 0)).toBeGreaterThanOrEqual(0);
  });

  it('aralık dışındaki kökleri döndürmez', () => {
    expect(firstDescendingRoot([3, -4, 1], 0.5)).toBeNull();
  });
});
