/**
 * 牛顿法 · 纯数学（不碰 DOM）
 *
 * f(x) = x² − 2，求 √2。牛顿迭代：
 *   x_{n+1} = x_n − f(x_n)/f'(x_n) = (x_n + 2/x_n)/2。
 * 二次收敛：误差每一步近乎平方级缩小。
 */

export const f = (x: number): number => x * x - 2;
export const df = (x: number): number => 2 * x;

/** 单步牛顿迭代 */
export function newtonStep(x: number): number {
  return x - f(x) / df(x);
}

/** 从 x0 迭代 steps 步，返回每一步的近似值（含 x0） */
export function newtonPath(x0: number, steps: number): number[] {
  const path: number[] = [x0];
  let x = x0;
  for (let i = 0; i < steps; i += 1) {
    x = newtonStep(x);
    path.push(x);
  }
  return path;
}

export const ROOT = Math.SQRT2; // ≈ 1.4142135623730951

/** 相对误差（相对根） */
export function relError(x: number): number {
  return Math.abs(x - ROOT) / ROOT;
}

/** 切线在 x0 处：y = f(x0) + f'(x0)(x − x0)，其 x 截距就是 x1 */
export function tangentAt(x0: number): (x: number) => number {
  const slope = df(x0);
  const intercept = f(x0) - slope * x0;
  return (x: number) => slope * x + intercept;
}
