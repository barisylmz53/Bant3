/**
 * Düşük dereceli (≤ 4) polinomlar için deterministik kök bulma.
 * Katsayılar artan derecede: p(t) = c[0] + c[1] t + c[2] t² + ...
 *
 * Yöntem: türevin kökleri polinomu monoton aralıklara böler (özyinelemeli),
 * her işaret değişimi sabit sayıda ikiye bölme (bisection) ile daraltılır.
 * Kapalı form formüllerin sayısal kararsızlığından kaçınır.
 */
export type Poly = readonly number[];

const BISECTION_STEPS = 100;

export function evaluate(p: Poly, t: number): number {
  let r = 0;
  for (let i = p.length - 1; i >= 0; i--) r = r * t + (p[i] ?? 0);
  return r;
}

export function derivative(p: Poly): Poly {
  return p.slice(1).map((c, i) => c * (i + 1));
}

function degree(p: Poly): number {
  let d = p.length - 1;
  while (d > 0 && p[d] === 0) d--;
  return d;
}

/**
 * p'nin [lo, hi] aralığında işaret değiştirdiği noktaları artan sırada döner.
 * Her kök için, p'nin kökten önceki işaretini koruyan alt sınır (bracket'in
 * sol ucu) döner; böylece kök "henüz temas olmadan" tarafında kalır.
 */
export function rootsIn(p: Poly, lo: number, hi: number): number[] {
  const d = degree(p);
  if (d === 0) return (p[0] ?? 0) === 0 ? [lo] : [];
  if (d === 1) {
    const t = -(p[0] ?? 0) / (p[1] ?? 1);
    return t >= lo && t <= hi ? [t] : [];
  }
  const breaks = [lo, ...rootsIn(derivative(p), lo, hi), hi];
  const roots: number[] = [];
  for (let i = 0; i + 1 < breaks.length; i++) {
    let a = breaks[i] ?? lo;
    let b = breaks[i + 1] ?? hi;
    let fa = evaluate(p, a);
    const fb = evaluate(p, b);
    if (fa === 0) {
      if (roots.at(-1) !== a) roots.push(a);
      continue;
    }
    if (fb !== 0 && Math.sign(fa) === Math.sign(fb)) continue;
    if (fb === 0) {
      roots.push(b);
      continue;
    }
    for (let k = 0; k < BISECTION_STEPS && b - a > 0; k++) {
      const m = a + (b - a) / 2;
      if (m <= a || m >= b) break;
      const fm = evaluate(p, m);
      if (fm === 0) {
        a = m;
        break;
      }
      if (Math.sign(fm) === Math.sign(fa)) {
        a = m;
        fa = fm;
      } else {
        b = m;
      }
    }
    roots.push(a);
  }
  return roots;
}

/**
 * p'nin [0, h] içinde pozitiften sıfır/negatife geçtiği ilk an (yaklaşma).
 * p(0) ≤ 0 ve p'(0) < 0 ise 0 döner. Yoksa null.
 */
export function firstDescendingRoot(p: Poly, h: number): number | null {
  const dp = derivative(p);
  if (evaluate(p, 0) <= 0) return evaluate(dp, 0) < 0 ? 0 : null;
  for (const t of rootsIn(p, 0, h)) {
    if (evaluate(dp, t) < 0) return t;
  }
  return null;
}
