/**
 * 极大似然估计 · 纯数学
 *
 * 一句话：在所有 θ 里挑一个，让「已观测到的这组数据」出现得最可能。
 *
 * L(θ) = Π f(x_i; θ) 是连乘积，数值上会下溢，所以一律在对数上做；
 * 取对数不改变最大值的位置（ln 单调递增）。
 */
import { seededRandom } from '../kit/anim';

/** 样本均值 */
export function mean(xs: readonly number[]): number {
  if (!xs.length) return 0;
  let s = 0;
  for (const x of xs) s += x;
  return s / xs.length;
}

/** 样本方差（n 为分母，MLE 的形式） */
export function varianceMle(xs: readonly number[]): number {
  const m = mean(xs);
  let s = 0;
  for (const x of xs) s += (x - m) ** 2;
  return xs.length ? s / xs.length : 0;
}

// ── 抽样 ─────────────────────────────────────────────────

export function sampleNormal(seed: number, n: number, mu: number, sigma: number): number[] {
  const rand = seededRandom(seed);
  const out: number[] = [];
  for (let i = 0; i < n; i += 1) {
    const u1 = Math.max(rand(), 1e-12);
    const u2 = rand();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    out.push(mu + sigma * z);
  }
  return out;
}

export function sampleExponential(seed: number, n: number, lambda: number): number[] {
  const rand = seededRandom(seed);
  const out: number[] = [];
  for (let i = 0; i < n; i += 1) out.push(-Math.log(Math.max(rand(), 1e-12)) / lambda);
  return out;
}

export function sampleBernoulli(seed: number, n: number, p: number): number[] {
  const rand = seededRandom(seed);
  const out: number[] = [];
  for (let i = 0; i < n; i += 1) out.push(rand() < p ? 1 : 0);
  return out;
}

// ── 例 1：指数分布 Exp(λ) ────────────────────────────────

/**
 * 指数分布的似然：L(λ) = λ^n e^{−λ Σx_i}，
 * ℓ(λ) = n ln λ − λ Σx_i，ℓ'(λ) = n/λ − Σx_i = 0 ⇒ λ̂ = 1/x̄。
 */
export function expLogLikelihood(lambda: number, xs: readonly number[]): number {
  if (lambda <= 0) return -Infinity;
  const n = xs.length;
  let sum = 0;
  for (const x of xs) sum += x;
  return n * Math.log(lambda) - lambda * sum;
}

/** 指数分布的 MLE：λ̂ = 1/x̄ */
export function expMle(xs: readonly number[]): number {
  const m = mean(xs);
  return m > 0 ? 1 / m : NaN;
}

/** 似然的原始值（不取对数），只用于展示「连乘」的量级 */
export function expLikelihood(lambda: number, xs: readonly number[]): number {
  if (lambda <= 0) return 0;
  let sum = 0;
  for (const x of xs) sum += x;
  return lambda ** xs.length * Math.exp(-lambda * sum);
}

/** 得分函数 ℓ'(λ) = n/λ − Σx_i */
export function expScore(lambda: number, xs: readonly number[]): number {
  if (lambda <= 0) return NaN;
  let sum = 0;
  for (const x of xs) sum += x;
  return xs.length / lambda - sum;
}

// ── 例 2：正态 N(μ, σ²) ─────────────────────────────────

/** 正态的对数似然（固定 σ 时关于 μ 的曲线） */
export function normalLogLikelihoodMu(mu: number, sigma: number, xs: readonly number[]): number {
  const n = xs.length;
  let ss = 0;
  for (const x of xs) ss += (x - mu) ** 2;
  return -0.5 * n * Math.log(2 * Math.PI) - n * Math.log(sigma) - ss / (2 * sigma * sigma);
}

/** 正态的对数似然（固定 μ 时关于 σ 的曲线） */
export function normalLogLikelihoodSigma(sigma: number, mu: number, xs: readonly number[]): number {
  if (sigma <= 0) return -Infinity;
  const n = xs.length;
  let ss = 0;
  for (const x of xs) ss += (x - mu) ** 2;
  return -0.5 * n * Math.log(2 * Math.PI) - n * Math.log(sigma) - ss / (2 * sigma * sigma);
}

/** μ 的 MLE：x̄ */
export const normalMleMu = (xs: readonly number[]): number => mean(xs);

/** σ² 的 MLE：(1/n)Σ(x−x̄)²，注意分母是 n，不是 n−1 */
export const normalMleSigma2 = (xs: readonly number[]): number => varianceMle(xs);

// ── 例 3：伯努利 B(1, p) ─────────────────────────────────

/**
 * ℓ(p) = k ln p + (n−k) ln(1−p)，
 * ℓ'(p) = k/p − (n−k)/(1−p) = 0 ⇒ p̂ = k/n = x̄。
 */
export function bernoulliLogLikelihood(p: number, xs: readonly number[]): number {
  if (p <= 0 || p >= 1) return -Infinity;
  const n = xs.length;
  let k = 0;
  for (const x of xs) k += x > 0.5 ? 1 : 0;
  return k * Math.log(p) + (n - k) * Math.log(1 - p);
}

export function bernoulliMle(xs: readonly number[]): number {
  if (!xs.length) return NaN;
  let k = 0;
  for (const x of xs) k += x > 0.5 ? 1 : 0;
  return k / xs.length;
}

/** 成功次数 */
export function successCount(xs: readonly number[]): number {
  let k = 0;
  for (const x of xs) k += x > 0.5 ? 1 : 0;
  return k;
}

// ── 数值上找最大值（与解析解对照） ─────────────────────

/**
 * 黄金分割搜索：在 [lo, hi] 内找单峰函数的最大值。
 * 用来验证「解析解算出来的那个点，真的是最大点」。
 */
export function goldenMax(f: (x: number) => number, lo: number, hi: number, iterations = 80): number {
  const phi = (Math.sqrt(5) - 1) / 2;
  let a = lo;
  let b = hi;
  let c = b - phi * (b - a);
  let d = a + phi * (b - a);
  for (let i = 0; i < iterations; i += 1) {
    if (f(c) > f(d)) b = d;
    else a = c;
    c = b - phi * (b - a);
    d = a + phi * (b - a);
  }
  return (a + b) / 2;
}

/** 曲线采样，返回 [x, y] 折点；y 为 -Infinity 时跳过 */
export function curve(
  f: (x: number) => number,
  lo: number,
  hi: number,
  steps = 200,
): Array<readonly [number, number]> {
  const out: Array<readonly [number, number]> = [];
  for (let i = 0; i <= steps; i += 1) {
    const x = lo + ((hi - lo) * i) / steps;
    const y = f(x);
    if (Number.isFinite(y)) out.push([x, y] as const);
  }
  return out;
}

/** 曲线上离峰值最近的采样点（显示用） */
export function argMax(points: ReadonlyArray<readonly [number, number]>): number {
  let best = points[0]?.[0] ?? 0;
  let bestY = -Infinity;
  for (const [x, y] of points) {
    if (y > bestY) {
      bestY = y;
      best = x;
    }
  }
  return best;
}

/**
 * 似然比：把 ℓ 平移到峰值处归一化到 0，
 * 这样不同 n 的对数似然曲线可以放在同一张图上比较形状。
 */
export function shiftToPeak(points: ReadonlyArray<readonly [number, number]>): Array<readonly [number, number]> {
  const peak = Math.max(...points.map(([, y]) => y));
  return points.map(([x, y]) => [x, y - peak] as const);
}
