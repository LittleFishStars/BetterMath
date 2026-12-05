/**
 * 矩估计 · 纯数学
 *
 * 一句话：令样本矩等于总体矩 —— 两个未知参数，就联立两个方程反解。
 * 样本矩 → 总体矩 → 反解 θ̂，最后看这个估计量本身长什么样。
 */
import { seededRandom } from '../kit/anim';

/** 生成标准正态抽样器 */
export function gaussSampler(rand: () => number): () => number {
  return () => {
    const u1 = Math.max(rand(), 1e-12);
    const u2 = rand();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  };
}

// ── 样本矩 ───────────────────────────────────────────────

/** 样本均值（一阶原点矩） */
export function mean(xs: readonly number[]): number {
  if (!xs.length) return 0;
  let s = 0;
  for (const x of xs) s += x;
  return s / xs.length;
}

/** 样本的 k 阶原点矩 A_k = (1/n) Σ X_i^k */
export function rawMoment(xs: readonly number[], k: number): number {
  if (!xs.length) return 0;
  let s = 0;
  for (const x of xs) s += x ** k;
  return s / xs.length;
}

/** 样本方差（二阶中心矩，n−1） */
export function variance(xs: readonly number[]): number {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  let s = 0;
  for (const x of xs) s += (x - m) ** 2;
  return s / (xs.length - 1);
}

// ── 例 1：均匀分布 U(0, θ) ───────────────────────────────

/** 均匀分布 U(0,θ) 的总体均值 */
export const uniformMean = (theta: number): number => theta / 2;

/** U(0,θ) 的矩估计：θ̂ = 2·x̄ */
export function uniformMomEstimate(xs: readonly number[]): number {
  return 2 * mean(xs);
}

/** 同一样本的 MLE：θ̂ = max X_i（做对照） */
export function uniformMle(xs: readonly number[]): number {
  return xs.length ? Math.max(...xs) : 0;
}

/** U(0,θ) 抽样 */
export function sampleUniform(seed: number, n: number, theta: number): number[] {
  const rand = seededRandom(seed);
  const out: number[] = [];
  for (let i = 0; i < n; i += 1) out.push(rand() * theta);
  return out;
}

// ── 例 2：正态分布 N(μ, σ²) ─────────────────────────────

/** 正态的矩估计：μ̂ = x̄，σ̂² = (1/n)Σ(x−x̄)² */
export function normalMomEstimate(xs: readonly number[]): { mu: number; sigma2: number } {
  const mu = mean(xs);
  let s = 0;
  for (const x of xs) s += (x - mu) ** 2;
  return { mu, sigma2: xs.length ? s / xs.length : 0 };
}

/** 正态抽样 */
export function sampleNormal(seed: number, n: number, mu: number, sigma: number): number[] {
  const rand = seededRandom(seed);
  const g = gaussSampler(rand);
  const out: number[] = [];
  for (let i = 0; i < n; i += 1) out.push(mu + sigma * g());
  return out;
}

// ── 例 3：二项分布 B(m, p) ───────────────────────────────

/**
 * B(m,p) 的矩估计：总体均值 = mp，
 * 令 m·p̂ = x̄ 即得 p̂ = x̄/m。
 */
export function binomialMomEstimate(xs: readonly number[], m: number): number {
  return mean(xs) / m;
}

/** 二项抽样（用正态近似太粗糙，直接数成功次数） */
export function sampleBinomial(seed: number, n: number, m: number, p: number): number[] {
  const rand = seededRandom(seed);
  const out: number[] = [];
  for (let i = 0; i < n; i += 1) {
    let k = 0;
    for (let j = 0; j < m; j += 1) if (rand() < p) k += 1;
    out.push(k);
  }
  return out;
}

// ── 例 4：指数分布 Exp(λ) ────────────────────────────────

/** Exp(λ) 的均值 1/λ，故矩估计 λ̂ = 1/x̄ */
export function exponentialMomEstimate(xs: readonly number[]): number {
  const m = mean(xs);
  return m > 0 ? 1 / m : 0;
}

export function sampleExponential(seed: number, n: number, lambda: number): number[] {
  const rand = seededRandom(seed);
  const out: number[] = [];
  for (let i = 0; i < n; i += 1) {
    out.push(-Math.log(Math.max(rand(), 1e-12)) / lambda);
  }
  return out;
}

