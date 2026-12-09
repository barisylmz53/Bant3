import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PARAMS,
  MATCH_TABLE,
  strike,
  vec2,
  type BallState,
  type WorldState,
} from '../physics';
import { fullnessLabel, predictAim } from './aim';

const R = MATCH_TABLE.ballDiameter / 2;
const still = (x: number, y: number): BallState =>
  strike(vec2(x, y), { direction: 0, speed: 0, side: 0, height: 0 }, DEFAULT_PARAMS);
const world = (...pts: [number, number][]): WorldState => ({
  time: 0,
  balls: pts.map(([x, y]) => still(x, y)),
});

describe('predictAim', () => {
  it('tam dolu vuruş: hayalet top hedefin 2R gerisinde, doluluk 1, kesme 0', () => {
    const w = world([0.5, 0.7], [1.5, 0.7]);
    const a = predictAim(w, 0, 0, MATCH_TABLE);
    expect(a.hit?.ball).toBe(1);
    expect(a.hit?.ghost.x).toBeCloseTo(1.5 - 2 * R, 12);
    expect(a.hit?.ghost.y).toBeCloseTo(0.7, 12);
    expect(a.hit?.fullness).toBeCloseTo(1, 12);
    expect(a.hit?.cutAngle).toBeCloseTo(0, 6);
    expect(a.hit?.side).toBe('center');
    expect(a.path).toHaveLength(2);
  });

  it('yarım top: merkezler arası sapma R → doluluk 1/2, kesme 30°, ıstaka topu 90° ayrılır', () => {
    // Hedef, gidiş çizgisinin R kadar solunda (y+): sağından vurulur.
    const w = world([0.5, 0.7], [1.5, 0.7 + R]);
    const a = predictAim(w, 0, 0, MATCH_TABLE);
    const h = a.hit;
    if (!h) throw new Error('isabet yok');
    expect(h.fullness).toBeCloseTo(0.5, 12);
    expect(h.cutAngle).toBeCloseTo(Math.PI / 6, 12);
    expect(h.side).toBe('right');
    expect(fullnessLabel(h.fullness)).toBe('1/2');
    const dot = h.objectDirection.x * h.cueDirection.x + h.objectDirection.y * h.cueDirection.y;
    expect(dot).toBeCloseTo(0, 12);
    // Hedef y+ yönüne (sola) itilir, ıstaka topu sağa (y−) sapar.
    expect(h.objectDirection.y).toBeGreaterThan(0);
    expect(h.cueDirection.y).toBeLessThan(0);
  });

  it('ters taraftan ince vuruş: sol, ince etiket', () => {
    const w = world([0.5, 0.7], [1.5, 0.7 - 1.9 * R]);
    const h = predictAim(w, 0, 0, MATCH_TABLE).hit;
    expect(h?.side).toBe('left');
    expect(h?.fullness).toBeCloseTo(0.05, 12);
    expect(fullnessLabel(h?.fullness ?? 0)).toBe('İnce');
  });

  it('en yakın topu seçer, arkadaki topu ve geriyi yok sayar', () => {
    const w = world([1, 0.7], [2, 0.7], [1.5, 0.7], [0.3, 0.7]);
    expect(predictAim(w, 0, 0, MATCH_TABLE).hit?.ball).toBe(2);
  });

  it('bant yansıması: kısa banda dik gider, döner ve arkadaki topa çarpar', () => {
    const L = MATCH_TABLE.playingLength;
    const w = world([2.4, 0.7], [1, 0.7]);
    const a = predictAim(w, 0, 0, MATCH_TABLE, { maxCushions: 1 });
    expect(a.cushions).toHaveLength(1);
    expect(a.cushions[0]?.x).toBeCloseTo(L - R, 12);
    expect(a.hit?.ball).toBe(1);
    expect(a.hit?.ghost.x).toBeCloseTo(1 + 2 * R, 12);
  });

  it('bant sınırı: maxCushions 0 iken banda kadar çizer, isabet yok', () => {
    const w = world([2.4, 0.7], [1, 0.7]);
    const a = predictAim(w, 0, 0, MATCH_TABLE, { maxCushions: 0 });
    expect(a.hit).toBeNull();
    expect(a.path.at(-1)?.x).toBeCloseTo(MATCH_TABLE.playingLength - R, 12);
  });

  it('açılı bant yansıması: gelme açısı = yansıma açısı', () => {
    const w = world([0.5, 0.5]);
    const a = predictAim(w, 0, Math.PI / 4, MATCH_TABLE, { maxCushions: 1, maxLength: 3 });
    const [p0, c, p2] = a.path;
    if (!p0 || !c || !p2) throw new Error('yol kısa');
    expect(c.y).toBeCloseTo(MATCH_TABLE.playingWidth - R, 12);
    expect(p2.x - c.x).toBeGreaterThan(0);
    expect((p2.y - c.y) / (p2.x - c.x)).toBeCloseTo(-1, 12);
  });

  it('bant sonrası kısa gösterim: yol bantta kırılır, ardından yalnızca verilen uzunluk kadar sürer', () => {
    const R2 = R;
    const w = world([0.5, 0.5]);
    const a = predictAim(w, 0, Math.PI / 4, MATCH_TABLE, { afterCushionLength: 0.2 });
    expect(a.cushions).toHaveLength(1);
    const [, c, end] = a.path;
    if (!c || !end) throw new Error('yol kısa');
    expect(c.y).toBeCloseTo(MATCH_TABLE.playingWidth - R2, 12);
    expect(Math.hypot(end.x - c.x, end.y - c.y)).toBeCloseTo(0.2, 12);
    expect(a.hit).toBeNull();
  });

  it('bant sonrası kısa yolda top varsa yine isabet gösterir', () => {
    const L = MATCH_TABLE.playingLength;
    const w = world([2.4, 0.7], [L - 0.2, 0.7]);
    // Önce topa çarpar (bant yok); top bant ile ıstaka topu arasında.
    expect(predictAim(w, 0, 0, MATCH_TABLE, { afterCushionLength: 0.1 }).hit?.ball).toBe(1);
    const w2 = world([2.4, 0.7], [2.3, 0.7]);
    // Bant dönüşünde 0,1 m içinde değil: isabet yok.
    expect(predictAim(w2, 0, 0, MATCH_TABLE, { afterCushionLength: 0.1 }).hit).toBeNull();
    // Yeterince uzun gösterimde isabet var.
    expect(predictAim(w2, 0, 0, MATCH_TABLE, { afterCushionLength: 1 }).hit?.ball).toBe(1);
  });
});
