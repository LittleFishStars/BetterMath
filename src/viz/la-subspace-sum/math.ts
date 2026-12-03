/**
 * 子空间的交、和与直和（纯数学，不碰 DOM）
 *
 * 三维里两张过原点的平面：法向量不平行时交出一条直线，和是整个 R³；
 * 维数公式 dim U + dim W = dim(U∩W) + dim(U+W) 因此写成 2 + 2 = 1 + 3。
 * 换成「平面 + 一条不在平面里的直线」，交只剩原点，这就是直和。
 */

export type V3 = readonly [number, number, number];

/** 平面方块的边长 */
export const PLANE_SIZE = 1.8;

export function cross(a: V3, b: V3): V3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

export function dot(a: V3, b: V3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function norm(a: V3): number {
  return Math.hypot(a[0], a[1], a[2]);
}

export function scaleVec(a: V3, k: number): V3 {
  return [a[0] * k, a[1] * k, a[2] * k];
}

export function normalize(a: V3): V3 {
  const length = norm(a) || 1;
  return scaleVec(a, 1 / length);
}

export function isZero(a: V3, eps = 1e-6): boolean {
  return norm(a) <= eps;
}

/** U 的基：xy 平面上的两条边 */
export function uBasis(): [V3, V3] {
  return [
    [PLANE_SIZE, 0, 0],
    [0, PLANE_SIZE, 0],
  ];
}

/** W 的基：把 e₂ 绕 x 轴转 φ，第二根基向量就离开 xy 平面 */
export function wBasis(phi: number): [V3, V3] {
  return [
    [PLANE_SIZE, 0, 0],
    [0, PLANE_SIZE * Math.cos(phi), PLANE_SIZE * Math.sin(phi)],
  ];
}

/** 让平行四边形以原点为中心 */
export function centeredOrigin(e1: V3, e2: V3): V3 {
  return [-0.5 * (e1[0] + e2[0]), -0.5 * (e1[1] + e2[1]), -0.5 * (e1[2] + e2[2])];
}

/** 两张平面的单位法向量 */
export function normals(phi: number): { nU: V3; nW: V3 } {
  return {
    nU: [0, 0, 1],
    nW: [0, -Math.sin(phi), Math.cos(phi)],
  };
}

/**
 * 交线的方向：两个法向量叉乘。
 * 叉乘为零向量 ⇔ 法向量平行 ⇔ 两张平面是同一张。
 */
export function intersectionDirection(phi: number): V3 | null {
  const { nU, nW } = normals(phi);
  const dir = cross(nU, nW);
  return isZero(dir, 1e-3) ? null : normalize(dir);
}

export interface Dims {
  /** 交的维数 */
  dimI: number;
  /** 和的维数 */
  dimS: number;
  /** 是不是直和：交只有原点 */
  direct: boolean;
}

/** 两张过原点的平面的交与和 */
export function planePlaneDims(phi: number): Dims {
  // 两张过原点的平面：相交于直线（dim 1）或重合（dim 2）。
  // 交永远不可能只有原点，所以两张平面从不构成直和。
  const dimI = intersectionDirection(phi) ? 1 : 2;
  return { dimI, dimS: 2 + 2 - dimI, direct: false };
}

/** 直线的方向：φ=0 是 z 轴（垂直于 U），φ=π/2 时整条线落进 U 里 */
export function lineDirection(phi: number): V3 {
  return [0, Math.sin(phi), Math.cos(phi)];
}

/** 平面 U 与直线 L 的交与和 */
export function planeLineDims(phi: number): Dims {
  // 直线在平面内 ⇔ 方向与法向量垂直
  const inPlane = Math.abs(dot(lineDirection(phi), normals(0).nU)) < 1e-3;
  const dimI = inPlane ? 1 : 0;
  return { dimI, dimS: 2 + 1 - dimI, direct: dimI === 0 };
}