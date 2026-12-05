/** 最小二乘拟合的纯数学（不碰 DOM）。拟合 y = a x + b。 */

export interface Point { readonly x: number; readonly y: number }

/** 最小二乘直线 y=ax+b 的系数（法方程的闭式解） */
export function fitLine(points: readonly Point[]): { a: number; b: number } {
  const n = points.length;
  if (n === 0) return { a: 0, b: 0 };
  const sx = points.reduce((s, p) => s + p.x, 0);
  const sy = points.reduce((s, p) => s + p.y, 0);
  const sxx = points.reduce((s, p) => s + p.x * p.x, 0);
  const sxy = points.reduce((s, p) => s + p.x * p.y, 0);
  const den = n * sxx - sx * sx;
  if (Math.abs(den) < 1e-12) return { a: 0, b: sy / n };
  return { a: (n * sxy - sx * sy) / den, b: (sy - (n * sxy - sx * sy) / den * sx) / n };
}

/** 残差平方和 Σ(y_i - (a x_i + b))² */
export function residualSum(points: readonly Point[], a: number, b: number): number {
  return points.reduce((s, p) => s + (p.y - (a * p.x + b)) ** 2, 0);
}

/** 判定系数 R² = 1 - SSE/SST */
export function rSquared(points: readonly Point[], a: number, b: number): number {
  const mean = points.reduce((s, p) => s + p.y, 0) / (points.length || 1);
  const sst = points.reduce((s, p) => s + (p.y - mean) ** 2, 0);
  if (sst < 1e-12) return 1;
  return 1 - residualSum(points, a, b) / sst;
}

/** 默认数据点 */
export const DEFAULT_POINTS: readonly Point[] = [
  { x: 0.5, y: 1.1 }, { x: 1.2, y: 1.9 }, { x: 2.1, y: 2.7 },
  { x: 3.0, y: 4.1 }, { x: 4.0, y: 4.6 }, { x: 5.0, y: 6.2 },
];
