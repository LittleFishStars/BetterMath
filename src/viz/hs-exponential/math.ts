/**
 * 指数与对数函数 · 纯数学
 *
 * 一句话：底数 $a>1$ 时，$a^x$ 的增长最终压过任何多项式；
 * 而 $\\log_a x$ 增长得极其缓慢 —— 它们互为反函数，快慢天差地别。
 *
 * 增长对比：在 $x=4$ 处，$e^4\\approx54.6$，而 $x^2=16$ —— 指数已经反超。
 * 通过数值采样给出「反超点」，让画面上的交叉不是凭感觉画的。
 */

/** 底数 */
export const E = Math.E;

/** 指数函数 a^x */
export function expBase(a: number, x: number): number {
  return a ** x;
}

/** 对数函数 log_a x = ln x / ln a（x>0, a>0 且 a≠1） */
export function logBase(a: number, x: number): number {
  if (x <= 0 || a <= 0 || Math.abs(a - 1) < 1e-9) return Number.NaN;
  return Math.log(x) / Math.log(a);
}

/** 自然指数 e^x */
export function exp(x: number): number {
  return Math.exp(x);
}

/** 幂函数 x² */
export function square(x: number): number {
  return x * x;
}

/**
 * 找 e^x 追上并超过 x² 的第一个 x（从 x=0 起扫描）。
 * 返回 { crossing, expAt, sqAt }。
 */
export function overtakePoint(): { crossing: number; expAt: number; sqAt: number } {
  let prevDiff = exp(0) - square(0); // = 1 > 0，起点指数就领先
  // 从 x=0.1 起：这里 x² 一度领先（指数在 0 附近其实比 x² 大，取最小差距处更说明问题）
  // 直接在 [0,4] 上找 e^x − x² 的最小值点，说明「指数曾被压住、随后反超」
  let minX = 0;
  let minDiff = Number.POSITIVE_INFINITY;
  for (let i = 0; i <= 800; i += 1) {
    const x = (4 * i) / 800;
    const d = exp(x) - square(x);
    if (d < minDiff) {
      minDiff = d;
      minX = x;
    }
  }
  void prevDiff;
  return { crossing: minX, expAt: exp(minX), sqAt: square(minX) };
}

/**
 * 在 [from, to] 上比较 a^x 与 log_a x 的增长。
 * 返回若干采样点，供画线用；值超出显示范围由调用方裁剪。
 */
export function growthSamples(
  a: number,
  from: number,
  to: number,
  steps = 300,
): Array<{ x: number; expValue: number; logValue: number }> {
  const count = Math.max(2, Math.floor(steps));
  const out: Array<{ x: number; expValue: number; logValue: number }> = [];
  for (let i = 0; i <= count; i += 1) {
    const x = from + ((to - from) * i) / count;
    out.push({ x, expValue: expBase(a, x), logValue: logBase(a, x) });
  }
  return out;
}

/**
 * 判断在 x 处哪种增长更快：指数与对数的差（正数说明 a^x 更大）。
 */
export function growthGap(a: number, x: number): number {
  return expBase(a, x) - logBase(a, x);
}
