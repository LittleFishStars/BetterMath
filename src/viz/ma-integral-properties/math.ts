/**
 * 定积分的性质与中值定理 —— 纯数学（不碰 DOM）
 *
 * f(x) = 0.5 + 0.8x + 0.3·sin 2x，在 [0, 3] 上严格递增（f′ = 0.8 + 0.6cos 2x ≥ 0.2 > 0），
 * 所以最小值取在左端、最大值取在右端，中值点 ξ 唯一。
 *
 *   F(x) = 0.5x + 0.4x² − 0.15cos 2x + 0.15，  F(0) = 0
 *   ∫₀³ f = F(3) = 5.105974…，平均值 μ = 1.701991…，ξ ≈ 1.326413（二分求得）
 *
 * 三个数都能手算核对：F(3) − F(0) = 1.5 + 3.6 − 0.15cos 6 + 0.15 = 5.25 − 0.1440 = 5.1060。
 */

export const A = 0;
export const B = 3;

export const f = (x: number): number => 0.5 + 0.8 * x + 0.3 * Math.sin(2 * x);

/** 原函数（取 F(0)=0） */
export const F = (x: number): number => 0.5 * x + 0.4 * x * x - 0.15 * Math.cos(2 * x) + 0.15;

/** 整段定积分 */
export const INTEGRAL = F(B) - F(A);

/** 平均值（等面积矩形的高度） */
export const MEAN = INTEGRAL / (B - A);

/** 区间上的最小值 / 最大值：f 单调递增，直接取端点 */
export const MIN = f(A);
export const MAX = f(B);

/** 等面积矩形的面积：高 h、宽 b − a */
export const rectArea = (h: number): number => h * (B - A);

/** 矩形与曲边梯形之差（正负都算） */
export const gap = (h: number): number => rectArea(h) - INTEGRAL;

/**
 * 解 f(ξ) = h。
 *
 * f 在 [A, B] 上严格递增，二分 60 次后误差 < 1e-15。
 * 若 h 不在 [MIN, MAX] 内则无解，返回 null。
 */
export function solveLevel(h: number): number | null {
  if (h < MIN - 1e-12 || h > MAX + 1e-12) return null;
  let lo = A;
  let hi = B;
  for (let i = 0; i < 60; i += 1) {
    const mid = (lo + hi) / 2;
    if (f(mid) < h) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** 中值点 ξ */
export const XI = solveLevel(MEAN) ?? 0;