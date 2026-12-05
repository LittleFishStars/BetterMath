/**
 * 一阶线性与积分因子 · 纯数学（不碰 DOM）
 *
 * 方程：y' + 2x y = x。
 * 积分因子：μ = e^{∫2x dx} = e^{x²}。
 * 乘上去：e^{x²} y' + 2x e^{x²} y = x e^{x²}，左边正好是 (e^{x²} y)'。
 * 两边积分：e^{x²} y = ½ e^{x²} + C → y = ½ + C e^{−x²}。
 *
 * 验算：y' = −2C x e^{−x²}，y' + 2xy = −2Cx e^{−x²} + 2x(½ + C e^{−x²}) = x ✓
 */

/** 系数 p(x) = 2x */
export function p(x: number): number {
  return 2 * x;
}

/** 右端 q(x) = x */
export function q(x: number): number {
  return x;
}

/** p 的原函数 ∫p dx = x² */
export function integralP(x: number): number {
  return x * x;
}

/** 积分因子 μ(x) = e^{x²} */
export function mu(x: number): number {
  // 直接用定义 μ = e^{∫p dx}，保证 μ 与 integralP 是同一个来源
  return Math.exp(integralP(x));
}

/** 通解：y = 1/2 + C e^{−x²} */
export function solution(c: number, x: number): number {
  return 0.5 + c * Math.exp(-x * x);
}

/** 由初值定 C：y0 = 1/2 + C e^{−x0²} → C = (y0 − 1/2) e^{x0²} */
export function constantFrom(x0: number, y0: number): number {
  return (y0 - 0.5) * Math.exp(x0 * x0);
}

/** 过初值点的解 */
export function through(x0: number, y0: number, x: number): number {
  return solution(constantFrom(x0, y0), x);
}

/**
 * 左边 y' + p y 在 x 处的取值。
 * 用来对照「乘 μ 之前」与「乘 μ 之后」的左边是不是同一个东西的导数。
 */
export function leftSide(c: number, x: number): number {
  // y = 1/2 + C e^{−x²}，y' = −2C x e^{−x²}
  const dy = -2 * c * x * Math.exp(-x * x);
  return dy + p(x) * solution(c, x);
}

/** 乘 μ 后的左边：μ y' + μ p y，它应当等于 (μ y)' */
export function leftAfterMu(c: number, x: number): number {
  return mu(x) * leftSide(c, x);
}

/** (μ y)' 的数值差分，用来核对上面那个等式 */
export function derivativeOfMuY(c: number, x: number): number {
  const h = 1e-6;
  const f = (t: number): number => mu(t) * solution(c, t);
  return (f(x + h) - f(x - h)) / (2 * h);
}

/** 积分因子应当满足的关系：μ' = μ p */
export function muIdentity(x: number): { left: number; right: number } {
  const h = 1e-6;
  const dmu = (mu(x + h) - mu(x - h)) / (2 * h);
  return { left: dmu, right: mu(x) * p(x) };
}
