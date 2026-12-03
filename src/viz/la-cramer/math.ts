/**
 * 二元线性方程组的克拉默法则（纯数学，不碰 DOM）
 *
 *   a₁x + b₁y = c₁
 *   a₂x + b₂y = c₂
 *
 *   D = a₁b₂ − a₂b₁
 *   Dx = c₁b₂ − c₂b₁
 *   Dy = a₁c₂ − a₂c₁
 *   x = Dx / D,  y = Dy / D   （D ≠ 0）
 *
 * 几何：D 是系数矩阵两列张成的平行四边形面积；把第 j 列换成 c，
 * 面积变成 |D_j|，比值正是该未知数的解。
 */

export interface Cramer2 {
  D: number;
  Dx: number;
  Dy: number;
  x: number;
  y: number;
  /** D ≈ 0：两列共线，方程组退化 */
  degenerate: boolean;
}

export function det2(a: number, b: number, c: number, d: number): number {
  return a * d - b * c;
}

export function cramer2(
  a1: number,
  b1: number,
  c1: number,
  a2: number,
  b2: number,
  c2: number,
): Cramer2 {
  const D = det2(a1, b1, a2, b2);
  const Dx = det2(c1, b1, c2, b2);
  const Dy = det2(a1, c1, a2, c2);
  const degenerate = Math.abs(D) < 1e-9;
  return {
    D,
    Dx,
    Dy,
    x: degenerate ? Number.NaN : Dx / D,
    y: degenerate ? Number.NaN : Dy / D,
    degenerate,
  };
}

/** 法向角 θ、到原点距离 d 的直线：x cosθ + y sinθ = d */
export function lineOf(theta: number, d: number): { a: number; b: number; c: number } {
  return { a: Math.cos(theta), b: Math.sin(theta), c: d };
}

export const deg2rad = (deg: number): number => (deg * Math.PI) / 180;

export type Segment = readonly [readonly [number, number], readonly [number, number]];

/**
 * 把直线 ax + by = c 裁到矩形窗口内，返回两端点；与窗口无交时返回 null。
 * 直线参数化：p(t) = p₀ + t·(−b, a)，p₀ 是原点向直线的垂足。
 */
export function clipLine(
  a: number,
  b: number,
  c: number,
  box: { x: readonly [number, number]; y: readonly [number, number] },
): Segment | null {
  const norm = a * a + b * b;
  if (norm < 1e-12) return null;

  const px = (c * a) / norm;
  const py = (c * b) / norm;
  const dx = -b;
  const dy = a;

  let tMin = -Infinity;
  let tMax = Infinity;

  const slab = (p: number, d: number, lo: number, hi: number): boolean => {
    if (Math.abs(d) < 1e-12) return p >= lo && p <= hi;
    const t1 = (lo - p) / d;
    const t2 = (hi - p) / d;
    tMin = Math.max(tMin, Math.min(t1, t2));
    tMax = Math.min(tMax, Math.max(t1, t2));
    return true;
  };

  if (!slab(px, dx, box.x[0], box.x[1])) return null;
  if (!slab(py, dy, box.y[0], box.y[1])) return null;
  if (tMin > tMax) return null;

  return [
    [px + dx * tMin, py + dy * tMin],
    [px + dx * tMax, py + dy * tMax],
  ];
}
