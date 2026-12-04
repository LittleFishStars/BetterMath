/**
 * 向量丛（纯数学，不碰 DOM）
 *
 * 平凡丛：底空间是单位圆 S¹，每一点 p 上粘一条竖直纤维 ℝ，
 * 总空间就是圆柱面 S¹ × ℝ —— 它整体「拉直」成直积，故叫平凡丛。
 *   底点 p(θ) = (cosθ, sinθ, 0)
 *   纤维：过 p、沿 z 方向的一整条线 { (cosθ, sinθ, t) : t ∈ ℝ }
 *
 * 切丛：底空间是单位球 S²，每点 p 的纤维是切平面 T_pS²（二维）。
 *   球面上 p(θ,φ) 处由两个切向量张成切平面，它们都与法向 n = p 垂直。
 */

export type V3 = readonly [number, number, number];

/** 圆 S¹ 上的点（放在 x-y 平面，z=0） */
export function circlePoint(theta: number): V3 {
  return [Math.cos(theta), Math.sin(theta), 0];
}

/** 平凡丛纤维上的点：底点 + 沿 z 方向伸出去 s */
export function fiberPoint(theta: number, s: number): V3 {
  return [Math.cos(theta), Math.sin(theta), s];
}

/** 单位球 S² 上的点（球坐标） */
export function spherePoint(theta: number, phi: number): V3 {
  return [
    Math.cos(theta) * Math.sin(phi),
    Math.sin(theta) * Math.sin(phi),
    Math.cos(phi),
  ];
}

/** 球面 p 处的两个正交切向量 eθ、eφ（单位） */
export function tangentBasis(theta: number, phi: number): [V3, V3] {
  // eθ = ∂/∂θ（水平切向），eφ = ∂/∂φ（经向切向）
  const eTheta: V3 = [-Math.sin(theta), Math.cos(theta), 0];
  const ePhi: V3 = [
    Math.cos(theta) * Math.cos(phi),
    Math.sin(theta) * Math.cos(phi),
    -Math.sin(phi),
  ];
  return [eTheta, ePhi];
}

/** 切平面上一点：p + a·eθ + b·eφ */
export function tangentPoint(
  theta: number,
  phi: number,
  a: number,
  b: number,
): V3 {
  const p = spherePoint(theta, phi);
  const [eTheta, ePhi] = tangentBasis(theta, phi);
  return [
    p[0] + a * eTheta[0] + b * ePhi[0],
    p[1] + a * eTheta[1] + b * ePhi[1],
    p[2] + a * eTheta[2] + b * ePhi[2],
  ];
}

/** 向量加法（世界坐标） */
export function add(a: V3, b: V3): V3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}
