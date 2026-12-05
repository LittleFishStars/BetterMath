/**
 * 平均值性质与极值 · 纯数学（不碰 DOM）
 *
 * 取一个调和的例子：u(x,y) = 1 + x² − y²（Δu = 2 − 2 = 0）。
 *
 * 平均值性质（mean value property）：
 *   对调和函数与任意点 x0、任意半径 R，
 *   u(x0) = (1/2π)∫₀^{2π} u(x0 + R·(cosθ, sinθ)) dθ —— 圆周平均恒等于圆心值。
 *
 * 由它推极值原理：若 x0 是内部（局部）最大值，则小圆上每点 u ≤ u(x0)，
 * 而它们的平均又 = u(x0)，只能是圆上每点都等于 u(x0)；逐点推开，函数处处常数。
 * 所以非平凡的调和函数，极值只能出现在边界上。
 */

export type Point = readonly [number, number];

/** 调和函数 u = 1 + x² − y² */
export function harmonic(x: number, y: number): number {
  return 1 + x * x - y * y;
}

/** 以 (cx,cy) 为心、半径 R 的圆周上的采样点 */
export function circlePoints(cx: number, cy: number, R: number, count: number): Point[] {
  const out: Point[] = [];
  for (let i = 0; i < count; i += 1) {
    const th = (i / count) * Math.PI * 2;
    out.push([cx + R * Math.cos(th), cy + R * Math.sin(th)]);
  }
  return out;
}

/** 圆周平均值（数值积分） */
export function circleAverage(cx: number, cy: number, R: number, count = 720): number {
  let sum = 0;
  for (let i = 0; i < count; i += 1) {
    const th = (i / count) * Math.PI * 2;
    sum += harmonic(cx + R * Math.cos(th), cy + R * Math.sin(th));
  }
  return sum / count;
}
