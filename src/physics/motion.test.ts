import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { BallState } from './ball';
import { strike, type Shot } from './cue';
import {
  advance,
  contactVelocity,
  phaseOf,
  rollDuration,
  slideDuration,
  spinDuration,
} from './motion';
import { DEFAULT_PARAMS as P, INERTIA_FACTOR } from './params';
import { length, vec2 } from './vec';

const ORIGIN = vec2(0, 0);
const g = P.gravity;
const shot = (s: Partial<Shot>): Shot => ({ direction: 0, speed: 2, side: 0, height: 0, ...s });

function energy(b: BallState): number {
  const I = INERTIA_FACTOR * P.mass * P.radius ** 2;
  const w = b.angularVelocity;
  return 0.5 * P.mass * length(b.velocity) ** 2 + 0.5 * I * (w.x ** 2 + w.y ** 2 + w.z ** 2);
}

/** Topu durana kadar tek seferde ilerletir (adım boyutundan bağımsız). */
const untilStopped = (b: BallState) => advance(b, 1e4, P);

describe('kayma fazı', () => {
  it('falsosuz (stun) vuruşta yuvarlanmaya 5/7 v0 hızla geçer', () => {
    const v0 = 2;
    const b0 = strike(ORIGIN, shot({ speed: v0 }), P);
    expect(phaseOf(b0, P)).toBe('sliding');
    const tau = slideDuration(b0, P);
    expect(tau).toBeCloseTo((2 * v0) / (7 * P.muSlide * g), 12);

    const b1 = advance(b0, tau, P);
    expect(phaseOf(b1, P)).toBe('rolling');
    expect(b1.velocity.x).toBeCloseTo((5 / 7) * v0, 12);
    expect(b1.position.x).toBeCloseTo(v0 * tau - 0.5 * P.muSlide * g * tau ** 2, 12);
  });

  it.each([-0.5, -0.3, 0, 0.2, 0.4, 0.5])(
    'yükseklik b=%s için yuvarlanma hızı 5/7·v0·(1+b)',
    (b) => {
      const v0 = 3;
      const b0 = strike(ORIGIN, shot({ speed: v0, height: b }), P);
      const rolling = advance(b0, slideDuration(b0, P), P);
      expect(length(rolling.velocity)).toBeCloseTo((5 / 7) * v0 * (1 + b), 12);
      expect(length(contactVelocity(rolling, P.radius))).toBeLessThan(1e-12);
    },
  );

  it('alt falso tek topu geri döndürmez (çarpışma olmadan)', () => {
    const b0 = strike(ORIGIN, shot({ speed: 4, height: -0.5 }), P);
    const end = untilStopped(b0);
    expect(end.position.x).toBeGreaterThan(0);
  });

  it('b = 2/5 vuruşta top kaymadan doğrudan yuvarlanır', () => {
    const b0 = strike(ORIGIN, shot({ height: 0.4 }), P);
    expect(phaseOf(b0, P)).toBe('rolling');
  });
});

describe('yuvarlanma ve durma', () => {
  it('yuvarlanan top v²/(2 μr g) yol alıp durur', () => {
    const v0 = 1.5;
    const b0 = strike(ORIGIN, shot({ speed: v0, height: 0.4 }), P);
    expect(rollDuration(b0, P)).toBeCloseTo(v0 / (P.muRoll * g), 10);
    const end = untilStopped(b0);
    expect(phaseOf(end, P)).toBe('stationary');
    expect(end.position.x).toBeCloseTo(v0 ** 2 / (2 * P.muRoll * g), 10);
    expect(end.position.y).toBe(0);
  });

  it('stun vuruşun toplam yolu = kayma yolu + yuvarlanma yolu', () => {
    const v0 = 2;
    const tau = (2 * v0) / (7 * P.muSlide * g);
    const slide = v0 * tau - 0.5 * P.muSlide * g * tau ** 2;
    const roll = ((5 / 7) * v0) ** 2 / (2 * P.muRoll * g);
    const end = untilStopped(strike(ORIGIN, shot({ speed: v0 }), P));
    expect(end.position.x).toBeCloseTo(slide + roll, 10);
  });

  it('dikey spin doğrusal sönümlenir ve top yerinde döner', () => {
    const b0: BallState = {
      position: ORIGIN,
      velocity: vec2(0, 0),
      angularVelocity: { x: 0, y: 0, z: 20 },
    };
    expect(phaseOf(b0, P)).toBe('spinning');
    const t = spinDuration(b0, P);
    expect(t).toBeCloseTo((20 * 2 * P.radius) / (5 * P.muSpin * g), 10);
    const half = advance(b0, t / 2, P);
    expect(half.angularVelocity.z).toBeCloseTo(10, 10);
    expect(half.position).toEqual(ORIGIN);
    expect(phaseOf(advance(b0, t, P), P)).toBe('stationary');
  });

  it('durgun top hareket etmez', () => {
    const b0 = strike(vec2(1, 0.5), shot({ speed: 0 }), P);
    expect(advance(b0, 1, P)).toEqual(b0);
  });
});

