/**
 * 估计量优劣准则 —— 纯数学
 *
 * 场景：总体是均值 μ、方差 σ² 的正态分布，抽 n 个样本。
 * 比较三个估计量：
 *   · 样本均值 x̄      —— 无偏，方差 σ²/n
 *   · 样本中位数 M     —— 渐近无偏，方差 ≈ πσ²/(2n)（比均值大 57%）
 *   · 只用第一个样本 x₁ —— 无偏，但方差 σ²（与 n 无关，不一致）
 *
 * 也构造一个「有偏但可修复」的例子，说明偏差可以比方差更要命：
 *   θ̂ = c·x̄ 的偏差是 (c−1)μ，方差是 c²σ²/n。
 *
 * 全部函数不碰 DOM。
 */
import { seededRandom } from '../kit/anim';

export const MU = 10;
export const SIGMA = 1.5;

/** 标准正态分位数：用误差函数的有理逼近，精度 ~1e-7 足够画图 */
function erf(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const t = 1 / (1 + 0.3275911 * Math.abs(x));
  const y =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t *
      Math.exp(-Math.abs(x) * Math.abs(x));
  return sign * y;
}

export function normalCdf(z: number): number {
  return 0.5 * (1 + erf(z / Math.SQRT2));
}

export function normalPdf(z: number): number {
  return Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);
}

/** 正态分布密度（带 μ、σ） */
export function pdf(x: number, mu = MU, sigma = SIGMA): number {
  const z = (x - mu) / sigma;
  return normalPdf(z) / sigma;
}

export type EstimatorId = 'mean' | 'median' | 'first';

/** 各估计量在小样本下的近似方差（按上述公式） */
export function varianceOf(id: EstimatorId, n: number, sigma = SIGMA): number {
  if (id === 'mean') return (sigma * sigma) / n;
  if (id === 'median') return (Math.PI * sigma * sigma) / (2 * n);
  return sigma * sigma;
}

/** 偏差：三个演示估计量都无偏，偏差恒为 0 */
export function biasOf(_id: EstimatorId): number {
  return 0;
}

export function seOf(id: EstimatorId, n: number): number {
  return Math.sqrt(varianceOf(id, n));
}

/** 均方误差 = 偏差² + 方差 */
export function mseOf(id: EstimatorId, n: number): number {
  const b = biasOf(id);
  return b * b + varianceOf(id, n);
}

/** 一个固定的伪随机样本集：同一次抽样在整页里都用这一份 */
export function fixedSample(n: number, seed = 20261205): number[] {
  const rand = seededRandom(seed);
  const out: number[] = [];
  for (let i = 0; i < n; i += 1) {
    // Box–Muller，用同一随机源，结果确定
    const u1 = Math.max(rand(), 1e-9);
    const u2 = rand();
    out.push(MU + SIGMA * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2));
  }
  return out;
}

export function meanOf(values: readonly number[]): number {
  if (values.length === 0) return MU;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

export function medianOf(values: readonly number[]): number {
  if (values.length === 0) return MU;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function estimateOf(id: EstimatorId, values: readonly number[]): number {
  if (id === 'mean') return meanOf(values);
  if (id === 'median') return medianOf(values);
  return values[0] ?? MU;
}

/** 有偏估计量 θ̂ = c·x̄ */
export function shrunkenMean(values: readonly number[], c: number): number {
  return c * meanOf(values);
}

export const ESTIMATOR_LABEL: Record<EstimatorId, string> = {
  mean: '样本均值 $\\bar x$',
  median: '样本中位数 $M$',
  first: '首个样本 $x_1$',
};

/** 一次性算好三种估计量在 n = 1..64 下的标准差，供画收敛曲线 */
export function sdCurve(id: EstimatorId, nmax: number): Array<{ n: number; se: number }> {
  const out: Array<{ n: number; se: number }> = [];
  for (let n = 1; n <= nmax; n += 1) out.push({ n, se: seOf(id, n) });
  return out;
}

/**
 * 一致性：依概率收敛的直观演示。
 * 返回一张表：n 与对应的 P(|θ̂ − θ| > ε)。
 * 对 x̄：P = 2(1 − Φ(ε√n/σ))；对 x₁：恒为 2(1 − Φ(ε/σ))。
 */
export function tailProb(id: EstimatorId, n: number, eps: number): number {
  const sd = seOf(id, n);
  if (sd <= 0) return 0;
  return 2 * (1 - normalCdf(eps / sd));
}
