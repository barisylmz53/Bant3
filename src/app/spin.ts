import { MAX_TIP_OFFSET } from '../physics';

export interface Spin {
  /** + sağ falso, yarıçap cinsinden */
  readonly side: number;
  /** + üst (takip), − alt (geri), yarıçap cinsinden */
  readonly height: number;
}

/**
 * Noktayı izin verilen daireye (MAX_TIP_OFFSET) sığdırır ve 2 basamağa yuvarlar.
 * Yuvarlama sınırdaki noktayı daire dışına itmesin diye sıfıra doğru kesilir.
 */
export function clampSpin(side: number, height: number): Spin {
  const r = Math.hypot(side, height);
  if (r <= MAX_TIP_OFFSET) {
    const rounded = { side: round2(side), height: round2(height) };
    if (Math.hypot(rounded.side, rounded.height) <= MAX_TIP_OFFSET) return rounded;
  }
  const k = r > MAX_TIP_OFFSET ? MAX_TIP_OFFSET / r : 1;
  return { side: trunc2(side * k), height: trunc2(height * k) };
}

const round2 = (x: number) => Math.round(x * 100) / 100;
const trunc2 = (x: number) => Math.trunc(x * 100) / 100;
