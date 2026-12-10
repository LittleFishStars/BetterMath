/**
 * 指数与对数函数 · 纯数学
 *
 * 一句话：底数 $a>1$ 时，$a^x$ 的增长最终压过任何多项式；
 * 而 $\\log_a x$ 增长得极其缓慢 —— 它们互为反函数，快慢天差地别。
 *
 * 增长对比：在 $x=4$ 处，$2^4=16$，而 $x^2=16$ —— 正好打平；再往右，指数就甩开了。
 * 另一条线索是「每走一步多出来多少」：$a^x$ 的增量自己还会乘 $a$，
 * $x^2$ 的增量只是 $2x+1$（等差）。这就是反超的机制。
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
 * 从 x 走到 x+1，指数函数涨了多少：$a^{x+1}-a^x=a^x(a-1)$。
 *
 * 它是「乘出来的」：每往右一格，增量自己再乘一次 a。
 */
export function expStep(a: number, x: number): number {
  return expBase(a, x + 1) - expBase(a, x);
}

/**
 * 从 x 走到 x+1，平方函数涨了多少：$(x+1)^2-x^2=2x+1$。
 *
 * 它是「加出来的」：增量按等差增长（3、5、7、9…）。
 */
export function squareStep(x: number): number {
  return square(x + 1) - square(x);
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
