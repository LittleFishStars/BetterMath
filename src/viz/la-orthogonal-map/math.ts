/**
 * 正交变换与正交矩阵 —— 纯数学
 *
 * 正交变换保持长度与夹角：旋转、反射都是正交变换。
 * 正交矩阵 Q 满足 QᵀQ = I，det Q = ±1。
 */
export interface Vec2 {
  x: number;
  y: number;
}

/** 逆时针旋转 θ 的矩阵 */
export function rotationMatrix(theta: number): { a: number; b: number; c: number; d: number } {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  return { a: c, b: -s, c: s, d: c };
}

/** 关于「与 x 轴成 φ 角的直线」的反射矩阵 */
export function reflectionMatrix(phi: number): { a: number; b: number; c: number; d: number } {
  const c = Math.cos(2 * phi);
  const s = Math.sin(2 * phi);
  return { a: c, b: s, c: s, d: -c };
}

/** 矩阵作用在向量上 */
export function apply(m: { a: number; b: number; c: number; d: number }, v: Vec2): Vec2 {
  return { x: m.a * v.x + m.b * v.y, y: m.c * v.x + m.d * v.y };
}

export const dot = (a: Vec2, b: Vec2): number => a.x * b.x + a.y * b.y;
export const norm = (a: Vec2): number => Math.hypot(a.x, a.y);

/** 验证矩阵正交：QᵀQ = I */
export function isOrthogonal(m: { a: number; b: number; c: number; d: number }): boolean {
  // 列向量点积
  const c1 = { x: m.a, y: m.c };
  const c2 = { x: m.b, y: m.d };
  const unit = Math.abs(dot(c1, c1) - 1) < 1e-9 && Math.abs(dot(c2, c2) - 1) < 1e-9;
  const perp = Math.abs(dot(c1, c2)) < 1e-9;
  return unit && perp;
}

/** 行列式 */
export function det(m: { a: number; b: number; c: number; d: number }): number {
  return m.a * m.d - m.b * m.c;
}

/** 两向量夹角（弧度） */
export function angleBetween(a: Vec2, b: Vec2): number {
  const denom = norm(a) * norm(b);
  if (denom < 1e-12) return 0;
  const c = Math.min(1, Math.max(-1, dot(a, b) / denom));
  return Math.acos(c);
}
