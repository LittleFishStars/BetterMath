/**
 * Hilbert 定理的纯数学（不碰 DOM）。
 *
 * 伪球面（tractricoid）是 K ≡ -1 的旋转曲面：
 *   x(u,v) = sech u · cos v
 *   y(u,v) = sech u · sin v
 *   z(u,v) = u - tanh u
 * 它在 u → ∞ 方向完备，但在 u = 0 处终止于一条「脊」（z = 0 上的单位圆），
 * 曲面在这里不光滑、无法再延拓 —— 这正是「K ≡ 负常数不能完备」的直观体现。
 *
 * 完备性的论证用到：完备曲面上以某点为心的最大测地球，在其边界（离中心最远）
 * 处曲面必与球相切且弯向球内，于是那一点的两个主曲率同号、K > 0。
 */
export type V3 = readonly [number, number, number];

export const add = (p: V3, q: V3): V3 => [p[0] + q[0], p[1] + q[1], p[2] + q[2]];

export const scale = (p: V3, k: number): V3 => [p[0] * k, p[1] * k, p[2] * k];

/** 伪球面（tractricoid），u > 0，v ∈ [0, 2π)，K ≡ -1 */
export function tractricoid(u: number, v: number): V3 {
  const sech = 1 / Math.cosh(u);
  return [sech * Math.cos(v), sech * Math.sin(v), u - Math.tanh(u)];
}

/**
 * 伪球面在 u 处的脊半径（u → 0 时趋于 1，是那条尖脊所在圆）。
 * 用来在曲面上标出「无法延拓」的边界。
 */
export function ridgeRadius(u: number): number {
  return 1 / Math.cosh(u);
}

/**
 * 完备曲面上「最远点」论证里的一个截面示意：
 * 在球面（K = 1/R² > 0）上取一点 q，展示它附近曲面凸向内部，
 * 两个主曲率同号。这里直接返回球面上的一点与法向，供渲染使用。
 */
export function spherePoint(radius: number, theta: number, phi: number): V3 {
  return [
    radius * Math.sin(theta) * Math.cos(phi),
    radius * Math.sin(theta) * Math.sin(phi),
    radius * Math.cos(theta),
  ];
}

/** 球面上 (θ,φ) 处的外法向（单位） */
export function sphereNormal(radius: number, theta: number, phi: number): V3 {
  const p = spherePoint(radius, theta, phi);
  const len = Math.hypot(p[0], p[1], p[2]) || 1;
  return scale(p, 1 / len);
}

/**
 * 把 u ∈ [uMin, uMax] 的伪球面片画出来时，逐点算它的高度范围，
 * 供渲染时对曲面上那条「脊」定位。
 */
export function ridgeCircle(u0: number, segments = 120): V3[] {
  const pts: V3[] = [];
  for (let i = 0; i <= segments; i += 1) {
    const v = (2 * Math.PI * i) / segments;
    pts.push(tractricoid(u0, v));
  }
  return pts;
}
