import type { TableSpec, Vec2 } from '../../physics';

/**
 * 3D kamera yerleşimi. Masa koordinatı (x, y) [m] → sahne (X, Y, Z):
 * X = x − L/2, Y yukarı, Z = W/2 − y. Böylece masa ortası sahne merkezindedir ve
 * üstten bakınca 2D görünümle aynı yön (y yukarı) korunur.
 */
export type CameraMode = 'behind' | 'top';

export interface Pose {
  readonly position: readonly [number, number, number];
  readonly target: readonly [number, number, number];
}

export function toScene(table: TableSpec, p: Vec2, height = 0): [number, number, number] {
  return [p.x - table.playingLength / 2, height, table.playingWidth / 2 - p.y];
}

export function fromScene(table: TableSpec, x: number, z: number): Vec2 {
  return { x: x + table.playingLength / 2, y: table.playingWidth / 2 - z };
}

/** Istaka arkası: oyuncunun gözü, topun 0,95 m gerisinde ve 0,5 m yukarıda */
const BEHIND_DISTANCE = 0.95;
const BEHIND_HEIGHT = 0.5;
const LOOK_AHEAD = 0.9;

/**
 * Kamera pozu.
 * - behind: ıstaka topunun arkasından nişan yönüne bakar (nişan alırken)
 * - top: bütün masayı gören, hafif eğik yayın açısı (toplar hareket ederken)
 * `aspect` genişlik/yükseklik; `fov` dikey görüş açısı [derece].
 */
export function cameraPose(
  mode: CameraMode,
  table: TableSpec,
  cueBall: Vec2,
  direction: number,
  aspect: number,
  fov: number,
): Pose {
  if (mode === 'behind') {
    const dx = Math.cos(direction);
    const dy = Math.sin(direction);
    const eye = toScene(
      table,
      { x: cueBall.x - dx * BEHIND_DISTANCE, y: cueBall.y - dy * BEHIND_DISTANCE },
      BEHIND_HEIGHT,
    );
    const target = toScene(table, {
      x: cueBall.x + dx * LOOK_AHEAD,
      y: cueBall.y + dy * LOOK_AHEAD,
    });
    return { position: eye, target };
  }
  // Masanın tamamı (bantlarla) ekrana sığsın: yatay ve dikey için gereken uzaklığın büyüğü
  const halfW = table.playingLength / 2 + 0.2;
  const halfH = table.playingWidth / 2 + 0.2;
  const tanV = Math.tan(((fov / 2) * Math.PI) / 180);
  const tanH = tanV * aspect;
  // Eğiklikte yakın kenar büyür: pay bırak
  const dist = Math.max(halfW / tanH, halfH / tanV) * 1.2;
  // 18° eğik: derinlik hissi verir, masa yine bütünüyle görünür
  const tilt = (18 * Math.PI) / 180;
  return {
    position: [0, dist * Math.cos(tilt), dist * Math.sin(tilt)],
    target: [0, 0, 0],
  };
}
