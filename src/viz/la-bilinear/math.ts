/**
 * 双线性函数与度量矩阵（纯数学，不碰 DOM）
 *
 * 双线性形式 B(u, v) 对两个变量各是线性的：固定一个，另一个就是线性函数。
 * 给定一组基，B 由度量矩阵 A 完全确定：B(u, v) = uᵀ A v，
 * 其中 A 的第 (i,j) 元是 B(eᵢ, eⱼ)。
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

export function vec(x: number, y: number): Vec2 {
  return { x, y };
}

/** 一般 2×2 度量矩阵（不必对称）：B(u,v) = uᵀ A v */
export function bilinear(A: Mat2, u: Vec2, v: Vec2): number {
  return u.x * (A.a * v.x + A.b * v.y) + u.y * (A.c * v.x + A.d * v.y);
}

/** 度量矩阵的 (i,j) 元：B(eᵢ, eⱼ) */
export function matrixEntry(A: Mat2, i: 0 | 1, j: 0 | 1): number {
  const rows = [A.a, A.b, A.c, A.d];
  return rows[i * 2 + j];
}

/** 固定 v，B(·, v) 是一个线性函数，其梯度（系数）是 A v */
export function leftFunctional(A: Mat2, v: Vec2): Vec2 {
  return {
    x: A.a * v.x + A.b * v.y,
    y: A.c * v.x + A.d * v.y,
  };
}

/** 固定 u，B(u, ·) 是一个线性函数，其系数是 Aᵀ u */
export function rightFunctional(A: Mat2, u: Vec2): Vec2 {
  return {
    x: A.a * u.x + A.c * u.y,
    y: A.b * u.x + A.d * u.y,
  };
}

/** 对称部分：B_sym = (A + Aᵀ)/2 */
export function symmetricPart(A: Mat2): Mat2 {
  return {
    a: A.a,
    b: (A.b + A.c) / 2,
    c: (A.b + A.c) / 2,
    d: A.d,
  };
}

/** 反对称部分：B_alt = (A - Aᵀ)/2 */
export function alternatingPart(A: Mat2): Mat2 {
  return {
    a: 0,
    b: (A.b - A.c) / 2,
    c: (A.c - A.b) / 2,
    d: 0,
  };
}

/** 二次形式 q(u) = B(u, u) 只由对称部分决定 */
export function quadratic(A: Mat2, u: Vec2): number {
  return bilinear(symmetricPart(A), u, u);
}

/** 标准内积对应的度量矩阵就是单位阵 */
export const IDENTITY: Mat2 = { a: 1, b: 0, c: 0, d: 1 };

/** 两个向量张成平行四边形的（有向）面积 = 行列式 */
export function signedArea(u: Vec2, v: Vec2): number {
  return u.x * v.y - u.y * v.x;
}
