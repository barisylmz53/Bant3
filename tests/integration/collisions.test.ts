import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PARAMS as P,
  MATCH_TABLE as T,
  simulate,
  strike,
  vec2,
  type Shot,
  type SimulationEvent,
  type WorldState,
} from '../../src/physics';

const R = P.radius;
const L = T.playingLength;
const W = T.playingWidth;

const single = (x: number, y: number, s: Partial<Shot>): WorldState => ({
  time: 0,
  balls: [strike(vec2(x, y), { direction: 0, speed: 2, side: 0, height: 0, ...s }, P)],
});

const cushionHits = (events: readonly SimulationEvent[]) =>
  events.filter(
    (e): e is Extract<SimulationEvent, { type: 'ballCushion' }> => e.type === 'ballCushion',
  );

const inside = (w: WorldState) =>
  w.balls.every(
    (b) =>
      b.position.x >= R - 1e-9 &&
      b.position.x <= L - R + 1e-9 &&
      b.position.y >= R - 1e-9 &&
      b.position.y <= W - R + 1e-9,
  );

const arbShot = fc.record({
  direction: fc.double({ min: -Math.PI, max: Math.PI, noNaN: true }),
  speed: fc.double({ min: 0.2, max: 6, noNaN: true }),
  side: fc.double({ min: -0.3, max: 0.3, noNaN: true }),
  height: fc.double({ min: -0.3, max: 0.3, noNaN: true }),
});

describe('bantlı masa', () => {
  it("toplar hiçbir frame'de masadan çıkmaz ve birbirine girmez", () => {
    fc.assert(
      fc.property(arbShot, (s) => {
        const world: WorldState = {
          time: 0,
          balls: [
            strike(vec2(0.7, 0.71), s, P),
            strike(vec2(1.42, 0.5), { direction: 0, speed: 0, side: 0, height: 0 }, P),
            strike(vec2(2.1, 0.9), { direction: 0, speed: 0, side: 0, height: 0 }, P),
          ],
        };
        const r = simulate(world, { frameEvery: 5 });
        expect(r.stopped).toBe(true);
        for (const f of r.frames) {
          expect(inside(f)).toBe(true);
          const [a, b, c] = f.balls;
          if (!a || !b || !c) throw new Error('top yok');
          const d = (u: typeof a, v: typeof a) =>
            Math.hypot(u.position.x - v.position.x, u.position.y - v.position.y);
          expect(Math.min(d(a, b), d(a, c), d(b, c))).toBeGreaterThan(2 * R - 1e-9);
        }
      }),
      { numRuns: 40 },
    );
  });

  it('kısa banda dik giden top geri döner ve olay kaydedilir', () => {
    const r = simulate(single(1.0, 0.71, { direction: 0, speed: 2 }));
    const hits = cushionHits(r.events);
    expect(hits[0]?.cushion).toBe('right');
    // Çarpışma anı: top merkezi bant çizgisine tam değdiğinde
    expect(r.final.balls[0]?.position.y).toBeCloseTo(0.71, 9);
  });

  it('çarpışma anları ve bitiş konumu zaman adımından bağımsız', () => {
    const w = single(0.4, 0.3, { direction: 0.5, speed: 4, side: 0.2, height: 0.1 });
    const a = simulate(w, { dt: 1e-3 });
    const b = simulate(w, { dt: 2.9e-4 });
    const ha = cushionHits(a.events);
    const hb = cushionHits(b.events);
    expect(ha.length).toBeGreaterThan(3);
    expect(hb.map((e) => e.cushion)).toEqual(ha.map((e) => e.cushion));
    hb.forEach((e, i) => {
      expect(e.time).toBeCloseTo(ha[i]?.time ?? Number.NaN, 9);
    });
    expect(b.final.balls[0]?.position.x).toBeCloseTo(a.final.balls[0]?.position.x ?? Number.NaN, 8);
    expect(b.final.balls[0]?.position.y).toBeCloseTo(a.final.balls[0]?.position.y ?? Number.NaN, 8);
  });

  it('ayna simetrisi: masanın uzun ekseninde aynalanmış vuruş aynalanmış yol izler', () => {
    fc.assert(
      fc.property(arbShot, (s) => {
        const y0 = 0.5;
        const a = simulate(single(0.9, y0, s));
        const m = simulate(single(0.9, W - y0, { ...s, direction: -s.direction, side: -s.side }));
        const fa = a.final.balls[0];
        const fm = m.final.balls[0];
        expect(fm?.position.x).toBeCloseTo(fa?.position.x ?? Number.NaN, 7);
        expect(fm?.position.y).toBeCloseTo(W - (fa?.position.y ?? Number.NaN), 7);
      }),
      { numRuns: 30 },
    );
  });

  it('ıstaka topu durgun topa çarpınca top-top olayı oluşur ve hedef top hareket eder', () => {
    const world: WorldState = {
      time: 0,
      balls: [
        strike(vec2(0.5, 0.71), { direction: 0, speed: 2, side: 0, height: 0 }, P),
        strike(vec2(1.0, 0.71), { direction: 0, speed: 0, side: 0, height: 0 }, P),
      ],
    };
    const r = simulate(world);
    const first = r.events.find((e) => e.type === 'ballBall');
    expect(first).toMatchObject({ type: 'ballBall', a: 0, b: 1 });
    expect(r.final.balls[1]?.position.x).toBeGreaterThan(1.0);
  });

  it('geçersiz başlangıç durumlarını reddeder', () => {
    expect(() => simulate(single(0.01, 0.7, {}))).toThrow(RangeError);
    const overlap: WorldState = {
      time: 0,
      balls: [
        strike(vec2(1, 0.7), { direction: 0, speed: 0, side: 0, height: 0 }, P),
        strike(vec2(1 + R, 0.7), { direction: 0, speed: 0, side: 0, height: 0 }, P),
      ],
    };
    expect(() => simulate(overlap)).toThrow(RangeError);
  });
});
