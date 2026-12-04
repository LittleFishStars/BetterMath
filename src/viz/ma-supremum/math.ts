/**
 * 实数与确界原理 · 纯数学
 *
 * 集合 S = {1 − 1/n | n = 1, 2, 3, …}，上确界是 1。
 *   · 严格递增      ⇒ S 没有最大元；
 *   · 每一项都小于 1 ⇒ 1 是上界；
 *   · 任意 ε > 0，只要 n > 1/ε 就有 1 − 1/n > 1 − ε ⇒ 1 − ε 不是上界。
 * 于是 1 是最小上界，而 1 ∉ S ——「上确界」不是「最大值」。
 */

/** 上确界 */
export const SUP = 1;

/** 第 n 项：1 − 1/n（n ≥ 1） */
export function element(n: number): number {
  return SUP - 1 / n;
}

/** 前 count 项，按 n 递增 */
export function elements(count: number): number[] {
  const size = Math.max(0, Math.floor(count));
  return Array.from({ length: size }, (_, i) => element(i + 1));
}

/** 第 n 项到上确界还差多少：1/n */
export function gap(n: number): number {
  return 1 / n;
}

/**
 * 使 x_n > 1 − ε 成立的最小下标 n。
 *
 * x_n > 1 − ε ⇔ 1/n < ε ⇔ n > 1/ε，所以 n = ⌊1/ε⌋ + 1。
 * （加 1e-9 是防浮点：1/0.1 若算成 9.999…，取下整会提前一位。）
 * ε > 1 时第一项 0 就在邻域里，n = 1 即可；ε = 1 时 x₁ = 0 不满足严格不等式，取 n = 2。
 */
export function firstInside(eps: number): number {
  if (!(eps > 0)) return Number.POSITIVE_INFINITY;
  if (eps > 1) return 1;
  return Math.floor(1 / eps + 1e-9) + 1;
}

/** 前 count 项里落在 (1 − ε, 1] 中的个数 */
export function countInside(eps: number, count: number): number {
  const from = firstInside(eps);
  if (!Number.isFinite(from)) return 0;
  return Math.max(0, Math.floor(count) - from + 1);
}