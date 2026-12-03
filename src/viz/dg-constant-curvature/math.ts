/**
 * 常 Gauss 曲率曲面（纯数学，不碰 DOM）
 *
 * 三种曲率的模型：
 *   · K > 0 —— 球面，K = 1/R²；
 *   · K = 0 —— 平面（或圆柱等可展曲面）；
 *   · K < 0 —— 伪球面（tractroid），K = −1。
 *
 * 伪球面是悬链线绕轴旋转的曲面，参数化
 *
 *     x(u,v) = c·sech(u) cos v,  y(u,v) = c·sech(u) sin v,  z(u,v) = c·(u − tanh u)
 *
 * 缩放因子 c 把曲率变成 K = −1/c²（Minding：常曲率曲面局部等距，
 * 所以「一个负常数曲率」的曲面本质上是同一张伪球面，只是大小不同）。
 */

export type V3 = readonly [number, number, number];

/** 球面上的点 */
export function spherePoint(R: number, theta: number, phi: number): V3 {
  return [R * Math.sin(theta) * Math.cos(phi), R * Math.sin(theta) * Math.sin(phi), R * Math.cos(theta)];
}

/** 球面 Gauss 曲率 K = 1/R² */
export function sphereK(R: number): number {
  return 1 / (R * R);
}

/** 平面上的点（K = 0） */
export function planePoint(x: number, y: number): V3 {
  return [x, y, 0];
}

/** 平面 Gauss 曲率 = 0 */
export function planeK(): number {
  return 0;
}

/** 伪球面（缩放因子 c），u ∈ [0, ∞)，v ∈ [0, 2π) */
export function pseudoPoint(c: number, u: number, v: number): V3 {
  return [c * Math.cosh(u) ** -1 * Math.cos(v), c * Math.cosh(u) ** -1 * Math.sin(v), c * (u - Math.tanh(u))];
}

/** 伪球面 Gauss 曲率 K = −1/c² */
export function pseudoK(c: number): number {
  return -1 / (c * c);
}
