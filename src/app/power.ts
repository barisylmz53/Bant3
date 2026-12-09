/**
 * Güç çubuğu ile ıstaka topu hızı arasındaki eşleme. Doğrusal değil, karesel:
 * çubuğun alt yarısı yumuşak ve orta vuruşlara (0,5–2,4 m/s) ayrılır; gerçek
 * oyunda vuruşların çoğu bu aralıktadır. %100 sert bir vuruştur (8 m/s).
 */
export const MIN_SPEED = 0.5;
export const MAX_SPEED = 8;

/** Çubuk oranı (0..1) → hız [m/s] */
export function speedFromFraction(f: number): number {
  const k = Math.min(Math.max(f, 0), 1);
  return MIN_SPEED + (MAX_SPEED - MIN_SPEED) * k * k;
}

/** Hız [m/s] → çubuk oranı (0..1) */
export function fractionFromSpeed(speed: number): number {
  const k = (speed - MIN_SPEED) / (MAX_SPEED - MIN_SPEED);
  return Math.sqrt(Math.min(Math.max(k, 0), 1));
}

/** Gösterilen yüzde (tam sayı) */
export function powerPercent(speed: number): number {
  return Math.round(fractionFromSpeed(speed) * 100);
}

/** Yüzdeyi `delta` kadar değiştirip hıza çevirir */
export function stepPower(speed: number, delta: number): number {
  return speedFromFraction((powerPercent(speed) + delta) / 100);
}
