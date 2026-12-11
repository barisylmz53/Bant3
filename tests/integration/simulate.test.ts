import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PARAMS as P,
  advance,
  simulate,
  strike,
  vec2,
  type SimulationEvent,
  type WorldState,
} from '../../src/physics';

const world = (speed: number, side = 0, height = 0): WorldState => ({
  time: 0,
  balls: [strike(vec2(0.5, 0.7), { direction: 0.3, speed, side, height }, P)],
});

describe('simulate (headless)', () => {
  it('top durana kadar çalışır ve faz olaylarını sırayla üretir', () => {
    const initial = world(2, 0.2, 0);
    const r = simulate(initial);
    expect(r.stopped).toBe(true);
    const phases = r.events
      .filter(
        (e): e is Extract<SimulationEvent, { type: 'phaseChange' }> => e.type === 'phaseChange',
      )
      .map((e) => `${e.from}>${e.to}`);
    expect(phases[0]).toBe('sliding>rolling');
    expect(phases.at(-1)).toMatch(/>stationary$/);
    expect(r.events.at(-1)?.type).toBe('allStopped');
    expect(r.frames[0]).toBe(initial);
    expect(r.frames.at(-1)).toBe(r.final);
  });

  it('deterministik: aynı girdi bit-bit aynı sonucu verir', () => {
    const a = simulate(world(3.3, -0.2, 0.1));
    const b = simulate(world(3.3, -0.2, 0.1));
    expect(b.final).toEqual(a.final);
    expect(b.events).toEqual(a.events);
    expect(b.frames.length).toBe(a.frames.length);
  });

  it('bantsız düzlemde bitiş konumu zaman adımından bağımsız (1 ms vs 0,37 ms)', () => {
    const coarse = simulate(world(2.5, 0.1, -0.3), { dt: 1e-3, table: null }).final.balls[0];
    const fine = simulate(world(2.5, 0.1, -0.3), { dt: 3.7e-4, table: null }).final.balls[0];
    const [ball] = world(2.5, 0.1, -0.3).balls;
    if (!ball) throw new Error('top yok');
    const exact = advance(ball, 1e4, P);
    expect(coarse?.position.x).toBeCloseTo(exact.position.x, 9);
    expect(coarse?.position.y).toBeCloseTo(exact.position.y, 9);
    expect(fine?.position.x).toBeCloseTo(exact.position.x, 9);
    expect(fine?.position.y).toBeCloseTo(exact.position.y, 9);
  });

  it('maxTime aşılınca durur ve stopped=false döner', () => {
    const r = simulate(world(5), { maxTime: 0.5 });
    expect(r.stopped).toBe(false);
    expect(r.final.time).toBeCloseTo(0.5, 12);
  });

  it('frameEvery ile kaydedilen frame sayısı azalır, son frame korunur', () => {
    const all = simulate(world(1));
    const sparse = simulate(world(1), { frameEvery: 10 });
    expect(sparse.frames.length).toBeLessThan(all.frames.length / 5);
    expect(sparse.final).toEqual(all.final);
    expect(sparse.frames.at(-1)).toBe(sparse.final);
  });
});
