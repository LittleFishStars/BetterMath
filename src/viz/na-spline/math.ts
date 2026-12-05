/**
 * 三次样条 —— 纯数学
 *
 * 分段三次多项式：在每个区间 [x_i, x_{i+1}] 上是三次函数，
 * 整体满足：
 *   · 在节点处取点值（插值条件）
 *   · 一阶导连续（曲率处不折）
 *   · 二阶导连续（曲率处不跳）
 *
 * 采用「三弯矩法」：令 M_i = S''(x_i)（二阶导数），
 * 用自然边界条件 M_0 = M_n = 0 解出三对角方程组
 *   h_{i-1} M_{i-1} + 2(h_{i-1} + h_i) M_i + h_i M_{i+1}
 *      = 6[(y_{i+1} − y_i)/h_i − (y_i − y_{i−1})/h_{i−1}]
 * 得到 M 后逐段写成三次多项式。
 */

/** 数据点 */
export interface DataPoint {
  readonly x: number;
  readonly y: number;
}

/** 样条系数：S_i(x) = a_i + b_i(x−x_i) + c_i(x−x_i)² + d_i(x−x_i)³ */
export interface SplineSegment {
  readonly x0: number;
  readonly x1: number;
  readonly a: number;
  readonly b: number;
  readonly c: number;
  readonly d: number;
}

/** 自然三次样条（M_0 = M_n = 0） */
export function naturalCubicSpline(points: readonly DataPoint[]): SplineSegment[] {
  const n = points.length;
  const h = Array.from({ length: n - 1 }, (_, i) => points[i + 1].x - points[i].x);
  const y = points.map((p) => p.y);

  if (n <= 1) return [];

  // 三对角方程组：未知量 M_1..M_{n-2}
  const m = n - 2;
  const A: number[][] = [];
  const rhs: number[] = [];
  for (let i = 1; i <= n - 2; i += 1) {
    const row = new Array<number>(m).fill(0);
    row[i - 1] = 2 * (h[i - 1] + h[i]);
    if (i - 2 >= 0) row[i - 2] = h[i - 1];
    if (i < n - 2) row[i] = h[i];
    A.push(row);
    rhs.push(6 * ((y[i + 1] - y[i]) / h[i] - (y[i] - y[i - 1]) / h[i - 1]));
  }
  const MInner = solveTridiagonal(A, rhs);

  const M = [0, ...MInner, 0];
  const segments: SplineSegment[] = [];
  for (let i = 0; i < n - 1; i += 1) {
    const dx = h[i];
    const a = y[i];
    const c = M[i] / 2;
    const d = (M[i + 1] - M[i]) / (6 * dx);
    const b = (y[i + 1] - y[i]) / dx - dx * (2 * M[i] + M[i + 1]) / 6;
    segments.push({ x0: points[i].x, x1: points[i + 1].x, a, b, c, d });
  }
  return segments;
}

/** 高斯消元解一般线性方程组（规模很小，适合直接实现） */
export function solveLinear(A: readonly number[][], b: readonly number[]): number[] {
  const n = b.length;
  const M: number[][] = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col += 1) {
    let pivot = col;
    for (let r = col + 1; r < n; r += 1) {
      if (Math.abs(M[r][col]) > Math.abs(M[pivot][col])) pivot = r;
    }
    [M[col], M[pivot]] = [M[pivot], M[col]];
    const pv = M[col][col];
    if (Math.abs(pv) < 1e-14) continue;
    for (let r = 0; r < n; r += 1) {
      if (r === col) continue;
      const factor = M[r][col] / pv;
      if (factor === 0) continue;
      for (let c = col; c <= n; c += 1) M[r][c] -= factor * M[col][c];
    }
  }
  return M.map((row, i) => (Math.abs(row[i]) < 1e-14 ? 0 : row[n] / row[i]));
}

/** 专门的三对角求解（Thomas 算法），数值上更稳 */
function solveTridiagonal(A: readonly number[][], b: readonly number[]): number[] {
  const n = b.length;
  if (n === 0) return [];
  // 把三对角矩阵还原为下/上/主对角
  const lower: number[] = new Array(n).fill(0);
  const upper: number[] = new Array(n).fill(0);
  const diag: number[] = new Array(n).fill(0);
  for (let i = 0; i < n; i += 1) {
    diag[i] = A[i][i];
    if (i > 0) lower[i] = A[i][i - 1];
    if (i < n - 1) upper[i] = A[i][i + 1];
  }
  const c = new Array(n).fill(0);
  const d = [...b];
  c[0] = upper[0] / diag[0];
  d[0] = d[0] / diag[0];
  for (let i = 1; i < n; i += 1) {
    const denom = diag[i] - lower[i] * c[i - 1];
    c[i] = upper[i] / (denom || 1e-14);
    d[i] = (d[i] - lower[i] * d[i - 1]) / (denom || 1e-14);
  }
  const out = new Array(n).fill(0);
  out[n - 1] = d[n - 1];
  for (let i = n - 2; i >= 0; i -= 1) {
    out[i] = d[i] - c[i] * out[i + 1];
  }
  return out;
}

/** 样条在某点的值（先定位区间，再代入三次式） */
export function splineValue(segments: readonly SplineSegment[], x: number): number {
  if (segments.length === 0) return 0;
  let seg = segments[0];
  for (let i = 0; i < segments.length; i += 1) {
    if (x <= segments[i].x1 + 1e-12) {
      seg = segments[i];
      break;
    }
    seg = segments[i];
  }
  const t = x - seg.x0;
  return seg.a + seg.b * t + seg.c * t * t + seg.d * t * t * t;
}

/** 样条的一阶导数（用于演示一阶连续） */
export function splineDerivative(segments: readonly SplineSegment[], x: number): number {
  if (segments.length === 0) return 0;
  let seg = segments[segments.length - 1];
  for (let i = 0; i < segments.length; i += 1) {
    if (x <= segments[i].x1 + 1e-12) {
      seg = segments[i];
      break;
    }
    seg = segments[i];
  }
  const t = x - seg.x0;
  return seg.b + 2 * seg.c * t + 3 * seg.d * t * t;
}

/** 分段线性插值（对照用） */
export function linearInterp(points: readonly DataPoint[], x: number): number {
  const n = points.length;
  if (n === 0) return 0;
  if (x <= points[0].x) return points[0].y;
  if (x >= points[n - 1].x) return points[n - 1].y;
  for (let i = 0; i < n - 1; i += 1) {
    if (x <= points[i + 1].x) {
      const t = (x - points[i].x) / (points[i + 1].x - points[i].x);
      return points[i].y + t * (points[i + 1].y - points[i].y);
    }
  }
  return points[n - 1].y;
}

/** 两种插值的最大绝对误差（在 [a, b] 上等距采样） */
export function maxInterpolationError(
  points: readonly DataPoint[],
  trueValue: (x: number) => number,
  samples: number,
): { spline: number; linear: number } {
  const spline = naturalCubicSpline(points);
  const a = points[0].x;
  const b = points[points.length - 1].x;
  let splineMax = 0;
  let linearMax = 0;
  for (let i = 0; i <= samples; i += 1) {
    const x = a + ((b - a) * i) / samples;
    const err = Math.abs(trueValue(x) - splineValue(spline, x));
    if (err > splineMax) splineMax = err;
    const lerr = Math.abs(trueValue(x) - linearInterp(points, x));
    if (lerr > linearMax) linearMax = lerr;
  }
  return { spline: splineMax, linear: linearMax };
}
