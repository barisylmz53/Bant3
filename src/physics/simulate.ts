import type { BallState, MotionPhase } from './ball';
import { advance, phaseOf } from './motion';
import { DEFAULT_PARAMS, type PhysicsParams } from './params';

/** Varsayılan sabit zaman adımı [s]. */
export const DEFAULT_DT = 1e-3;

export interface WorldState {
  /** Simülasyon zamanı [s] */
  readonly time: number;
  readonly balls: readonly BallState[];
}

export type SimulationEvent =
  | {
      readonly type: 'phaseChange';
      /** Değişikliğin görüldüğü adımın sonu [s] (çözünürlük: dt) */
      readonly time: number;
      readonly ball: number;
      readonly from: MotionPhase;
      readonly to: MotionPhase;
    }
  | { readonly type: 'allStopped'; readonly time: number };

/**
 * Dünyayı tek bir sabit adım ilerletir. Toplar sırayla (indeks düzeninde)
 * ilerletilir; çarpışmalar Faz 2'de eklenecek.
 */
export function step(world: WorldState, dt: number, params: PhysicsParams): WorldState {
  return { time: world.time + dt, balls: world.balls.map((b) => advance(b, dt, params)) };
}

export function isStopped(world: WorldState, params: PhysicsParams): boolean {
  return world.balls.every((b) => phaseOf(b, params) === 'stationary');
}

export interface SimulateOptions {
  readonly params?: PhysicsParams;
  /** Sabit zaman adımı [s] */
  readonly dt?: number;
  /** Güvenlik sınırı: bu süreden sonra durur [s] */
  readonly maxTime?: number;
  /** Her kaç adımda bir frame kaydedileceği (1 = her adım) */
  readonly frameEvery?: number;
}

export interface SimulationResult {
  /** frames[0] başlangıç durumu, son eleman bitiş durumu */
  readonly frames: readonly WorldState[];
  readonly events: readonly SimulationEvent[];
  readonly final: WorldState;
  /** Tüm toplar durduysa true; maxTime'a ulaşıldıysa false */
  readonly stopped: boolean;
}

/**
 * Tüm toplar durana kadar (veya maxTime) headless simülasyon. Deterministiktir:
 * zaman adım sayacından hesaplanır (n·dt), toplama hatası birikmez.
 */
export function simulate(initial: WorldState, options: SimulateOptions = {}): SimulationResult {
  const params = options.params ?? DEFAULT_PARAMS;
  const dt = options.dt ?? DEFAULT_DT;
  const maxTime = options.maxTime ?? 60;
  const frameEvery = options.frameEvery ?? 1;
  if (!(dt > 0)) throw new RangeError(`dt pozitif olmalı: ${String(dt)}`);
  if (!Number.isInteger(frameEvery) || frameEvery < 1) {
    throw new RangeError('frameEvery pozitif tam sayı olmalı');
  }

  const maxSteps = Math.ceil(maxTime / dt);
  const frames: WorldState[] = [initial];
  const events: SimulationEvent[] = [];
  let world = initial;
  let phases = world.balls.map((b) => phaseOf(b, params));
  let n = 0;

  while (!isStopped(world, params) && n < maxSteps) {
    n++;
    const next = step(world, dt, params);
    world = { time: initial.time + n * dt, balls: next.balls };
    const nextPhases = world.balls.map((b) => phaseOf(b, params));
    nextPhases.forEach((to, i) => {
      const from = phases[i];
      if (from !== undefined && from !== to) {
        events.push({ type: 'phaseChange', time: world.time, ball: i, from, to });
      }
    });
    phases = nextPhases;
    if (n % frameEvery === 0) frames.push(world);
  }

  const stopped = isStopped(world, params);
  if (frames.at(-1) !== world) frames.push(world);
  if (stopped) events.push({ type: 'allStopped', time: world.time });
  return { frames, events, final: world, stopped };
}
