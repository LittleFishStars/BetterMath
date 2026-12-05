/**
 * 数列求和法的纯数学部分：裂项相消、错位相减。
 * 不含 DOM / 渲染代码，可被单独测试。
 */

/** 裂项：1/[n(n+1)] = 1/n - 1/(n+1) */
export function telescopingTerm(n: number): number {
  return 1 / (n * (n + 1));
}

/** 裂项前 N 项和：Σ_{k=1}^{N} (1/k - 1/(k+1)) = 1 - 1/(N+1) = N/(N+1) */
export function telescopingPartial(N: number): number {
  return N / (N + 1);
}

/** 裂项后剩下的那一项（误差）：1/(N+1) */
export function telescopingRemainder(N: number): number {
  return 1 / (N + 1);
}

/** 错位相减的通项：a_k = (2k-1)·3^k */
export function misalignTerm(k: number): number {
  return (2 * k - 1) * 3 ** k;
}

/** 错位相减中，对齐相减后的中间项：a_{k+1} - 3a_k = 2·3^{k+1} */
export function misalignMiddle(k: number): number {
  return 2 * 3 ** (k + 1);
}

/** 逐项累加的 S_n（用于核对闭式） */
export function misalignPartialIter(n: number): number {
  let sum = 0;
  for (let k = 1; k <= n; k += 1) sum += misalignTerm(k);
  return sum;
}

/** Σ_{k=1}^{n}(2k-1)3^k 的闭式：S_n = 3(n-1)3^n + 3 */
export function misalignPartialClosed(n: number): number {
  return 3 * (n - 1) * 3 ** n + 3;
}