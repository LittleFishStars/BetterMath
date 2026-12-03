/**
 * 线性变换与它的矩阵（纯数学，不碰 DOM）
 *
 * 矩阵的两列就是 e₁、e₂ 的像；一旦知道这两列，线性性就把整张平面钉死了：
 *   T(x e₁ + y e₂) = x·T(e₁) + y·T(e₂)。
 * 单位方格的像是一个平行四边形，面积是 |det M| 倍。
 */

export interface Vec2 {
  x: number;
  y: number;
}

export interface Mat2 {
  a: number;
  b: number;
  c: number;
  d: number;
}

export const EPS = 1e-6;

export function vec(x: number, y: number): Vec2 {
  return { x, y };
}

/** 按列给矩阵：第一列是 e₁ 的像，第二列是 e₂ 的像 */
export function fromColumns(col1: Vec2, col2: Vec2): Mat2 {
  return { a: col1.x, b: col2.x, c: col1.y, d: col2.y };
}

export function apply(m: Mat2, v: Vec2): Vec2 {
  return { x: m.a * v.x + m.b * v.y, y: m.c * v.x + m.d * v.y };
}

export function determinant(m: Mat2): number {
  return m.a * m.d - m.b * m.c;
}

export function trace(m: Mat2): number {
  return m.a + m.d;
}

/** 单位阵 → m 的线性插值：p=0 不动，p=1 完全变成 m */
export function blend(m: Mat2, p: number): Mat2 {
  return {
    a: 1 + (m.a - 1) * p,
    b: m.b * p,
    c: m.c * p,
    d: 1 + (m.d - 1) * p,
  };
}

export function lerpMat(p: Mat2, q: Mat2, t: number): Mat2 {
  return {
    a: p.a + (q.a - p.a) * t,
    b: p.b + (q.b - p.b) * t,
    c: p.c + (q.c - p.c) * t,
    d: p.d + (q.d - p.d) * t,
  };
}

export function isSingular(m: Mat2): boolean {
  return Math.abs(determinant(m)) <= EPS;
}

export type Orientation = 'preserve' | 'flip' | 'collapse';

/** 行列式的符号：正数保向、负数反手、零把平面压扁 */
export function orientation(m: Mat2): Orientation {
  const det = determinant(m);
  if (Math.abs(det) <= EPS) return 'collapse';
  return det > 0 ? 'preserve' : 'flip';
}

/** 未变换的整数网格线，返回线段 */
export function gridLines(range: number, step = 1): Array<[Vec2, Vec2]> {
  const lines: Array<[Vec2, Vec2]> = [];
  for (let k = -range; k <= range; k += step) {
    lines.push([{ x: k, y: -range }, { x: k, y: range }]);
    lines.push([{ x: -range, y: k }, { x: range, y: k }]);
  }
  return lines;
}

/** 单位方格的像：原点与两列围成的平行四边形 */
export function unitSquareImage(m: Mat2): Vec2[] {
  return [
    { x: 0, y: 0 },
    { x: m.a, y: m.c },
    { x: m.a + m.b, y: m.c + m.d },
    { x: m.b, y: m.d },
  ];
}

/** 每列向量 */
export function columns(m: Mat2): [Vec2, Vec2] {
  return [
    { x: m.a, y: m.c },
    { x: m.b, y: m.d },
  ];
}