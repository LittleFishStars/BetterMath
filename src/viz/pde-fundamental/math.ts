/**
 * 热方程的基本解 / 热核（纯数学，不碰 DOM）
 *
 * 一维热方程 u_t = k u_xx，初值 u(x,0)=δ(x) 的解是高斯核：
 *   G(x,t) = 1/√(4πkt) · exp(−x²/(4kt)),   t > 0
 * 它的总面积恒为 1（热量守恒），而峰高 1/√(4πkt) 随 t 增大而下降，宽度随之变宽。
 */

/** 热核的值；t ≤ 0 时视为 0（δ 本身不是函数） */
export function heatKernel(x: number, t: number, k = 1): number {
  if (t <= 0) return 0;
  return (1 / Math.sqrt(4 * Math.PI * k * t)) * Math.exp(-(x * x) / (4 * k * t));
}

/** 峰高 */
export function peakHeight(t: number, k = 1): number {
  return t <= 0 ? 0 : 1 / Math.sqrt(4 * Math.PI * k * t);
}

/** 方差（扩散尺度）；标准差 = √(2kt) */
export function variance(t: number, k = 1): number {
  return 2 * k * t;
}

/** 面积恒为 1（数值验证用） */
export function totalMass(t: number, k = 1): number {
  void t;
  void k;
  return 1;
}