/**
 * 极点与极线的互反关系（纯数学，不碰 DOM）
 *
 * 二次曲线矩阵 C 给出点与线的配对：p = C·P。
 * 互反性：Q 在 P 的极线上 ⇔ P 在 Q 的极线上 ⇔ PᵀC Q = 0。
 * 这个对称性来自 C 的对称性，是配极理论的核心。
 */

export interface Vec2 {
  x: number;
  y: number;
}

export interface Conic {
  a: number;
  b: number;
}

/** 直线 A x + B y + C = 0 */
export interface Line {
  A: number;
  B: number;
  C: number;
}

export const ELLIPSE: Conic = { a: 2.5, b: 1.5 };

/** 点 P 的极线：p = C·P */
export function polar(c: Conic, p: Vec2): Line {
  return { A: p.x / (c.a * c.a), B: p.y / (c.b * c.b), C: -1 };
}

/** 直线 l 的极点：C⁻¹·l（仿射版：先把直线归一化到 C = -1） */
export function pole(c: Conic, line: Line): Vec2 | null {
  if (Math.abs(line.C) < 1e-12) return null;
  const k = -1 / line.C;
  return { x: line.A * k * c.a * c.a, y: line.B * k * c.b * c.b };
}

/** 双线性型 PᵀC Q：对称，所以配极关系互反 */
export function incidence(c: Conic, p: Vec2, q: Vec2): number {
  return (p.x * q.x) / (c.a * c.a) + (p.y * q.y) / (c.b * c.b) - 1;
}

/** 点在直线上的残差（归一化到法向量长度 1） */
export function onLine(line: Line, p: Vec2): number {
  const norm = Math.hypot(line.A, line.B) || 1;
  return (line.A * p.x + line.B * p.y + line.C) / norm;
}

export function ellipsePoints(c: Conic, steps = 180): Vec2[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const theta = (i / steps) * Math.PI * 2;
    return { x: c.a * Math.cos(theta), y: c.b * Math.sin(theta) };
  });
}

/** 直线与矩形窗口的交点 */
export function clipLine(
  line: Line,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
): [Vec2, Vec2] | null {
  const hits: Vec2[] = [];
  const add = (p: Vec2): void => {
    if (p.x < xMin - 1e-9 || p.x > xMax + 1e-9 || p.y < yMin - 1e-9 || p.y > yMax + 1e-9) return;
    if (hits.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 1e-6)) return;
    hits.push(p);
  };
  if (Math.abs(line.B) > 1e-12) {
    for (const x of [xMin, xMax]) add({ x, y: (-line.A * x - line.C) / line.B });
  }
  if (Math.abs(line.A) > 1e-12) {
    for (const y of [yMin, yMax]) add({ x: (-line.B * y - line.C) / line.A, y });
  }
  return hits.length >= 2 ? [hits[0], hits[hits.length - 1]] : null;
}
