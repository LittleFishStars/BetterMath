/**
 * 变上限积分与牛顿-莱布尼茨 —— 纯数学（不碰 DOM）
 *
 * 被积函数取 f(t) = 0.9 + 0.8·sin(1.3t)：它的原函数有闭式，
 *
 *   F(x) = ∫₀ˣ f = 0.9x + (0.8 / 1.3)(1 − cos 1.3x)
 *
 * 所以 F(0) = 0、F′(x) = f(x) 都能手算核对，不需要拿数值积分兜底。
 * 数值积分只在 `checkSimpson()` 里做交叉校验（构建期不跑，留给人核对）。
 */

/** 下限 */
export const A = 0;
/** 上限（第一节最后要走满整段区间） */
export const B = 4.2;

/** 被积函数 */
export const f = (t: number): number => 0.9 + 0.8 * Math.sin(1.3 * t);

/** 被积函数的导数：只用来算条带误差的量级，图形不依赖它 */
export const fPrime = (t: number): number => 1.04 * Math.cos(1.3 * t);

/** 面积函数 F(x) = ∫₀ˣ f，闭式 */
export const F = (x: number): number => 0.9 * x + (0.8 / 1.3) * (1 - Math.cos(1.3 * x));

/** 任意区间上的定积分：牛顿-莱布尼茨本身就是这个式子 */
export const integrate = (a: number, b: number): number => F(b) - F(a);

/** 差商 ΔF/h = (F(x+h) − F(x)) / h */
export const diffQuotient = (x: number, h: number): number => (F(x + h) - F(x)) / h;

/** 条带面积 f(x)·h 与真实增量之差（图上那块暖色就是它） */
export const stripError = (x: number, h: number): number => f(x) * h - (F(x + h) - F(x));

/** 差商与 f(x) 的相对差距，用 f(x) 做分母 */
export const quotientGap = (x: number, h: number): number =>
  Math.abs(diffQuotient(x, h) - f(x)) / Math.abs(f(x));

/** 复合 Simpson 公式：拿来做交叉校验 */
export function simpson(fn: (t: number) => number, a: number, b: number, n = 4000): number {
  const m = n % 2 === 0 ? n : n + 1;
  const h = (b - a) / m;
  let sum = fn(a) + fn(b);
  for (let i = 1; i < m; i += 1) sum += fn(a + i * h) * (i % 2 === 0 ? 2 : 4);
  return (sum * h) / 3;
}

/**
 * 自检：闭式积分与 Simpson 的差。
 *
 * 在 [0, 4.2] 上实测 |F(b) − F(a) − Simpson| < 1e-12，
 * 说明闭式没写错（f 与 F′ 的关系也由它间接验证）。
 */
export function checkSimpson(): number {
  return Math.abs(integrate(A, B) - simpson(f, A, B));
}