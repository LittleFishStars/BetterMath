/**
 * 等比数列与无穷等比的纯数学部分。
 * 不含 DOM / 渲染代码，可被单独测试。
 */

/** 第 n 项：a_n = a_1 · q^(n-1)，n 从 1 开始 */
export function geomTerm(n: number, a1: number, q: number): number {
  return a1 * q ** (n - 1);
}

/** 前 n 项和：S_n = a_1 (1 - q^n) / (1 - q)，n 可以是小数（用于连续插值） */
export function geomPartialSum(n: number, a1: number, q: number): number {
  if (Math.abs(q - 1) < 1e-9) return a1 * n;
  return a1 * (1 - q ** n) / (1 - q);
}

/** 无穷等比级数的和：S_∞ = a_1 / (1 - q)，仅当 |q| < 1 */
export function geomInfiniteSum(a1: number, q: number): number {
  return a1 / (1 - q);
}

/** 部分和与极限的误差：S_∞ - S_n（|q|<1 时恒为正） */
export function geomError(n: number, a1: number, q: number): number {
  return geomInfiniteSum(a1, q) - geomPartialSum(n, a1, q);
}

/** 误差相对极限的百分比，用于读数 */
export function geomErrorPct(n: number, a1: number, q: number): number {
  const inf = geomInfiniteSum(a1, q);
  if (inf === 0) return 0;
  return (geomError(n, a1, q) / inf) * 100;
}