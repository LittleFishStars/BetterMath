/**
 * 无穷小的阶（纯数学，不碰 DOM）
 *
 * 三个 x→0⁺ 时的无穷小：
 *
 *   x²        —— 衰减最快
 *   |x ln x|  —— 居中（ln x 发散，但发散得比任何负幂慢）
 *   x         —— 衰减最慢
 *
 * 判阶看比值：f/g → 0 说明 f 比 g 高阶；f/g → ∞ 说明 f 比 g 低阶。
 *
 *   x² / (x ln x) = x / ln x → 0⁻        ⇒ x² 是比 x ln x 高阶的无穷小
 *   (x ln x) / x  = ln x    → −∞         ⇒ x ln x 是比 x 低阶的无穷小
 */

export const absXLogX = (x: number): number => Math.abs(x * Math.log(x));

/** x² / |x ln x| = x / |ln x|，x→0 时趋于 0 */
export const squareOverXLogX = (x: number): number => x / Math.abs(Math.log(x));

/** |x ln x| / x = |ln x|，x→0 时趋于 +∞ */
export const xLogXOverX = (x: number): number => Math.abs(Math.log(x));

/** 双对数坐标里 |x ln x| 的纵坐标：log|f| = log x + log|ln x| */
export function logAbsXLogX(logX: number): number {
  return logX + Math.log10(Math.abs(logX) * Math.LN10);
}
