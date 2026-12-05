/**
 * 单调性与最值 · 纯数学
 *
 * 一句话：在某个区间上，看相邻两点的差商（或导数）符号 ——
 * 差商恒正就递增，恒负就递减；最值只可能出现在端点或导数为 0 的驻点。
 *
 * 选用 f(x) = x³/3 − x：f'(x) = x² − 1，驻点 x = ±1，
 * 在 [-2, 2] 上递增区间 (-∞,-1)、递减区间 (-1,1)、递增区间 (1,+∞)。
 * 用差商 (f(x+h)−f(x))/h 而非只用导数，既讲清「变化率符号」，
 * 又能在不引入导数记号前就判断单调性。
 */

/** 目标函数 f(x) = x³/3 − x */
export function f(x: number): number {
  return (x * x * x) / 3 - x;
}

/** 导函数 f'(x) = x² − 1 */
export function df(x: number): number {
  return x * x - 1;
}

/** f'(x) = 0 的两个驻点 */
export const STATIONARY: readonly number[] = [-1, 1];

/**
 * 两点 x、x+h 之间的差商 (f(x+h)−f(x))/h。
 * 它是「变化率」的离散版本；符号决定这一小段是上升还是下降。
 */
export function differenceQuotient(x: number, h: number): number {
  if (Math.abs(h) < 1e-9) return df(x);
  return (f(x + h) - f(x)) / h;
}

/**
 * 简易单调性判断：在区间 [lo, hi] 上按固定步长采差商，
 * 返回 { dir: 1 递增 | -1 递减 | 0 非单调, minDiff, maxDiff }。
 */
export function monotonicity(
  lo: number,
  hi: number,
  steps = 32,
): { dir: -1 | 0 | 1; minDiff: number; maxDiff: number } {
  const h = (hi - lo) / steps;
  let minDiff = Number.POSITIVE_INFINITY;
  let maxDiff = Number.NEGATIVE_INFINITY;
  for (let i = 0; i < steps; i += 1) {
    const q = differenceQuotient(lo + i * h, h);
    minDiff = Math.min(minDiff, q);
    maxDiff = Math.max(maxDiff, q);
  }
  const allPos = minDiff > -1e-6;
  const allNeg = maxDiff < 1e-6;
  return { dir: allPos ? 1 : allNeg ? -1 : 0, minDiff, maxDiff };
}

/** 一个候选最值点：位置 x、函数值、来源（端点 / 驻点） */
export interface Extremum {
  x: number;
  value: number;
  kind: 'endpoint' | 'stationary';
}

/**
 * 求 f 在闭区间 [lo, hi] 上的最大值与最小值。
 *
 * 闭区间上连续函数的最值只可能出现在：两个端点，或区间内的驻点。
 * 把所有候选点列出来比较，就是一次不重不漏的枚举。
 */
export function extremaOn(
  lo: number,
  hi: number,
): { max: Extremum; min: Extremum; candidates: Extremum[] } {
  const candidates: Extremum[] = [
    { x: lo, value: f(lo), kind: 'endpoint' },
    { x: hi, value: f(hi), kind: 'endpoint' },
  ];
  for (const x of STATIONARY) {
    if (x > lo + 1e-9 && x < hi - 1e-9) {
      candidates.push({ x, value: f(x), kind: 'stationary' });
    }
  }
  let max = candidates[0] ?? { x: lo, value: f(lo), kind: 'endpoint' as const };
  let min = max;
  for (const c of candidates) {
    if (c.value > max.value) max = c;
    if (c.value < min.value) min = c;
  }
  return { max, min, candidates };
}

/** 按 x 采样函数，用于画曲线 */
export function samples(from: number, to: number, steps = 300): Array<readonly [number, number]> {
  const count = Math.max(2, Math.floor(steps));
  return Array.from({ length: count + 1 }, (_, i) => {
    const x = from + ((to - from) * i) / count;
    return [x, f(x)] as const;
  });
}
