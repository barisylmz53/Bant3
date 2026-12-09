import { it } from 'vitest';
import { openingLayout } from '../../src/game/layout';
import { evaluateShot } from '../../src/game/rules';
import { DEFAULT_PARAMS as P, simulate, strike, vec2, type PhysicsParams } from '../../src/physics';

/**
 * Kalibrasyon raporu (test değil, ölçüm): `docker compose run --rm app npm run calibrate`.
 * Parametre değişikliklerinin oyun davranışına etkisini sayılarla gösterir.
 * Gerçek ölçümle (video) karşılaştırma yapıldığında hedef değerler buraya eklenecek.
 */
function straight(speed: number, params: PhysicsParams) {
  const r = simulate(
    {
      time: 0,
      balls: [strike(vec2(0.3, 0.3), { direction: 0.4, speed, side: 0, height: 0 }, params)],
    },
    { params },
  );
  let distance = 0;
  for (let i = 1; i < r.frames.length; i++) {
    const a = r.frames[i - 1]?.balls[0]?.position;
    const b = r.frames[i]?.balls[0]?.position;
    if (a && b) distance += Math.hypot(b.x - a.x, b.y - a.y);
  }
  const cushions = r.events.filter((e) => e.type === 'ballCushion').length;
  return { distance, cushions, time: r.final.time };
}

function scoringRate(speed: number, params: PhysicsParams) {
  const w = openingLayout();
  const [cue, yellow, red] = w.balls;
  if (!cue || !yellow || !red) throw new Error('dizilim');
  let points = 0;
  let total = 0;
  for (const side of [-0.3, 0, 0.3]) {
    for (let deg = 0; deg < 360; deg += 2) {
      const shot = { direction: (deg * Math.PI) / 180, speed, side, height: 0.1 };
      const r = simulate(
        { time: 0, balls: [strike(cue.position, shot, params), yellow, red] },
        { params, frameEvery: 100000 },
      );
      if (evaluateShot(r.events, 0).scored) points++;
      total++;
    }
  }
  return `${String(points)}/${String(total)}`;
}

it('kalibrasyon raporu', () => {
  const rows = [1, 2, 3, 4, 5].map((v) => {
    const s = straight(v, P);
    return `| ${String(v)} m/s | ${s.distance.toFixed(2)} m | ${String(s.cushions)} | ${s.time.toFixed(1)} s |`;
  });
  console.log(
    [
      'Düz vuruş (falsosuz, 0,3/0,3 noktasından 23°):',
      '| Hız | Toplam yol | Bant | Süre |',
      '| --- | --- | --- | --- |',
      ...rows,
      '',
      `Açılış diziliminden rastgele yön taramasında sayı oranı: 3 m/s ${scoringRate(3, P)}, 4 m/s ${scoringRate(4, P)}`,
    ].join('\n'),
  );
}, 600_000);
