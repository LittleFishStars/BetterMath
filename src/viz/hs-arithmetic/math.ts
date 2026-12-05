/**
 * 等差数列的纯数学部分。
 * 不含 DOM / 渲染代码，可被单独测试。
 */

/** 通项公式：a_n = a_1 + (n-1)d，n 从 1 开始 */
export function arithmeticTerm(n: number, a1: number, d: number): number {
  return a1 + (n - 1) * d;
}

/** 前 n 项和：S_n = n(2a_1 + (n-1)d)/2 = n(a_1 + a_n)/2 */
export function arithmeticSum(n: number, a1: number, d: number): number {
  return (n * (2 * a1 + (n - 1) * d)) / 2;
}

/** 第 n 项（与首项的平均值视角） */
export function averageTerm(n: number, a1: number, d: number): number {
  return arithmeticSum(n, a1, d) / n;
}

/** 公差非零时，a_n 相对 n 画成直线：a_n = d·n + (a1 - d) */
export function slopeOf(d: number): number {
  return d;
}

export function interceptOf(a1: number, d: number): number {
  return a1 - d;
}