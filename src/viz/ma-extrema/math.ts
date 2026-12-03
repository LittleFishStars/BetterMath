/**
 * 极值、最值与凹凸性 · 纯数学（不碰 DOM）
 *
 * 演示曲线 f(x) = x³ − 3x：
 *   f'(x)  = 3x² − 3 = 3(x−1)(x+1)，x=±1 处变号 → 极值；
 *   f''(x) = 6x，x=0 处变号 → 拐点、曲率翻转。
 */

export const f = (x: number): number => x * x * x - 3 * x;
export const df = (x: number): number => 3 * x * x - 3;
export const ddf = (x: number): number => 6 * x;

/** 驻点 */
export const CRITICAL = { lo: -1, hi: 1 };
/** 拐点 */
export const INFLECTION = 0;

export const fAtMinus1 = f(-1); // = 2（极大）
export const fAtPlus1 = f(1); // = −2（极小）

/**
 * 曲线 y=f(x) 在参数 x 处的曲率（有符号）。
 * κ = f'' / (1 + f'^2)^{3/2}。拐点处 f''=0 → κ=0。
 */
export function curvature(x: number): number {
  const a = df(x);
  const b = ddf(x);
  const denom = (1 + a * a) ** 1.5;
  return b / denom;
}

/**
 * 曲率圆（密切圆）半径与圆心。半径 r = 1/|κ|。
 * 圆心沿法线方向偏离：法线单位向量 (−f', 1)/√(1+f'²)。
 * 返回 { cx, cy, r }；κ=0 时 r 无穷大，返回 null。
 */
export function osculatingCircle(x: number): { cx: number; cy: number; r: number } | null {
  const k = curvature(x);
  if (Math.abs(k) < 1e-9) return null;
  const r = 1 / Math.abs(k);
  const slope = df(x);
  const nx = -slope / Math.hypot(slope, 1);
  const ny = 1 / Math.hypot(slope, 1);
  const cx = x + nx * r;
  const cy = f(x) + ny * r;
  return { cx, cy, r };
}

/** 单调区间/凹凸区间的符号快照：供面板读数组 */
export function derivativeSign(x: number): 'positive' | 'negative' | 'zero' {
  const v = df(x);
  if (Math.abs(v) < 1e-9) return 'zero';
  return v > 0 ? 'positive' : 'negative';
}

export function secondDerivativeSign(x: number): 'positive' | 'negative' | 'zero' {
  const v = ddf(x);
  if (Math.abs(v) < 1e-9) return 'zero';
  return v > 0 ? 'positive' : 'negative';
}
