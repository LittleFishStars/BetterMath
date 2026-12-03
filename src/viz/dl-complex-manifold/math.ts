/**
 * 复流形与近复结构 —— 纯数学，不碰 DOM。
 *
 * 近复结构 J 是切空间上的线性映射，满足 J² = −I：它「乘 i」。
 * 标准例子是复平面 ℂ 上「乘以 i」，在实坐标 (x, y) 下就是逆时针旋转 90°。
 *
 * 全纯映射的微分与 J 交换（复线性），这等价于 Cauchy–Riemann 方程。
 * 本模块给出：标准 J、f(z)=z² 的实实现与雅可比，以及 dF∘J = J∘dF 的数值核验。
 */

export type V2 = readonly [number, number];

/** 标准近复结构 J：逆时针旋转 90°（乘 i）。J² = −I。 */
export function applyJ(v: V2): V2 {
  return [-v[1], v[0]];
}

/** J 的矩阵表示（列向量是 J e₁、J e₂） */
export const J_MATRIX = {
  a: 0,
  b: -1,
  c: 1,
  d: 0,
} as const;

/** 全纯映射 f(z) = z² 的实实现：F(x, y) = (x² − y², 2xy)。 */
export function fSquared(p: V2): V2 {
  const [x, y] = p;
  return [x * x - y * y, 2 * x * y];
}

/** F 在 (x, y) 处的雅可比矩阵（2×2）。 */
export function jacobianOf(p: V2): { a: number; b: number; c: number; d: number } {
  const [x, y] = p;
  return { a: 2 * x, b: -2 * y, c: 2 * y, d: 2 * x };
}

/** 矩阵 × 向量。 */
export function matVec(
  m: { a: number; b: number; c: number; d: number },
  v: V2,
): V2 {
  return [m.a * v[0] + m.b * v[1], m.c * v[0] + m.d * v[1]];
}

/** F 的微分 dF_p(v) = J_p · v。 */
export function dF(p: V2, v: V2): V2 {
  return matVec(jacobianOf(p), v);
}

/**
 * Cauchy–Riemann 核验：全纯映射的微分是复线性的，即 dF∘J = J∘dF。
 * 对给定 p 与切向量 v，比较 dF(Jv) 与 J(dF(v))，返回两点距离。
 * 精确成立时应为 0。
 */
export function crError(p: V2, v: V2): number {
  const lhs = dF(p, applyJ(v));
  const rhs = applyJ(dF(p, v));
  return Math.hypot(lhs[0] - rhs[0], lhs[1] - rhs[1]);
}

/** 单位圆采样（全纯映射把圆映成圆/曲线用） */
export function unitCircle(steps = 120): V2[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = (i / steps) * Math.PI * 2;
    return [Math.cos(a), Math.sin(a)] as const;
  });
}
