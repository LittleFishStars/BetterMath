/**
 * 闭区间上连续函数的性质（纯数学，不碰 DOM）
 *
 * 介值定理的例子：f(x)=x³−x−1 在 [1,2] 上单调递增，
 * f(1)=−1、f(2)=5，所以水平线 y=η（−1≤η≤5）恰好交于一点。
 * 二分十次后区间长 1/1024≈0.000977，根 1.324718…
 *
 * 最值定理的例子：g(x)=x³−3x+1 在 [−2,2] 上，
 * 局部极大 g(−1)=3、极小 g(1)=−1，它们就是闭区间上的最大值与最小值。
 */

export const A = 1;
export const B = 2;

export const f = (x: number): number => x ** 3 - x - 1;

/** 在 [1,2] 上用二分法解 f(x)=η（f 单调递增，解唯一） */
export function solveBisection(eta: number, steps = 60): number {
  let lo = A;
  let hi = B;
  for (let i = 0; i < steps; i += 1) {
    const mid = (lo + hi) / 2;
    if (f(mid) < eta) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export interface BisectionStep {
  lo: number;
  hi: number;
}

/** 二分每一步的区间端点（length 步） */
export function bisectionSteps(count: number): BisectionStep[] {
  const out: BisectionStep[] = [];
  let lo = A;
  let hi = B;
  for (let i = 0; i < count; i += 1) {
    out.push({ lo, hi });
    const mid = (lo + hi) / 2;
    if (f(mid) < 0) lo = mid;
    else hi = mid;
  }
  out.push({ lo, hi });
  return out;
}

export const g = (x: number): number => x ** 3 - 3 * x + 1;

export const G_MAX = { x: -1, y: 3 } as const;
export const G_MIN = { x: 1, y: -1 } as const;

/** 求 g(x)=η 在 [−2.4,2.4] 上的全部根（含切点） */
export function intersectionsOfG(eta: number): number[] {
  const roots: number[] = [];
  const from = -2.4;
  const to = 2.4;
  const n = 1600;
  let prevX = from;
  let prevY = g(from) - eta;
  for (let i = 1; i <= n; i += 1) {
    const x = from + ((to - from) * i) / n;
    const y = g(x) - eta;
    if (prevY === 0) roots.push(prevX);
    if (prevY * y < 0) {
      let lo = prevX;
      let hi = x;
      for (let k = 0; k < 50; k += 1) {
        const mid = (lo + hi) / 2;
        if ((g(lo) - eta) * (g(mid) - eta) <= 0) hi = mid;
        else lo = mid;
      }
      roots.push((lo + hi) / 2);
    }
    prevX = x;
    prevY = y;
  }
  // 切点：水平线正好擦过极值点
  for (const x of [G_MAX.x, G_MIN.x]) {
    if (Math.abs(g(x) - eta) < 1e-6) roots.push(x);
  }
  return [...new Set(roots.map((r) => Math.round(r * 1e6) / 1e6))].sort((a, b) => a - b);
}