// ── 反解的「方程」视角：画 g(θ) = 0 ─────────────────────

/**
 * 均匀分布矩估计的方程：2θ = 2x̄ 太显然，换一个真正需要反解的例子。
 *
 * 伽马分布 Γ(α, β)（形状 α、尺度 β）：
 *   μ₁ = αβ, μ₂ = αβ² + α²β² = αβ²(1+α)
 * 令 A₁ = μ₁, A₂ = μ₂，消去 β 得
 *   A₂ − A₁² = αβ²
 *   ⇒ A₁²/(A₂ − A₁²) = α²β² / (αβ²) = α
 * 于是 α̂ = A₁²/(A₂ − A₁²)，β̂ = A₁/α̂。
 */
export function gammaMomEstimate(xs: readonly number[]): { alpha: number; beta: number } {
  const a1 = rawMoment(xs, 1);
  const a2 = rawMoment(xs, 2);
  const s2 = a2 - a1 * a1;
  if (s2 <= 0) return { alpha: NaN, beta: NaN };
  const alpha = (a1 * a1) / s2;
  return { alpha, beta: a1 / alpha };
}

/** 伽马抽样（Marsaglia–Tsang），α ≥ 1 时使用；α < 1 用缩放 */
export function sampleGamma(seed: number, n: number, alpha: number, beta: number): number[] {
  const rand = seededRandom(seed);
  const g = gaussSampler(rand);
  const d = alpha - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);
  const out: number[] = [];
  for (let i = 0; i < n; i += 1) {
    let v = 0;
    for (let guard = 0; guard < 200; guard += 1) {
      const x = g();
      v = (1 + c * x) ** 3;
      if (v <= 0) continue;
      const u = rand();
      if (Math.log(u) < 0.5 * x * x + d - d * v + d * Math.log(v)) break;
    }
    out.push(beta * v);
  }
  return out;
}

/**
 * 反解过程的可视化：给定样本矩 A₁、A₂，
 * 画「方程 h(α) = A₁²/(A₂−A₁²) − α」随 α 变化 —— 零点就是 α̂。
 * 其实这里可以直接算，但为了展示「解方程」的过程，画的是残差。
 */
export function momentResidual(alpha: number, a1: number, a2: number): number {
  const s2 = a2 - a1 * a1;
  if (s2 <= 0) return NaN;
  return (a1 * a1) / s2 - alpha;
}

/**
 * 矩估计量的抽样分布：重复 R 次，返回每次的 θ̂。
 * 用于展示「θ̂ 本身是随机变量」。
 */
export function estimatorSamples(
  reps: number,
  seed: number,
  makeSample: (seed: number) => number[],
  estimate: (xs: readonly number[]) => number,
): number[] {
  const out: number[] = [];
  for (let r = 0; r < reps; r += 1) {
    out.push(estimate(makeSample(seed + r * 131)));
  }
  return out;
}

/** 直方图（等宽） */
export interface Histogram {
  bins: number[];
  counts: number[];
  max: number;
}

export function histogram(values: readonly number[], lo: number, hi: number, bins: number): Histogram {
  const counts = new Array<number>(bins).fill(0);
  const width = (hi - lo) / bins;
  for (const v of values) {
    if (!Number.isFinite(v)) continue;
    const i = Math.floor((v - lo) / width);
    if (i >= 0 && i < bins) counts[i] += 1;
  }
  return {
    bins: Array.from({ length: bins }, (_, i) => lo + (i + 0.5) * width),
    counts,
    max: Math.max(1, ...counts),
  };
}

/** 平均偏差：估计量的期望与真值之差 */
export function biasOf(values: readonly number[], truth: number): number {
  return mean(values) - truth;
}

/** 均方误差 MSE = E[(θ̂−θ)²] */
export function mseOf(values: readonly number[], truth: number): number {
  let s = 0;
  for (const v of values) s += (v - truth) ** 2;
  return s / Math.max(1, values.length);
}

/** 抽样标准差（估计量的波动） */
export function sdOf(values: readonly number[]): number {
  return Math.sqrt(variance(values));
}
