/**
 * 复化求积与误差 —— 纯数学（不碰 DOM）
 *
 * 被积函数取 $e^x$，区间 $[0,1]$，精确值 $e-1=1.718281828$。
 *
 *   复化梯形的余项 $E_T=-\dfrac{(b-a)h^2}{12}f''(\xi)$，即 $O(h^2)$。
 *   复化 Simpson 的余项 $E_S=-\dfrac{(b-a)h^4}{180}f^{(4)}(\xi)$，即 $O(h^4)$。
 *
 * $e^x$ 的 $f''=f^{(4)}=e^x$，在 $[0,1]$ 上最大值是 $e$，于是有上界：
 *   $|E_T|\le \dfrac{e\,h^2}{12}$，$|E_S|\le \dfrac{e\,h^4}{180}$。
 *
 * 验算：
 *   $h=1/4$：$|E_T|\le 0.01416$，实算 $T_4$ 误差 $8.94\\times10^{-3}$（小于上界）；
 *   $h=1/2$：$|E_S|\le 9.44\\times10^{-4}$，实算 $S_2$ 误差 $5.79\\times10^{-4}$（小于上界）。
 *
 * 双对数图上，两条余项线分别是斜率 $-2$ 与 $-4$ 的直线。
 */

export const A = 0;
export const B = 1;

export const integrand = (x: number): number => Math.exp(x);
export const EXACT = Math.E - 1;

/** 步长 $h$ 对应的段数 $n=(b-a)/h$ */
export const nOf = (h: number): number => Math.max(1, Math.round((B - A) / h));

/** 复合梯形（按段数） */
export function trapezoid(n: number): number {
  const h = (B - A) / n;
  let sum = (integrand(A) + integrand(B)) / 2;
  for (let i = 1; i < n; i += 1) sum += integrand(A + i * h);
  return sum * h;
}

/** 复合 Simpson（按段数，取偶数） */
export function simpson(n: number): number {
  const m = n % 2 === 0 ? Math.max(2, n) : n + 1;
  const h = (B - A) / m;
  let sum = integrand(A) + integrand(B);
  for (let i = 1; i < m; i += 1) sum += integrand(A + i * h) * (i % 2 === 0 ? 2 : 4);
  return (sum * h) / 3;
}

/** 实际绝对误差 */
export const trapError = (n: number): number => Math.abs(trapezoid(n) - EXACT);
export const simpsonError = (n: number): number => Math.abs(simpson(n) - EXACT);

/** 步长 $h$ 下的余项上界（用 $e^x$ 的 $f''$、$f^{(4)}$ 上界 $e$） */
export const trapBound = (h: number): number => (Math.E * h * h) / 12;
export const simpsonBound = (h: number): number => (Math.E * h ** 4) / 180;

/** 双对数图上的离散步长节点 */
export const H_NODES = [1, 1 / 2, 1 / 4, 1 / 8, 1 / 16, 1 / 32];

/** 把误差值映成对数坐标的 y（误差为 0 时兜底到极小值） */
export const logErr = (e: number): number => Math.log10(Math.max(e, 1e-14));

/** 把步长映成对数坐标的 x */
export const logH = (h: number): number => Math.log10(h);
