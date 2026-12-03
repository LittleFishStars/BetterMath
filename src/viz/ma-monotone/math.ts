/**
 * 单调有界与收敛性质 · 纯数学
 *
 * x₁ = 1，x_{n+1} = √(2 + x_n)。
 *   · 若 x_n < 2，则 x_{n+1} = √(2+x_n) < √4 = 2；又 1 < 2，故 x_n < 2 对所有 n 成立；
 *   · x_{n+1}² − x_n² = 2 + x_n − x_n² = (2 − x_n)(1 + x_n) > 0，故单调递增；
 * 单调 + 有界 ⇒ 收敛。设极限 L，则 L = √(2+L)，即 L² − L − 2 = 0，取正根 L = 2。
 * 于是 2 既是上确界也是极限 —— 上界本身可以不等于任何一项。
 */

/** 极限 = 上确界 */
export const LIMIT = 2;

export type Point2 = readonly [number, number];

/** 迭代一步 */
export function step(x: number): number {
  return Math.sqrt(2 + x);
}

/** 从 x₁ 起取 count 项 */
export function iterations(x1: number, count: number): number[] {
  const out: number[] = [x1];
  for (let i = 1; i < count; i += 1) out.push(step(out[i - 1] ?? x1));
  return out;
}

/**
 * 蛛网图：从 (x₁, 0) 出发，竖着打到曲线上、横着走到 y = x，再竖着打上去。
 * 每两步一轮，就是一次迭代。
 */
export function cobweb(x1: number, steps: number): Point2[] {
  const points: Point2[] = [[x1, 0]];
  let x = x1;
  for (let i = 0; i < steps; i += 1) {
    const next = step(x);
    points.push([x, next]);
    points.push([next, next]);
    x = next;
  }
  return points;
}

/** 按段数比例截取折线，让阶梯是「长出来」的而不是一格格跳出来 */
export function trim(points: readonly Point2[], progress: number): Point2[] {
  if (points.length === 0) return [];
  const clamped = Math.min(1, Math.max(0, progress));
  const segments = points.length - 1;
  const f = clamped * segments;
  const whole = Math.floor(f);
  const out = points.slice(0, whole + 1);
  const frac = f - whole;
  const a = points[whole];
  const b = points[whole + 1];
  if (frac > 1e-4 && a && b) {
    out.push([a[0] + (b[0] - a[0]) * frac, a[1] + (b[1] - a[1]) * frac]);
  }
  return out;
}