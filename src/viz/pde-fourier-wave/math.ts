/**
 * 波动方程 Fourier 解（纯数学，不碰 DOM）
 *
 * 两端固定弦 u(0,t)=u(L,t)=0，初位移 f(x)=x(L-x)（L=1）。
 * 分离变量得驻波 sin(nπx/L)cos(nπct/L)，解是这些驻波的线性叠加：
 *   u(x,t) = Σ b_n sin(nπx/L) cos(nπct/L)
 * 其中 b_n = 8/(n^3 π^3)（n 为奇数），偶数项为 0。
 */

/** 弦长 */
export const L = 1;
/** 波速 */
export const C = 1;

/** 初位移：两端为 0 的弧形 f(x) = x(L - x) */
export function initialShape(x: number): number {
  return x * (L - x);
}

/** Fourier 系数 b_n：f 的三角基投影 */
export function fourierCoeff(n: number): number {
  return n % 2 === 1 ? 8 / (n * n * n * Math.PI ** 3) : 0;
}

/** 第 n 个驻波模式（n 个半波，两两间有节点） */
export function standingWave(x: number, n: number, t = 0, c = C): number {
  return (
    fourierCoeff(n) *
    Math.sin((n * Math.PI * x) / L) *
    Math.cos((n * Math.PI * c * t) / L)
  );
}

/** 前 terms 个模式的部分和（在时刻 t 的弦位移） */
export function fourierPartial(x: number, terms: number, t = 0): number {
  let sum = 0;
  // 只加奇数项，且相邻项符号交替
  for (let k = 0; k < terms; k += 1) {
    sum += standingWave(x, 2 * k + 1, t, C);
  }
  return sum;
}

/** 第 n 个驻波的节点数（含端点） */
export function nodeCount(n: number): number {
  return n + 1;
}