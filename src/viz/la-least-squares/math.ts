/**
 * 最小二乘与正交投影 —— 纯数学
 *
 * 给定数据点 (xᵢ, yᵢ)，找一条直线 y = a + bx 使残差平方和
 * ‖r‖² = Σ(yᵢ − (a + bxᵢ))² 最小。
 *
 * 几何意义：把数据向量 y 正交投影到由 (1,…,1) 与 (x₁,…,xₙ) 张成的
 * 列空间上，投影 ŷ 就是拟合值，残差 r = y − ŷ 垂直于列空间。
 */
export interface Point {
  x: number;
  y: number;
}

export interface Line {
  a: number; // 截距
  b: number; // 斜率
}

/** 最小二乘拟合直线 y = a + bx */
export function fitLine(points: readonly Point[]): Line {
  const n = points.length;
  const sx = points.reduce((s, p) => s + p.x, 0);
  const sy = points.reduce((s, p) => s + p.y, 0);
  const sxx = points.reduce((s, p) => s + p.x * p.x, 0);
  const sxy = points.reduce((s, p) => s + p.x * p.y, 0);
  const denom = n * sxx - sx * sx;
  const b = Math.abs(denom) < 1e-12 ? 0 : (n * sxy - sx * sy) / denom;
  const a = (sy - b * sx) / n;
  return { a, b };
}

/** 直线在 x 处的值 */
export function lineValue(line: Line, x: number): number {
  return line.a + line.b * x;
}

/** 单个残差 rᵢ = yᵢ − (a + bxᵢ) */
export function residual(p: Point, line: Line): number {
  return p.y - lineValue(line, p.x);
}

/** 残差平方和 ‖r‖² */
export function residualSquares(points: readonly Point[], line: Line): number {
  return points.reduce((s, p) => {
    const r = residual(p, line);
    return s + r * r;
  }, 0);
}

/** 数据均值（用于几何解释里的「投影」叙述） */
export function meanY(points: readonly Point[]): number {
  return points.reduce((s, p) => s + p.y, 0) / (points.length || 1);
}

/** 决定系数 R²（拟合优度），1 减残差平方和除以总平方和 */
export function rSquared(points: readonly Point[], line: Line): number {
  const ybar = meanY(points);
  const sst = points.reduce((s, p) => s + (p.y - ybar) * (p.y - ybar), 0);
  const ssr = residualSquares(points, line);
  return Math.abs(sst) < 1e-12 ? 1 : 1 - ssr / sst;
}
