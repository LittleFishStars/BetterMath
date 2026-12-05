/**
 * 可分离变量方程 · 纯数学（不碰 DOM）
 *
 * 方程：y' = x y。
 * 分离：dy/y = x dx → ln|y| = x²/2 + C → y = C e^{x²/2}。
 *
 * 关键坑：分离时除以 y，前提是 y ≠ 0。
 * y ≡ 0 是一个解（两边都等于 0），却不在 y = C e^{x²/2} 里 ——
 * 通解族再取 C → 0 也到不了它（C=0 给的是零函数，但那是极限，不是解出来的）。
 * 本页把它单列成「丢掉的奇解」。
 */

/** 通解：y = C e^{x²/2} */
export function solution(c: number, x: number): number {
  return c * Math.exp((x * x) / 2);
}

/** 积分函数 Φ(x) = x²/2，右侧 ∫x dx */
export function bigPhi(x: number): number {
  return (x * x) / 2;
}

/** 左侧积分 ∫ dy/y 的取值，从 y0 积到 y */
export function logIntegral(y: number): number {
  return Math.log(Math.abs(y));
}

/** 由初值定常数：y0 = C e^{x0²/2} → C = y0 e^{−x0²/2} */
export function constantFrom(x0: number, y0: number): number {
  return y0 * Math.exp(-(x0 * x0) / 2);
}

/** 过初值点的解 */
export function through(x0: number, y0: number, x: number): number {
  return solution(constantFrom(x0, y0), x);
}

/**
 * 分离积分在「阶梯」上的中间量：
 * 走到第 k 步时，左边积到 y_k、右边积到 Φ(x_k)，两边应始终相等。
 * 返回一对 (Φ(x), ln y)，供面板展示「两边同步增长」。
 */
export function accumulate(x0: number, y0: number, x: number): { left: number; right: number } {
  const y = through(x0, y0, x);
  return { left: logIntegral(y), right: logIntegral(y0) + bigPhi(x) - bigPhi(x0) };
}

/** 斜率场 f(x, y) = x y */
export function slope(x: number, y: number): number {
  return x * y;
}
