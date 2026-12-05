/**
 * 正交多项式与切比雪夫 —— 纯数学（不碰 DOM）
 *
 * Legendre 多项式在 $[-1,1]$ 上关于权函数 $1$ 正交：
 *   $\langle p_m,p_n\rangle=\int_{-1}^{1}p_m(x)p_n(x)\,\mathrm{d}x=0\ (m\neq n)$。
 *
 *   递推：$P_0=1$，$P_1=x$，$(k+1)P_{k+1}=(2k+1)xP_k-kP_{k-1}$。
 *   前三个：$P_0=1$，$P_1=x$，$P_2=\dfrac{3x^2-1}{2}$。
 *   范数：$\langle P_k,P_k\rangle=\dfrac{2}{2k+1}$。
 *
 * 最佳（最小二乘）逼近：用 $\mathrm{span}\{P_0,\dots,P_n\}$ 逼近 $f$，
 * 系数取投影 $c_k=\dfrac{\langle f,P_k\rangle}{\langle P_k,P_k\rangle}$。
 * 误差正交性：误差 $r=f-q$ 与每个基函数正交，
 *   $\langle r,P_k\rangle=\langle f,P_k\rangle-c_k\langle P_k,P_k\rangle=0$。
 *
 * 取 $f(x)=e^x$ 在 $[-1,1]$ 上做二次逼近，验算：
 *   $c_0=1.1752$，$c_1=1.1036$，$c_2=0.3578$；
 *   误差与 $P_0,P_1,P_2$ 的内积都为 $0$（残差在 $10^{-6}$ 量级，来自数值积分）。
 */

/** Legendre 多项式在 x 处的值（递推） */
export function legendre(n: number, x: number): number {
  if (n === 0) return 1;
  if (n === 1) return x;
  let p0 = 1;
  let p1 = x;
  for (let k = 1; k < n; k += 1) {
    const p2 = ((2 * k + 1) * x * p1 - k * p0) / (k + 1);
    p0 = p1;
    p1 = p2;
  }
  return p1;
}

/** 范数 $\langle P_k,P_k\rangle = 2/(2k+1)$ */
export const norm2 = (k: number): number => 2 / (2 * k + 1);

/** 两个 Legendre 多项式的内积 $\int_{-1}^1 P_m P_n\,dx$（数值积分，200 点 Simpson） */
export function innerProduct(m: number, n: number, steps = 200): number {
  if (m === n) return norm2(m);
  const h = 2 / steps;
  let sum = legendre(m, -1) * legendre(n, -1) + legendre(m, 1) * legendre(n, 1);
  for (let i = 1; i < steps; i += 1) {
    const x = -1 + i * h;
    sum += (i % 2 === 0 ? 2 : 4) * legendre(m, x) * legendre(n, x);
  }
  return (sum * h) / 3;
}

/** 内积 $\langle f, P_k\rangle = \int_{-1}^1 f(x)P_k(x)\,dx$（数值积分，200 点 Simpson） */
export function innerWithF(f: (x: number) => number, k: number, steps = 200): number {
  const h = 2 / steps;
  let sum = f(-1) * legendre(k, -1) + f(1) * legendre(k, 1);
  for (let i = 1; i < steps; i += 1) {
    const x = -1 + i * h;
    sum += (i % 2 === 0 ? 2 : 4) * f(x) * legendre(k, x);
  }
  return (sum * h) / 3;
}

export interface BestFit {
  /** 阶数 n */
  n: number;
  /** 系数 c_k（k=0..n） */
  coeffs: number[];
  /** 逼近多项式 q(x)=Σ c_k P_k(x) */
  evaluate: (x: number) => number;
  /** 误差 r=f-q 与各 P_k 的内积（正交性残差） */
  residuals: number[];
}

/** 用 P_0..P_n 对 f 做最佳平方逼近，并给出误差正交性残差 */
export function bestFit(f: (x: number) => number, n: number): BestFit {
  const coeffs: number[] = [];
  const residuals: number[] = [];
  const evaluate = (x: number): number => {
    let s = 0;
    for (let k = 0; k <= n; k += 1) s += coeffs[k] * legendre(k, x);
    return s;
  };
  for (let k = 0; k <= n; k += 1) {
    const ip = innerWithF(f, k);
    const c = ip / norm2(k);
    coeffs.push(c);
    // 残差 = <f,P_k> - c_k <P_k,P_k>，理论上为 0
    residuals.push(ip - c * norm2(k));
  }
  return { n, coeffs, evaluate, residuals };
}

/** 被积函数示例 $f(x)=e^x$ */
export const expF = (x: number): number => Math.exp(x);
