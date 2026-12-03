/**
 * 柯西收敛准则 · 纯数学
 *
 * 收敛列：a_n = 1 + (−1)ⁿ/n，|a_n − 1| = 1/n。
 * 尾部 {a_n : n > N} 的直径（最大项 − 最小项）随 N 增大趋于 0 ：
 *   偶数项给出上端 1 + 1/e，奇数项给出下端 1 − 1/o（e、o 是 N 之后最近的偶数与奇数）。
 *
 * 反例：调和级数部分和 H_n = 1 + 1/2 + … + 1/n。
 * 相邻两项之差 1/n → 0，可 |H_{2N} − H_N| → ln 2 ≈ 0.693 ≠ 0，
 * 于是尾部直径根本不肯变 0 —— 它不收敛。
 */

export const LIMIT = 1;

/** 收敛列的第 n 项 */
export function term(n: number): number {
  return LIMIT + ((-1) ** n) / n;
}

/** 前 count 项 */
export function terms(count: number): number[] {
  return Array.from({ length: Math.max(0, Math.floor(count)) }, (_, i) => term(i + 1));
}

/** N 之后最近的偶数 */
function nextEven(N: number): number {
  return N % 2 === 0 ? N + 2 : N + 1;
}

/** N 之后最近的奇数 */
function nextOdd(N: number): number {
  return N % 2 === 1 ? N + 2 : N + 1;
}

/** 尾部 {a_n : n > N} 的直径 */
export function tailDiameter(N: number): number {
  return 1 / nextEven(N) + 1 / nextOdd(N);
}

/** 尾部的最小值与最大值 */
export function tailRange(N: number): { low: number; high: number } {
  return { low: LIMIT - 1 / nextOdd(N), high: LIMIT + 1 / nextEven(N) };
}

/** 调和级数的部分和表，用到哪算到哪 */
const HARMONIC: number[] = [0];

/** H_n */
export function harmonic(n: number): number {
  const target = Math.max(0, Math.floor(n));
  for (let i = HARMONIC.length; i <= target; i += 1) {
    HARMONIC[i] = (HARMONIC[i - 1] ?? 0) + 1 / i;
  }
  return HARMONIC[target] ?? 0;
}

/** |H_{2N} − H_N|：调和级数尾部的两项之差，随 N 增大趋于 ln 2 */
export function harmonicPairGap(N: number): number {
  return harmonic(2 * Math.floor(N)) - harmonic(Math.floor(N));
}

/** ln 2 ≈ 0.6931… */
export const LN2 = Math.LN2;