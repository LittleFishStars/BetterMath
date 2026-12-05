/**
 * 直射（射影变换）的两个模型：纯数学。
 * ① 透视：中心 O 把平面 z=0 的点投到倾斜平面 z = y·tanβ；
 * ② 透射：固定轴 y=0 与中心 (0,c) 的平面直射。
 */
export interface Vec2 {
  x: number;
  y: number;
}

export type Vec3 = readonly [number, number, number];

/** 从 O 出发，把 z=0 上的 P 投到倾斜平面 z = y·tanβ 上 */
export function projectToTilted(p: Vec3, center: Vec3, tanBeta: number): Vec3 {
  const [ox, oy, oz] = center;
  const [x, y] = p;
  const denominator = oz + tanBeta * (y - oy);
  if (Math.abs(denominator) < 1e-9) return [NaN, NaN, NaN];
  const s = (oz - tanBeta * oy) / denominator;
  return [ox + s * (x - ox), oy + s * (y - oy), oz * (1 - s)];
}

/**
 * 透射（homology）：固定轴 y=0 与中心 (0,c)。
 * 齐次矩阵为 [[1,0,0],[0,p,0],[0,(p-1)/c,1]]；点沿过中心的射线滑动。
 */
export function homology(x: number, y: number, centerY: number, p: number): Vec2 {
  const denominator = 1 + ((p - 1) * y) / centerY;
  if (Math.abs(denominator) < 1e-9) return { x: NaN, y: NaN };
  return { x: x / denominator, y: (p * y) / denominator };
}

/** 同源的齐次矩阵（给核对用） */
export function homologyMatrix(centerY: number, p: number): number[] {
  return [1, 0, 0, 0, p, 0, 0, (p - 1) / centerY, 1];
}
