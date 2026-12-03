/**
 * 平面场（分布）与可积性（纯数学，不碰 DOM）
 *
 * 取 ξ_k = span(X, Y)，X = ∂x，Y = ∂y + kx·∂z：
 *   李括号 [X,Y] = ∂x(kx)∂z = k·∂z。
 *   k = 0 时 ξ₀ 就是水平平面的场，叶是 z = 常数，处处可积；
 *   k ≠ 0 时 [X,Y] ∉ ξ，按 Frobenius 定理不可积。
 *
 * 「不可积」的初等验证：若叶能写成图像 z = u(x,y)，则
 *   X 与图相切 ⟹ u_x = 0；
 *   Y 与图相切 ⟹ u_y + kx = 0 ⟹ u_y = −kx；
 *   于是 u_xy 一边是 ∂y(0) = 0、另一边是 ∂x(−kx) = −k，k ≠ 0 时矛盾。
 *
 * 同一个 k 也出现在闭合回路上：沿场把 (0,0) 绕单位方形走一圈，
 * 回到同一个 (x,y) 时 z 多了 ∮ kx dy = k·面积 = k —— 这正是 [X,Y] 的体现。
 */

export type V3 = readonly [number, number, number];

export const X_FIELD: V3 = [1, 0, 0];

/** Y = ∂y + kx·∂z，在横坐标 x 处 */
export function fieldY(x: number, k: number): V3 {
  return [0, 1, k * x];
}

/** 李括号 [X,Y] 的 z 分量 */
export function bracketZ(k: number): number {
  return k;
}

/** 在 (x,y,0) 处那个二维小平面的四个角，半边长 s */
export function fieldPatch(x: number, y: number, k: number, s: number): V3[] {
  const ax = (s * X_FIELD[0]) / 2;
  const az = (s * X_FIELD[2]) / 2;
  const by = (s * 1) / 2;
  const bz = (s * k * x) / 2;
  return [
    [x + ax + 0, y + by, az + bz],
    [x - ax + 0, y + by, -az + bz],
    [x - ax + 0, y - by, -az - bz],
    [x + ax + 0, y - by, az - bz],
  ];
}

/**
 * 沿场走一圈的路径参数：q ∈ [0,4]，四段各占 1。
 * 走到终点时 (x,y) 回到原点，z 却停在 k。
 */
export function loopPoint(q: number, k: number): V3 {
  const u = Math.max(0, Math.min(1, q));
  if (q <= 1) return [u, 0, 0];
  if (q <= 2) return [1, u, k * u];
  if (q <= 3) return [3 - q, 1, k];
  return [0, 4 - q, k];
}

/** 整条回路折线，n 段采样 */
export function loopPath(k: number, n: number): V3[] {
  return Array.from({ length: n + 1 }, (_, i) => loopPoint((4 * i) / n, k));
}

/** 图像 z = u(x,y) 必须满足的两个偏导，以及它们推出的交叉偏导 */
export function graphCheck(k: number): { ux: string; uy: string; uxy1: number; uxy2: number } {
  return { ux: '0', uy: `−${k.toFixed(2)}x`, uxy1: 0, uxy2: -k };
}