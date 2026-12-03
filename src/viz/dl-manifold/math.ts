/**
 * 球极投影与坐标转移（纯数学，不碰 DOM）
 *
 * 圆 S¹：北极 N=(0,1)、南极 S=(0,-1)，点在角度 θ 处为 (cosθ, sinθ)。
 *   从 N 连直线交 x 轴于 u = tan(π/4 + θ/2)；
 *   从 S 连直线交 x 轴于 v = tan(π/4 - θ/2)；
 *   两者的乘积恒为 1（u·v = 1），所以转移映射就是 u ↦ 1/u。
 *
 * 球面 S²：N=(0,0,1)、S=(0,0,-1)。
 *   u = (x,y)/(1-z)，v = (x,y)/(1+z) = u/|u|²，且 |u|·|v| = 1。
 */

export type P2 = readonly [number, number];
export type P3 = readonly [number, number, number];

export const TAU = Math.PI * 2;

/** 单位圆上角度 θ 处的点 */
export function circlePoint(theta: number): P2 {
  return [Math.cos(theta), Math.sin(theta)];
}

/** 北极投影：u = x/(1-y) = tan(π/4 + θ/2) */
export function northU(theta: number): number {
  return Math.tan(Math.PI / 4 + theta / 2);
}

/** 南极投影：v = x/(1+y) = tan(π/4 - θ/2) */
export function southV(theta: number): number {
  return Math.tan(Math.PI / 4 - theta / 2);
}

/** 重叠区上的坐标转移：v = 1/u */
export function transferCircle(u: number): number {
  return 1 / u;
}

/** 方位角取 0 时，由高度 z 定出的球面点 */
export function sphereOnMeridian(z: number): P3 {
  const r = Math.sqrt(Math.max(0, 1 - z * z));
  return [r, 0, z];
}

/** 北极投影：球面点 → 赤道平面 */
export function northImage(p: P3): P2 {
  const d = 1 - p[2];
  return [p[0] / d, p[1] / d];
}

/** 南极投影：球面点 → 赤道平面 */
export function southImage(p: P3): P2 {
  const d = 1 + p[2];
  return [p[0] / d, p[1] / d];
}

/** 关于单位圆的反演：u ↦ u/|u|²（S² 上的转移映射） */
export function circleInverse(u: P2): P2 {
  const n = u[0] * u[0] + u[1] * u[1];
  if (n === 0) return [0, 0];
  return [u[0] / n, u[1] / n];
}

/** |u| = sqrt((1+z)/(1-z)) */
export function radiusOfZ(z: number): number {
  return Math.sqrt((1 + z) / (1 - z));
}

/** 上式的反函数：z = (r²-1)/(r²+1) */
export function zOfRadius(r: number): number {
  const k = r * r;
  return (k - 1) / (k + 1);
}