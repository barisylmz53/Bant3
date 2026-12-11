import {
  isStopped,
  step,
  strike,
  type PhysicsParams,
  type Shot,
  type TableSpec,
  type Vec2,
  type WorldState,
} from '../physics';

/**
 * Nişan yardımının gerçek fizikle düzeltilmiş kısmı: ilk top temasında ıstaka
 * topunun ve hedef topun gerçekte nereye gideceği. Geometrik nişan (aim.ts)
 * "90° kuralı"nı kullanır; bu yalnızca temasta topun hiç dönmediği (stop) vuruşta
 * doğrudur. Gerçekte uzaktan vurulan top temasa yuvarlanarak gelir ve takip
 * dönüşüyle ileri kıvrılır (yarım topta ~30°). Falso ve güç de bunu değiştirir.
 */
export interface ContactPrediction {
  /** İlk çarpılan top */
  readonly ball: number;
  /** Temastan sonra ıstaka topu merkezinin yolu [m]; ilk nokta temas anı */
  readonly cuePath: readonly Vec2[];
  /** Hedef topun temas sonrası yönü (birim) */
  readonly objectDirection: Vec2;
}

export interface ContactOptions {
  /** Temastan sonra gösterilecek ıstaka topu yolu [m] */
  readonly afterLength?: number;
  /** Temasa kadar en fazla bu kadar simüle edilir [s] */
  readonly maxTime?: number;
}

const STEP_BEFORE = 0.02;
const STEP_AFTER = 0.005;

export function predictContact(
  world: WorldState,
  cue: number,
  shot: Shot,
  table: TableSpec,
  params: PhysicsParams,
  options: ContactOptions = {},
): ContactPrediction | null {
  const afterLength = options.afterLength ?? 0.45;
  const maxTime = options.maxTime ?? 6;
  const start = world.balls[cue];
  if (!start) return null;
  let w: WorldState = {
    time: 0,
    balls: world.balls.map((b, i) => (i === cue ? strike(start.position, shot, params) : b)),
  };

  let ball: number | null = null;
  let objectDirection: Vec2 | null = null;
  const cuePath: Vec2[] = [];
  let travelled = 0;
  let prev: Vec2 | null = null;

  // step() çarpışma anlarını tam bulur; sonuç adım boyundan bağımsızdır. Temasa kadar
  // büyük adım (hız), sonra yolu çizmek için küçük adım.
  while (w.time < maxTime) {
    const dt = ball === null ? STEP_BEFORE : STEP_AFTER;
    const r = step(w, dt, params, table);
    w = { time: w.time + dt, balls: r.world.balls };
    const pos = w.balls[cue]?.position;
    if (!pos) return null;

    if (ball === null) {
      const hit = r.events.find((e) => e.type === 'ballBall' && (e.a === cue || e.b === cue));
      if (r.events.some((e) => e.type === 'ballCushion' && e.ball === cue) && !hit) {
        return null; // önce banda gidiyor: geometrik nişan yeterli
      }
      if (hit?.type === 'ballBall') {
        ball = hit.a === cue ? hit.b : hit.a;
        const v = w.balls[ball]?.velocity;
        const s = v ? Math.hypot(v.x, v.y) : 0;
        if (!v || s < 1e-9) return null;
        objectDirection = { x: v.x / s, y: v.y / s };
        cuePath.push(pos);
        prev = pos;
      }
      if (isStopped(w, params)) return null;
      continue;
    }

    // Temastan sonra: ıstaka topu başka bir şeye çarpana, durana ya da yeterince gidene kadar
    if (prev) travelled += Math.hypot(pos.x - prev.x, pos.y - prev.y);
    prev = pos;
    cuePath.push(pos);
    const interrupted = r.events.some(
      (e) =>
        (e.type === 'ballCushion' && e.ball === cue) ||
        (e.type === 'ballBall' && (e.a === cue || e.b === cue)),
    );
    const v = w.balls[cue]?.velocity;
    const still = !v || Math.hypot(v.x, v.y) < 1e-3;
    if (travelled >= afterLength || interrupted || still) break;
  }

  if (ball === null || !objectDirection) return null;
  if (cuePath.length === 1 && cuePath[0]) cuePath.push(cuePath[0]);
  return { ball, cuePath, objectDirection };
}
