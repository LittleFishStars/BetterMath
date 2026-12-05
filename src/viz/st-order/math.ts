/**
 * 顺序统计量与经验分布 · 纯数学
 *
 * 一句话：经验分布 F_n(x) 是一架 0→1 的阶梯，每一步抬高 1/n，
 * 台阶的位置就是顺序统计量 X_(1) ≤ … ≤ X_(n)。
 */
import { seededRandom } from '../kit/anim';
import { normalCdf, normalQuantile } from '../st-sample/math';

/** 演示用总体：N(0,1) */
export const THEORY_MEAN = 0;
export const THEORY_SD = 1;

/** 理论分布函数（标准正态） */
export function theoryCdf(x: number): number {
  return normalCdf(x);
}

/** 理论分位数 Φ⁻¹(p) */
export function theoryQuantile(p: number): number {
  return normalQuantile(p);
}

/** 从标准正态抽 n 个，确定性 */
export function drawSample(n: number, seed: number): number[] {
  const rand = seededRandom(seed);
  const out: number[] = [];
  for (let i = 0; i < n; i += 1) {
    const u1 = Math.max(rand(), 1e-12);
    const u2 = rand();
    out.push(Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2));
  }
  return out;
}

/** 升序排列 —— 第 k 个就是第 k 顺序统计量 */
export function sortedSample(xs: readonly number[]): number[] {
  return [...xs].sort((a, b) => a - b);
}

/** 第 k 个顺序统计量（k 从 1 起） */
export function orderStatistic(xs: readonly number[], k: number): number {
  const s = sortedSample(xs);
  return s[Math.min(s.length, Math.max(1, Math.round(k))) - 1] ?? 0;
}

/**
 * 经验分布函数 F_n(x) = (1/n) Σ 1{X_i ≤ x}。
 * 用二分查找数「≤ x 的个数」，n 上千也很快。
 */
export function empiricalCdf(sorted: readonly number[], x: number): number {
  if (sorted.length === 0) return 0;
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid] <= x) lo = mid + 1;
    else hi = mid;
  }
  return lo / sorted.length;
}

/**
 * 经验分布函数的分段点：[(x_k, F_n(x_k))]，相邻两点之间是水平台阶。
 * 右连续：F_n(x_k) = k/n。
 */
export function empiricalSteps(sorted: readonly number[]): Array<{ x: number; level: number }> {
  const n = sorted.length;
  return sorted.map((x, i) => ({ x, level: (i + 1) / n }));
}

/**
 * 作为函数取值的 F_n —— 画曲线时用。
 * 在 x_k 处取 k/n（右连续），x 小于最小值时为 0。
 */
export function empiricalCurve(sorted: readonly number[]): Array<readonly [number, number]> {
  const steps = empiricalSteps(sorted);
  if (steps.length === 0) return [[0, 0]];
  const out: Array<readonly [number, number]> = [];
  out.push([steps[0].x, 0]);
  for (let i = 0; i < steps.length; i += 1) {
    out.push([steps[i].x, steps[i].level]);
    // 右连续的横台阶：延伸到下一个样本点；最后一个样本后延展一段，
    // 否则 F_n 在最大值处就断了，画不出「趋近 1」的样子
    out.push([i + 1 < steps.length ? steps[i + 1].x : steps[i].x + 0.35, steps[i].level]);
  }
  return out;
}

/**
 * Glivenko–Cantelli 意义下的偏差：D_n = sup_x |F_n(x) − F(x)|。
 * 最大值一定出现在某个样本点上。
 */
export function kolmogorovDistance(sorted: readonly number[], cdf: (x: number) => number = theoryCdf): number {
  let max = 0;
  const n = sorted.length;
  for (let i = 0; i < n; i += 1) {
    const left = i / n;          // F_n 在这一点的左极限
    const right = (i + 1) / n;   // 右极限
    const f = cdf(sorted[i]);
    max = Math.max(max, Math.abs(left - f), Math.abs(right - f));
  }
  return max;
}

/** 理论上的偏差量级 √(ln ln n / (2n))（重对数律），只作参考线 */
export function expectedDistanceScale(n: number): number {
  if (n < 3) return 1;
  return Math.sqrt(Math.log(Math.log(n)) / (2 * n));
}

/** 理论分位数的均匀化：P(F(X) ≤ u) = u，于是 F_n(F^{-1}(u)) ≈ u */
export function probabilityTransform(sorted: readonly number[]): number[] {
  return sorted.map((x) => theoryCdf(x));
}

/**
 * 顺序统计量的分布：X_(k) 的密度
 *   f_k(x) = n!/((k−1)!(n−k)!) F(x)^{k−1} (1−F(x))^{n−k} f(x)
 * 这里 f 是标准正态密度。
 */
export function orderStatisticPdf(x: number, n: number, k: number): number {
  const f = normalPdfLocal(x);
  const F = theoryCdf(x);
  const lnC = lnFactorial(n) - lnFactorial(k - 1) - lnFactorial(n - k);
  if (F <= 0 || F >= 1) return 0;
  return Math.exp(lnC + (k - 1) * Math.log(F) + (n - k) * Math.log(1 - F)) * f;
}

function normalPdfLocal(x: number): number {
  return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
}

function lnFactorial(n: number): number {
  let s = 0;
  for (let i = 2; i <= n; i += 1) s += Math.log(i);
  return s;
}

/** X_(k) 的理论均值 E[X_(k)] = Φ⁻¹(k/(n+1))（正态下近似，小 n 也够准） */
export function expectedOrderMean(n: number, k: number): number {
  return theoryQuantile(k / (n + 1));
}

/** 中位数位置 k = (n+1)/2 附近的顺序统计量，用于展示「样本中位数」 */
export function medianIndex(n: number): number {
  return Math.floor((n + 1) / 2);
}

/** 经验分布与理论分布的偏差随 n 缩小的曲线 */
export function distanceCurve(seed: number, sizes: readonly number[], cdf: (x: number) => number = theoryCdf): Array<readonly [number, number]> {
  return sizes.map((n) => {
    const xs = sortedSample(drawSample(n, seed + n));
    return [n, kolmogorovDistance(xs, cdf)] as const;
  });
}

/** 把样本投到「概率轴」u ∈ [0,1]，画 P-P 图 */
export function ppPairs(sorted: readonly number[]): Array<{ k: number; u: number; v: number }> {
  const n = sorted.length;
  return sorted.map((x, i) => ({
    k: i + 1,
    u: theoryCdf(x),        // 理论分位
    v: (i + 1) / n,         // 经验分位
  }));
}
