/**
 * 富比尼定理的数值素材（纯数学，不碰 DOM）
 *
 * 取 [0,1]² 上的密度 f(x,y) = 1 + x²y。它不对称，两种切片形状不同，
 * 但重积分只有一个值 —— 这正是要看见的东西。
 */

export const density = (x: number, y: number): number => 1 + x * x * y;

/** ∬f = 1 + 1/6 = 7/6 */
export const TOTAL = 7 / 6;

/** 竖切片：A(x) = ∫₀¹ (1 + x²y) dy = 1 + x²/2 */
export const sliceX = (x: number): number => 1 + (x * x) / 2;

/** 横切片：B(y) = ∫₀¹ (1 + x²y) dx = 1 + y/3 */
export const sliceY = (y: number): number => 1 + y / 3;

/** A 在 [0,t] 上的积分：t + t³/6（到 t=1 得 7/6） */
export const partial = (t: number): number => t + (t * t * t) / 6;
/** B 在 [0,t] 上的积分：t + t²/6（到 t=1 同样得 7/6） */
export const partialY = (t: number): number => t + (t * t) / 6;

/**
 * n 等分、每格取左端点的二重黎曼和：
 *   Σᵢ Σⱼ f(i/n, j/n)/n² = 1 + (n−1)²(2n−1)/(12n³)
 * 先按行加再按列加，或反过来，得到的是同一个数 —— 有限和当然可交换。
 */
export function leftSum(n: number): number {
  if (n < 1) return 1;
  const top = (n - 1) ** 2 * (2 * n - 1);
  return 1 + top / (12 * n ** 3);
}

/** 相对误差 */
export const relError = (value: number): number => Math.abs(value - TOTAL) / TOTAL;
