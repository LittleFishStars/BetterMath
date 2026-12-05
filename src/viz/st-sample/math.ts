/**
 * 总体、样本与统计量 · 纯数学
 *
 * 一句话：样本均值无偏；用 n 做分母会系统性偏低，改成 n−1 才不偏。
 *
 * 这里只有函数与常量，不碰 DOM，可以在 node 里单独跑测试。
 */
import { seededRandom } from '../kit/anim';

/** 演示用的总体：标准正态 N(0,1) */
export const POP_MEAN = 0;
export const POP_SD = 1;
export const POP_VAR = 1;

/** 标准正态密度 */
export function normalPdf(x: number, mean = POP_MEAN, sd = POP_SD): number {
  const z = (x - mean) / sd;
  return Math.exp(-0.5 * z * z) / (sd * Math.sqrt(2 * Math.PI));
}

/**
 * 标准正态分布函数 Φ。
 *
 * 用复合 Simpson 对密度 φ 积分（n=256 等距节点），在 |x| ≤ 6 上与精确值
 * 的最大偏差约 9e-12 —— 这个精度够画图，而且算法本身可以逐点验算，
 * 不依赖一份容易抄错的系数表。
 */
export function normalCdf(x: number): number {
  if (x === 0) return 0.5;
  if (x > 8) return 1;
  if (x < -8) return 0;
  const N = 256;
  const h = x / N;
  // 端点的密度值：φ(0) = 1/√(2π)，φ(x) 按 x² 算一次
  let total = 1 + Math.exp(-0.5 * x * x);
  for (let i = 1; i < N; i += 1) {
    const t = i * h;
    total += (i % 2 ? 4 : 2) * Math.exp(-0.5 * t * t);
  }
  return 0.5 + (total * h) / 3 / Math.sqrt(2 * Math.PI);
}

/**
 * 标准正态的分位数 Φ⁻¹(p)。
 *
 * 初值用 Abramowitz–Stegun 26.2.23 的双曲正切近似，再用 Halley 迭代
 * 在 Φ 上求根；|p−0.5| < 0.499 时与精确值相差 < 3e-10。
 */
export function normalQuantile(p: number): number {
  if (p <= 0) return -Infinity;
  if (p >= 1) return Infinity;
  // 初值（A&S 26.2.23，误差 < 4.5e-4，Halley 几下就收敛）
  const t = Math.sqrt(-2 * Math.log(Math.min(p, 1 - p)));
  const t2 = t * t;
  const approx = t - (2.30753 + 0.27061 * t) / (1 + 0.99229 * t + 0.04481 * t2);
  let x = p < 0.5 ? -approx : approx;
  // Halley：e = Φ(x) − p，u = e·√(2π)·e^{x²/2}，x ← x − u/(1 + xu/2)
  for (let i = 0; i < 6; i += 1) {
    const e = normalCdf(x) - p;
    const u = e * Math.sqrt(2 * Math.PI) * Math.exp((x * x) / 2);
    const step = u / (1 + (x * u) / 2);
    x -= step;
    if (Math.abs(step) < 1e-15) break;
  }
  return x;
}


/** 总体中位数：N(0,1) 下就是 0 */
export const POP_MEDIAN = 0;

/**
 * 从总体里抽一个容量 n 的样本。
 * 用确定性伪随机，拖动进度条时不会抖。
 */
export function drawSample(n: number, seed: number): number[] {
  const rand = seededRandom(seed);
  const out: number[] = [];
  for (let i = 0; i < n; i += 1) {
    // Box–Muller
    const u1 = Math.max(rand(), 1e-12);
    const u2 = rand();
    out.push(Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2));
  }
  return out;
}

/** 样本均值 */
export function sampleMean(xs: readonly number[]): number {
  if (xs.length === 0) return 0;
  let sum = 0;
  for (const x of xs) sum += x;
  return sum / xs.length;
}

/** 用 n 做分母的方差 —— 有偏 */
export function varianceBiased(xs: readonly number[]): number {
  if (xs.length === 0) return 0;
  const m = sampleMean(xs);
  let sum = 0;
  for (const x of xs) sum += (x - m) ** 2;
  return sum / xs.length;
}

/** 用 n−1 做分母的方差 —— 无偏 */
export function varianceUnbiased(xs: readonly number[]): number {
  if (xs.length < 2) return 0;
  const m = sampleMean(xs);
  let sum = 0;
  for (const x of xs) sum += (x - m) ** 2;
  return sum / (xs.length - 1);
}

/** 样本标准差（n−1） */
export function sampleSd(xs: readonly number[]): number {
  return Math.sqrt(varianceUnbiased(xs));
}

/** 样本中位数 */
export function sampleMedian(xs: readonly number[]): number {
  if (xs.length === 0) return 0;
  const sorted = [...xs].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** 顺序统计量：升序排列后的第 k 个（k 从 1 起） */
export function orderStatistic(xs: readonly number[], k: number): number {
  const sorted = [...xs].sort((a, b) => a - b);
  const i = Math.min(sorted.length, Math.max(1, Math.round(k)));
  return sorted[i - 1] ?? 0;
}

/**
 * 一次抽样实验：均值、两种方差、中位数。
 * 三个统计量各算一次，图形/读数/滑杆都读同一份结果（8.3 一个量一个定义）。
 */
export interface SampleStats {
  n: number;
  xs: readonly number[];
  mean: number;
  biased: number;
  unbiased: number;
  median: number;
}

export function summarize(xs: readonly number[]): SampleStats {
  return {
    n: xs.length,
    xs,
    mean: sampleMean(xs),
    biased: varianceBiased(xs),
    unbiased: varianceUnbiased(xs),
    median: sampleMedian(xs),
  };
}

/**
 * 无偏性实验：重复 R 次抽样，返回两栏方差估计的均值。
 *
 * 理论上 E[s²] = σ² = 1，而 E[σ̂²] = (n−1)/n。
 */
export interface VarianceExperiment {
  n: number;
  reps: number;
  meanOfBiased: number;
  meanOfUnbiased: number;
}

export function varianceExperiment(n: number, reps: number, seed = 7): VarianceExperiment {
  let sumB = 0;
  let sumU = 0;
  for (let r = 0; r < reps; r += 1) {
    const xs = drawSample(n, seed + r * 7919);
    sumB += varianceBiased(xs);
    sumU += varianceUnbiased(xs);
  }
  return {
    n,
    reps,
    meanOfBiased: sumB / reps,
    meanOfUnbiased: sumU / reps,
  };
}

/** 偏差因子 (n−1)/n：无偏估计平均比真值低这么多 */
export function biasFactor(n: number): number {
  return (n - 1) / n;
}

/** 均值的标准误 σ/√n */
export function standardError(n: number): number {
  return POP_SD / Math.sqrt(n);
}

/**
 * 累积样本均值：第 k 个前缀的均值，画「估计收敛」用。
 */
export function runningMean(xs: readonly number[]): number[] {
  const out: number[] = [];
  let sum = 0;
  for (let i = 0; i < xs.length; i += 1) {
    sum += xs[i];
    out.push(sum / (i + 1));
  }
  return out;
}

/** 把样本按值域映射到 [lo, hi]，给点阵行用；保持顺序（不排序） */
export function toJitterRow(xs: readonly number[], row: number, rows: number): Array<{ x: number; row: number }> {
  return xs.map((x, i) => ({ x, row: i % Math.max(1, rows) + (row % 1) }));
}
