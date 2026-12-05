/**
 * 极值原理与最大模 · 纯数学（不碰 DOM）
 *
 * 热传导方程 u_t = u_xx，0<x<1，两端恒温 u(0,t)=u(1,t)=0，初值 u(x,0)=4x(1-x)。
 * 这条初值在 x=1/2 处取到最大值 1，两端为 0。
 *
 * 分离变量解：
 *   u(x,t) = Σ_{n≥1, n odd} b_n·sin(nπx)·e^{-n²π²t},  b_n = 32/(n³π³)（n 奇），n 偶为 0。
 *
 * 极值原理（抛物线区域 Q_T = (0,1)×(0,T]）：
 *   max_{Q_T} u = max_{抛物线边界} u，
 * 即内部温度不会超过初值最大值、也不会低于初值最小值（这里都是 0）。
 * 因此每个时刻的 max_x u(x,t) 关于 t 单调不增，且 ≤ max f = 1。
 */

/** 第 n 个傅里叶正弦系数（n 偶为 0） */
export function coeff(n: number): number {
  if (n % 2 === 0) return 0;
  return 32 / (n ** 3 * Math.PI ** 3);
}

/** 初值 f(x) = 4x(1-x) */
export function initial(x: number): number {
  return 4 * x * (1 - x);
}

/** 级数解 u(x,t)，取前 N 个奇次项 */
export function solution(x: number, t: number, terms = 40): number {
  let sum = 0;
  for (let n = 1; n <= terms; n += 2) {
    sum += coeff(n) * Math.sin(n * Math.PI * x) * Math.exp(-(n * n) * Math.PI * Math.PI * t);
  }
  return sum;
}

/** 某一时刻温度在 [0,1] 上的最大值（与最大值原理对照） */
export function spatialMax(t: number, samples = 400): number {
  let best = -Infinity;
  for (let i = 0; i <= samples; i += 1) {
    const x = i / samples;
    const v = solution(x, t);
    if (v > best) best = v;
  }
  return best;
}

/** 某一时刻温度的最小值 */
export function spatialMin(t: number, samples = 400): number {
  let best = Infinity;
  for (let i = 0; i <= samples; i += 1) {
    const x = i / samples;
    const v = solution(x, t);
    if (v < best) best = v;
  }
  return best;
}

/** 初值最大值（=1，在 x=1/2） */
export const INITIAL_MAX = 1;

/** 初值最小值（=0，在两端） */
export const INITIAL_MIN = 0;