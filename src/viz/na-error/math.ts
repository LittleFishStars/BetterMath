/**
 * 误差与有效数字 —— 纯数学
 *
 * 模型：十进制浮点，保留 k 位有效数字。
 *   · 规格化：10^e ≤ |x| < 10^(e+1)，e = floor(log10|x|)
 *   · 舍入到 k 位有效数字：fl_k(x) = round(x / 10^(e-k+1)) · 10^(e-k+1)
 *   · 舍入误差模型：fl(x) = x(1+δ)，|δ| ≤ ε
 *   · 有效数字：|x − fl(x)| ≤ 0.5·10^(e-k+1)，等价于相对误差 ≤ 0.5·10^(1-k)
 */

/** x 的十进制阶：10^e ≤ |x| < 10^(e+1) */
export function decimalExponent(x: number): number {
  if (x === 0) return 0;
  return Math.floor(Math.log10(Math.abs(x)));
}

/** 把 x 舍入到 k 位有效数字 */
export function roundToDigits(x: number, k: number): number {
  if (x === 0) return 0;
  const e = decimalExponent(x);
  const unit = 10 ** (e - k + 1);
  return Math.round(x / unit) * unit;
}

/** 一次舍入的结果：机器数、绝对误差、相对误差 */
export interface RoundingResult {
  /** 机器存储的值 fl(x) */
  readonly value: number;
  /** 绝对误差 |x − fl(x)| */
  readonly absError: number;
  /** 相对误差 |x − fl(x)| / |x| */
  readonly relError: number;
  /** 相对误差模型里的 δ：fl(x) = x(1+δ) */
  readonly delta: number;
  /** 舍入单位 10^(e-k+1) */
  readonly unit: number;
}

export function roundWith(x: number, k: number): RoundingResult {
  const value = roundToDigits(x, k);
  const absError = Math.abs(x - value);
  const relError = absError / Math.abs(x);
  return {
    value,
    absError,
    relError,
    delta: value / x - 1,
    unit: 10 ** (decimalExponent(x) - k + 1),
  };
}

/**
 * k 位有效数字能保证的相对误差上界：0.5·10^(1-k)。
 * 也就是「最后一位是可疑的」。
 */
export function relativeErrorBound(k: number): number {
  return 0.5 * 10 ** (1 - k);
}

/** 绝对误差上界 0.5·10^(e-k+1) */
export function absoluteErrorBound(x: number, k: number): number {
  return 0.5 * 10 ** (decimalExponent(x) - k + 1);
}

/** 相对误差的百分比（用于读数） */
export function percent(value: number): number {
  return value * 100;
}
