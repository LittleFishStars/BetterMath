/**
 * 2×2 实矩阵的对角化（纯数学，不碰 DOM）
 *
 * 这一页只用到 2×2：特征方程是二次的，判别式
 *   Δ = (a − d)² + 4bc
 * 的符号直接决定「有几个实特征方向」。
 *   Δ > 0：两个不同实特征值 → 一定可对角化
 *   Δ = 0：一个实特征值；只有 A = λI 时特征空间才是二维
 *   Δ < 0：没有实特征方向 → 在 R 上不可对角化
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

export const IDENTITY: Mat2 = mat(1, 0, 0, 1);

export function apply(m: Mat2, v: Vec2): Vec2 {
  return { x: m.a * v.x + m.b * v.y, y: m.c * v.x + m.d * v.y };
}

export function multiply(m: Mat2, n: Mat2): Mat2 {
  return {
    a: m.a * n.a + m.b * n.c,
    b: m.a * n.b + m.b * n.d,
    c: m.c * n.a + m.d * n.c,
    d: m.c * n.b + m.d * n.d,
  };
}

/** 矩阵幂：n = 0 给单位阵 */
export function power(m: Mat2, n: number): Mat2 {
  let out = IDENTITY;
  for (let i = 0; i < n; i += 1) out = multiply(out, m);
  return out;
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

export function rotate(v: Vec2, angle: number): Vec2 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return { x: v.x * c - v.y * s, y: v.x * s + v.y * c };
}

export function normalize(v: Vec2): Vec2 {
  const length = Math.hypot(v.x, v.y) || 1;
  return { x: v.x / length, y: v.y / length };
}

/** 单位圆上的采样点（画像椭圆用） */
export function circlePoints(steps = 160): Vec2[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const angle = (i / steps) * Math.PI * 2;
    return { x: Math.cos(angle), y: Math.sin(angle) };
  });
}

/** 特征多项式 λ² − tr λ + det 的判别式 */
export function discriminant(m: Mat2): number {
  return (m.a - m.d) ** 2 + 4 * m.b * m.c;
}

export interface RealEigen {
  l1: number;
  l2: number;
  v1: Vec2;
  v2: Vec2;
}

/** 特征向量：解 (A − λI)v = 0，退化情况单独取坐标轴 */
function eigenvector(m: Mat2, lambda: number): Vec2 {
  if (Math.abs(m.b) > 1e-9) return normalize({ x: m.b, y: lambda - m.a });
  if (Math.abs(m.c) > 1e-9) return normalize({ x: lambda - m.d, y: m.c });
  return Math.abs(lambda - m.a) < 1e-9 ? { x: 1, y: 0 } : { x: 0, y: 1 };
}

/** 实特征值；判别式为负时返回 null（没有实特征方向） */
export function eigen(m: Mat2): RealEigen | null {
  const disc = discriminant(m);
  if (disc < -1e-9) return null;
  const root = Math.sqrt(Math.max(0, disc));
  const l1 = (m.a + m.d) / 2 + root / 2;
  const l2 = (m.a + m.d) / 2 - root / 2;
  return { l1, l2, v1: eigenvector(m, l1), v2: eigenvector(m, l2) };
}

export type DiagReason = 'distinct' | 'scalar' | 'defective' | 'complex';

export interface DiagInfo {
  /** 在 R 上是否可对角化 */
  ok: boolean;
  reason: DiagReason;
  disc: number;
}

export function diagonalizable(m: Mat2): DiagInfo {
  const disc = discriminant(m);
  if (disc > 1e-9) return { ok: true, reason: 'distinct', disc };
  if (disc < -1e-9) return { ok: false, reason: 'complex', disc };
  // 判别式为 0：特征值只有一个，特征空间维数 ≤ 1；
  // 只有当矩阵本身就是数乘时，每个方向才是特征向量
  const scalar =
    Math.abs(m.a - m.d) < 1e-9 && Math.abs(m.b) < 1e-9 && Math.abs(m.c) < 1e-9;
  return { ok: scalar, reason: scalar ? 'scalar' : 'defective', disc };
}

/** 剪切矩阵 [[1, 1], [0, 1]]，它的 n 次幂是 [[1, n], [0, 1]] */
export const SHEAR: Mat2 = mat(1, 1, 0, 1);
