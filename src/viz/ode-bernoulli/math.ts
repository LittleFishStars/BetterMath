/**
 * Bernoulli 与可化方程 · 纯数学（不碰 DOM）
 *
 * 方程：y' + p(x) y = q(x) y^n，这里取 p = q = 1、n = 2：y' + y = y²。
 *
 * 代换：u = y^{1−n} = 1/y。则 u' = −y'/y² = −(y² − y)/y² = −1 + 1/y = −1 + u，
 * 即 u' − u = −1 —— 这是一阶线性方程（积分因子 e^{−x}）。
 * 解得 u = 1 + C e^{x}，于是 y = 1/u = 1 / (1 + C e^{x})。
 *
 * 特例：
 *   n = 0 → y' + p y = q，本来就是线性；
 *   n = 1 → y' + (p − q) y = 0，是可分离的。
 * 这两档里代换 u = y^{1−n} 退化成 u = y 或常数，起不到化简作用。
 */

/** 本页取定的方程 y' + y = y^n 的右端：q y^n */
export function rhs(y: number, n: number): number {
  return Math.pow(y, n);
}

/**
 * 通解（n = 2 时）：y = 1 / (1 + C e^{x})。
 * 对 n = 0 / 1 这个式子不适用，面板会单独说明。
 */
export function solution(c: number, x: number): number {
  const denom = 1 + c * Math.exp(x);
  // 分母为 0 处是竖直渐近线，返回 Infinity 让绘图层断开
  if (Math.abs(denom) < 1e-9) return Number.POSITIVE_INFINITY;
  return 1 / denom;
}

/** 由初值定 C：y0 = 1/(1 + C e^{x0}) → C = (1/y0 − 1) e^{−x0} */
export function constantFrom(x0: number, y0: number): number {
  if (Math.abs(y0) < 1e-9) return Number.POSITIVE_INFINITY;
  return (1 / y0 - 1) * Math.exp(-x0);
}

/** 过初值点的解 */
export function through(x0: number, y0: number, x: number): number {
  return solution(constantFrom(x0, y0), x);
}

/** 代换 u = y^{1−n}；n = 2 时就是 1/y */
export function substitute(y: number, n: number): number {
  return Math.pow(y, 1 - n);
}

/**
 * 代换后得到的一阶线性方程，写成标准形 u' + P(x) u = Q(x)。
 * 一般地 u' + (1−n) p u = (1−n) q，这里 p = q = 1，所以 P = Q = 1−n。
 */
export function linearCoefficients(n: number): { P: number; Q: number } {
  return { P: 1 - n, Q: 1 - n };
}

/** 代换后线性方程的解：u' − u = −1 → u = 1 + C e^{x}（n = 2） */
export function uSolution(c: number, x: number): number {
  return 1 + c * Math.exp(x);
}

/** 由 u 反解 y = u^{1/(1−n)}；n = 2 时 y = 1/u */
export function fromU(u: number, n: number): number {
  const power = 1 / (1 - n);
  if (u <= 0 && !Number.isInteger(power)) return Number.NaN;
  return Math.pow(u, power);
}

/** 面板上给特例用的说明文本 */
export function caseNote(n: number): string {
  if (n === 0) return 'n=0 时就是线性方程，代换只会变成 u=y';
  if (n === 1) return 'n=1 时可分离，代换退化成常数';
  return 'n=2 时令 u=1/y，方程变成线性';
}
