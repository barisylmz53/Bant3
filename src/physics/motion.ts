import type { BallState, MotionPhase } from './ball';
import type { PhysicsParams } from './params';
import { add, length, scale, vec2, vec3, type Vec2 } from './vec';

/**
 * Tek topun masa üzerindeki serbest hareketi (çarpışmasız).
 *
 * Her fazda ivme sabittir, bu yüzden durum kapalı formda ilerletilir ve sonuç
 * adım boyutundan bağımsızdır (yalnızca yuvarlama hatası). Faz geçiş anları
 * analitik hesaplanır ve adım o anlara bölünür. Denklemler: docs/PHYSICS.md.
 */

/** Bu değerin altındaki hızlar sıfır kabul edilir (m/s veya rad/s·m). */
export const SPEED_EPSILON = 1e-9;
/** Bu değerin altındaki açısal hızlar sıfır kabul edilir [rad/s]. */
export const SPIN_EPSILON = 1e-9;

/** Temas noktasının çuhaya göre hızı: u = v + ω × (−R ẑ) [m/s]. */
export function contactVelocity(ball: BallState, radius: number): Vec2 {
  const { velocity: v, angularVelocity: w } = ball;
  return vec2(v.x - radius * w.y, v.y + radius * w.x);
}

export function phaseOf(ball: BallState, params: PhysicsParams): MotionPhase {
  if (length(contactVelocity(ball, params.radius)) > SPEED_EPSILON) return 'sliding';
  if (length(ball.velocity) > SPEED_EPSILON) return 'rolling';
  if (Math.abs(ball.angularVelocity.z) > SPIN_EPSILON) return 'spinning';
  return 'stationary';
}

/** Kayma fazının kalan süresi [s]: |u| = |u0| − (7/2) μs g t. */
export function slideDuration(ball: BallState, params: PhysicsParams): number {
  const u = length(contactVelocity(ball, params.radius));
  return (2 * u) / (7 * params.muSlide * params.gravity);
}

/** Yuvarlanma fazının kalan süresi [s]: |v| = |v0| − μr g t. */
export function rollDuration(ball: BallState, params: PhysicsParams): number {
  return length(ball.velocity) / (params.muRoll * params.gravity);
}

/** Dikey spinin sönme süresi [s]: |ωz| = |ωz0| − (5 μsp g / 2R) t. */
export function spinDuration(ball: BallState, params: PhysicsParams): number {
  return Math.abs(ball.angularVelocity.z) / spinDeceleration(params);
}

function spinDeceleration(p: PhysicsParams): number {
  return (5 * p.muSpin * p.gravity) / (2 * p.radius);
}

/** ωz'yi h süresince sönümler (diğer hareketten bağımsız). */
function decaySpin(wz: number, h: number, p: PhysicsParams): number {
  const mag = Math.abs(wz) - spinDeceleration(p) * h;
  return mag > 0 ? Math.sign(wz) * mag : 0;
}

/** Yuvarlanma koşulunu (u = 0) sağlayan yatay açısal hız. */
function rollingSpin(v: Vec2, radius: number, wz: number) {
  return vec3(-v.y / radius, v.x / radius, wz);
}

function slide(ball: BallState, h: number, p: PhysicsParams, endsPhase: boolean): BallState {
  const u = contactVelocity(ball, p.radius);
  const uLen = length(u);
  const ux = u.x / uLen;
  const uy = u.y / uLen;
  const a = p.muSlide * p.gravity;
  const alpha = (5 * a) / (2 * p.radius);
  const { position: r, velocity: v, angularVelocity: w } = ball;

  const velocity = vec2(v.x - a * ux * h, v.y - a * uy * h);
  const position = vec2(r.x + v.x * h - 0.5 * a * ux * h * h, r.y + v.y * h - 0.5 * a * uy * h * h);
  const wz = decaySpin(w.z, h, p);
  const angularVelocity = endsPhase
    ? rollingSpin(velocity, p.radius, wz) // kayma tam bitti: u'yu tam sıfıra oturt
    : vec3(w.x - alpha * uy * h, w.y + alpha * ux * h, wz);
  return { position, velocity, angularVelocity };
}

function roll(ball: BallState, h: number, p: PhysicsParams, endsPhase: boolean): BallState {
  const { position: r, velocity: v, angularVelocity: w } = ball;
  const wz = decaySpin(w.z, h, p);
  if (endsPhase) {
    // h = |v| / (μr g) iken alınan yol v·h − ½·a·h² = ½·v·h
    const position = add(r, scale(v, 0.5 * h));
    return { position, velocity: vec2(0, 0), angularVelocity: vec3(0, 0, wz) };
  }
  const vLen = length(v);
  const a = p.muRoll * p.gravity;
  const k = 1 - (a * h) / vLen;
  const velocity = scale(v, k);
  const position = add(r, scale(v, h - (0.5 * a * h * h) / vLen));
  return { position, velocity, angularVelocity: rollingSpin(velocity, p.radius, wz) };
}

function spin(ball: BallState, h: number, p: PhysicsParams): BallState {
  const w = ball.angularVelocity;
  return { ...ball, velocity: vec2(0, 0), angularVelocity: vec3(0, 0, decaySpin(w.z, h, p)) };
}

/**
 * Topu dt süresi kadar ilerletir. Saf fonksiyon: girdiyi değiştirmez,
 * aynı girdi her zaman aynı çıktıyı verir.
 */
export function advance(ball: BallState, dt: number, params: PhysicsParams): BallState {
  if (!(dt >= 0)) throw new RangeError(`dt negatif veya geçersiz: ${String(dt)}`);
  let state = ball;
  let remaining = dt;
  // Her geçişte faz bir sonrakine düşer; en fazla 4 faz vardır.
  for (let i = 0; i < 8 && remaining > 0; i++) {
    const phase = phaseOf(state, params);
    if (phase === 'stationary') break;
    if (phase === 'spinning') {
      state = spin(state, remaining, params);
      break;
    }
    const limit = phase === 'sliding' ? slideDuration(state, params) : rollDuration(state, params);
    const endsPhase = limit <= remaining;
    const h = endsPhase ? limit : remaining;
    state =
      phase === 'sliding' ? slide(state, h, params, endsPhase) : roll(state, h, params, endsPhase);
    remaining -= h;
  }
  return state;
}
