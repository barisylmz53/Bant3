import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { BallState } from './ball';
import { resolveBallBall, resolveCushion } from './collision';
import { strike } from './cue';
import { DEFAULT_PARAMS as P, INERTIA_FACTOR, type PhysicsParams } from './params';
import { MATCH_TABLE } from './table';
import { vec2, vec3 } from './vec';

const R = P.radius;
const H = MATCH_TABLE.cushionHeight;

const ball = (x: number, y: number, vx: number, vy: number, w = vec3(0, 0, 0)): BallState => ({
  position: vec2(x, y),
  velocity: vec2(vx, vy),
  angularVelocity: w,
});

function energy(b: BallState, p: PhysicsParams = P): number {
  const I = INERTIA_FACTOR * p.mass * p.radius ** 2;
  const w = b.angularVelocity;
  return (
    0.5 * p.mass * (b.velocity.x ** 2 + b.velocity.y ** 2) +
    0.5 * I * (w.x ** 2 + w.y ** 2 + w.z ** 2)
  );
}

const arbSpin = fc.record({
  x: fc.double({ min: -150, max: 150, noNaN: true }),
  y: fc.double({ min: -150, max: 150, noNaN: true }),
  z: fc.double({ min: -150, max: 150, noNaN: true }),
});
const arbV = fc.double({ min: -6, max: 6, noNaN: true });

describe('top-top çarpışması', () => {
  it('kafa kafaya, e=1 ve sürtünmesiz: hız tamamen aktarılır', () => {
    const p = { ...P, ballRestitution: 1, ballFriction: 0 };
    const [a, b] = resolveBallBall(ball(0, 0, 2, 0), ball(2 * R, 0, 0, 0), p);
    expect(a.velocity.x).toBeCloseTo(0, 12);
    expect(b.velocity.x).toBeCloseTo(2, 12);
  });

  it('kesme vuruşunda (e=1, sürtünmesiz) toplar 90° ile ayrılır', () => {
    const p = { ...P, ballRestitution: 1, ballFriction: 0 };
    const angle = Math.PI / 6;
    const b0 = ball(2 * R * Math.cos(angle), 2 * R * Math.sin(angle), 0, 0);
    const [a, b] = resolveBallBall(ball(0, 0, 3, 0), b0, p);
    const dot = a.velocity.x * b.velocity.x + a.velocity.y * b.velocity.y;
    expect(dot).toBeCloseTo(0, 12);
    // Hedef top merkezler doğrultusunda gider.
    expect(Math.atan2(b.velocity.y, b.velocity.x)).toBeCloseTo(angle, 12);
  });

  it('sürtünme (throw) hedef topu merkezler doğrultusundan saptırır', () => {
    const angle = Math.PI / 6;
    const b0 = ball(2 * R * Math.cos(angle), 2 * R * Math.sin(angle), 0, 0);
    const [, b] = resolveBallBall(ball(0, 0, 3, 0), b0, P);
    const deflection = angle - Math.atan2(b.velocity.y, b.velocity.x);
    expect(deflection).toBeGreaterThan(0); // atış yönüne doğru "fırlatma"
    expect(deflection).toBeLessThan((5 * Math.PI) / 180);
  });

  it('momentum korunur ve enerji artmaz (rastgele hız ve spin)', () => {
    fc.assert(
      fc.property(
        arbV,
        arbV,
        arbV,
        arbV,
        arbSpin,
        arbSpin,
        fc.double({ min: -Math.PI, max: Math.PI, noNaN: true }),
        (v1x, v1y, v2x, v2y, w1, w2, phi) => {
          const a0 = ball(0, 0, v1x, v1y, vec3(w1.x, w1.y, w1.z));
          const b0 = ball(
            2 * R * Math.cos(phi),
            2 * R * Math.sin(phi),
            v2x,
            v2y,
            vec3(w2.x, w2.y, w2.z),
          );
          const [a, b] = resolveBallBall(a0, b0, P);
          expect(a.velocity.x + b.velocity.x).toBeCloseTo(v1x + v2x, 10);
          expect(a.velocity.y + b.velocity.y).toBeCloseTo(v1y + v2y, 10);
          const e0 = energy(a0) + energy(b0);
          expect(energy(a) + energy(b)).toBeLessThanOrEqual(e0 * (1 + 1e-12) + 1e-12);
        },
      ),
      { numRuns: 300 },
    );
  });

  it('ayrılan toplara impuls uygulanmaz', () => {
    const a0 = ball(0, 0, -1, 0);
    const b0 = ball(2 * R, 0, 1, 0);
    expect(resolveBallBall(a0, b0, P)).toEqual([a0, b0]);
  });
});

