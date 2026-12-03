/**
 * Gauss 映射的度（纯数学，不碰 DOM）
 *
 * Gauss 映射把曲面上每点的单位法向量送到球心，端点落在单位球上：
 *
 *     N : M → S²，  deg N = χ(M) / 2
 *
 * 球面 S²：法向量 N(p) = p/R 就是单位球上的点本身，把球面映到单位球是
 * 一一对应，度 = 1 = χ(S²)/2 = 2/2。
 *
 * 环面 T²：r(u,v) = ((R+r cos v)cos u, (R+r cos v)sin u, r sin v)，
 * 单位法向量 N(u,v) = (cos v cos u, cos v sin u, sin v)。外圈（v∈(−π/2, π/2)）
 * 正向覆盖单位球一次（度贡献 +1），内圈反向再覆盖一次（度贡献 −1），
 * 总度 = 0 = χ(T²)/2 = 0/2。
 */

export type V3 = readonly [number, number, number];

/** 球面（半径 R）上的点 */
export function spherePoint(R: number, theta: number, phi: number): V3 {
  return [R * Math.sin(theta) * Math.cos(phi), R * Math.sin(theta) * Math.sin(phi), R * Math.cos(theta)];
}

/** 球面的单位法向量 = 单位球上的点（Gauss 映射的像） */
export function sphereNormal(theta: number, phi: number): V3 {
  return [Math.sin(theta) * Math.cos(phi), Math.sin(theta) * Math.sin(phi), Math.cos(theta)];
}

/** 环面上的点 */
export function torusPoint(R: number, r: number, u: number, v: number): V3 {
  return [
    (R + r * Math.cos(v)) * Math.cos(u),
    (R + r * Math.cos(v)) * Math.sin(u),
    r * Math.sin(v),
  ];
}

/** 环面的单位法向量 = Gauss 映射的像（单位球上的点） */
export function torusNormal(u: number, v: number): V3 {
  return [Math.cos(v) * Math.cos(u), Math.cos(v) * Math.sin(u), Math.sin(v)];
}

/** 球面 Gauss 映射的度 = 1 */
export function sphereDegree(): number {
  return 1;
}

/** 环面 Gauss 映射的度 = 0 */
export function torusDegree(): number {
  return 0;
}

/** 欧拉数的一半：球面 χ=2 → 1，环面 χ=0 → 0 */
export function halfEuler(sphere: boolean): number {
  return sphere ? 1 : 0;
}
