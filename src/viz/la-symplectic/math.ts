/**
 * 辛空间（纯数学，不碰 DOM）
 *
 * 辛形式 ω 是一个反对称、非退化的双线性形式。在二维标准辛空间里，
 * ω(u, v) = u₁v₂ − u₂v₁ 正是两个向量张成平行四边形的有向面积。
 *
 * 三条核心性质：
 *   · 反对称   ω(v, u) = −ω(u, v)
 *   · 交错     ω(u, u) = 0
 *   · 面积守恒  辛变换保持 ω，即保持有向面积
 */

export interface Vec2 {
  x: number;
  y: number;
}

export function vec(x: number, y: number): Vec2 {
  return { x, y };
}

/** 标准辛形式：u₁v₂ − u₂v₁，即 u、v 张成平行四边形的有向面积 */
export function symplectic(u: Vec2, v: Vec2): number {
  return u.x * v.y - u.y * v.x;
}

/** 有向面积 = 行列式 = ω(u, v) */
export function signedArea(u: Vec2, v: Vec2): number {
  return symplectic(u, v);
}

/** 反对称性验证：ω(v, u) = −ω(u, v) */
export function swapped(u: Vec2, v: Vec2): number {
  return symplectic(v, u);
}

/** 交变性：ω(u, u) = 0 */
export function selfPair(u: Vec2): number {
  return symplectic(u, u);
}

/** 单位辛矩阵 J = [[0, -1], [1, 0]]：把向量逆时针转 90° */
export function jay(u: Vec2): Vec2 {
  return { x: -u.y, y: u.x };
}

/** ω(u, v) = u · Jᵀ v = ⟨Ju, v⟩ 的几何解释：Ju 垂直于 u */
export function viaJ(u: Vec2, v: Vec2): number {
  const ju = jay(u);
  return ju.x * v.x + ju.y * v.y;
}

/** 平行四边形四个顶点 */
export function parallelogram(u: Vec2, v: Vec2): Vec2[] {
  return [
    { x: 0, y: 0 },
    { x: u.x, y: u.y },
    { x: u.x + v.x, y: u.y + v.y },
    { x: v.x, y: v.y },
  ];
}

/** 线性变换（矩阵按列）作用于向量 */
export function applyMat(a: number, b: number, c: number, d: number, v: Vec2): Vec2 {
  return { x: a * v.x + b * v.y, y: c * v.x + d * v.y };
}

/** 矩阵行列式：辛变换要求 det = 1 */
export function det(a: number, b: number, c: number, d: number): number {
  return a * d - b * c;
}

/**
 * 辛变换是保持 ω 的线性变换：ω(Tu, Tv) = ω(u, v)。
 * 对 2×2 矩阵，这等价于 det T = 1（保面积）。
 */
export function preservesArea(a: number, b: number, c: number, d: number, u: Vec2, v: Vec2): boolean {
  const tu = applyMat(a, b, c, d, u);
  const tv = applyMat(a, b, c, d, v);
  return Math.abs(symplectic(tu, tv) - symplectic(u, v)) < 1e-9;
}

/** 由角度构造一个保面积的旋转变换（辛变换的特例） */
export function rotation(theta: number): { a: number; b: number; c: number; d: number } {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  return { a: c, b: -s, c: s, d: c };
}
