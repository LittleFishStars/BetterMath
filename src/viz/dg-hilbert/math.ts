/**
 * Hilbert 定理的纯数学（不碰 DOM）。
 *
 * tractricoid 是 $K\\equiv-1$ 的局部曲面模型；$u\\to0$ 时参数化退化，出现有限边界。
 * 这只说明此模型不是完备双曲平面的全局嵌入，不构成 Hilbert 定理的证明。
 *
 * Hilbert 定理的结论是双曲平面不存在完备等距浸入 $\\mathbb R^3$；其证明依赖
 * 全局几何论证，不能简化为「完备曲面必有某点 $K>0$」。
 */
export type V3 = readonly [number, number, number];

export const add = (p: V3, q: V3): V3 => [p[0] + q[0], p[1] + q[1], p[2] + q[2]];

export const scale = (p: V3, k: number): V3 => [p[0] * k, p[1] * k, p[2] * k];

/** 伪球面（tractricoid），u > 0，v ∈ [0, 2π)，K ≡ -1 */
export function tractricoid(u: number, v: number): V3 {
  const sech = 1 / Math.cosh(u);
  return [sech * Math.cos(v), sech * Math.sin(v), u - Math.tanh(u)];
}

/** 伪球面在 u 处的边界圆半径（u → 0 时趋于 1）。 */
export function ridgeRadius(u: number): number {
  return 1 / Math.cosh(u);
}

/** 球面上的示意点与外法向，仅用于展示正曲率局部模型；不作 Hilbert 定理证明。 */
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
