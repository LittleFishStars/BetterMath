/**
 * Newton-Cotes 求积 —— 纯数学（不碰 DOM）
 *
 * 被积函数取 $e^x$，区间 $[0,1]$，精确值 $\int_0^1 e^x\\,dx=e-1=1.718281828$。
 *
 *   复合梯形 $T(h)$：每段用弦顶替曲线。
 *     $T(h)=h\\bigl(f_0/2+f_1+\dots+f_{n-1}+f_n/2\\bigr)$，
 *     余项 $-(b-a)h^2 f''(\\xi)/12$，即 $O(h^2)$。
 *     验算：$T(4)=1.727222$，误差 $8.94\\times10^{-3}$。
 *
 *   复合 Simpson $S(h)$（$n$ 取偶数）：每两段用一条抛物线。
 *     $S(h)=\frac{h}{3}\\bigl(f_0+4f_1+2f_2+4f_3+\dots+f_n\\bigr)$，
 *     余项 $-(b-a)h^4 f^{(4)}(\\xi)/180$，即 $O(h^4)$。
 *     验算：$S(2)=1.718861$，误差 $5.79\\times10^{-4}$。
 *
 * 同样把 $n$ 翻一倍，梯形误差降到 $1/4$、Simpson 降到 $1/16$。
 */

export const A = 0;
export const B = 1;

/** 被积函数 */
export const integrand = (x: number): number => Math.exp(x);

/** 精确值 $\int_0^1 e^x\\,dx = e-1$ */
export const EXACT = Math.E - 1;

/** 复合梯形：$n$ 个子区间，步长 $h=(b-a)/n$ */
export function trapezoid(n: number): number {
  const h = (B - A) / n;
  let sum = (integrand(A) + integrand(B)) / 2;
  for (let i = 1; i < n; i += 1) sum += integrand(A + i * h);
  return sum * h;
}

/** 复合 Simpson：$n$ 取偶数，步长 $h=(b-a)/n$ */
export function simpson(n: number): number {
  const m = n % 2 === 0 ? Math.max(2, n) : n + 1;
  const h = (B - A) / m;
  let sum = integrand(A) + integrand(B);
  for (let i = 1; i < m; i += 1) sum += integrand(A + i * h) * (i % 2 === 0 ? 2 : 4);
  return (sum * h) / 3;
}

/** 步长 */
export const hOf = (n: number): number => (B - A) / n;

/** 与精确值的绝对误差 */
export const trapError = (n: number): number => Math.abs(trapezoid(n) - EXACT);
export const simpsonError = (n: number): number => Math.abs(simpson(n) - EXACT);

/** 一段子区间上的弦（梯形用）在 $x$ 处的高度 */
export function chordValue(x0: number, x1: number, x: number): number {
  const t = (x - x0) / (x1 - x0 || 1);
  return integrand(x0) + (integrand(x1) - integrand(x0)) * t;
}

/** 一段子区间上的抛物线（Simpson 用）在 $t\\in[-1,1]$ 处的高度 */
export function parabolaAt(x0: number, x1: number, t: number): number {
  const xm = (x0 + x1) / 2;
  const y0 = integrand(x0);
  const ym = integrand(xm);
  const y1 = integrand(x1);
  return (y0 * t * (t - 1)) / 2 + ym * (1 - t * t) + (y1 * t * (t + 1)) / 2;
}

/** 双对数图上的离散节点 */
export const NODES = [1, 2, 4, 8, 16, 32, 64];
