/**
 * 两个重要极限的数值模型（纯数学，不碰 DOM）
 *
 * ① 单位圆里，圆心角 x ∈ (0, π/2) 时三块面积满足
 *
 *      (1/2) sin x  <  (1/2) x  <  (1/2) tan x
 *
 *    同除以 (1/2) sin x 得 cos x < sin x / x < 1，两端都趋于 1。
 *
 * ② 复利序列 a_n = (1 + 1/n)^n 单调递增、有上界，
 *    b_n = (1 + 1/n)^(n+1) 单调递减，且 a_n < e < b_n。
 */

export interface SqueezeSample {
  x: number;
  sin: number;
  cos: number;
  tan: number;
  /** sin x / x */
  ratio: number;
  /** 三块面积：(1/2) sin x、(1/2) x、(1/2) tan x */
  triangle: number;
  sector: number;
  tangent: number;
}

export function squeezeAt(x: number): SqueezeSample {
  const sin = Math.sin(x);
  const cos = Math.cos(x);
  return {
    x,
    sin,
    cos,
    tan: Math.tan(x),
    ratio: x === 0 ? 1 : sin / x,
    triangle: sin / 2,
    sector: x / 2,
    tangent: Math.tan(x) / 2,
  };
}

export const E = Math.E;

/** 复利下界 (1 + 1/n)^n */
export function compound(n: number): number {
  return (1 + 1 / n) ** n;
}

/** 复利上界 (1 + 1/n)^(n+1) */
export function compoundUpper(n: number): number {
  return (1 + 1 / n) ** (n + 1);
}

/** 横轴取 log10 n 时的函数值 */
export function compoundAtLog(logN: number): number {
  return compound(10 ** logN);
}
