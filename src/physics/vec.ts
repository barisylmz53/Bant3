/** Değiştirilemez 2D/3D vektörler ve yardımcılar. Birimden bağımsızdır. */
export interface Vec2 {
  readonly x: number;
  readonly y: number;
}

export interface Vec3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export const vec2 = (x: number, y: number): Vec2 => ({ x, y });
export const vec3 = (x: number, y: number, z: number): Vec3 => ({ x, y, z });

export const ZERO2: Vec2 = Object.freeze(vec2(0, 0));
export const ZERO3: Vec3 = Object.freeze(vec3(0, 0, 0));

export const add = (a: Vec2, b: Vec2): Vec2 => vec2(a.x + b.x, a.y + b.y);
export const sub = (a: Vec2, b: Vec2): Vec2 => vec2(a.x - b.x, a.y - b.y);
export const scale = (a: Vec2, s: number): Vec2 => vec2(a.x * s, a.y * s);
export const dot = (a: Vec2, b: Vec2): number => a.x * b.x + a.y * b.y;
export const length = (a: Vec2): number => Math.hypot(a.x, a.y);

/** Birim vektör. Sıfır vektör için sıfır döner (NaN üretmez). */
export const normalize = (a: Vec2): Vec2 => {
  const l = length(a);
  return l === 0 ? ZERO2 : vec2(a.x / l, a.y / l);
};

/** Açıdan (radyan, +x ekseninden saat yönünün tersine) birim vektör. */
export const fromAngle = (rad: number): Vec2 => vec2(Math.cos(rad), Math.sin(rad));
