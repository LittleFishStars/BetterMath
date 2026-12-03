/**
 * 核、值域与不变子空间（纯数学，不碰 DOM）
 *
 * 2×2 矩阵把平面映到平面：
 *   · rank = 2：核是 {0}，像是整个平面；
 *   · rank = 1：核是一条过原点的直线（被压成 0），像也是一条直线；
 *   · rank = 0：整个平面都被压成 0。
 *
 * 秩－零化度定理：dim ker A + dim im A = 2。
 */
export interface Mat2 {
  a: number;
  b: number;
  c: number;
  d: number;
}

export interface Vec2 {
  x: number;
  y: number;
}

export const mat = (a: number, b: number, c: number, d: number): Mat2 => ({ a, b, c, d });

export function apply(m: Mat2, v: Vec2): Vec2 {
  return { x: m.a * v.x + m.b * v.y, y: m.c * v.x + m.d * v.y };
}

/** 两个矩阵线性插值：p = 0 是单位阵，p = 1 是 m */
export function blend(m: Mat2, p: number): Mat2 {
  return {
    a: 1 + (m.a - 1) * p,
    b: m.b * p,
    c: m.c * p,
    d: 1 + (m.d - 1) * p,
  };
}

export function normalize(v: Vec2): Vec2 {
  const length = Math.hypot(v.x, v.y) || 1;
  return { x: v.x / length, y: v.y / length };
}

export function rank(m: Mat2): 0 | 1 | 2 {
  const det = m.a * m.d - m.b * m.c;
  if (Math.abs(det) > 1e-9) return 2;
  const any = Math.max(Math.abs(m.a), Math.abs(m.b), Math.abs(m.c), Math.abs(m.d));
  return any > 1e-9 ? 1 : 0;
}

/** 核的一条基向量（rank ≤ 1 时有意义；rank 0 返回 null） */
export function kernelBasis(m: Mat2): Vec2 | null {
  if (rank(m) === 0) return null;
  if (Math.hypot(m.a, m.b) > 1e-9) return normalize({ x: m.b, y: -m.a });
  if (Math.hypot(m.c, m.d) > 1e-9) return normalize({ x: m.d, y: -m.c });
  return null;
}

/** 像的一条基向量（rank ≥ 1 时取第一个非零列） */
export function imageBasis(m: Mat2): Vec2 | null {
  if (Math.hypot(m.a, m.c) > 1e-9) return normalize({ x: m.a, y: m.c });
  if (Math.hypot(m.b, m.d) > 1e-9) return normalize({ x: m.b, y: m.d });
  return null;
}

/** 正交投影到方向 θ 上的矩阵 u uᵀ，u = (cos θ, sin θ) */
export function projection(theta: number): Mat2 {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  return { a: c * c, b: c * s, c: c * s, d: s * s };
}

/** P_θ v = (v · u) u */
export function project(v: Vec2, theta: number): Vec2 {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const k = v.x * c + v.y * s;
  return { x: k * c, y: k * s };
}

/** 过原点的直线 W = span(cos θ, sin θ) 与 A(W) 的夹角（0..π/2） */
export function invariantAngle(m: Mat2, theta: number): number {
  const w = { x: Math.cos(theta), y: Math.sin(theta) };
  const aw = apply(m, w);
  const cross = w.x * aw.y - w.y * aw.x;
  const dot = w.x * aw.x + w.y * aw.y;
  const angle = Math.atan2(Math.abs(cross), Math.abs(dot));
  return Math.min(angle, Math.PI - angle);
}

/** 夹角小到可以认为重合：W 是不变子空间 */
export function isInvariant(m: Mat2, theta: number): boolean {
  return invariantAngle(m, theta) < 2e-3;
}
