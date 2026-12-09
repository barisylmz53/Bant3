import type { BallState } from './ball';
import { INERTIA_FACTOR, type PhysicsParams } from './params';
import { vec2, vec3, type Vec2, type Vec3 } from './vec';

/**
 * Anlık çarpışma (impuls) modelleri. Denklemler ve varsayımlar: docs/PHYSICS.md.
 * Çarpışma sırasında top masadan kalkmaz: impulsun dikey bileşeni doğrusal
 * hıza uygulanmaz (çuha tepkisi karşılar), yalnızca dönmeyi etkiler.
 */

export type Cushion = 'left' | 'right' | 'bottom' | 'top';

const cross = (a: Vec3, b: Vec3): Vec3 =>
  vec3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
const add3 = (a: Vec3, b: Vec3): Vec3 => vec3(a.x + b.x, a.y + b.y, a.z + b.z);
const scale3 = (a: Vec3, s: number): Vec3 => vec3(a.x * s, a.y * s, a.z * s);
const dot3 = (a: Vec3, b: Vec3): number => a.x * b.x + a.y * b.y + a.z * b.z;
const len3 = (a: Vec3): number => Math.hypot(a.x, a.y, a.z);
const lift = (v: Vec2): Vec3 => vec3(v.x, v.y, 0);

/** Topun bir noktasının hızı: v + ω × r. */
const pointVelocity = (b: BallState, r: Vec3): Vec3 =>
  add3(lift(b.velocity), cross(b.angularVelocity, r));

function applyImpulse(b: BallState, impulse: Vec3, r: Vec3, p: PhysicsParams): BallState {
  const inertia = INERTIA_FACTOR * p.mass * p.radius ** 2;
  return {
    position: b.position,
    velocity: vec2(b.velocity.x + impulse.x / p.mass, b.velocity.y + impulse.y / p.mass),
    angularVelocity: add3(b.angularVelocity, scale3(cross(r, impulse), 1 / inertia)),
  };
}

/** Bandın dışa doğru (bandın içine giden) birim normali. */
export function cushionNormal(c: Cushion): Vec2 {
  switch (c) {
    case 'left':
      return vec2(-1, 0);
    case 'right':
      return vec2(1, 0);
    case 'bottom':
      return vec2(0, -1);
    case 'top':
      return vec2(0, 1);
  }
}

/**
 * Top-bant çarpışması. Temas noktası, top merkezinin cushionHeight − R üstünde,
 * bant yönünde: rc = R (cosθ k̂ + sinθ ẑ), sinθ = (h − R)/R.
 * - Normal: v·k̂ → −e·(v·k̂), merkezden geçer (tork yok)
 * - Sürtünme temas düzleminde iki eksende: bant boyunca (s) ve bant yüzeyinde
 *   dikey (t = −sinθ k̂ + cosθ ẑ). Her eksende impuls o eksendeki kaymayı en fazla
 *   durdurur; toplam büyüklük μc·Jn ile sınırlıdır. Dikey eksendeki sürtünme
 *   bandın topun üst spinini (ωy) kırmasını modeller.
 */
export function resolveCushion(
  ball: BallState,
  cushion: Cushion,
  cushionHeight: number,
  p: PhysicsParams,
): BallState {
  const k = cushionNormal(cushion);
  const vn = ball.velocity.x * k.x + ball.velocity.y * k.y;
  if (vn <= 0) return ball; // banttan uzaklaşıyor

  const sin = (cushionHeight - p.radius) / p.radius;
  const cos = Math.sqrt(Math.max(0, 1 - sin * sin));
  const rc = vec3(p.radius * cos * k.x, p.radius * cos * k.y, p.radius * sin);
  const jn = (1 + p.cushionRestitution) * p.mass * vn;
  const afterNormal = applyImpulse(ball, vec3(-k.x * jn, -k.y * jn, 0), vec3(0, 0, 0), p);

  const s = vec3(-k.y, k.x, 0); // bant boyunca
  const t = vec3(-sin * k.x, -sin * k.y, cos); // bant yüzeyinde yukarı
  const vc = pointVelocity(afterNormal, rc);
  const slipS = dot3(vc, s);
  const slipT = dot3(vc, t);
  // Eksen başına kaymayı durduran impuls: 1/m_eff = (yatay bileşen)²/m + R²/I
  const rot = 5 / (2 * p.mass); // R²/I
  const stopS = Math.abs(slipS) / (1 / p.mass + rot);
  const stopT = Math.abs(slipT) / ((sin * sin) / p.mass + rot);
  let js = -Math.sign(slipS) * stopS;
  let jt = -Math.sign(slipT) * stopT;
  const limit = p.cushionFriction * jn;
  const mag = Math.hypot(js, jt);
  if (mag > limit) {
    js *= limit / mag;
    jt *= limit / mag;
  }
  return applyImpulse(afterNormal, add3(scale3(s, js), scale3(t, jt)), rc, p);
}

/**
 * Eşit kütleli iki topun çarpışması (a → b normali n).
 * - Normal: Jn = (1 + e)·(m/2)·((va − vb)·n)
 * - Yüzey sürtünmesi (throw): temas noktalarının bağıl kaymasına zıt,
 *   |Jt| = min(μb·Jn, m·|kayma|/7)
 */
export function resolveBallBall(
  a: BallState,
  b: BallState,
  p: PhysicsParams,
): [BallState, BallState] {
  const dx = b.position.x - a.position.x;
  const dy = b.position.y - a.position.y;
  const d = Math.hypot(dx, dy);
  if (d === 0) return [a, b];
  const n = vec3(dx / d, dy / d, 0);
  const vn = (a.velocity.x - b.velocity.x) * n.x + (a.velocity.y - b.velocity.y) * n.y;
  if (vn <= 0) return [a, b]; // ayrılıyorlar

  const ra = scale3(n, p.radius);
  const rb = scale3(n, -p.radius);
  const jn = (1 + p.ballRestitution) * (p.mass / 2) * vn;

  const rel = add3(pointVelocity(a, ra), scale3(pointVelocity(b, rb), -1));
  const slip = add3(rel, scale3(n, -dot3(rel, n)));
  const slipLen = len3(slip);
  const jt = Math.min(p.ballFriction * jn, (p.mass * slipLen) / 7);
  const friction = slipLen > 0 ? scale3(slip, -jt / slipLen) : vec3(0, 0, 0);

  const onA = add3(scale3(n, -jn), friction);
  const onB = scale3(onA, -1);
  return [applyImpulse(a, onA, ra, p), applyImpulse(b, onB, rb, p)];
}
