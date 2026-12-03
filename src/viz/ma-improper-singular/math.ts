/**
 * 瑕积分与敛散判别 —— 纯数学（不碰 DOM）
 *
 * 被积函数在端点爆破，照样可能可积 —— 关键是爆得够不够快。
 *
 *   ∫_ε^1 x^{-p} dx = (1 − ε^{1−p})/(1 − p)   （p ≠ 1）
 *   p < 1：趋于 1/(1−p)（有限）；p ≥ 1：无界。
 *   p = 0.5 → 2；p = 0.9 → 10；p = 1 → ln(1/ε) → ∞；p = 1.1 → ∞。
 *
 * 比较判别法（面积夹逼）：
 *   收敛：f(x)=1/(x^{0.8}+x^{0.3}) ≤ x^{-0.8}，而 ∫₀¹ x^{-0.8} = 5，
 *        所以 ∫₀¹ f ≤ 5（数值 0.930984）。
 *   发散：f(x)=1/(x+x²) ≥ 1/(2x)，而 ∫_ε^1 dx/(2x) = ½ln(1/ε) → ∞。
 */

/** 收敛的那个指数 */
export const P_CONV = 0.5;

/** 临界指数 */
export const P_CRIT = 1;

/** x^{-p} */
export const power = (p: number, x: number): number => Math.pow(x, -p);

/** ∫_ε^1 x^{-p} dx */
export function singularIntegral(p: number, eps: number): number {
  if (Math.abs(p - 1) < 1e-12) return -Math.log(eps);
  return (1 - Math.pow(eps, 1 - p)) / (1 - p);
}

/** 收敛值 1/(1−p)；p ≥ 1 时没有有限极限 */
export const limitValue = (p: number): number => (p < 1 ? 1 / (1 - p) : Number.POSITIVE_INFINITY);

/** 复合 Simpson */
export function simpson(fn: (x: number) => number, a: number, b: number, n = 4000): number {
  const m = n % 2 === 0 ? n : n + 1;
  const h = (b - a) / m;
  let sum = fn(a) + fn(b);
  for (let i = 1; i < m; i += 1) sum += fn(a + i * h) * (i % 2 === 0 ? 2 : 4);
  return (sum * h) / 3;
}

// ── 比较判别法：收敛的例子 ────────────────────────────────

/** 待判别的函数：在 0 附近像 x^{-0.8} */
export const fConv = (x: number): number => 1 / (Math.pow(x, 0.8) + Math.pow(x, 0.3));

/** 参照函数 x^{-0.8}，它可积 */
export const gConv = (x: number): number => Math.pow(x, -0.8);

/** ∫₀¹ x^{-0.8} dx = 5 */
export const G_CONV_LIMIT = 5;

/** ∫₀¹ fConv dx ≈ 0.930984（用 x = u^10 换元后数值积分） */
export const F_CONV_LIMIT = simpson((u) => (10 * u ** 6) / (u ** 5 + 1), 0, 1, 4000);

/** ∫_ε^1 fConv dx（换元 x = u^10，把瑕点挪走） */
export function fConvPartial(eps: number): number {
  const u0 = Math.pow(Math.max(eps, 1e-14), 0.1);
  return simpson((u) => (10 * u ** 6) / (u ** 5 + 1), u0, 1, 600);
}

/** ∫_ε^1 x^{-0.8} dx = 5(1 − ε^{0.2}) */
export const gConvPartial = (eps: number): number => G_CONV_LIMIT * (1 - Math.pow(eps, 0.2));

// ── 比较判别法：发散的例子 ────────────────────────────────

/** 待判别的函数：在 0 附近像 1/x */
export const fDiv = (x: number): number => 1 / (x + x * x);

/** 参照函数 1/(2x)，它发散 */
export const gDiv = (x: number): number => 1 / (2 * x);

/** ∫_ε^1 dx/(x+x²) = ln(1/ε) + ln((1+ε)/2) */
export const fDivPartial = (eps: number): number =>
  Math.log(1 / eps) + Math.log((1 + eps) / 2);

/** 下界 ∫_ε^1 dx/(2x) = ½ln(1/ε) */
export const gDivPartial = (eps: number): number => 0.5 * Math.log(1 / eps);
