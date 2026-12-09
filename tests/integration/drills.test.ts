import { describe, expect, it } from 'vitest';
import { DRILLS, drillWorld } from '../../src/game/drills';
import { evaluateShot } from '../../src/game/rules';
import { frameAt } from '../../src/render/playback';
import { DEFAULT_PARAMS, MATCH_TABLE, simulate, strike, validateShot } from '../../src/physics';

/**
 * Atış rehberi: her atışın önerilen vuruşu kendi diziliminden gerçekten sayı yapar
 * ve beyaz top atışın tanımladığı bant desenini izler. Parametre ya da model
 * değişirse bu test kırılır; dizilimler bilinçli olarak yeniden aranmalıdır.
 */
const shoot = (i: number) => {
  const d = DRILLS[i];
  if (!d) throw new Error('atış yok');
  const w = drillWorld(d);
  const cue = w.balls[0];
  if (!cue) throw new Error('top yok');
  const balls = w.balls.map((b, k) => (k === 0 ? strike(cue.position, d.shot, DEFAULT_PARAMS) : b));
  return { d, r: simulate({ time: 0, balls }, { frameEvery: 5 }) };
};

describe('atış rehberi', () => {
  it('dizilimler geçerli: toplar masada ve üst üste değil, vuruşlar geçerli', () => {
    const R = MATCH_TABLE.ballDiameter / 2;
    for (const d of DRILLS) {
      expect(() => {
        validateShot(d.shot);
      }).not.toThrow();
      d.layout.forEach((p, i) => {
        expect(p.x).toBeGreaterThan(R);
        expect(p.x).toBeLessThan(MATCH_TABLE.playingLength - R);
        expect(p.y).toBeGreaterThan(R);
        expect(p.y).toBeLessThan(MATCH_TABLE.playingWidth - R);
        d.layout.forEach((q, j) => {
          if (j > i) expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThan(2 * R);
        });
      });
    }
  });

  DRILLS.forEach((_, i) => {
    it(`${DRILLS[i]?.id ?? ''}: önerilen vuruş sayı yapar ve bant deseni doğru`, () => {
      const { d, r } = shoot(i);
      const o = evaluateShot(r.events, 0);
      expect(o.scored).toBe(true);

      const cue = r.events.filter(
        (e) =>
          (e.type === 'ballCushion' && e.ball === 0) ||
          (e.type === 'ballBall' && (e.a === 0 || e.b === 0)),
      );
      const firstBall = cue.findIndex((e) => e.type === 'ballBall');
      if (d.first === 'cushion') expect(firstBall).toBeGreaterThanOrEqual(3);
      else expect(firstBall).toBe(0);

      const cushions = cue.flatMap((e) => (e.type === 'ballCushion' ? [e.cushion] : []));
      expect(cushions.slice(0, 3)).toEqual(d.cushions);
    });
  });

  it('ters falso: kısa banttan çıkış açısı girişten dar (falso gerçekten ters)', () => {
    const i = DRILLS.findIndex((d) => d.id === 'tersFalso');
    const { r } = shoot(i);
    const c0 = r.events.find((e) => e.type === 'ballCushion' && e.ball === 0);
    if (!c0) throw new Error('bant yok');
    const vin = frameAt(r, c0.time - 0.02).balls[0]?.velocity;
    const vout = frameAt(r, c0.time + 0.03).balls[0]?.velocity;
    if (!vin || !vout) throw new Error('hız yok');
    // Kısa bant: normal x ekseni. Açılar normale göre.
    const ain = Math.atan2(Math.abs(vin.y), Math.abs(vin.x));
    const aout = Math.atan2(Math.abs(vout.y), Math.abs(vout.x));
    expect(aout).toBeLessThan(ain);
  });
});
