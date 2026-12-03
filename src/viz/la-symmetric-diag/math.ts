/**
 * 实对称矩阵的正交对角化 —— 纯数学
 *
 * 实对称矩阵 A 的特征值全为实数，且不同特征值的特征向量正交。
 * 主轴定理：二次型 xᵀAx = c 的图像是椭圆（或双曲线），
 * 主轴方向就是特征向量方向，半轴长与 1/√λ 相关。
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

export function apply(m: Mat2, v: Vec2): Vec2 {
  return { x: m.a * v.x + m.b * v.y, y: m.c * v.x + m.d * v.y };
}

export function normalize(v: Vec2): Vec2 {
  const n = Math.hypot(v.x, v.y) || 1;
  return { x: v.x / n, y: v.y / n };
}

/** 实对称矩阵 A 的特征分解（2×2） */
export interface Eigen {
  l1: number;
  l2: number;
  v1: Vec2;
  v2: Vec2;
  /** v1 的极角，用于旋转画面到主轴 */
  theta: number;
}

export function eigen(m: Mat2): Eigen {
  const { a, b, d } = m;
  const tr = a + d;
  const det = a * d - b * b;
  const disc = Math.sqrt(Math.max(0, (tr * tr) / 4 - det));
  const l1 = tr / 2 + disc;
  const l2 = tr / 2 - disc;

  let v1: Vec2;
  if (Math.abs(b) > 1e-9) {
    v1 = normalize({ x: l1 - d, y: b });
  } else {
    v1 = a >= d ? { x: 1, y: 0 } : { x: 0, y: 1 };
  }
  const v2: Vec2 = { x: -v1.y, y: v1.x };
  return { l1, l2, v1, v2, theta: Math.atan2(v1.y, v1.x) };
}

/** 二次型 xᵀAx 的值 */
export function quadraticForm(m: Mat2, v: Vec2): number {
  return v.x * (m.a * v.x + m.b * v.y) + v.y * (m.c * v.x + m.d * v.y);
}

/**
 * 二次型 xᵀAx = c 的椭圆轮廓上的点。
 * 参数化：沿特征向量方向，半轴长 sqrt(c / λ)（λ > 0 时）。
 */
export function ellipsePoints(m: Mat2, c: number, segments = 160): Vec2[] {
  const e = eigen(m);
  const rx = Math.sqrt(Math.abs(c / e.l1));
  const ry = Math.sqrt(Math.abs(c / e.l2));
  return Array.from({ length: segments + 1 }, (_, i) => {
    const angle = (i / segments) * Math.PI * 2;
    const local = { x: rx * Math.cos(angle), y: ry * Math.sin(angle) };
    // 从特征基换回标准基
    return {
      x: e.v1.x * local.x + e.v2.x * local.y,
      y: e.v1.y * local.x + e.v2.y * local.y,
    };
  });
}

/** 旋转一个点 */
export function rotate(v: Vec2, angle: number): Vec2 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return { x: v.x * c - v.y * s, y: v.x * s + v.y * c };
}
