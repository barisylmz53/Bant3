import { describe, expect, it } from 'vitest';
import { DRILLS, drillWorld } from '../../src/game/drills';
import { fastForwardFrom } from '../../src/game/pace';
import { evaluateShot } from '../../src/game/rules';
import { DEFAULT_PARAMS, MATCH_TABLE, simulate, strike, type WorldState } from '../../src/physics';

/** Hızlı sarma anı: sonuç belli olduktan sonra, toplar durmadan önce. */
describe('oynatma temposu', () => {
  it('sayı olan atışta ikinci topa değdikten kısa süre sonra başlar', () => {
    for (const d of DRILLS) {
      const w = drillWorld(d);
      const cue = w.balls[0];
      if (!cue) throw new Error('top yok');
      const balls = w.balls.map((b, i) =>
        i === 0 ? strike(cue.position, d.shot, DEFAULT_PARAMS) : b,
      );
      const r = simulate({ time: 0, balls }, { frameEvery: 4 });
      const outcome = evaluateShot(r.events, 0);
      expect(outcome.scored).toBe(true);
      const touched = new Set<number>();
      let scoredAt = 0;
      for (const e of r.events) {
        if (e.type !== 'ballBall' || (e.a !== 0 && e.b !== 0)) continue;
        touched.add(e.a === 0 ? e.b : e.a);
        if (touched.size === 2) {
          scoredAt = e.time;
          break;
        }
      }
      const from = fastForwardFrom(r, 0, outcome);
      expect(from).toBeLessThan(r.final.time);
      expect(from).toBeGreaterThan(0);
      expect(scoredAt).toBeGreaterThan(0);
      expect(from).toBeLessThanOrEqual(scoredAt + 0.5 + 1e-9);
    }
  });

  it('kaçan atışta ıstaka topunun son çarpmasından sonra; topların durmasından önce', () => {
    const W = MATCH_TABLE.playingWidth;
    const R = DEFAULT_PARAMS.radius;
    const still = (x: number, y: number) => ({
      position: { x, y },
      velocity: { x: 0, y: 0 },
      angularVelocity: { x: 0, y: 0, z: 0 },
    });
    const world: WorldState = {
      time: 0,
      balls: [
        strike(
          { x: 0.5, y: W / 2 },
          { direction: 0, speed: 3, side: 0, height: 0 },
          DEFAULT_PARAMS,
        ),
        still(0.5, W - 4 * R),
        still(2.4, 0.2),
      ],
    };
    const r = simulate(world, { frameEvery: 4 });
    const outcome = evaluateShot(r.events, 0);
    expect(outcome.scored).toBe(false);
    const lastCue = r.events
      .filter(
        (e) =>
          (e.type === 'ballCushion' && e.ball === 0) ||
          (e.type === 'ballBall' && (e.a === 0 || e.b === 0)),
      )
      .at(-1);
    const from = fastForwardFrom(r, 0, outcome);
    expect(from).toBeLessThan(r.final.time - 1);
    expect(from).toBeLessThanOrEqual((lastCue?.time ?? 0) + 0.5 + 1e-9);
  });
});
