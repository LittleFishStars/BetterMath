/** 球面与柱面的生成与截线 · 纯数学 */
export type V3 = readonly [number, number, number];

export const TAU = Math.PI * 2;
/** 球半径 R = 1.3；柱面准线半径 r = 0.9 */
export const SPHERE_R = 1.3;
export const CYLINDER_R = 0.9;
export const CYLINDER_HALF_H = 1.1;

/** 半圆绕 z 轴旋转：az 是旋转角，pol 是极角 */
export function spherePoint(az: number, pol: number, r = SPHERE_R): V3 {
  return [r * Math.sin(pol) * Math.cos(az), r * Math.sin(pol) * Math.sin(az), r * Math.cos(pol)];
}

/** 直母线 (r, z) 沿准线圆平移 */
export function cylinderPoint(az: number, z: number, r = CYLINDER_R): V3 {
  return [r * Math.cos(az), r * Math.sin(az), z];
}

/** 水平面 z=c 截球面的圆半径：√(R²-c²) */
export function sphereTraceRadius(c: number, r = SPHERE_R): number {
  return Math.sqrt(Math.max(0, r * r - c * c));
}

/** z=c 处的水平圆；柱子截线半径恒为 r */
export function circleAt(z: number, r: number, steps = 80): V3[] {
  return Array.from({ length: steps + 1 }, (_, i) => cylinderPoint((i / steps) * TAU, z, r));
}
