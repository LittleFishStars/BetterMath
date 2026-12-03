/**
 * 整体 Gauss–Bonnet 定理（纯数学，不碰 DOM）
 *
 * 对无边界闭曲面 M：
 *
 *     ∫∫_M K dA = 2π χ(M)
 *
 * 总曲率只由欧拉数（拓扑）决定，与曲面的具体形状无关。
 *
 * 环面 T²：大半径 R、管半径 r 的参数化
 *
 *     r(u,v) = ((R + r cos v) cos u, (R + r cos v) sin u, r sin v)
 *
 * Gauss 曲率与面积元：
 *
 *     K = cos v / (r (R + r cos v))，  dA = r (R + r cos v) du dv
 *
 * 于是 K dA = cos v du dv，总曲率
 *
 *     ∫∫_T² K dA = ∫₀^{2π}∫₀^{2π} cos v du dv = 0 = 2π·χ(T²)（χ=0）
 *
 * 正曲率带（外圈 v∈(−π/2, π/2)）贡献 +4π，负曲率带（内圈）贡献 −4π，恰好抵消。
 *
 * 球面 S²：K = 1/R²，dA = R² sinθ dθ dφ，
 *
 *     ∫∫_S² K dA = ∫ sinθ dθ dφ = 4π = 2π·χ(S²)（χ=2）
 */

export type V3 = readonly [number, number, number];

export const TAU = Math.PI * 2;

/** 环面上的点 */
export function torusPoint(R: number, r: number, u: number, v: number): V3 {
  return [
    (R + r * Math.cos(v)) * Math.cos(u),
    (R + r * Math.cos(v)) * Math.sin(u),
    r * Math.sin(v),
  ];
}

/** 环面 Gauss 曲率 K(v) = cos v / (r (R + r cos v)) */
export function torusGaussCurvature(R: number, r: number, v: number): number {
  return Math.cos(v) / (r * (R + r * Math.cos(v)));
}

/** K dA = cos v（对 du dv 的积分核，v 处） */
export function torusKdA(v: number): number {
  return Math.cos(v);
}

/** 环面总曲率（解析 = 0） */
export function torusTotalCurvature(): number {
  return 0;
}

/** 环面正曲率带的总曲率 = +4π */
export function torusPositivePart(): number {
  return 4 * Math.PI;
}

/** 环面负曲率带的总曲率 = −4π */
export function torusNegativePart(): number {
  return -4 * Math.PI;
}

/** 球面上的点 */
export function spherePoint(R: number, theta: number, phi: number): V3 {
  return [R * Math.sin(theta) * Math.cos(phi), R * Math.sin(theta) * Math.sin(phi), R * Math.cos(theta)];
}

/** 球面 Gauss 曲率 K = 1/R² */
export function sphereGaussCurvature(R: number): number {
  return 1 / (R * R);
}

/** 球面总曲率 = 4π（与半径无关） */
export function sphereTotalCurvature(): number {
  return 4 * Math.PI;
}
