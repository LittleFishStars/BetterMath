/**
 * Picard 迭代 · 纯数学（不碰 DOM）
 *
 * 初值问题：y' = y，y(0) = 1。
 *
 * Picard 逐次逼近：
 *   y_0(x) ≡ 1
 *   y_{n+1}(x) = y_0 + ∫_0^x f(t, y_n(t)) dt = 1 + ∫_0^x y_n(t) dt
 *
 * 对 f(t,y)=y 逐项积分，得到 y_n(x) = Σ_{k=0}^{n} x^k / k!
 * —— 正是 e^x 的 n 阶部分和，随 n 增大收敛到真解 e^x。
 *
 * f 关于 y 满足 Lipschitz 条件（L = 1）：|f(t,u) − f(t,v)| = |u − v|，
 * 这正是 Picard 迭代列收敛、且解唯一的保证。
 */

/** 阶乘（小整数） */
export function factorial(n: number): number {
  let r = 1;
  for (let i = 2; i <= n; i += 1) r *= i;
  return r;
}

/**
 * 第 n 次逼近 y_n(x)：e^x 的 n 阶部分和。
 * n 从 0 起，y_0(x) ≡ 1。
 */
export function picardIterate(n: number, x: number): number {
  let sum = 0;
  for (let k = 0; k <= n; k += 1) sum += x ** k / factorial(k);
  return sum;
}

/** 真解 e^x */
export function exact(x: number): number {
  return Math.exp(x);
}

/** 第 n 次逼近与真解在 x 处的误差（用于暖色误差带与读数） */
export function picardError(n: number, x: number): number {
  return Math.abs(picardIterate(n, x) - exact(x));
}

/**
 * 迭代列在 x = x0 处对 n 的取值表，供面板展示收敛过程。
 * 返回 [{ n, value }]。
 */
export function iterateTable(x0: number, maxN: number): Array<{ n: number; value: number }> {
  const rows: Array<{ n: number; value: number }> = [];
  for (let n = 0; n <= maxN; n += 1) rows.push({ n, value: picardIterate(n, x0) });
  return rows;
}

/**
 * 数值检验 Lipschitz 常数：f(t,y)=y 的 |f(u)-f(v)| / |u-v|。
 * 恒等于 1 —— 面板用它显示「L = 1」。
 */
export function lipschitzRatio(u: number, v: number): number {
  if (Math.abs(u - v) < 1e-12) return 1;
  return Math.abs(u - v) / Math.abs(u - v);
}
