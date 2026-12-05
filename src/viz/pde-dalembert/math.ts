/**
 * D'Alembert 公式（纯数学，不碰 DOM）
 *
 * 一维波动方程初值问题（g = 0）：
 *   u_tt = c^2 u_xx,  u(x,0) = f(x),  u_t(x,0) = 0
 *
 * 解沿两条特征线 x - ct（右行）与 x + ct（左行）传播：
 *   u(x,t) = 1/2 f(x - ct) + 1/2 f(x + ct)
 */

/** 波速 */
export const C = 1;

/** 初始位移：单位高斯波包，集中在 x = 0 附近 */
export function initialWave(x: number): number {
  return Math.exp(-x * x);
}

/** 右行半波：沿特征线 x - ct 传播，幅值减半 */
export function rightWave(x: number, t: number, c = C): number {
  return initialWave(x - c * t) / 2;
}

/** 左行半波：沿特征线 x + ct 传播，幅值减半 */
export function leftWave(x: number, t: number, c = C): number {
  return initialWave(x + c * t) / 2;
}

/** D'Alembert 解：左右两个半波之和 */
export function dAlembert(x: number, t: number, c = C): number {
  return rightWave(x, t, c) + leftWave(x, t, c);
}

/** 左右两列波峰的位置（用于标注特征线） */
export function rightPeakPos(t: number, c = C): number {
  return c * t;
}

export function leftPeakPos(t: number, c = C): number {
  return -c * t;
}