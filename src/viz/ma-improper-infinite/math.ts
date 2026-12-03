/**
 * 无穷限反常积分 —— 纯数学（不碰 DOM）
 *
 * 看 ∫₁^R x^{-p} dx 随 R 增长的样子：
 *
 *   p = 1  ：ln R            R=16 时 2.773，R=10⁶ 时 13.8 —— 没有上界（发散）
 *   p = 2  ：1 − 1/R         R=16 时 0.9375，极限 1（收敛）
 *   p > 1  ：收敛到 1/(p−1)，p→1⁺ 时炸开
 *   p ≤ 1  ：发散
 *
 * 尾巴：∫_R^∞ x^{-p} dx = R^{1−p}/(p−1)（p>1）。p=2 时就是 1/R ——
 * 想让误差小于 ε，取 R > 1/ε 就够。
 */

/** 部分积分的上限最大值（画图用） */
export const R_MAX = 16;

/** x^{-p} */
export const power = (p: number, x: number): number => Math.pow(x, -p);

/** ∫₁^R x^{-p} dx 的闭式 */
export function partialIntegral(p: number, R: number): number {
  if (Math.abs(p - 1) < 1e-12) return Math.log(R);
  return (Math.pow(R, 1 - p) - 1) / (1 - p);
}

/** 收敛值 1/(p−1)；p ≤ 1 时没有有限极限 */
export const limitValue = (p: number): number => (p > 1 ? 1 / (p - 1) : Number.POSITIVE_INFINITY);

/** 尾部面积 ∫_R^∞ x^{-p} dx；p ≤ 1 时无穷 */
export const tailIntegral = (p: number, R: number): number =>
  p > 1 ? Math.pow(R, 1 - p) / (p - 1) : Number.POSITIVE_INFINITY;

/** 双对数坐标下几个用来对照的指数 */
export const FAMILY = [0.5, 1, 1.5, 2, 3];

/** 让「误差 < ε」需要的上限：p=2 时 R > 1/ε */
export const upperNeeded = (eps: number): number => 1 / eps;
