import type { ShotOutcome } from './rules';

export interface Player {
  readonly name: string;
  /** Oyuncunun ıstaka topu (0 = beyaz, 1 = sarı) */
  readonly cueBall: number;
}

export interface MatchState {
  readonly players: readonly [Player, Player];
  readonly scores: readonly [number, number];
  /** Sıradaki oyuncu (0 veya 1) */
  readonly current: 0 | 1;
  /** Seri: sıradaki oyuncunun bu sıradaki sayısı */
  readonly run: number;
  /** Toplam sıra (istaka) sayısı */
  readonly innings: number;
  /** Kazanmak için gereken sayı */
  readonly target: number;
  /** Kazanan oyuncu (varsa) */
  readonly winner: 0 | 1 | null;
}

export function newMatch(target = 15): MatchState {
  return {
    players: [
      { name: 'Oyuncu 1', cueBall: 0 },
      { name: 'Oyuncu 2', cueBall: 1 },
    ],
    scores: [0, 0],
    current: 0,
    run: 0,
    innings: 1,
    target,
    winner: null,
  };
}

export function currentCueBall(m: MatchState): number {
  return m.players[m.current].cueBall;
}

/**
 * Vuruş sonucunu uygular: sayı olursa aynı oyuncu devam eder, olmazsa sıra geçer.
 * Saf fonksiyon. Oyun bittiyse durum değişmez.
 */
export function applyShot(m: MatchState, outcome: ShotOutcome): MatchState {
  if (m.winner !== null) return m;
  if (outcome.scored) {
    const scores: [number, number] = [m.scores[0], m.scores[1]];
    scores[m.current] += 1;
    const winner = scores[m.current] >= m.target ? m.current : null;
    return { ...m, scores, run: m.run + 1, winner };
  }
  const next: 0 | 1 = m.current === 0 ? 1 : 0;
  return { ...m, current: next, run: 0, innings: m.innings + 1 };
}
