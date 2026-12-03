/**
 * 叶戈罗夫定理（纯数学，不碰 DOM）
 *
 * 例子 $f_n(x)=x^n$，$x\in[0,1]$。
 *
 *   · 除 $x=1$ 外处处趋于 $0$（$x=1$ 这一点测度为 0，所以是「几乎处处」）
 *   · 但对每个 $n$ 都有 $\sup f_n=1$ —— 不一致收敛
 *
 * 坏点集（$n\ge N$ 里还超过 $\varepsilon$ 的地方）：
 *   $E_N=\{x:\sup_{n\ge N}x^n>\varepsilon\}=(\varepsilon^{1/N},1]$，
 * 测度 $1-\varepsilon^{1/N}\to0$。挖掉它以后，剩下的 $[0,a_N]$ 上
 * 所有 $n\ge N$ 的 $f_n$ 都 $\le a_N^{N}=\varepsilon$ —— 一致收敛。
 */

/** $f_n(x)=x^n$ */
export const fn = (n: number, x: number): number => x ** n;

/** $\sup_{n\ge N} f_n(x)=x^N$ */
export const tailSup = (N: number, x: number): number => x ** N;

/**
 * 挖掉坏点集之后剩下的右端点：$a_N=\varepsilon^{1/N}$。
 *
 * 在 $[0,a_N]$ 上，$\sup_{n\ge N} f_n = a_N^{N} = \varepsilon$，正好压住。
 */
export const threshold = (eps: number, N: number): number => eps ** (1 / N);

/** 坏点集的测度 $1-\varepsilon^{1/N}$ */
export const badMeasure = (eps: number, N: number): number => 1 - threshold(eps, N);

/** 在 $[0,a]$ 上的一致误差 $\sup_{x\le a}|f_N(x)|=a^{N}$ */
export const uniformSup = (N: number, a: number): number => a ** N;

/** 画曲线族时取的几个 $n$（太多会糊成一片） */
export const FAMILY = [1, 2, 3, 4, 6, 9, 14, 22, 34, 55] as const;
