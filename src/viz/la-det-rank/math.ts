/**
 * 乘积的行列式与秩（纯数学，不碰 DOM）
 *
 * 两条事实：
 *   ① |AB| = |A|·|B|：行列式是「面积放大倍数」，复合两次就乘两次；
 *   ② rank(AB) = rank B − dim(ker A ∩ Im B)：被 A 吃掉的维数，
 *      正是 B 的像落进 ker A 的那一部分，于是 rank AB ≥ rank A + rank B − n。
 */

export interface Vec2 {
  x: number;
  y: number;
}

export interface Mat2 {
  a: number;
  b: number;
  c: number;
  d: number;
}

export const IDENTITY: Mat2 = { a: 1, b: 0, c: 0, d: 1 };

export const apply = (m: Mat2, v: Vec2): Vec2 => ({
  x: m.a * v.x + m.b * v.y,
  y: m.c * v.x + m.d * v.y,
});

/** 复合：先 q 后 p */
export const mul = (p: Mat2, q: Mat2): Mat2 => ({
  a: p.a * q.a + p.b * q.c,
  b: p.a * q.b + p.b * q.d,
  c: p.c * q.a + p.d * q.c,
  d: p.c * q.b + p.d * q.d,
});

export const det2 = (m: Mat2): number => m.a * m.d - m.b * m.c;

/** 秩：0（零阵）、1（退化）或 2 */
export function rank2(m: Mat2): number {
  if (Math.abs(det2(m)) > 1e-9) return 2;
  const nonzero = [m.a, m.b, m.c, m.d].some((value) => Math.abs(value) > 1e-9);
  return nonzero ? 1 : 0;
}

/** 线性插值：p=0 是单位阵，p=1 是目标 */
export function blend(m: Mat2, p: number): Mat2 {
  return {
    a: 1 + (m.a - 1) * p,
    b: m.b * p,
    c: m.c * p,
    d: 1 + (m.d - 1) * p,
  };
}

export const unit = (theta: number): Vec2 => ({ x: Math.cos(theta), y: Math.sin(theta) });

/** 到方向 u 上的正交投影 uuᵀ */
export function projection(theta: number): Mat2 {
  const u = unit(theta);
  return { a: u.x * u.x, b: u.x * u.y, c: u.x * u.y, d: u.y * u.y };
}

/** 投影到 x 轴：ker = y 轴 */
export const PROJECT_X: Mat2 = { a: 1, b: 0, c: 0, d: 0 };

/** 单位正方形的四个角（逆时针） */
export const SQUARE: readonly Vec2[] = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
];

export const polygonOf = (m: Mat2): [number, number][] =>
  SQUARE.map((v) => {
    const p = apply(m, v);
    return [p.x, p.y];
  });

/** 单位圆的像 */
export const projectedCircle = (m: Mat2, segments = 160): [number, number][] =>
  Array.from({ length: segments + 1 }, (_, i) => {
    const t = (i / segments) * Math.PI * 2;
    const p = apply(m, { x: Math.cos(t), y: Math.sin(t) });
    return [p.x, p.y];
  });
