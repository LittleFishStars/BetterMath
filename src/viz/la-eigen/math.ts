/**
 * 2×2 实对称矩阵的特征分解（纯数学，不碰 DOM）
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

export const IDENTITY: Mat2 = { a: 1, b: 0, c: 0, d: 1 };

/** 对称矩阵 [[a, b], [b, d]] */
export function symmetric(a: number, b: number, d: number): Mat2 {
  return { a, b, c: b, d };
}

export function apply(m: Mat2, v: Vec2): Vec2 {
  return { x: m.a * v.x + m.b * v.y, y: m.c * v.x + m.d * v.y };
}

/** 两个矩阵线性插值：p=0 是单位阵，p=1 是 m */
export function blend(m: Mat2, p: number): Mat2 {
  return {
    a: 1 + (m.a - 1) * p,
    b: m.b * p,
    c: m.c * p,
    d: 1 + (m.d - 1) * p,
  };
}

export interface Eigen {
  l1: number;
  l2: number;
  v1: Vec2;
  v2: Vec2;
  /** v1 的极角 */
  theta: number;
}

/**
 * 对称矩阵的特征值/特征向量。
 *
 * [[a,b],[b,d]]：tr = a+d，det = ad−b²，判别式 = ((a−d)/2)² + b²。
 * b = 0 时退化为坐标轴方向，单独处理，避免除以 0。
 */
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

export function normalize(v: Vec2): Vec2 {
  const length = Math.hypot(v.x, v.y) || 1;
  return { x: v.x / length, y: v.y / length };
}

/** 逆时针旋转 */
export function rotate(v: Vec2, angle: number): Vec2 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return { x: v.x * c - v.y * s, y: v.x * s + v.y * c };
}

/** 单位圆上采样（供变换后画椭圆） */
export function circlePoints(segments = 180): Vec2[] {
  return Array.from({ length: segments + 1 }, (_, i) => {
    const angle = (i / segments) * Math.PI * 2;
    return { x: Math.cos(angle), y: Math.sin(angle) };
  });
}

/** 2×2 对称矩阵的迹与行列式 */
export function invariants(m: Mat2): { trace: number; det: number } {
  return { trace: m.a + m.d, det: m.a * m.d - m.b * m.c };
}
