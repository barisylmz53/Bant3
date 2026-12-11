import type { BallState, MotionPhase } from './ball';
import { resolveBallBall, resolveCushion, type Cushion } from './collision';
import { advance, contactVelocity, phaseOf, rollDuration, slideDuration } from './motion';
import { DEFAULT_PARAMS, type PhysicsParams } from './params';
import { firstDescendingRoot, type Poly } from './roots';
import { MATCH_TABLE, type TableSpec } from './table';
import { length, vec2, type Vec2 } from './vec';

/** Varsayılan sabit zaman adımı [s]. */
export const DEFAULT_DT = 1e-3;

/** Tek adımda izin verilen en fazla çarpışma (sonsuz döngü koruması). */
const MAX_COLLISIONS_PER_STEP = 256;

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
  | {
      readonly type: 'ballCushion';
      /** Çarpışmanın tam anı [s] */
      readonly time: number;
      readonly ball: number;
      readonly cushion: Cushion;
    }
  | {
      readonly type: 'ballBall';
      /** Çarpışmanın tam anı [s] */
      readonly time: number;
      readonly a: number;
      readonly b: number;
    }
  | { readonly type: 'allStopped'; readonly time: number };

export interface StepResult {
  readonly world: WorldState;
  /** Adım içindeki çarpışmalar, zaman sırasıyla */
  readonly events: readonly SimulationEvent[];
}

/** Topun mevcut fazdaki sabit ivmesi [m/s²]. */
function acceleration(b: BallState, p: PhysicsParams): Vec2 {
  const phase = phaseOf(b, p);
  if (phase === 'sliding') {
    const u = contactVelocity(b, p.radius);
    const l = length(u);
    return vec2((-p.muSlide * p.gravity * u.x) / l, (-p.muSlide * p.gravity * u.y) / l);
  }
  if (phase === 'rolling') {
    const l = length(b.velocity);
    return vec2(
      (-p.muRoll * p.gravity * b.velocity.x) / l,
      (-p.muRoll * p.gravity * b.velocity.y) / l,
    );
  }
  return vec2(0, 0);
}

function nextTransition(b: BallState, p: PhysicsParams): number {
  const phase = phaseOf(b, p);
  if (phase === 'sliding') return slideDuration(b, p);
  if (phase === 'rolling') return rollDuration(b, p);
  return Infinity;
}

const CUSHIONS: readonly Cushion[] = ['left', 'right', 'bottom', 'top'];

/** Banda kalan mesafe f(t) ≥ 0; f = 0 temas. */
function cushionPoly(b: BallState, a: Vec2, c: Cushion, t: TableSpec, r: number): Poly {
  const { position: x, velocity: v } = b;
  switch (c) {
    case 'left':
      return [x.x - r, v.x, a.x / 2];
    case 'right':
      return [t.playingLength - r - x.x, -v.x, -a.x / 2];
    case 'bottom':
      return [x.y - r, v.y, a.y / 2];
    case 'top':
      return [t.playingWidth - r - x.y, -v.y, -a.y / 2];
  }
}

/** |Δr(t)|² − (2R)²; Δr(t) = C + B t + A t², A = Δa/2. */
function pairPoly(b1: BallState, a1: Vec2, b2: BallState, a2: Vec2, r: number): Poly {
  const C = vec2(b2.position.x - b1.position.x, b2.position.y - b1.position.y);
  const B = vec2(b2.velocity.x - b1.velocity.x, b2.velocity.y - b1.velocity.y);
  const A = vec2((a2.x - a1.x) / 2, (a2.y - a1.y) / 2);
  const d = (u: Vec2, w: Vec2) => u.x * w.x + u.y * w.y;
  return [d(C, C) - 4 * r * r, 2 * d(B, C), d(B, B) + 2 * d(A, C), 2 * d(A, B), d(A, A)];
}

type Hit =
  | {
      readonly t: number;
      readonly kind: 'cushion';
      readonly ball: number;
      readonly cushion: Cushion;
    }
  | { readonly t: number; readonly kind: 'pair'; readonly a: number; readonly b: number };

/** [0, h] içindeki ilk çarpışma. Eşitlikte önce bantlar, sonra çiftler (indeks sırası). */
function firstHit(
  balls: readonly BallState[],
  h: number,
  p: PhysicsParams,
  table: TableSpec | null,
): Hit | null {
  const acc = balls.map((b) => acceleration(b, p));
  let best: Hit | null = null;
  const consider = (hit: Hit) => {
    if (best === null || hit.t < best.t) best = hit;
  };
  balls.forEach((b, i) => {
    const a = acc[i] ?? vec2(0, 0);
    if (table) {
      for (const c of CUSHIONS) {
        const t = firstDescendingRoot(cushionPoly(b, a, c, table, p.radius), h);
        if (t !== null) consider({ t, kind: 'cushion', ball: i, cushion: c });
      }
    }
    for (let j = i + 1; j < balls.length; j++) {
      const other = balls[j];
      if (!other) continue;
      const t = firstDescendingRoot(pairPoly(b, a, other, acc[j] ?? vec2(0, 0), p.radius), h);
      if (t !== null) consider({ t, kind: 'pair', a: i, b: j });
    }
  });
  return best;
}

