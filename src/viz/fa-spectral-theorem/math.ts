/**
 * 自伴算子的谱定理 —— 纯数学（不碰 DOM）
 *
 * 有限维模型：实对称矩阵 A 就是自伴算子。正交对角化给出
 *   A = λ₁P₁ + λ₂P₂
 * 其中 Pᵢ = vᵢvᵢᵀ 是到特征方向的正交投影。这正是离散谱下投影值测度
 * 的积分 A = ∫ λ dE(λ)：E 在每个特征值处取投影 Pᵢ，积分退化成有限和。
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

/** 对称矩阵 [[a, b], [b, d]] */
export const symmetric = (a: number, b: number, d: number): Mat2 => ({ a, b, c: b, d });

export const IDENTITY: Mat2 = { a: 1, b: 0, c: 0, d: 1 };

export const apply = (m: Mat2, v: Vec2): Vec2 => ({
  x: m.a * v.x + m.b * v.y,
  y: m.c * v.x + m.d * v.y,
});

export const dot = (u: Vec2, v: Vec2): number => u.x * v.x + u.y * v.y;

export const scale = (v: Vec2, s: number): Vec2 => ({ x: v.x * s, y: v.y * s });

export const add = (u: Vec2, v: Vec2): Vec2 => ({ x: u.x + v.x, y: u.y + v.y });

export const normalize = (v: Vec2): Vec2 => {
  const n = Math.hypot(v.x, v.y) || 1;
  return { x: v.x / n, y: v.y / n };
};

export interface Eigen {
  l1: number;
  l2: number;
  v1: Vec2;
  v2: Vec2;
  theta: number;
}

/** 2×2 实对称矩阵的正交对角化 */
export function eigen(m: Mat2): Eigen {
  const { a, b, d } = m;
  const tr = a + d;
  const det = a * d - b * b;
  const disc = Math.sqrt(Math.max(0, (tr * tr) / 4 - det));
  const l1 = tr / 2 + disc;
  const l2 = tr / 2 - disc;

  let v1: Vec2;
  if (Math.abs(b) > 1e-9) v1 = normalize({ x: l1 - d, y: b });
  else v1 = a >= d ? { x: 1, y: 0 } : { x: 0, y: 1 };

  const v2: Vec2 = { x: -v1.y, y: v1.x };
  return { l1, l2, v1, v2, theta: Math.atan2(v1.y, v1.x) };
}

/** 到单位方向 v 的秩一投影矩阵 P = v vᵀ */
export function projection(v: Vec2): Mat2 {
  const u = normalize(v);
  return { a: u.x * u.x, b: u.x * u.y, c: u.x * u.y, d: u.y * u.y };
}

export const scaleMat = (m: Mat2, s: number): Mat2 => ({
  a: m.a * s,
  b: m.b * s,
  c: m.c * s,
  d: m.d * s,
});

export const addMat = (m: Mat2, n: Mat2): Mat2 => ({
  a: m.a + n.a,
  b: m.b + n.b,
  c: m.c + n.c,
  d: m.d + n.d,
});

export const subMat = (m: Mat2, n: Mat2): Mat2 => ({
  a: m.a - n.a,
  b: m.b - n.b,
  c: m.c - n.c,
  d: m.d - n.d,
});

export const frobenius = (m: Mat2): number => Math.hypot(m.a, m.b, m.c, m.d);

export const blendMat = (m: Mat2, n: Mat2, s: number): Mat2 => ({
  a: m.a + (n.a - m.a) * s,
  b: m.b + (n.b - m.b) * s,
  c: m.c + (n.c - m.c) * s,
  d: m.d + (n.d - m.d) * s,
});

export interface Spectral {
  l1: number;
  l2: number;
  v1: Vec2;
  v2: Vec2;
  p1: Mat2;
  p2: Mat2;
  /** λ₁P₁ + λ₂P₂ */
  reconstructed: Mat2;
  /** ‖A − (λ₁P₁ + λ₂P₂)‖_F */
  residual: number;
}

/** 谱分解：A = λ₁P₁ + λ₂P₂ */
export function spectral(m: Mat2): Spectral {
  const e = eigen(m);
  const p1 = projection(e.v1);
  const p2 = projection(e.v2);
  const reconstructed = addMat(scaleMat(p1, e.l1), scaleMat(p2, e.l2));
  return {
    l1: e.l1,
    l2: e.l2,
    v1: e.v1,
    v2: e.v2,
    p1,
    p2,
    reconstructed,
    residual: frobenius(subMat(m, reconstructed)),
  };
}

/** 单位圆上的采样点（首尾闭合） */
export function circlePoints(segments = 160): Vec2[] {
  return Array.from({ length: segments + 1 }, (_, i) => {
    const angle = (i / segments) * Math.PI * 2;
    return { x: Math.cos(angle), y: Math.sin(angle) };
  });
}

/** 矩阵作用在一组点上 */
export const applyMany = (m: Mat2, points: readonly Vec2[]): Vec2[] =>
  points.map((point) => apply(m, point));
