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
 * 密切圆（曲率圆）的圆心与半径。
 *
 * 圆心落在法线上，偏移量是**带符号**的 (1+f'²)/f''：
 *
 *   cx = x − f'(1+f'²)/f'',   cy = f(x) + (1+f'²)/f'',   r = 1/|κ|
 *
 * f'' < 0（曲线向下凹）时圆心在曲线的另一侧 —— 若把分母写成 |f''|，
 * 圆心会被翻到法线的反方向（例：f = x³−3x 在 x = −1 处，
 * 正确圆心 (−1, 1.833)，写成 |f''| 会给出 (−1, 2.167)）。
 * f'' = 0（拐点）时曲率为 0、半径无穷大，返回 null。
 */
export function osculatingCircle(x: number): { cx: number; cy: number; r: number } | null {
  const slope = df(x);
  const second = ddf(x);
  if (Math.abs(second) < 1e-9) return null;
  const k = curvature(x);
  const r = 1 / Math.abs(k);
  const offset = (1 + slope * slope) / second;
  return { cx: x - slope * offset, cy: f(x) + offset, r };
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
