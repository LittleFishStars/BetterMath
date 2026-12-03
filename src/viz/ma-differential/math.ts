/**
 * 微分与线性近似：纯数学（不碰 DOM）
 *
 *   y = x² 在 x₀ 的切线：ℓ(x) = x₀² + 2x₀(x−x₀)
 *   误差：x² − ℓ(x) = (x−x₀)²  —— 二阶小量
 *
 *   √x 在 x₀ 的线性近似：√(x₀+Δx) ≈ √x₀ + Δx/(2√x₀)
 */

export const square = (x: number): number => x * x;

/** x² 在 x₀ 处的切线值 */
export function tangentSquare(x0: number, x: number): number {
  return x0 * x0 + 2 * x0 * (x - x0);
}

/** x² 与切线的差：恰好是 (x−x₀)² */
export function gapSquare(x0: number, x: number): number {
  return (x - x0) * (x - x0);
}

export const sqrt = (x: number): number => Math.sqrt(Math.max(0, x));

/** 微分的线性部分 dy = Δx / (2√x₀) */
export function sqrtLinear(x0: number, dx: number): number {
  return dx / (2 * Math.sqrt(x0));
}

/** 真实的增量 Δy = √(x₀+Δx) − √x₀ */
export function sqrtDelta(x0: number, dx: number): number {
  return sqrt(x0 + dx) - sqrt(x0);
}
