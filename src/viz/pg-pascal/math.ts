/**
 * Pascal 定理与 Brianchon 对偶的齐次坐标计算（纯数学，不碰 DOM）
 *
 * 齐次坐标 [x, y, 1]：两点连线用叉积，两线交点也用叉积。
 * 这样平行线在无穷远处也有交点，射影定理无需分情况讨论。
 */

export type Vec3 = readonly [number, number, number];
export type Vec2 = readonly [number, number];

export const RADIUS = 2.2;

/** 圆上一点，参数是极角 */
export function circlePoint(theta: number, radius = RADIUS): Vec3 {
  return [radius * Math.cos(theta), radius * Math.sin(theta), 1];
}

export function cross(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

/** 化为仿射坐标；直线在无穷远时返回 null */
export function affine(p: Vec3): Vec2 | null {
  return Math.abs(p[2]) < 1e-9 ? null : [p[0] / p[2], p[1] / p[2]];
}

/** 两点连线（齐次直线） */
export function join(a: Vec3, b: Vec3): Vec3 {
  return cross(a, b);
}

/** 两线交点（齐次点） */
export function meet(a: Vec3, b: Vec3): Vec3 {
  return cross(a, b);
}

/** 三角形有向面积的两倍，用来度量共线残差 */
export function area2(a: Vec2, b: Vec2, c: Vec2): number {
  return (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
}

export interface PascalData {
  /** 六个顶点 */
  vertices: Vec3[];
  /** 六条边所在直线 */
  sides: Vec3[];
  /** 三对对边的交点（齐次坐标） */
  intersections: Vec3[];
  /** 三交点的共线残差 */
  residual: number;
}

/** 内接六边形：AB∩DE、BC∩EF、CD∩FA */
export function pascal(angles: readonly number[]): PascalData | null {
  if (angles.length !== 6) return null;
  const vertices = angles.map((a) => circlePoint(a));
  const sides = vertices.map((v, i) => join(v, vertices[(i + 1) % 6]));
  const intersections: Vec3[] = [];
  for (let i = 0; i < 3; i += 1) {
    intersections.push(meet(sides[i], sides[i + 3]));
  }
  const pts = intersections.map(affine);
  if (pts.some((p) => p === null)) return null;
  const [a, b, c] = pts as Vec2[];
  return { vertices, sides, intersections, residual: Math.abs(area2(a, b, c)) };
}

/** 过两点的直线的齐次系数 (a, b, c)：a x + b y + c = 0 */
export function lineThroughPoints(a: Vec2, b: Vec2): Vec3 {
  return join([a[0], a[1], 1], [b[0], b[1], 1]);
}

/** 把直线裁到矩形窗口，返回两个端点 */
export function clipLine(
  line: Vec3,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
): [Vec2, Vec2] | null {
  const [a, b, c] = line;
  const hits: Vec2[] = [];
  const add = (x: number, y: number): void => {
    if (x < xMin - 1e-9 || x > xMax + 1e-9 || y < yMin - 1e-9 || y > yMax + 1e-9) return;
    if (hits.some((q) => Math.hypot(q[0] - x, q[1] - y) < 1e-6)) return;
    hits.push([x, y]);
  };
  if (Math.abs(b) > 1e-12) {
    add(xMin, (-a * xMin - c) / b);
    add(xMax, (-a * xMax - c) / b);
  }
  if (Math.abs(a) > 1e-12) {
    add((-b * yMin - c) / a, yMin);
    add((-b * yMax - c) / a, yMax);
  }
  return hits.length >= 2 ? [hits[0], hits[hits.length - 1]] : null;
}

export interface BrianchonData {
  /** 六条切线（齐次直线） */
  tangents: Vec3[];
  /** 相邻切线的交点，即外切六边形的顶点 */
  vertices: Vec3[];
  /** 三条对顶点连线 */
  diagonals: Vec3[];
  /** 三条对角线的交点 */
  concurrency: Vec3;
  /** 第三条对角线过交点的残差 */
  residual: number | null;
}

/** 对偶：外切六边形的三条对角线共点 */
export function brianchon(angles: readonly number[]): BrianchonData | null {
  if (angles.length !== 6) return null;
  const tangents: Vec3[] = angles.map((a) => [Math.cos(a) / RADIUS, Math.sin(a) / RADIUS, -1]);
  const vertices = tangents.map((line, i) => meet(line, tangents[(i + 1) % 6]));
  const diagonals: Vec3[] = [];
  for (let i = 0; i < 3; i += 1) {
    diagonals.push(join(vertices[i], vertices[i + 3]));
  }
  const concurrency = meet(diagonals[0], diagonals[1]);
  const point = affine(concurrency);
  const residual = point
    ? (diagonals[2][0] * point[0] + diagonals[2][1] * point[1] + diagonals[2][2]) /
      Math.hypot(diagonals[2][0], diagonals[2][1])
    : null;
  return { tangents, vertices, diagonals, concurrency, residual };
}
