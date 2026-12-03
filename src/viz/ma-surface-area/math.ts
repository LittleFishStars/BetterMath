/**
 * 旋转曲面面积与物理应用 —— 纯数学（不碰 DOM）
 *
 * 母线 y = f(x) = 0.9 + 0.6·sin(1.2x)，在 [0, 2] 上恒正（最小 0.9，峰值 1.5）。
 * 绕 x 轴转一圈扫出的曲面：
 *
 *   S = 2π∫₀² f(x)·√(1+f'(x)²) dx ≈ 18.202018
 *
 * 用 n 条环带（每条按圆台侧面积 π(yᵢ+yᵢ₊₁)·Δs 累加）逼近：
 *   n=2 → 17.279（差 5.07%），n=4 → 17.974（1.25%），n=8 → 18.145（0.31%），
 *   n=16 → 18.188（0.078%）。
 * 若错把 Δs 写成 Δx（即 2π∫y dx ≈ 16.768），会系统性少算 7.9% —— 母线是斜的。
 *
 * 物理应用：
 *   变力做功 W(b) = ∫₀ᵇ F(x) dx，F(x) = 2 + 1.5cos(0.8x)，W(3) ≈ 7.2665；
 *   竖直闸门（上宽 2.2 m、下宽 1.0 m、深 3 m）的总水压力
 *   F = ρg∫₀³ y·w(y) dy = 9800 × 6.3 = 61740 N ≈ 61.7 kN。
 */

/** 母线所在的区间 */
export const A = 0;
export const B = 2;

/** 母线离轴的距离（也是旋转半径） */
export const meridian = (x: number): number => 0.9 + 0.6 * Math.sin(1.2 * x);

/** 母线的斜率 */
export const meridianSlope = (x: number): number => 0.72 * Math.cos(1.2 * x);

/** 复合 Simpson（偶数 n） */
export function simpson(fn: (x: number) => number, a: number, b: number, n = 4000): number {
  const m = n % 2 === 0 ? n : n + 1;
  const h = (b - a) / m;
  let sum = fn(a) + fn(b);
  for (let i = 1; i < m; i += 1) sum += fn(a + i * h) * (i % 2 === 0 ? 2 : 4);
  return (sum * h) / 3;
}

/** 精确的曲面面积 2π∫y·ds */
export const SURFACE = 2 * Math.PI * simpson((x) => meridian(x) * Math.sqrt(1 + meridianSlope(x) ** 2), A, B);

/** 把曲面切成 n 条环带：每条是一个圆台，侧面积 π(yᵢ+yᵢ₊₁)·Δs */
export function frustumSum(n: number): number {
  const dx = (B - A) / n;
  let total = 0;
  for (let i = 0; i < n; i += 1) {
    const x0 = A + i * dx;
    const x1 = x0 + dx;
    const y0 = meridian(x0);
    const y1 = meridian(x1);
    const ds = Math.hypot(dx, y1 - y0);
    total += Math.PI * (y0 + y1) * ds;
  }
  return total;
}

/** 环带逼近的相对误差 */
export const frustumError = (n: number): number => Math.abs(frustumSum(n) - SURFACE) / SURFACE;

/** 错误做法：把斜高 ds 换成 dx */
export const flatSum = 2 * Math.PI * simpson(meridian, A, B);

/** 错误做法少算的比例 */
export const FLAT_GAP = (SURFACE - flatSum) / SURFACE;

/** 旋转面上的一点：绕 x 轴转过 theta */
export const surfacePoint = (x: number, theta: number): readonly [number, number, number] => [
  x,
  meridian(x) * Math.cos(theta),
  meridian(x) * Math.sin(theta),
];

/** 一个整圈（或一段圆弧）的采样点，给三维画圆环用 */
export function ringPoints(x: number, from = 0, to = Math.PI * 2, steps = 48): Array<[number, number, number]> {
  const out: Array<[number, number, number]> = [];
  for (let i = 0; i <= steps; i += 1) {
    const theta = from + ((to - from) * i) / steps;
    out.push([x, meridian(x) * Math.cos(theta), meridian(x) * Math.sin(theta)]);
  }
  return out;
}

/** 母线的一段采样点（画在 z = 0 平面上，或转到别的角度） */
export function meridianPoints(theta = 0, steps = 80): Array<[number, number, number]> {
  const out: Array<[number, number, number]> = [];
  for (let i = 0; i <= steps; i += 1) {
    const x = A + ((B - A) * i) / steps;
    out.push([x, meridian(x) * Math.cos(theta), meridian(x) * Math.sin(theta)]);
  }
  return out;
}

// ── 物理应用：变力做功 ────────────────────────────────────

/** 力随位置变化（N） */
export const FORCE = (x: number): number => 2 + 1.5 * Math.cos(0.8 * x);

/** 从 0 推到 b 做的功 W(b) = ∫₀ᵇ F dx = 2b + 1.875·sin(0.8b) */
export const forceWork = (b: number): number => 2 * b + 1.875 * Math.sin(0.8 * b);

/** 这一段的平均力（同面积的矩形高） */
export const forceMean = (b: number): number => (b <= 0 ? 0 : forceWork(b) / b);

// ── 物理应用：竖直闸门上的水压力 ──────────────────────────

/** ρg，单位 N/m³ */
export const RHO_G = 9800;

/** 闸门高（也就是水深） */
export const DEPTH = 3;

/** 深度 d 处闸门的宽度（上宽 2.2 m，下宽 1.0 m） */
export const plateWidth = (d: number): number => 2.2 - 0.4 * d;

export const plateHalfWidth = (d: number): number => plateWidth(d) / 2;

/** 深度 d 处、厚度 1 m 的那条窄带受到的力（N/m） */
export const stripForce = (d: number): number => RHO_G * d * plateWidth(d);

/** 闸门面积 ∫₀³ w dy = 4.8 m² */
export const PLATE_AREA = 4.8;

/** 形心深度 ∫y·w dy / ∫w dy = 6.3 / 4.8 = 1.3125 m */
export const CENTROID_DEPTH = 1.3125;

/** 总压力 = 形心处的压强 × 面积 = 9800 × 1.3125 × 4.8 */
export const PRESSURE = RHO_G * CENTROID_DEPTH * PLATE_AREA;
