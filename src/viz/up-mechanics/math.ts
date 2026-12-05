/**
 * 质点运动学 · 纯数学（不碰 DOM）
 *
 * 一维匀变速直线运动：
 *   x(t) = x0 + v0·t + ½·a·t²
 *   v(t) = v0 + a·t
 *   a(t) = a（恒定）
 *
 * 坐标一律用「米 / 秒 / 米每秒方」这类单位，数值例子都验算过。
 */

/** 位置函数（米） */
export const position = (
  x0: number,
  v0: number,
  a: number,
  t: number,
): number => x0 + v0 * t + 0.5 * a * t * t;

/** 速度函数（米/秒） */
export const velocity = (v0: number, a: number, t: number): number => v0 + a * t;

/** 加速度（恒定） */
export const acceleration = (_a: number): number => _a;

/** 到位移的连续区间：某个时刻的速度 = x(t) 的切线斜率 */
export function tangentSlope(v0: number, a: number, t: number): number {
  return velocity(v0, a, t);
}

/**
 * 例：a = -1 m/s²、v0 = 4 m/s、x0 = 1 m，t ∈ [0, 6]
 *   t=4 时 v=0（质点停一下再反向），t=6 时 x(6)=1+24-18=7
 */
export const EXAMPLE = {
  x0: 1,
  v0: 4,
  a: -1,
  tMax: 6,
} as const;

/** 显示区间里位移覆盖的范围（决定 y 轴） */
export function positionRange(x0: number, v0: number, a: number, tMax: number, steps = 400): [number, number] {
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i <= steps; i += 1) {
    const t = (tMax * i) / steps;
    const x = position(x0, v0, a, t);
    if (x < min) min = x;
    if (x > max) max = x;
  }
  return [min, max];
}