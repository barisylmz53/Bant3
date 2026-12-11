import { describe, expect, it } from 'vitest';
import { DEFAULT_PARAMS, MATCH_TABLE } from '../physics';
import { predictAim } from './aim';
import { predictContact } from './contact';
import { openingLayout } from './layout';

const deg = (v: { x: number; y: number }) => (Math.atan2(v.y, v.x) * 180) / Math.PI;

describe('predictContact', () => {
  const w = openingLayout();
  const cue = w.balls[0];
  const red = w.balls[2];
  if (!cue || !red) throw new Error('top yok');
  const toRed = Math.atan2(red.position.y - cue.position.y, red.position.x - cue.position.x);

  it('açılışta yarım topa yakın vuruş: ıstaka topu 90° kuralından daha az sapar (takip)', () => {
    const direction = toRed + 0.01;
    const shot = { direction, speed: 2.4, side: 0, height: 0 };
    const c = predictContact(w, 0, shot, MATCH_TABLE, DEFAULT_PARAMS);
    const a = predictAim(w, 0, direction, MATCH_TABLE).hit;
    expect(c?.ball).toBe(2);
    if (!c || !a) throw new Error('temas yok');
    // Hedef top yönü geometrik tahmine yakın (birkaç derece fırlatma)
    expect(Math.abs(deg(c.objectDirection) - deg(a.objectDirection))).toBeLessThan(3);
    // Istaka topu: geometrik 84°, gerçek ileri kıvrılır
    const p0 = c.cuePath[0];
    const p1 = c.cuePath.at(-1);
    if (!p0 || !p1) throw new Error('yol yok');
    const real = deg({ x: p1.x - p0.x, y: p1.y - p0.y });
    expect(real).toBeLessThan(deg(a.cueDirection) - 20);
    expect(Math.hypot(p1.x - p0.x, p1.y - p0.y)).toBeGreaterThan(0.1);
  });

  it('geri falso ıstaka topunu daha geniş açıyla açar', () => {
    const direction = toRed + 0.01;
    const end = (height: number) => {
      const c = predictContact(
        w,
        0,
        { direction, speed: 6, side: 0, height },
        MATCH_TABLE,
        DEFAULT_PARAMS,
        { afterLength: 0.6 },
      );
      const p0 = c?.cuePath[0];
      const p1 = c?.cuePath.at(-1);
      if (!p0 || !p1) throw new Error('yol yok');
      return deg({ x: p1.x - p0.x, y: p1.y - p0.y });
    };
    expect(end(-0.45)).toBeGreaterThan(end(0.3));
  });

  it('hızlı: tek tahmin birkaç ms', () => {
    const t0 = performance.now();
    for (let i = 0; i < 20; i++) {
      predictContact(
        w,
        0,
        { direction: toRed + 0.01 + i * 1e-4, speed: 1.5, side: 0.2, height: 0 },
        MATCH_TABLE,
        DEFAULT_PARAMS,
      );
    }
    expect((performance.now() - t0) / 20).toBeLessThan(25);
  });

  it('önce banda giden ya da topa ulaşmayan vuruşta null', () => {
    expect(
      predictContact(
        w,
        0,
        { direction: -Math.PI / 2, speed: 2, side: 0, height: 0 },
        MATCH_TABLE,
        DEFAULT_PARAMS,
      ),
    ).toBeNull();
  });
});
