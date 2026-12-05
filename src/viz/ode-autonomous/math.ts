/**
 * 自治方程与相线 · 纯数学（不碰 DOM）
 *
 * 自治方程 y' = f(y)，f 不显含 t。
 * 取 f(y) = y - y³ = y(1 - y²)：
 *   平衡点 f(y*) = 0 → y* = -1, 0, 1
 *   稳定性由 f'(y*) 的符号定：f' = 1 - 3y²
 *     y* = -1 : f' = -2 < 0 → 稳定（吸引）
 *     y* =  0 : f' =  1 > 0 → 不稳定（排斥）
 *     y* =  1 : f' = -2 < 0 → 稳定（吸引）
 *   这是一条「双稳」相线：两个汇、一个源。
 */

/** 右端函数 f(y) = y - y³ */
export function flow(y: number): number {
  return y - y * y * y;
}

/** f'(y) = 1 - 3y² */
export function flowDerivative(y: number): number {
  return 1 - 3 * y * y;
}

/** 平衡点（f(y*) = 0 的根），本页固定为这三个 */
export const EQUILIBRIA: readonly number[] = [-1, 0, 1];

export interface Equilibrium {
  value: number;
  slope: number;
  /** stable = 吸引（f'<0），unstable = 排斥（f'>0） */
  stable: boolean;
}

/** 三个平衡点的信息：位置、f' 值、稳定性 */
export function equilibriaInfo(): Equilibrium[] {
  return EQUILIBRIA.map((value) => {
    const slope = flowDerivative(value);
    return { value, slope, stable: slope < 0 };
  });
}

/** 相线上一段区间内的流向：f(y) 的符号 = 箭头方向 */
export function flowSign(y: number): number {
  const v = flow(y);
  if (Math.abs(v) < 1e-9) return 0;
  return v > 0 ? 1 : -1;
}

/**
 * 用 RK4 从 y0 出发积分 y'=f(y)，返回 t∈[0, T] 的采样轨迹。
 * 用固定步长，保证拖动进度条时每帧结果一致（确定性）。
 */
export function trajectory(y0: number, T: number, samples = 160): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  if (T <= 0) return [[0, y0]];
  const h = T / samples;
  let y = y0;
  out.push([0, y]);
  for (let i = 0; i < samples; i += 1) {
    const t0 = i * h;
    const k1 = flow(y);
    const k2 = flow(y + (h / 2) * k1);
    const k3 = flow(y + (h / 2) * k2);
    const k4 = flow(y + h * k3);
    y += (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
    out.push([t0 + h, y]);
  }
  return out;
}

/** y0 最终流向哪个平衡点（取最近的那个） */
export function settleTarget(y0: number): number {
  if (Math.abs(y0) < 1e-6) return 0;
  return y0 > 0 ? 1 : -1;
}

/** 一维相线上「箭头长度」用的归一化正负号（带方向强度，供画箭头用） */
export function arrowLength(y: number): number {
  const v = flow(y);
  return Math.max(-1, Math.min(1, v / 0.6));
}
