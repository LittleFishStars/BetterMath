/** 空间中两直线的位置关系 · 纯数学 */
export type V3 = readonly [number, number, number];

export interface Line {
  readonly p: V3;
  readonly d: V3;
}

const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const norm = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
export function unit(a: V3): V3 {
  const n = norm(a) || 1;
  return mul(a, 1 / n);
}

/**
 * 两直线的最近点（公垂线的两端）。
 * 解 (P₁+s d₁ − P₂ − t d₂) ⟂ d₁, d₂；平行时退化，取一端的任意点。
 */
export function closestPoints(l1: Line, l2: Line): { on1: V3; on2: V3; distance: number } {
  const w = sub(l1.p, l2.p);
  const a = dot(l1.d, l1.d);
  const b = dot(l1.d, l2.d);
  const c = dot(l2.d, l2.d);
  const d = dot(l1.d, w);
  const e = dot(l2.d, w);
  const denom = a * c - b * b;
  const s = denom > 1e-12 ? (b * e - c * d) / denom : -d / (a || 1);
  const t = denom > 1e-12 ? (a * e - b * d) / denom : 0;
  const on1 = add(l1.p, mul(l1.d, s));
  const on2 = add(l2.p, mul(l2.d, t));
  return { on1, on2, distance: norm(sub(on1, on2)) };
}

/** 两直线的夹角取锐角或直角：cosθ = |d₁·d₂|/(‖d₁‖‖d₂‖) */
export function angleDeg(l1: Line, l2: Line): number {
  const value = Math.abs(dot(l1.d, l2.d)) / (norm(l1.d) * norm(l2.d) || 1);
  return (Math.acos(Math.min(1, value)) * 180) / Math.PI;
}

/** 异面直线的距离也可用混合积：|(P₂−P₁)·(d₁×d₂)| / ‖d₁×d₂‖ */
export function skewDistance(l1: Line, l2: Line): number {
  const n = cross(l1.d, l2.d);
  return Math.abs(dot(sub(l2.p, l1.p), n)) / (norm(n) || 1);
}

/** 沿直线取一段用于绘制 */
export function segmentOf(line: Line, from = -3.2, to = 3.2): [V3, V3] {
  return [add(line.p, mul(line.d, from)), add(line.p, mul(line.d, to))];
}
