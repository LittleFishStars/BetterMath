/**
 * 原函数与基本积分表 · 纯数学
 *
 * 第一节只用一对具体的函数：
 *   f(x) = x²，A(b) = ∫₀^b f = b³/3
 * A 有闭式，所以画出来的面积和读数都是精确值，不靠数值积分凑。
 *
 * 第二节把指数交给读者：x^n 的原函数是 x^(n+1)/(n+1)，
 * 唯一例外是 n = −1（原函数是 ln x）。检验用的是中心差商 ——
 * 它只依赖函数值，不依赖我们对导数的记忆。
 */

/** 第一节的被积函数 */
export function square(x: number): number {
  return x * x;
}

/** 第一节的面积函数 A(b) = b³/3（闭式） */
export function areaTo(b: number): number {
  return (b * b * b) / 3;
}

/** 中心差商：用两侧各差 h 的函数值估导数 */
export function derivative(f: (x: number) => number, x: number, h = 1e-5): number {
  return (f(x + h) - f(x - h)) / (2 * h);
}

/** x^n */
export function power(x: number, n: number): number {
  return x ** n;
}

/**
 * x^n 的一个原函数。
 *
 * n = −1 时幂函数公式分母为零，必须单独走 ln x ——
 * 这正是基本积分表里那一行特例。
 */
export function antiderivative(x: number, n: number): number {
  return Math.abs(n + 1) < 1e-9 ? Math.log(x) : x ** (n + 1) / (n + 1);
}

/** 该指数下原函数的解析式，给面板显示用 */
export function antiderivativeLabel(n: number): string {
  const m = n + 1;
  if (Math.abs(m) < 1e-9) return 'ln x';
  if (Math.abs(m - 1) < 1e-9) return 'x';
  const fmt = (v: number) => String(Number(v.toFixed(2)));
  return `x^${fmt(m)} / ${fmt(m)}`;
}