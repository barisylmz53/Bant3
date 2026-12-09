import { describe, expect, it } from 'vitest';
import { MAX_TIP_OFFSET, validateShot } from '../physics';
import { clampSpin } from './spin';

describe('clampSpin', () => {
  it('daire içindeki noktayı 2 basamağa yuvarlar', () => {
    expect(clampSpin(0.123, -0.256)).toEqual({ side: 0.12, height: -0.26 });
  });

  // Regresyon: (0.447, 0.224) → yuvarlanınca (0.45, 0.22), r = 0.5009 > 0.5 oluyordu
  // ve vuruş "en fazla 0.5R" hatasıyla reddediliyordu.
  it('sınır dışındaki nokta yuvarlamadan sonra da daire içinde kalır', () => {
    for (let a = 0; a < 2 * Math.PI; a += 0.01) {
      for (const r of [0.499, 0.5, 0.7, 1.2]) {
        const s = clampSpin(Math.cos(a) * r, Math.sin(a) * r);
        expect(Math.hypot(s.side, s.height)).toBeLessThanOrEqual(MAX_TIP_OFFSET);
        expect(() => {
          validateShot({ direction: 0, speed: 3, side: s.side, height: s.height });
        }).not.toThrow();
      }
    }
  });
});
