import type { BallState, SimulationResult, WorldState } from '../physics';

/**
 * Önceden hesaplanmış simülasyonun t anındaki görüntüsü. Frame'ler arasında
 * yalnızca konum doğrusal interpole edilir (yalnızca görüntü için; fizik değişmez).
 */
export function frameAt(result: SimulationResult, t: number): WorldState {
  const frames = result.frames;
  const first = frames[0];
  const last = frames.at(-1);
  if (!first || !last) throw new Error('Simülasyon frame içermiyor');
  if (t <= first.time) return first;
  if (t >= last.time) return last;

  // İkili arama: time(lo) ≤ t < time(hi)
  let lo = 0;
  let hi = frames.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if ((frames[mid]?.time ?? 0) <= t) lo = mid;
    else hi = mid;
  }
  const a = frames[lo] ?? first;
  const b = frames[hi] ?? last;
  const span = b.time - a.time;
  const k = span > 0 ? (t - a.time) / span : 0;
  const balls = a.balls.map((ba, i): BallState => {
    const bb = b.balls[i] ?? ba;
    return {
      ...ba,
      position: {
        x: ba.position.x + (bb.position.x - ba.position.x) * k,
        y: ba.position.y + (bb.position.y - ba.position.y) * k,
      },
    };
  });
  return { time: t, balls };
}

/** Topun 0..t aralığında izlediği yol (iz çizimi için), frame örneklerinden. */
export function trailUntil(
  result: SimulationResult,
  ball: number,
  t: number,
  every = 8,
): [number, number][] {
  const pts: [number, number][] = [];
  result.frames.forEach((f, i) => {
    const b = f.balls[ball];
    if (b && f.time <= t && i % every === 0) pts.push([b.position.x, b.position.y]);
  });
  const now = frameAt(result, t).balls[ball];
  if (now) pts.push([now.position.x, now.position.y]);
  return pts;
}
