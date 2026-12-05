/**
 * 坐标与坐标变换 · 纯数学
 *
 * 平移、旋转矩阵，同一个点在两套坐标下的换算。
 */

export type V2 = readonly [number, number];

export interface Mat2 {
  /** 列优先的 2×2 旋转矩阵元素 */
  a: number;
  b: number;
  c: number;
  d: number;
}

/** 旋转矩阵 R(θ)，列优先：col0 = (cosθ, sinθ) */
export function rotation(theta: number): Mat2 {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  return { a: c, b: s, c: -s, d: c };
}

/** M·v */
export const apply = (m: Mat2, v: V2): V2 => [m.a * v[0] + m.c * v[1], m.b * v[0] + m.d * v[1]];

/** 平移：p + o */
export const shift = (p: V2, o: V2): V2 => [p[0] + o[0], p[1] + o[1]];

/** 复合：先旋转再平移（世界坐标 = R·局部 + o） */
export const toWorld = (p: V2, theta: number, o: V2): V2 => shift(apply(rotation(theta), p), o);

/** 反变换：世界 → 局部 = R(-θ)·(p − o) */
export function toLocal(p: V2, theta: number, o: V2): V2 {
  const q: V2 = [p[0] - o[0], p[1] - o[1]];
  return apply(rotation(-theta), q);
}

/** 把数值写成不带负零的定点字符串 */
export const fmt = (value: number, digits = 2): string => {
  const v = Math.abs(value) < 5e-3 ? 0 : value;
  return v.toFixed(digits);
};

export const tuple = (p: V2, digits = 2): string => `(${fmt(p[0], digits)}, ${fmt(p[1], digits)})`;

/** 一个局部「L 形」参照物：不旋转就是坐标轴本身的样子 */
export function lShape(step = 0.9): readonly V2[] {
  return [
    [0, 0],
    [2.6, 0],
    [2.6, step],
    [step, step],
    [step, 2.2],
  ];
}