/**
 * 坐标变换与不变量 · 纯数学
 *
 * 直角坐标变换：x′ = M x + t，其中 M = R(θ)·S(s)。
 *   · s = 0 时 M 是正交矩阵（旋转或反射），距离、夹角、面积全部保持不变；
 *   · s ≠ 0 时 S 是剪切，M 不再正交，长度会被拉长 —— 用它作对照，
 *     把「不变量只属于正交变换」照出来。
 *
 * 这里只算几何，不碰 DOM。
 */

export type V2 = readonly [number, number];

/** 固定的参照三角形（世界坐标） */
export const TRI: readonly V2[] = [
  [0, 0],
  [1.15, 0],
  [0.45, 0.95],
];

export interface Transform {
  /** 旋转角（弧度） */
  theta: number;
  /** 平移 */
  tx: number;
  ty: number;
  /** 剪切量：0 为正交变换，非 0 会改变长度 */
  shear: number;
}

export const IDENTITY: Transform = { theta: 0, tx: 0, ty: 0, shear: 0 };

/** 线性部分 M = R(θ)·S(s)，S = [[1, s], [0, 1]] */
export function matrixOf(
  t: Transform,
): readonly [readonly [number, number], readonly [number, number]] {
  const c = Math.cos(t.theta);
  const s = Math.sin(t.theta);
  return [
    [c, c * t.shear - s],
    [s, s * t.shear + c],
  ];
}

/** 变换一个点：p ↦ M p + t */
export function apply(t: Transform, p: V2): V2 {
  const m = matrixOf(t);
  return [
    m[0][0] * p[0] + m[0][1] * p[1] + t.tx,
    m[1][0] * p[0] + m[1][1] * p[1] + t.ty,
  ];
}

/** 变换一组点 */
export function applyAll(t: Transform, points: readonly V2[]): V2[] {
  return points.map((p) => apply(t, p));
}

/** 逆变换读数：已知世界坐标 p，求它在新坐标系里的坐标 p′ = M⁻¹(p − t) */
export function toNewCoords(t: Transform, p: V2): V2 {
  const m = matrixOf(t);
  const det = m[0][0] * m[1][1] - m[0][1] * m[1][0] || 1;
  const bx = p[0] - t.tx;
  const by = p[1] - t.ty;
  return [
    (m[1][1] * bx - m[0][1] * by) / det,
    (-m[1][0] * bx + m[0][0] * by) / det,
  ];
}

/** 旋转后的 x 轴方向（新坐标系的第一个基向量） */
export function axisX(theta: number): V2 {
  return [Math.cos(theta), Math.sin(theta)];
}

/** 旋转后的 y 轴方向 */
export function axisY(theta: number): V2 {
  return [-Math.sin(theta), Math.cos(theta)];
}

export function dist(a: V2, b: V2): number {
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

/** 三条边长 |AB|, |BC|, |CA| */
export function sideLengths(points: readonly V2[]): readonly [number, number, number] {
  return [dist(points[0], points[1]), dist(points[1], points[2]), dist(points[2], points[0])];
}

/** 顶点 b 处的夹角（弧度） */
export function angleAt(a: V2, b: V2, c: V2): number {
  const u: V2 = [a[0] - b[0], a[1] - b[1]];
  const v: V2 = [c[0] - b[0], c[1] - b[1]];
  const nu = Math.hypot(u[0], u[1]) || 1;
  const nv = Math.hypot(v[0], v[1]) || 1;
  const cos = (u[0] * v[0] + u[1] * v[1]) / (nu * nv);
  return Math.acos(Math.min(1, Math.max(-1, cos)));
}

/** 三角形面积 */
export function areaOf(a: V2, b: V2, c: V2): number {
  return Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
}

/** 线段中点 */
export function midpoint(a: V2, b: V2): V2 {
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
}

/** 相对原长最大的长度偏差（0 表示完全保长） */
export function maxStretch(original: readonly V2[], image: readonly V2[]): number {
  const a = sideLengths(original);
  const b = sideLengths(image);
  let worst = 0;
  for (let i = 0; i < 3; i += 1) {
    const ratio = Math.abs(b[i] - a[i]) / (a[i] || 1);
    if (ratio > worst) worst = ratio;
  }
  return worst;
}
