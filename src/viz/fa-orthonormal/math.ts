/**
 * 规范正交系与傅里叶展开的纯数学（不碰 DOM）
 *
 * 取 L²(−π,π)、内积 ⟨f,g⟩ = (1/π)∫ f g dx。{sin nx} 是规范正交系，
 * f(x)=x 的 Fourier 系数为 b_n = 2(−1)^{n+1}/n。
 * Bessel 不等式：Σ b_n² ≤ ‖f‖²；这里 Σ 4/n² = 2π²/3 恰好取等（Parseval）。
 */

export const PI = Math.PI;

/** b_n = ⟨x, sin nx⟩ = 2(−1)^{n+1}/n */
export function coeff(n: number): number {
  return (2 * (n % 2 === 1 ? 1 : -1)) / n;
}

/** 部分和 S_N(x) = Σ_{n=1}^N b_n sin(nx) */
export function partialSum(x: number, n: number): number {
  let sum = 0;
  for (let k = 1; k <= n; k += 1) sum += (2 * (k % 2 === 1 ? 1 : -1) / k) * Math.sin(k * x);
  return sum;
}

/** 已捕获的能量 Σ_{n=1}^N b_n² */
export function energyPartial(n: number): number {
  let sum = 0;
  for (let k = 1; k <= n; k += 1) sum += 4 / (k * k);
  return sum;
}

/** ‖f‖² = (1/π)∫_{-π}^{π} x² dx = 2π²/3 */
export const ENERGY_TOTAL = (2 * PI * PI) / 3;

/** Bessel 缺口：还没被前 N 项捕获的能量 */
export function besselGap(n: number): number {
  return Math.max(0, ENERGY_TOTAL - energyPartial(n));
}
