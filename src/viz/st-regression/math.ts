/**
 * 线性回归与最小二乘 —— 纯数学
 *
 * 把每个点 $(x_i,y_i)$ 竖着量到直线 $\hat y=a+bx$ 的距离，得到残差
 *   $r_i=y_i-\hat y_i$，残差平方和 $Q(a,b)=\sum r_i^2$。
 * 最小二乘就是让 $Q$ 取最小的 $(a,b)$ —— 写成矩阵就是
 *   $\hat\beta=(X^{\mathsf T}X)^{-1}X^{\mathsf T}y$。
 *
 * 这里不调矩阵求逆，而是解正规方程
 *   $\begin{pmatrix}n&\sum x\\\sum x&\sum x^2\end{pmatrix}\beta=X^{\mathsf T}y$
 * 的 $2\times2$ 行列式解：数学上与求逆完全等价，代码更短也更好验算。
 */

export interface Point {
  x: number;
  y: number;
}

export interface Line {
  /** 截距 */
  a: number;
  /** 斜率 */
  b: number;
}

/** 正规方程左边矩阵与右边的汇总量 */
export interface NormalSums {
  n: number;
  sx: number;
  sy: number;
  sxx: number;
  sxy: number;
}

export function sums(points: readonly Point[]): NormalSums {
  let sx = 0;
  let sy = 0;
  let sxx = 0;
  let sxy = 0;
  for (const p of points) {
    sx += p.x;
    sy += p.y;
    sxx += p.x * p.x;
    sxy += p.x * p.y;
  }
  return { n: points.length, sx, sy, sxx, sxy };
}

/** 最小二乘解 β̂ = (XᵀX)⁻¹Xᵀy */
export function fitLine(points: readonly Point[]): Line {
  const s = sums(points);
  const det = s.n * s.sxx - s.sx * s.sx;
  if (points.length < 2 || Math.abs(det) < 1e-12) {
    // 退化：所有 x 相同 —— 只能给一条水平线
    return { a: s.n ? s.sy / s.n : 0, b: 0 };
  }
  const b = (s.n * s.sxy - s.sx * s.sy) / det;
  const a = (s.sy - b * s.sx) / s.n;
  return { a, b };
}

export function predict(line: Line, x: number): number {
  return line.a + line.b * x;
}

/** 残差 r_i = y_i − ŷ_i */
export function residuals(points: readonly Point[], line: Line): number[] {
  return points.map((p) => p.y - predict(line, p.x));
}

/** 残差平方和 Q(a,b) */
export function residualSquares(points: readonly Point[], line: Line): number {
  let total = 0;
  for (const p of points) {
    const r = p.y - predict(line, p.x);
    total += r * r;
  }
  return total;
}

/** 总平方和 SST = Σ(y_i − ȳ)² */
export function totalSquares(points: readonly Point[]): number {
  const mean = points.reduce((s, p) => s + p.y, 0) / (points.length || 1);
  return points.reduce((s, p) => s + (p.y - mean) ** 2, 0);
}

/** 决定系数 R² = 1 − SSE/SST */
export function rSquared(points: readonly Point[], line: Line): number {
  const sst = totalSquares(points);
  if (Math.abs(sst) < 1e-12) return 1;
  return 1 - residualSquares(points, line) / sst;
}

/**
 * 斜率的标准误：$\hat\sigma/\sqrt{\sum(x_i-\bar x)^2}$，
 * 其中 $\hat\sigma^2=\mathrm{SSE}/(n-2)$。用来给斜率配一条置信带。
 */
export function slopeStandardError(points: readonly Point[], line: Line): number {
  const n = points.length;
  if (n <= 2) return 0;
  const s = sums(points);
  const sxx = s.sxx - (s.sx * s.sx) / n;
  if (sxx <= 1e-12) return 0;
  const sse = residualSquares(points, line);
  return Math.sqrt(sse / (n - 2) / sxx);
}
