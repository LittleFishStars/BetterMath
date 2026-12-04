/**
 * 外代数（纯数学，不碰 DOM）
 *
 * 二维楔积：u ∧ v = u₁v₂ − u₂v₁ = 两个向量张成的有向平行四边形面积。
 *   · 反对称：v ∧ u = −(u ∧ v)
 *   · 退化：u ∧ u = 0（一个向量与自身张不成面）
 *   · 双线性：楔积对两个变量都线性
 *
 * 三维体积形式：dx ∧ dy ∧ dz 作用在三个向量上 = 三阶行列式 = 有向平行六面体体积。
 *   交换任意两个向量，体积变号；有两个向量相等，体积为 0。
 */

export type V2 = readonly [number, number];
export type V3 = readonly [number, number, number];

/** 二维楔积（有向面积） */
export function wedge2(u: V2, v: V2): number {
  return u[0] * v[1] - u[1] * v[0];
}

/** 三维楔积（三阶行列式，有向体积） */
export function wedge3(u: V3, v: V3, w: V3): number {
  return (
    u[0] * (v[1] * w[2] - v[2] * w[1]) -
    u[1] * (v[0] * w[2] - v[2] * w[0]) +
    u[2] * (v[0] * w[1] - v[1] * w[0])
  );
}

/** 固定长度的二维向量（用于滑杆取方向） */
export function dir2(theta: number, length: number): V2 {
  return [Math.cos(theta) * length, Math.sin(theta) * length];
}

/** 固定长度、绕 z 轴的二维向量提升到三维 x-y 平面 */
export function dir3(theta: number, length: number): V3 {
  return [Math.cos(theta) * length, Math.sin(theta) * length, 0];
}

/** 平行四边形四个顶点（原点 + u + u+v + v） */
export function parallelogram(u: V2, v: V2): V2[] {
  return [
    [0, 0],
    [u[0], u[1]],
    [u[0] + v[0], u[1] + v[1]],
    [v[0], v[1]],
  ];
}