/**
 * Dünyayı tek bir sabit adım ilerletir. Adım içindeki çarpışma anları
 * analitik/sayısal kök bulma ile tam bulunur, adım o anlara bölünür.
 * Bu yüzden sonuç dt'den (yuvarlama dışında) bağımsızdır.
 * table = null: sınırsız düzlem (bant yok).
 */
export function step(
  world: WorldState,
  dt: number,
  params: PhysicsParams,
  table: TableSpec | null = MATCH_TABLE,
): StepResult {
  let balls = [...world.balls];
  const events: SimulationEvent[] = [];
  let elapsed = 0;
  let collisions = 0;

  while (elapsed < dt) {
    const remaining = dt - elapsed;
    const segment = Math.min(remaining, ...balls.map((b) => nextTransition(b, params)));
    const hit = firstHit(balls, segment, params, table);
    const h = hit ? hit.t : segment;
    balls = balls.map((b) => advance(b, h, params));
    elapsed = h === remaining ? dt : elapsed + h;
    if (!hit) continue;

    if (++collisions > MAX_COLLISIONS_PER_STEP) {
      throw new Error('Bir adımda çok fazla çarpışma: olası sonsuz döngü');
    }
    const time = world.time + elapsed;
    if (hit.kind === 'cushion' && table) {
      const b = balls[hit.ball];
      if (b) balls[hit.ball] = resolveCushion(b, hit.cushion, table.cushionHeight, params);
      events.push({ type: 'ballCushion', time, ball: hit.ball, cushion: hit.cushion });
    } else if (hit.kind === 'pair') {
      const a = balls[hit.a];
      const b = balls[hit.b];
      if (a && b) [balls[hit.a], balls[hit.b]] = resolveBallBall(a, b, params);
      events.push({ type: 'ballBall', time, a: hit.a, b: hit.b });
    }
  }
  return { world: { time: world.time + dt, balls }, events };
}

/** Başlangıç durumunun geçerli olduğunu doğrular (masa içinde, üst üste binme yok). */
export function validateWorld(
  world: WorldState,
  params: PhysicsParams,
  table: TableSpec | null = MATCH_TABLE,
): void {
  const r = params.radius;
  const tol = 1e-9;
  world.balls.forEach((b, i) => {
    const { x, y } = b.position;
    if (![x, y].every(Number.isFinite)) throw new RangeError(`Top ${String(i)}: geçersiz konum`);
    if (
      table &&
      (x < r - tol ||
        y < r - tol ||
        x > table.playingLength - r + tol ||
        y > table.playingWidth - r + tol)
    ) {
      throw new RangeError(`Top ${String(i)} masanın dışında`);
    }
    for (let j = i + 1; j < world.balls.length; j++) {
      const o = world.balls[j];
      if (o && Math.hypot(o.position.x - x, o.position.y - y) < 2 * r - tol) {
        throw new RangeError(`Top ${String(i)} ve ${String(j)} üst üste`);
      }
    }
  });
}

export function isStopped(world: WorldState, params: PhysicsParams): boolean {
  return world.balls.every((b) => phaseOf(b, params) === 'stationary');
}

export interface SimulateOptions {
  readonly params?: PhysicsParams;
  /** Masa; null = bantsız sınırsız düzlem (test ve analiz için) */
  readonly table?: TableSpec | null;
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
 * adım sonu zamanı n·dt olarak hesaplanır, toplama hatası birikmez.
 */
export function simulate(initial: WorldState, options: SimulateOptions = {}): SimulationResult {
  const params = options.params ?? DEFAULT_PARAMS;
  const table = options.table === undefined ? MATCH_TABLE : options.table;
  const dt = options.dt ?? DEFAULT_DT;
  const maxTime = options.maxTime ?? 60;
  const frameEvery = options.frameEvery ?? 1;
  if (!(dt > 0)) throw new RangeError(`dt pozitif olmalı: ${String(dt)}`);
  if (!Number.isInteger(frameEvery) || frameEvery < 1) {
    throw new RangeError('frameEvery pozitif tam sayı olmalı');
  }
  validateWorld(initial, params, table);

  const maxSteps = Math.ceil(maxTime / dt);
  const frames: WorldState[] = [initial];
  const events: SimulationEvent[] = [];
  let world = initial;
  let phases = world.balls.map((b) => phaseOf(b, params));
  let n = 0;

  while (!isStopped(world, params) && n < maxSteps) {
    const startTime = initial.time + n * dt;
    n++;
    const result = step({ time: startTime, balls: world.balls }, dt, params, table);
    events.push(...result.events);
    world = { time: initial.time + n * dt, balls: result.world.balls };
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
