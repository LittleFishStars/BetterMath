/**
 * 泰勒公式 · 纯数学（不碰 DOM）
 *
 * f(x)=sin x 在 0 处的泰勒多项式，逐项加、项数越多逼近区间越宽。
 * sin x = Σ (−1)^k x^(2k+1)/(2k+1)!，第 k 项（k 从 0 起）是次数 2k+1 的单项。
 */

/** 阶乘（小整数） */
export function factorial(n: number): number {
  let r = 1;
  for (let i = 2; i <= n; i += 1) r *= i;
  return r;
}

/**
 * sin x 的 n 阶泰勒多项式（在 0 展开）。
 * 实际最高次数取到不超过 n 的最大奇数。
 */
export function sinTaylor(n: number, x: number): number {
  let sum = 0;
  for (let k = 0; k <= n; k += 1) {
    const deg = 2 * k + 1;
    if (deg > n) break;
    const term = (k % 2 === 0 ? 1 : -1) * (x ** deg / factorial(deg));
    sum += term;
  }
  return sum;
}

/** 第 k 个单项（符号已含）的字符串，供面板展示，如 "-x³/6" */
export function termLabel(k: number): { tex: string; degree: number } {
  const degree = 2 * k + 1;
  const sign = k % 2 === 0 ? '' : '-';
  const denom = factorial(degree);
  const power = degree === 1 ? 'x' : `x^{${degree}}`;
  const frac = denom === 1 ? `${sign}${power}` : `${sign}\\frac{${power}}{${denom}}`;
  return { tex: frac, degree };
}

/** 上标数字 */
const SUPERSCRIPT: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
};

/**
 * 第 k 个单项的**纯文本**写法，如 "x"、"-x³/6"、"x⁵/120"。
 *
 * 面板读数是普通文本（不走 KaTeX），把 LaTeX 源码塞进去会显示成
 * `\frac{x^{3}}{6}` 这样的原样字符串。
 */
export function termPlain(k: number): string {
  const degree = 2 * k + 1;
  const sign = k % 2 === 0 ? '' : '-';
  const denom = factorial(degree);
  const power =
    degree === 1
      ? 'x'
      : `x${String(degree)
          .split('')
          .map((d) => SUPERSCRIPT[d] ?? d)
          .join('')}`;
  return denom === 1 ? `${sign}${power}` : `${sign}${power}/${denom}`;
}

/**
 * 多项式与 sin x 的偏差。在 x 处，用 |泰勒值 − sin x| 度量。
 * 用于画「误差带」：偏差大的区域用暖色标出。
 */
export function sinError(n: number, x: number): number {
  return Math.abs(sinTaylor(n, x) - Math.sin(x));
}
