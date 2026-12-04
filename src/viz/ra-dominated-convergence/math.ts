/**
 * 控制收敛定理 · 纯数学（不碰 DOM）
 *
 * 两族函数，都在 [0,1] 上、都逐点趋于 0，积分的行为却完全不同：
 *
 *   ① 反例：f_n = n·1_(0, 1/n]
 *      尖峰越来越窄、越来越高，面积 n·(1/n) = 1 恒定不变。
 *      逐点极限是 0，可 ∫f_n ≡ 1 —— 积分与极限不能交换。
 *      为什么压不住？sup_n f_n(x) = ⌊1/x⌋，而 ∫₀¹ 1/x dx = ∞。
 *
 *   ② 受控：f_n = √n·1_(0, 1/n]
 *      高度只有 √n，整个函数列被 g = 1/√x 压住，
 *      而 ∫₀¹ x^(−1/2) dx = 2 有限。于是 ∫f_n = 1/√n → 0 = ∫0。
 */

/** 反例：尖峰高度 */
export const badHeight = (n: number): number => Math.max(n, 1);

/** 反例：尖峰宽度 */
export const badWidth = (n: number): number => 1 / Math.max(n, 1);

/** 反例：面积恒为 1，与 n 无关 */
export const badIntegral = (_n: number): number => 1;

/** 反例的点态上确界：$\sup_n n\,1_{(0,1/n]}(x)=\lfloor 1/x\rfloor$（x∈(0,1]）
 *
 * 端点采用闭区间：对固定 x，允许的 n 满足 n≤1/x，最大整数为 floor(1/x)。
 */
export function badEnvelope(x: number): number {
  if (x <= 0) return 0; // x=0 不属于任何 (0,1/n]，故上确界为 0
  return Math.floor(1 / x);
}

/** 受控族：尖峰高度 */
export const goodHeight = (n: number): number => Math.sqrt(Math.max(n, 1));

/** 受控族：面积 1/√n */
export const goodIntegral = (n: number): number => 1 / Math.sqrt(Math.max(n, 1));

/** 控制函数 g(x) = 1/√x */
export const envelope = (x: number): number => (x > 0 ? 1 / Math.sqrt(x) : Number.POSITIVE_INFINITY);

/** ∫₀¹ x^(−1/2) dx = 2 */
export const ENVELOPE_INTEGRAL = 2;

/** 受控族是否真的在包络下面：x ≤ 1/n 时 √n ≤ 1/√x ⟺ x ≤ 1/n */
export function dominatedByEnvelope(n: number, x: number): boolean {
  return goodHeight(n) <= envelope(x) + 1e-12;
}