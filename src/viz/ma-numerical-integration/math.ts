/**
 * 数值积分 —— 纯数学（不碰 DOM）
 *
 * 被积函数取 cos x 在 [0, π/2] 上，精确值正好是 1 —— 误差一眼能看明白。
 *
 *   梯形法 Tₙ：把曲线当折线。误差 ∝ n⁻²，
 *     T₂ = 0.948059（差 5.19e-2），T₈ = 0.996785（3.21e-3），T₆₄ = 0.999950（5.02e-5）。
 *   抛物线法 Sₙ（Simpson，n 必须是偶数）：每两段用一条抛物线贴合。误差 ∝ n⁻⁴，
 *     S₂ = 1.002280（2.28e-3），S₈ = 1.0000083（8.30e-6），S₆₄ = 1.000000002（2.02e-9）。
 *
 * 每把 n 翻一倍，梯形误差降到 1/4，抛物线误差降到 1/16 —— 双对数坐标里是两条斜率
 * 为 −2 与 −4 的直线。
 */

export const A = 0;
export const B = Math.PI / 2;

/** 被积函数 */
export const integrand = (x: number): number => Math.cos(x);

/** 精确值 ∫₀^{π/2} cos x dx = 1 */
export const EXACT = 1;

/** 复合梯形法 */
export function trapezoid(n: number): number {
  const h = (B - A) / n;
  let sum = (integrand(A) + integrand(B)) / 2;
  for (let i = 1; i < n; i += 1) sum += integrand(A + i * h);
  return sum * h;
}

/** 复合抛物线法（Simpson，n 取偶数） */
export function simpson(n: number): number {
  const m = n % 2 === 0 ? Math.max(2, n) : n + 1;
  const h = (B - A) / m;
  let sum = integrand(A) + integrand(B);
  for (let i = 1; i < m; i += 1) sum += integrand(A + i * h) * (i % 2 === 0 ? 2 : 4);
  return (sum * h) / 3;
}

export const trapError = (n: number): number => Math.abs(trapezoid(n) - EXACT);
export const simpsonError = (n: number): number => Math.abs(simpson(n) - EXACT);

/** 双对数图上用的离散节点 */
export const NODES = [1, 2, 4, 8, 16, 32, 64];

/** 一段子区间上的抛物线（Simpson 用的那条），t ∈ [-1, 1] */
export function parabolaAt(x0: number, x1: number, t: number): number {
  const xm = (x0 + x1) / 2;
  const y0 = integrand(x0);
  const ym = integrand(xm);
  const y1 = integrand(x1);
  return (y0 * t * (t - 1)) / 2 + ym * (1 - t * t) + (y1 * t * (t + 1)) / 2;
}

/** 梯形法用的那条弦在 x 处的高度 */
export function chordValue(x0: number, x1: number, x: number): number {
  const t = (x - x0) / (x1 - x0 || 1);
  return integrand(x0) + (integrand(x1) - integrand(x0)) * t;
}
