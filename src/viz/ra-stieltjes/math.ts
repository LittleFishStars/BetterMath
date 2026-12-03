/**
 * 斯蒂尔切斯积分 ∫ f dg 的数值素材（纯数学，不碰 DOM）
 *
 * 被积函数一律取 f(x) = x²，换的只是「秤」g：
 *   · 阶梯 g：只有跳跃处贡献，∫ f dg = Σ f(tₖ)·Δgₖ = 0.29；
 *   · 光滑 g = x²：退化成 ∫ f·g′ dx = ∫2x³ dx = 0.5；
 *   · Cantor 函数 g：权重全落在零长度的 Cantor 集上，∫x² dC = 3/8。
 * 三种 g 的总增量都是 1，积分却各不相同 —— 这就是「用测度而不是长度加权」。
 */

export const f = (x: number): number => x * x;

/** ∫₀¹ x² dx = 1/3，作为「按长度加权」的对照 */
export const LENGTH_VALUE = 1 / 3;

export interface Jump {
  at: number;
  size: number;
}

export const JUMPS: readonly Jump[] = [
  { at: 0.2, size: 0.5 },
  { at: 0.6, size: 0.3 },
  { at: 0.9, size: 0.2 },
];

/** 右连续的阶梯函数，总跳幅 1 */
export function stepG(x: number): number {
  let y = 0;
  for (const jump of JUMPS) {
    if (x >= jump.at) y += jump.size;
  }
  return y;
}

/** Σ f(tₖ)·Δgₖ = 0.04·0.5 + 0.36·0.3 + 0.81·0.2 = 0.29 */
export const STEP_VALUE = JUMPS.reduce((sum, jump) => sum + f(jump.at) * jump.size, 0);

/** 光滑的 g(x) = x²：∫f dg = ∫₀¹ x²·2x dx = 0.5 */
export const smoothG = (x: number): number => x * x;
export const SMOOTH_VALUE = 0.5;

/** Cantor 函数 */
export function cantorG(x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  let y = 0;
  let scale = 0.5;
  let value = x;
  for (let k = 0; k < 40 && value > 0; k += 1) {
    value *= 3;
    const digit = Math.floor(value);
    value -= digit;
    if (digit === 1) {
      y += scale;
      break;
    }
    if (digit === 2) y += scale;
    scale /= 2;
  }
  return y;
}

/** Cantor 分布：均值 1/2、方差 1/8，所以 E[x²] = 1/4 + 1/8 = 3/8 */
export const CANTOR_VALUE = 3 / 8;

/** n 等分、每段取中点的黎曼-斯蒂尔切斯和 */
export function rsSum(g: (x: number) => number, n: number): number {
  let sum = 0;
  for (let i = 0; i < n; i += 1) {
    const a = i / n;
    const b = (i + 1) / n;
    sum += f((a + b) / 2) * (g(b) - g(a));
  }
  return sum;
}
