/**
 * 数列极限的 ε-N 定义 · 纯数学
 *
 * a_n = 1 + (−1)ⁿ/n：偶数项从上方逼近 1，奇数项从下方逼近 1。
 *   |a_n − 1| = 1/n
 * 要它 < ε，只要 n > 1/ε —— 所以 N 取 ⌊1/ε⌋ 就够，且一定是有限数。
 * 注意是「n > N」，不是「n ≥ N」：ε = 0.2 时 N = 5，第 6 项 1/6 < 0.2 才进带。
 */

/** 极限值 */
export const LIMIT = 1;

/** 第 n 项（n ≥ 1） */
export function term(n: number): number {
  return LIMIT + ((-1) ** n) / n;
}

/** 第 n 项与极限的距离：1/n */
export function distance(n: number): number {
  return 1 / n;
}

/**
 * 最小的 N，使所有 n > N 都满足 |a_n − 1| < ε。
 *
 * 尾部最大偏差是 1/(N+1)，所以条件即 1/(N+1) < ε ⇔ N > 1/ε − 1。
 * 这里用逐个试探而不是解析式：浮点下 ⌊1/0.1⌋ 可能少一位，
 * 而「第 10 项正好卡在带边上」这类边界必须严格小于。
 */
export function minN(eps: number): number {
  if (!(eps > 0)) return Number.POSITIVE_INFINITY;
  for (let n = 0; n <= 200000; n += 1) {
    if (1 / (n + 1) < eps) return n;
  }
  return Number.POSITIVE_INFINITY;
}

/** 尾部 n > N 上的最大偏差 */
export function tailSup(N: number): number {
  return 1 / (N + 1);
}

/** 前 count 项里落在带外的个数 */
export function outside(eps: number, count: number): number {
  const n = minN(eps);
  if (!Number.isFinite(n)) return count;
  return Math.min(count, n);
}