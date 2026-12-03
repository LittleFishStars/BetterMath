/**
 * 有界线性算子与算子范数（纯数学，不碰 DOM）
 *
 * 2×2 矩阵 A 把单位圆映成椭圆：
 *   · 椭圆的两根半轴就是奇异值 σ₁ ≥ σ₂ ≥ 0，即 AᵀA 的两个特征值开方；
 *   · 算子范数 ‖A‖ = max_{‖x‖≤1} ‖Ax‖ = σ₁ —— 最大伸缩比；
 *   · 沿 u(θ) 方向的伸缩比是 ‖Au(θ)‖。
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

/** A = R(φ)·diag(s₁, s₂)：两个奇异值恰好是 s₁、s₂ */
export function fromSvd(s1: number, s2: number, phi: number): Mat2 {
  const c = Math.cos(phi);
  const s = Math.sin(phi);
  return { a: c * s1, b: -s * s2, c: s * s1, d: c * s2 };
}

export function apply(m: Mat2, v: Vec2): Vec2 {
  return { x: m.a * v.x + m.b * v.y, y: m.c * v.x + m.d * v.y };
}

/** 单位圆上的方向 */
export function direction(theta: number): Vec2 {
  return { x: Math.cos(theta), y: Math.sin(theta) };
}

/** 沿 θ 方向的伸缩比：‖Au‖ / ‖u‖ = ‖Au‖（u 是单位向量） */
export function stretchAt(m: Mat2, theta: number): number {
  const u = apply(m, direction(theta));
  return Math.hypot(u.x, u.y);
}

/** AᵀA 的特征值开方，降序 —— 即两个奇异值 */
export function singularValues(m: Mat2): [number, number] {
  const trace = m.a * m.a + m.b * m.b + m.c * m.c + m.d * m.d;
  const det = m.a * m.d - m.b * m.c;
  const disc = Math.sqrt(Math.max(0, trace * trace - 4 * det * det));
  const l1 = (trace + disc) / 2;
  const l2 = (trace - disc) / 2;
  return [Math.sqrt(Math.max(0, l1)), Math.sqrt(Math.max(0, l2))];
}

/** 单位圆在 A 下的像：椭圆的一圈采样点 */
export function imageOfUnitCircle(m: Mat2, count = 240): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let i = 0; i <= count; i += 1) {
    const v = apply(m, direction((i / count) * Math.PI * 2));
    out.push([v.x, v.y]);
  }
  return out;
}

/** 最大伸缩比所在的方向（σ₁ 对应的右奇异向量），用扫描找，够画图用 */
export function argMaxDirection(m: Mat2, steps = 720): number {
  let best = 0;
  let bestValue = -1;
  for (let i = 0; i < steps; i += 1) {
    const theta = (i / steps) * Math.PI * 2;
    const value = stretchAt(m, theta);
    if (value > bestValue) {
      bestValue = value;
      best = theta;
    }
  }
  return best;
}
