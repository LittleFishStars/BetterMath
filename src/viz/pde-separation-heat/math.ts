/**
 * 分离变量与初边值 · 纯数学（不碰 DOM）
 *
 * 热传导方程 u_t = k·u_xx，0<x<L，恒温边界 u(0)=u(L)=0，初值 u(x,0)=f(x)。
 * 初值 f(x)=x（L=1）：即一根左端 0 的热杆，越往右越热。
 *
 * 分离变量解：
 *   u(x,t) = Σ_{n≥1} b_n·sin(nπx/L)·e^{-k n²π²t/L²}
 *   其中 b_n = (2/L)∫₀^L f(x)sin(nπx/L)dx = 2(-1)^{n+1}/(nπ)（当 L=1、f=x）。
 *
 * 看的是「首项主导」：第 n 项的衰减速率 λ_n = k n²π²/L² 正比于 n²，
 * 高次项（n 大）衰减远快于首项，所以 t 增大时只剩下 n=1 的正弦驻波。
 */
/**
 * 第 n 个傅里叶正弦系数 b_n = (2/L)∫₀^L f(x)sin(nπx/L)dx，f(x)=x。
 * 解析值 2(-1)^{n+1}/(nπ)，直接用闭式，避免数值误差。
 */
export function fourierCoeff(n: number): number {
  const power = n % 2 === 0 ? -1 : 1; // (-1)^(n+1)
  return (2 * power) / (n * Math.PI);
}

export interface HeatParams {
  L: number; // 杆长
  k: number; // 热扩散率
  t: number; // 时间
  terms: number; // 保留的项数
}

/** 第 n 个本征振型在 x 处的空间形状 sin(nπx/L) */
export function eigenMode(n: number, x: number, L: number): number {
  return Math.sin((n * Math.PI * x) / L);
}

/** 第 n 个模式的衰减系数 e^{-k n²π²t/L²} ∈ (0,1] */
export function decayFactor(n: number, p: HeatParams): number {
  const exponent = (p.k * n * n * Math.PI * Math.PI * p.t) / (p.L * p.L);
  return Math.exp(-exponent);
}

/** 第 n 项：b_n·sin(nπx/L)·e^{-k n²π²t/L²} */
export function modeTerm(n: number, x: number, p: HeatParams): number {
  return fourierCoeff(n) * eigenMode(n, x, p.L) * decayFactor(n, p);
}

/** 级数解（温度）在 x 处、时刻 t 的值 */
export function heatSolution(x: number, p: HeatParams): number {
  let sum = 0;
  for (let n = 1; n <= p.terms; n += 1) {
    sum += modeTerm(n, x, p);
  }
  return sum;
}

/** 归一化衰减：第 n 个模式还剩多少比例（相对初幅），用于显示各驻波的相对强弱 */
export function modeRemainder(n: number, t: number, k = 0.6, L = 1): number {
  return Math.exp((-k * n * n * Math.PI * Math.PI * t) / (L * L));
}

/** 一点参考：t=0 时各模式的初始振幅 |b_n|（供面板列出前几项） */
export function initialAmp(n: number): number {
  return Math.abs(fourierCoeff(n));
}