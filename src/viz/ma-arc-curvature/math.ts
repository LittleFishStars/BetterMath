/**
 * 弧长与曲率 —— 纯数学（不碰 DOM）
 *
 * 曲线取椭圆 r(t) = (a cos t, b sin t)，a = 2、b = 1.05：
 *   · 弧长没有初等闭式（第二类椭圆积分），所以一律数值积分；
 *   · 曲率有干净的闭式：κ = ab / (a²sin²t + b²cos²t)^{3/2}，
 *   · 曲率有干净的闭式：κ = ab / (a²sin²t + b²cos²t)^{3/2}，
 *     在长轴端点（t = 0）κ = a/b² = 1.8141（最大），
 *     在短轴端点（t = π/2）κ = b/a² = 0.2625（最小），两头都远离 0，
 *     不用处理「曲率圆退化」的边界情形。
 *
 * 数值核对（复合 Simpson，n = 4000）：
 *   周长 L ≈ 9.815703；6 段折线 9.406480（少 4.17%），24 段 9.787703（0.29%），96 段 9.813950（0.02%）。
 */

export const AX = 2.0;
export const BY = 1.05;

export interface Vec {
  x: number;
  y: number;
}

/** 参数 t 处的点 */
export const pointAt = (t: number): Vec => ({ x: AX * Math.cos(t), y: BY * Math.sin(t) });

/** 切向量（未单位化） */
export const tangentAt = (t: number): Vec => ({ x: -AX * Math.sin(t), y: BY * Math.cos(t) });

/** 速度 |r′(t)|，弧长积分的被积函数 */
export const speedAt = (t: number): number => Math.hypot(AX * Math.sin(t), BY * Math.cos(t));

/** 复合 Simpson（n 为偶数） */
export function simpson(fn: (t: number) => number, a: number, b: number, n = 4000): number {
  const m = n % 2 === 0 ? n : n + 1;
  const h = (b - a) / m;
  let sum = fn(a) + fn(b);
  for (let i = 1; i < m; i += 1) sum += fn(a + i * h) * (i % 2 === 0 ? 2 : 4);
  return (sum * h) / 3;
}

/** 弧长 L = ∫|r′|dt */
export const PERIMETER = simpson(speedAt, 0, 2 * Math.PI);

/** n 段折线（顶点取等分参数）的长度 */
export function polylineLength(n: number): number {
  let sum = 0;
  for (let i = 0; i < n; i += 1) {
    const p0 = pointAt((i / n) * 2 * Math.PI);
    const p1 = pointAt(((i + 1) / n) * 2 * Math.PI);
    sum += Math.hypot(p1.x - p0.x, p1.y - p0.y);
  }
  return sum;
}

/** 折线比弧短多少（相对） */
export const polylineGap = (n: number): number => (PERIMETER - polylineLength(n)) / PERIMETER;

/** 曲率 κ(t) = |r′×r″| / |r′|³，椭圆上有闭式 ab/(a²sin²t + b²cos²t)^{3/2} */
export function curvature(t: number): number {
  const s = Math.sin(t);
  const c = Math.cos(t);
  return (AX * BY) / (AX * AX * s * s + BY * BY * c * c) ** 1.5;
}

/** 曲率半径 R = 1/κ */
export const radiusOfCurvature = (t: number): number => 1 / curvature(t);

/**
 * 曲率圆心：P + R·n，n 是单位法向（指向曲线内侧）。
 *
 * 椭圆逆时针参数化时 r′×r″ = ab > 0，法向取 (−y′, x′)/|r′| 即可。
 */
export function centerOfCurvature(t: number): Vec {
  const p = pointAt(t);
  const v = tangentAt(t);
  const len = Math.hypot(v.x, v.y) || 1;
  const r = radiusOfCurvature(t);
  return { x: p.x - (v.y / len) * r, y: p.y + (v.x / len) * r };
}