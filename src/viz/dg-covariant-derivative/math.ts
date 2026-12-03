/**
 * 协变微分与平行移动 —— 纯数学（不碰 DOM）
 *
 * 单位球面，θ 是从北极量起的极角、φ 是经度：
 *
 *   p(θ, φ) = (sinθ cosφ, sinθ sinφ, cosθ)
 *   e_φ = (−sinφ, cosφ, 0)          ← 沿纬线，单位长
 *   e_θ = (cosθ cosφ, cosθ sinφ, −sinθ)  ← 沿经线向南，单位长
 *
 * 一、切向量沿纬线走时，普通导数 dT/ds 并不落在切平面里：
 *
 *   dT/ds = −p − cotθ · e_θ
 *           ↑ 法向部分        ↑ 切向部分（协变导数）
 *
 * 曲面的居民只能看见切向那一半，它的模长 cotθ 就是测地曲率。
 *
 * 二、平行移动：沿纬线把 V 平移一圈（切向投影的导数处处为零），
 *
 *   V(φ) = cos(φ cosθ) e_φ + sin(φ cosθ) e_θ
 *
 * 回到起点时 V 相对出发位置转了 2π(1 − cosθ) —— 正好是这条纬线围住的球冠面积。
 */

export type Vec3 = readonly [number, number, number];

const TAU = Math.PI * 2;

export function spherePoint(theta: number, phi: number): Vec3 {
  const st = Math.sin(theta);
  return [st * Math.cos(phi), st * Math.sin(phi), Math.cos(theta)];
}

export function ePhi(_theta: number, phi: number): Vec3 {
  return [-Math.sin(phi), Math.cos(phi), 0];
}

export function eTheta(theta: number, phi: number): Vec3 {
  const ct = Math.cos(theta);
  return [ct * Math.cos(phi), ct * Math.sin(phi), -Math.sin(theta)];
}

const add = (a: Vec3, b: Vec3, sa = 1, sb = 1): Vec3 => [
  a[0] * sa + b[0] * sb,
  a[1] * sa + b[1] * sb,
  a[2] * sa + b[2] * sb,
];

/** 沿纬线的一段弧（θ 固定，φ 从 from 到 to） */
export function parallelArc(theta: number, from: number, to: number, count = 120): Vec3[] {
  return Array.from({ length: count + 1 }, (_, i) =>
    spherePoint(theta, from + ((to - from) * i) / count),
  );
}

/** 纬线长度：2π sinθ */
export const parallelLength = (theta: number): number => TAU * Math.sin(theta);

/** 圆周半径（到转轴的距离）：sinθ */
export const parallelRadius = (theta: number): number => Math.sin(theta);

/** 测地曲率 κ_g = cotθ —— 切向那一半导数的大小 */
export function geodesicCurvature(theta: number): number {
  const st = Math.sin(theta);
  return st < 1e-9 ? 0 : Math.cos(theta) / st;
}

/** 法曲率：单位球面上沿任何方向都是 1 */
export const NORMAL_CURVATURE = 1;

/** 切向量 T = e_φ 沿纬线的普通导数 dT/ds = −p − cotθ e_θ */
export function tangentDerivative(theta: number, phi: number): Vec3 {
  const p = spherePoint(theta, phi);
  return add(p, eTheta(theta, phi), -1, -geodesicCurvature(theta));
}

/** 平行移动后的向量：V(φ) = cos(φcosθ) e_φ + sin(φcosθ) e_θ */
export function transportedVector(theta: number, phi: number): Vec3 {
  const a = phi * Math.cos(theta);
  return add(ePhi(theta, phi), eTheta(theta, phi), Math.cos(a), Math.sin(a));
}

/** 平行移动绕一圈转过的角：2π(1 − cosθ)，也就是围住的球冠面积 */
export const holonomy = (theta: number): number => TAU * (1 - Math.cos(theta));

/** 球冠（θ 以内）的面积 / 表面积 4π —— 用来说明「转角 = 面积」 */
export const capArea = (theta: number): number => TAU * (1 - Math.cos(theta));

/** 把向量缩放到指定长度 */
export function unit3(v: Vec3, length: number): Vec3 {
  const n = Math.hypot(v[0], v[1], v[2]) || 1;
  return [(v[0] / n) * length, (v[1] / n) * length, (v[2] / n) * length];
}

/** 带平滑的位移：用于把一个箭头从 a 拖到 b */
export function lerp3(a: Vec3, b: Vec3, p: number): Vec3 {
  return [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p, a[2] + (b[2] - a[2]) * p];
}