describe('top-bant çarpışması', () => {
  it('dik gelen yuvarlanan top yaklaşık e·v hızla, açısı değişmeden geri döner', () => {
    const v = 1.5;
    const rolling = strike(vec2(1, 0.7), { direction: 0, speed: v, side: 0, height: 0.4 }, P);
    const out = resolveCushion(rolling, 'right', H, P);
    // Dikey sürtünme impulsunun yatay bileşeni (−sinθ k̂) normal hızı biraz değiştirebilir.
    const sin = (H - R) / R;
    const jn = (1 + P.cushionRestitution) * P.mass * v;
    expect(out.velocity.x).toBeLessThan(0);
    expect(Math.abs(out.velocity.x + P.cushionRestitution * v)).toBeLessThanOrEqual(
      (P.cushionFriction * jn * sin) / P.mass + 1e-12,
    );
    expect(out.velocity.y).toBeCloseTo(0, 12);
  });

  it('spinsiz eğik geliş: bant boyunca hız azalır ama yön değiştirmez', () => {
    const out = resolveCushion(ball(1, 0.7, 1, 1), 'right', H, P);
    expect(out.velocity.x).toBeLessThan(0);
    expect(out.velocity.y).toBeLessThan(1);
    expect(out.velocity.y).toBeGreaterThan(0);
  });

  it('bant, dik gelen yuvarlanan topun üst spinini azaltır', () => {
    const rolling = strike(vec2(1, 0.7), { direction: 0, speed: 2, side: 0, height: 0.4 }, P);
    const out = resolveCushion(rolling, 'right', H, P);
    expect(Math.abs(out.angularVelocity.y)).toBeLessThan(Math.abs(rolling.angularVelocity.y));
  });

  it('bant sürtünmesi toplamda μc·Jn sınırını aşmaz', () => {
    fc.assert(
      fc.property(arbV, arbV, arbSpin, (vx, vy, w) => {
        const b0 = ball(1, 0.7, Math.abs(vx) + 0.1, vy, vec3(w.x, w.y, w.z));
        const out = resolveCushion(b0, 'right', H, P);
        const jn = (1 + P.cushionRestitution) * P.mass * b0.velocity.x;
        const dvy = Math.abs(out.velocity.y - b0.velocity.y) * P.mass;
        expect(dvy).toBeLessThanOrEqual(P.cushionFriction * jn * (1 + 1e-9));
      }),
      { numRuns: 200 },
    );
  });

  it('sağ falso, dik gelen topu vuran kişinin sağına açar', () => {
    // Yukarı (+y) giden top, üst banda çarpar. Vuran kişinin sağı +x.
    const plain = strike(vec2(1, 0.7), { direction: Math.PI / 2, speed: 2, side: 0, height: 0 }, P);
    const right = strike(
      vec2(1, 0.7),
      { direction: Math.PI / 2, speed: 2, side: 0.4, height: 0 },
      P,
    );
    expect(resolveCushion(plain, 'top', H, P).velocity.x).toBeCloseTo(0, 12);
    expect(resolveCushion(right, 'top', H, P).velocity.x).toBeGreaterThan(0);
  });

  it('enerji artmaz (rastgele hız ve spin, dört bant)', () => {
    fc.assert(
      fc.property(
        arbV,
        arbV,
        arbSpin,
        fc.constantFrom('left', 'right', 'bottom', 'top' as const),
        (vx, vy, w, c) => {
          const b0 = ball(1, 0.7, vx, vy, vec3(w.x, w.y, w.z));
          expect(energy(resolveCushion(b0, c, H, P))).toBeLessThanOrEqual(
            energy(b0) * (1 + 1e-12) + 1e-12,
          );
        },
      ),
      { numRuns: 300 },
    );
  });

  it('banttan uzaklaşan topa dokunmaz', () => {
    const b0 = ball(1, 0.7, -1, 0);
    expect(resolveCushion(b0, 'right', H, P)).toBe(b0);
  });
});
