/**
 * 直线与平面方程 · 纯数学
 *
 * 点法式 n·(r−r₀)=0；参数式 r=r₀+t·d。
 * 验证、求交、点到平面距离等纯计算。
 */

export type V3 = readonly [number, number, number];

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const norm = (a: V3): number => Math.hypot(a[0], a[1], a[2]);

/** 点法式：n·(r−r₀)，点在平面上 ⇔ 结果 0 */
export const planeResidual = (n: V3, r0: V3, r: V3): number => dot(n, sub(r, r0));

/** 点到平面距离：|n·(r−r₀)|/|n| */
export const pointPlaneDistance = (n: V3, r0: V3, r: V3): number =>
  Math.abs(planeResidual(n, r0, r)) / norm(n);

/** 直线参数式：r = r0 + t·d */
export const lineAt = (r0: V3, d: V3, t: number): V3 => add(r0, mul(d, t));

/**
 * 直线与平面交点：
 *   n·(r0 + t·d − p) = 0  ⇒  t = n·(p − r0) / (n·d)
 * 分母为 0（直线平行于平面）时返回 null。
 */
export function linePlaneIntersection(n: V3, p: V3, r0: V3, d: V3): V3 | null {
  const den = dot(n, d);
  if (Math.abs(den) < 1e-9) return null;
  const t = dot(n, sub(p, r0)) / den;
  return lineAt(r0, d, t);
}

/** 取与 d 垂直、且在 xy 平面内的一根向量（用于画平面片） */
export function perpendicular(d: V3): V3 {
  const c: V3 = [0, 0, 1];
  const cross: V3 = [
    d[1] * c[2] - d[2] * c[1],
    d[2] * c[0] - d[0] * c[2],
    d[0] * c[1] - d[1] * c[0],
  ];
  return norm(cross) < 1e-9 ? [1, 0, 0] : mul(cross, 1 / norm(cross));
}

/** 格式化：避免 −0.00 */
export const fmt = (v: number, digits = 2): string => {
  const x = Math.abs(v) < 5e-3 ? 0 : v;
  return x.toFixed(digits);
};

export const tuple = (p: V3, digits = 2): string =>
  `(${fmt(p[0], digits)}, ${fmt(p[1], digits)}, ${fmt(p[2], digits)})`;
