/**
 * 勒贝格微分定理的数值素材（纯数学，不碰 DOM）
 *
 * F(x) = x + 0.08·sin(6x)：F'(x) = 1 + 0.48·cos(6x) ∈ [0.52, 1.48]，
 * 导数恒正，所以 F 严格递增，是标准的单调函数样本。
 * 区间平均斜率 (F(x+h) − F(x−h)) / 2h 随 h → 0 收敛到 F'(x)。
 */

export const F = (x: number): number => x + 0.08 * Math.sin(6 * x);

export const Fprime = (x: number): number => 1 + 0.48 * Math.cos(6 * x);

/** 对称区间上的平均斜率 */
export const windowSlope = (x: number, h: number): number => {
  const safe = Math.max(h, 1e-6);
  return (F(x + safe) - F(x - safe)) / (2 * safe);
};

/**
 * Cantor 函数（三分法版）：把三进制展开里第一次出现的 1 之后全部截断，
 * 逐位映射成二进制。它连续、单调不减、几乎处处导数为 0，
 * 但 C(1) − C(0) = 1 —— 导数积分给不回这个增量。
 */
export function cantor(x: number): number {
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

/** Cantor 函数的总增量（= 它的导数积分所缺的那部分） */
export const CANTOR_GAIN = 1;
