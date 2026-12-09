import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PARAMS as P,
  simulate,
  strike,
  vec2,
  type Shot,
  type WorldState,
} from '../../src/physics';

/**
 * Golden (regresyon) testleri: referans vuruşların olay listesi ve bitiş konumları
 * tests/golden/*.json dosyalarında saklanır. Model BİLEREK değiştiğinde
 * `npx vitest run -u` ile güncellenir ve gerekçe docs/DECISIONS.md'ye yazılır.
 * Sayılar ortamlar arası küçük farklara karşı 9 basamağa yuvarlanır.
 */
const round = (x: number) => Number(x.toFixed(9));

const still = (x: number, y: number) =>
  strike(vec2(x, y), { direction: 0, speed: 0, side: 0, height: 0 }, P);

function threeBalls(shot: Shot): WorldState {
  return {
    time: 0,
    balls: [strike(vec2(0.71, 0.53), shot, P), still(0.71, 0.89), still(2.13, 0.71)],
  };
}

const cases: Record<string, Shot> = {
  'center-ball-medium': { direction: 0.08, speed: 3, side: 0, height: 0 },
  'right-english-long': { direction: 1.45, speed: 5, side: 0.35, height: 0.1 },
  'draw-cut': { direction: 0.14, speed: 2.5, side: -0.2, height: -0.3 },
};

describe('golden vuruşlar', () => {
  for (const [name, shot] of Object.entries(cases)) {
    it(name, async () => {
      const r = simulate(threeBalls(shot), { frameEvery: 1000 });
      const summary = {
        shot,
        stopped: r.stopped,
        duration: round(r.final.time),
        events: r.events
          .filter((e) => e.type === 'ballCushion' || e.type === 'ballBall')
          .map((e) => ({ ...e, time: round(e.time) })),
        final: r.final.balls.map((b) => ({ x: round(b.position.x), y: round(b.position.y) })),
      };
      await expect(JSON.stringify(summary, null, 2) + '\n').toMatchFileSnapshot(
        `../golden/${name}.json`,
      );
    });
  }
});
