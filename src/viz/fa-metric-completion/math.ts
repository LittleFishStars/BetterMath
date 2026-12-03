/**
 * 度量空间与完备化（纯数学，不碰 DOM）
 *
 * 核心例子：√2 的十进制截断
 *
 *   x_n = floor(√2 · 10^n) / 10^n  ∈ ℚ
 *
 * 它是有理数（分母 10^n），也是柯西列（相邻项之差 < 10^{-n}），
 * 却在 ℚ 里没有极限 —— 极限是 √2 ∉ ℚ。把这类极限补进去，
 * 就得到 ℚ 的完备化 ℝ。
 */

export const SQRT2 = Math.SQRT2;

/** √2 的十进制截断 x_0 … x_n，全是有理数 */
export function decimalTruncations(maxN: number): number[] {
  const out: number[] = [];
  for (let n = 0; n <= maxN; n += 1) {
    const unit = 10 ** n;
    out.push(Math.floor(SQRT2 * unit) / unit);
  }
  return out;
}

/**
 * 牛顿迭代 y_{k+1} = (y_k + 2/y_k)/2，y_0 = 1。
 *
 * y_k 全是有理数（有理数对四则运算封闭），也都从上方逼近 √2。
 * 它与十进制截断是两条完全不同的柯西列，但落在同一个等价类里。
 */
export function newtonSqrt2(steps: number): number[] {
  const out: number[] = [1];
  for (let k = 0; k < steps; k += 1) {
    const y = out[k];
    out.push((y + 2 / y) / 2);
  }
  return out;
}

/** 两个柯西列在第 n 项的距离：等价类的判据就是它趋于 0 */
export function distance(a: number, b: number): number {
  return Math.abs(a - b);
}

const SUP_DIGITS = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];

/** 把 1.42e-3 写成 1.42×10⁻³，给读数用 */
export function sci(value: number, digits = 2): string {
  if (!(value > 0)) return '0';
  const exp = Math.floor(Math.log10(value));
  const mantissa = value / 10 ** exp;
  const rounded = Number(mantissa.toFixed(digits));
  if (rounded >= 10) {
    // 四舍五入进位到 10.00，换一个数量级重新写
    const nextExp = exp + 1;
    const nextMantissa = Number((value / 10 ** nextExp).toFixed(digits));
    return `${nextMantissa.toFixed(digits)}×10${superscript(nextExp)}`;
  }
  return `${rounded.toFixed(digits)}×10${superscript(exp)}`;
}

function superscript(exp: number): string {
  return String(exp)
    .split('')
    .map((ch) => (ch === '-' ? '⁻' : SUP_DIGITS[Number(ch)]))
    .join('');
}
