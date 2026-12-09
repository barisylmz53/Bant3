import type { SimulationResult } from '../physics';
import type { ShotOutcome } from './rules';

/** Sonuç belli olduktan sonra bu kadar daha normal hızda izlenir [s] */
const MARGIN = 0.5;
/** Bütün toplar bundan yavaşsa "kuyruk": artık ilginç bir şey olmaz [m/s] */
const TAIL_SPEED = 0.25;

/**
 * Oynatmanın hızlandırılabileceği an [s]. Fizik değişmez; yalnızca izleme temposu.
 * - Sayı olduysa: ikinci topa değdiği an + pay
 * - Sayı olmadıysa: ıstaka topunun son çarpması (top ya da bant) + pay; bundan sonra
 *   ıstaka topu yalnızca yuvarlanıp durur
 * - Her durumda: bütün toplar yavaşladığında (kuyruk)
 */
export function fastForwardFrom(
  result: SimulationResult,
  cue: number,
  outcome: ShotOutcome,
): number {
  let decided = 0;
  const touched = new Set<number>();
  for (const e of result.events) {
    if (e.type === 'ballBall' && (e.a === cue || e.b === cue)) {
      touched.add(e.a === cue ? e.b : e.a);
      decided = e.time;
      if (outcome.scored && touched.size === 2) break;
    } else if (e.type === 'ballCushion' && e.ball === cue) {
      decided = e.time;
    }
  }
  return Math.min(decided + MARGIN, tailFrom(result));
}

/** Bütün topların TAIL_SPEED'in altına indiği son an */
function tailFrom(result: SimulationResult): number {
  for (let i = result.frames.length - 1; i >= 0; i--) {
    const f = result.frames[i];
    if (!f) continue;
    if (f.balls.some((b) => Math.hypot(b.velocity.x, b.velocity.y) > TAIL_SPEED)) {
      return result.frames[i + 1]?.time ?? f.time;
    }
  }
  return 0;
}
