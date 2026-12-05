/**
 * Bayes 估计与后验 —— 纯数学
 *
 * Beta-二项共轭：
 *   先验 $\theta\sim\mathrm{Beta}(\alpha_0,\beta_0)$，
 *   似然 $\theta^{k}(1-\theta)^{n-k}$，
 *   后验 ∝ 先验 × 似然 = $\theta^{\alpha_0+k-1}(1-\theta)^{\beta_0+n-k-1}$，
 *   所以后验仍是 Beta，参数直接相加：$\alpha=\alpha_0+k$，$\beta=\beta_0+n-k$。
 *
 * 后验均值 = $\alpha/(\alpha+\beta)$，可以读成「先验的 $\alpha_0+\beta_0$ 次虚拟观测
 * 加真实数据」的加权平均 —— 数据越多，先验的份量被稀释得越干净。
 */

/** Beta 分布参数 */
export interface BetaParams {
  alpha: number;
  beta: number;
}

/** ln Γ(x)，Lanczos 近似 */
export function logGamma(x: number): number {
  const c = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012,
    9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - logGamma(1 - x);
  const z = x - 1;
  let a = c[0];
  const t = z + 7.5;
  for (let i = 1; i < 9; i += 1) a += c[i] / (z + i);
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(a);
}

/** Beta(a,b) 的归一化常数 B(a,b) = Γ(a)Γ(b)/Γ(a+b) */
export function betaFunction(a: number, b: number): number {
  return Math.exp(logGamma(a) + logGamma(b) - logGamma(a + b));
}

/** Beta 密度（自动避开端点，避免 0^负 得 NaN） */
export function betaPdf(theta: number, p: BetaParams): number {
  const { alpha, beta } = p;
  if (theta <= 0 || theta >= 1) return 0;
  const log =
    (alpha - 1) * Math.log(theta) + (beta - 1) * Math.log(1 - theta) - Math.log(betaFunction(alpha, beta));
  return Math.exp(log);
}

/** Beta 均值 */
export function betaMean(p: BetaParams): number {
  return p.alpha / (p.alpha + p.beta);
}

/** Beta 众数（α,β 都大于 1 时） */
export function betaMode(p: BetaParams): number {
  const denom = p.alpha + p.beta - 2;
  if (p.alpha <= 1 || p.beta <= 1 || denom <= 0) return betaMean(p);
  return (p.alpha - 1) / denom;
}

/** Beta 方差 */
export function betaVariance(p: BetaParams): number {
  const s = p.alpha + p.beta;
  return (p.alpha * p.beta) / (s * s * (s + 1));
}

/** 共轭更新：看到 n 次试验里的 k 次成功 */
export function posterior(prior: BetaParams, n: number, k: number): BetaParams {
  return { alpha: prior.alpha + k, beta: prior.beta + (n - k) };
}

/**
 * 似然（未归一化）：L(θ) = θ^k (1−θ)^{n−k}。
 * 为了画图缩放成「最大值为 1」，只影响高度不影响形状。
 */
export function likelihood(theta: number, n: number, k: number): number {
  if (theta <= 0) return k === 0 ? 1 : 0;
  if (theta >= 1) return k === n ? 1 : 0;
  const mode = n > 0 ? k / n : 0.5;
  const log =
    k * Math.log(theta) + (n - k) * Math.log(1 - theta) -
    (k * Math.log(mode) + (n - k) * Math.log(1 - mode));
  return Math.exp(log);
}

/**
 * 把似然缩放到「与先验同高」的尺度：让两者可以叠在同一张图上比较。
 * 缩放系数取似然峰值处先验密度的值 —— 纯视觉约定，不改数学。
 */
export function likelihoodScale(prior: BetaParams, n: number, k: number): number {
  if (n <= 0) return 0;
  const mode = Math.min(0.999, Math.max(0.001, k / n));
  const peak = betaPdf(mode, prior);
  return peak > 1e-9 ? peak : 1;
}

/** 均值的标准误估计：sqrt(p(1−p)/n)，用来画观测频率的误差带 */
export function binomialSe(n: number, k: number): number {
  if (n <= 0) return 0;
  const p = k / n;
  return Math.sqrt((p * (1 - p)) / n);
}
