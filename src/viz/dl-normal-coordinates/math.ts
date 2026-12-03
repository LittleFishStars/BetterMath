/**
 * 测地法坐标与指数映射 · 纯数学
 *
 * 全部在单位球面的北极点上做：切平面就是 z = 1 那张平面，指数映射写成
 *   exp_p(x, y) = (sin ρ cos α, sin ρ sin α, cos ρ)，ρ = √(x²+y²)，α = atan2(y, x)。
 * 这不是示意 —— 它恰好就是「从北极沿大圆走 ρ」的精确解。
 *
 * 有了它，法坐标网格、测地圆周长、exp 在 ρ = π 处的退化都能直接算出来：
 *   · 测地圆的周长 2π sin ρ，比平面的 2πρ 少 πρ³/3 的量级；
 *   · g_yy 在 (x, 0) 处等于 (sin x / x)² = 1 − x²/3 + O(x⁴)；
 *   · ρ = π 的整圈射线都被压到南极这一个点上。
 */

export type V3 = readonly [number, number, number];

export const TAU = Math.PI * 2;

export function spherePoint(theta: number, phi: number): V3 {
  const st = Math.sin(theta);
  return [st * Math.cos(phi), st * Math.sin(phi), Math.cos(theta)];
}

/** 北极点 */
export const NORTH_POLE: V3 = [0, 0, 1];

/** 切平面（z = 1）上的点：极坐标 (ρ, α) */
export function planePoint(rho: number, alpha: number): V3 {
  return [rho * Math.cos(alpha), rho * Math.sin(alpha), 1];
}

/** 切平面上从原点出发的射线（0 ≤ ρ ≤ to） */
export function planeRay(alpha: number, to: number, n = 48): V3[] {
  return Array.from({ length: n + 1 }, (_, i) => planePoint((to * i) / n, alpha));
}

/** 切平面上的圆（半径 rho） */
export function planeRing(rho: number, n = 96): V3[] {
  return Array.from({ length: n + 1 }, (_, i) => planePoint(rho, (TAU * i) / n));
}

/** 切平面上的整块圆盘（半径 radius，用多边形逼近） */
export function planeDisc(radius: number, n = 64): V3[] {
  return Array.from({ length: n }, (_, i) => planePoint(radius, (TAU * i) / n));
}

/** 切平面上的一条直线 x = a（y 从 y0 到 y1） */
export function planeLineX(a: number, y0: number, y1: number, n = 32): V3[] {
  return Array.from({ length: n + 1 }, (_, i) => [a, y0 + ((y1 - y0) * i) / n, 1] as const);
}

/** 切平面上的一条直线 y = b（x 从 x0 到 x1） */
export function planeLineY(b: number, x0: number, x1: number, n = 32): V3[] {
  return Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n, b, 1] as const);
}

/** 直角坐标下的点 → 球面上的像 */
export function expPoint(x: number, y: number): V3 {
  return spherePoint(Math.hypot(x, y), Math.atan2(y, x));
}

/** 平面上射线上的点 → 球面上的像（就是那条大圆的弧） */
export function expRay(alpha: number, to: number, n = 48): V3[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const rho = (to * i) / n;
    return spherePoint(rho, alpha);
  });
}

/** 平面上半径 rho 的圆 → 球面上的测地圆（余纬 rho 的纬圈） */
export function expCircle(rho: number, n = 96): V3[] {
  return Array.from({ length: n + 1 }, (_, i) => spherePoint(rho, (TAU * i) / n));
}

/** 直线 x = a 在球面上的像 */
export function expLineX(a: number, y0: number, y1: number, n = 48): V3[] {
  return Array.from({ length: n + 1 }, (_, i) => expPoint(a, y0 + ((y1 - y0) * i) / n));
}

/** 直线 y = b 在球面上的像 */
export function expLineY(b: number, x0: number, x1: number, n = 48): V3[] {
  return Array.from({ length: n + 1 }, (_, i) => expPoint(x0 + ((x1 - x0) * i) / n, b));
}

/** 半径 ρ 的测地圆周长（单位球面） */
export function geodesicCircle(rho: number): number {
  return TAU * Math.sin(rho);
}

/** 平面上同半径的圆周长 */
export function flatCircle(rho: number): number {
  return TAU * rho;
}

/** 法坐标里 g_yy 在 (x, 0) 处的精确值 (sin x / x)² */
export function normalMetric(x: number): number {
  if (Math.abs(x) < 1e-9) return 1;
  const s = Math.sin(x) / x;
  return s * s;
}

/** 常用的量：法坐标下一阶项为零的样子 —— 偏差的领头项 x²/3 */
export function metricDefect(x: number): number {
  return (x * x) / 3;
}