const arbShot = fc.record({
  direction: fc.double({ min: -Math.PI, max: Math.PI, noNaN: true }),
  speed: fc.double({ min: 0.05, max: 8, noNaN: true }),
  side: fc.double({ min: -0.35, max: 0.35, noNaN: true }),
  height: fc.double({ min: -0.35, max: 0.35, noNaN: true }),
});

describe('fizik özellikleri', () => {
  it('enerji hiçbir adımda artmaz', () => {
    fc.assert(
      fc.property(arbShot, (s) => {
        let b = strike(ORIGIN, s, P);
        let e = energy(b);
        for (let i = 0; i < 400; i++) {
          b = advance(b, 0.025, P);
          const next = energy(b);
          expect(next).toBeLessThanOrEqual(e * (1 + 1e-12) + 1e-15);
          e = next;
        }
      }),
      { numRuns: 60 },
    );
  });

  it('sonuç adım bölünmesinden bağımsız: advance(t1+t2) = advance(advance(t1), t2)', () => {
    fc.assert(
      fc.property(
        arbShot,
        fc.double({ min: 0, max: 5, noNaN: true }),
        fc.double({ min: 0, max: 5, noNaN: true }),
        (s, t1, t2) => {
          const b0 = strike(ORIGIN, s, P);
          const once = advance(b0, t1 + t2, P);
          const twice = advance(advance(b0, t1, P), t2, P);
          expect(twice.position.x).toBeCloseTo(once.position.x, 9);
          expect(twice.position.y).toBeCloseTo(once.position.y, 9);
          expect(twice.velocity.x).toBeCloseTo(once.velocity.x, 9);
          expect(twice.velocity.y).toBeCloseTo(once.velocity.y, 9);
          expect(twice.angularVelocity.z).toBeCloseTo(once.angularVelocity.z, 9);
        },
      ),
      { numRuns: 200 },
    );
  });

  it('ayna simetrisi: yön ve yan falso ters çevrilince y koordinatı aynalanır', () => {
    fc.assert(
      fc.property(arbShot, fc.double({ min: 0, max: 10, noNaN: true }), (s, t) => {
        const a = advance(strike(ORIGIN, s, P), t, P);
        const m = advance(
          strike(ORIGIN, { ...s, direction: -s.direction, side: -s.side }, P),
          t,
          P,
        );
        expect(m.position.x).toBeCloseTo(a.position.x, 12);
        expect(m.position.y).toBeCloseTo(-a.position.y, 12);
        expect(m.angularVelocity.z).toBeCloseTo(-a.angularVelocity.z, 12);
      }),
      { numRuns: 100 },
    );
  });

  it('yan falso tek başına düz giden topun yolunu değiştirmez', () => {
    const end = untilStopped(strike(ORIGIN, shot({ side: 0.5 }), P));
    expect(end.position.y).toBe(0);
  });
});

describe('strike (ıstaka vuruşu)', () => {
  it('sağ falso pozitif ωz, üst falso ileri yuvarlanma yönünde spin üretir', () => {
    const b = strike(ORIGIN, shot({ side: 0.3, height: 0.3 }), P);
    expect(b.angularVelocity.z).toBeGreaterThan(0);
    expect(b.angularVelocity.y).toBeGreaterThan(0);
    expect(b.angularVelocity.x).toBeCloseTo(0, 12);
  });

  it('geçersiz vuruşları reddeder', () => {
    expect(() => strike(ORIGIN, shot({ side: 0.4, height: 0.4 }), P)).toThrow(RangeError);
    expect(() => strike(ORIGIN, shot({ speed: -1 }), P)).toThrow(RangeError);
    expect(() => strike(ORIGIN, shot({ direction: Number.NaN }), P)).toThrow(RangeError);
  });
});
