/**
 * 挠率与 Frenet 公式（纯数学，不碰 DOM）
 *
 * 一族螺旋线 r(u) = (a cos u, a sin u, b u)，闭式解：
 *
 *   |r'| = c = √(a²+b²)
 *   T = (−a sin u, a cos u, b)/c
 *   N = (−cos u, −sin u, 0)
 *   B = (b sin u, −b cos u, a)/c
 *   κ = a/(a²+b²),   τ = b/(a²+b²),   κ²+τ² = 1/(a²+b²)
 *
 * 取 b = 0 就退化成圆（τ = 0，整条曲线躺在一个平面里），
 * 所以「从平面圆到空间螺旋」是同一条公式里的连续变形，不是两张图。
 */
export type V3 = readonly [number, number, number];

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const scale = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];

export interface Helix {
  a: number;
  b: number;
}

export const HELIX_A = 1;
export const HELIX_B = 0.55;
/** 参数区间：走完约 0.7 圈 */
export const U_FROM = 0;
export const U_TO = 4.4;

export const helixOf = (b: number): Helix => ({ a: HELIX_A, b });

export const speed = (h: Helix): number => Math.hypot(h.a, h.b);

export const pointAt = (h: Helix, u: number): V3 => [
  h.a * Math.cos(u),
  h.a * Math.sin(u),
  h.b * u,
];

export const tangentAt = (h: Helix, u: number): V3 => [
  (-h.a * Math.sin(u)) / speed(h),
  (h.a * Math.cos(u)) / speed(h),
  h.b / speed(h),
];

export const normalAt = (u: number): V3 => [-Math.cos(u), -Math.sin(u), 0];

export const binormalAt = (h: Helix, u: number): V3 => [
  (h.b * Math.sin(u)) / speed(h),
  (-h.b * Math.cos(u)) / speed(h),
  h.a / speed(h),
];

/** κ = a/(a²+b²) */
export const curvature = (h: Helix): number => h.a / (h.a * h.a + h.b * h.b);

/** τ = b/(a²+b²) */
export const torsion = (h: Helix): number => h.b / (h.a * h.a + h.b * h.b);

/** 密切平面与水平面的夹角 = arctan(b/a) = arctan(τ/κ) */
export const planeTilt = (h: Helix): number => Math.atan2(h.b, h.a);

export function samples(h: Helix, from = U_FROM, to = U_TO, count = 220): V3[] {
  return Array.from({ length: count + 1 }, (_, i) => pointAt(h, from + ((to - from) * i) / count));
}

/** 密切平面上的正方形：四角在 P ± L·T ± L·N */
export function osculatingQuad(p: V3, t: V3, n: V3, half: number): V3[] {
  const a = add(p, add(scale(t, half), scale(n, half)));
  const b = add(p, add(scale(t, -half), scale(n, half)));
  const c = add(p, add(scale(t, -half), scale(n, -half)));
  const d = add(p, add(scale(t, half), scale(n, -half)));
  return [a, b, c, d];
}

/**
 * 把曲线上各点的 B 平移到原点，尖端描出的圆。
 *
 * B 的 z 分量恒为 a/c、水平分量长 b/c，所以这条「B 锥」是
 * 平面 z = a/c 上半径 b/c 的圆 —— B 只绕轴匀速转，不会乱指。
 */
export function binormalLocus(h: Helix, from = U_FROM, to = U_TO, count = 48): V3[] {
  return Array.from({ length: count + 1 }, (_, i) =>
    binormalAt(h, from + ((to - from) * i) / count),
  );
}

/** 挠率的定义式读数：单位弧长内 B 转过的弧度 */
export const binormalTurnRate = (h: Helix): number => h.b / (h.a * h.a + h.b * h.b);