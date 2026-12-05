/**
 * 假设检验的基本思想与两类错误 —— 纯数学
 *
 * 场景：正态总体、σ 已知，检验
 *   $H_0:\mu=\mu_0$  对  $H_1:\mu>\mu_0$
 * 统计量 $Z=\dfrac{\bar x-\mu_0}{\sigma/\sqrt n}$，在 $H_0$ 下 $\sim N(0,1)$。
 *
 *   · 第一类错误（弃真）：$H_0$ 真却落进拒绝域，概率恰为 $\alpha$。
 *   · 第二类错误（取伪）：真值是 $\mu_1=\mu_0+\delta$ 时，$Z\sim N(\lambda,1)$，
 *     而 $Z\le z_\alpha$ 就会被「接受」，于是
 *     $\beta=\Phi(z_\alpha-\lambda)$，其中 $\lambda=\delta\sqrt n/\sigma$。
 *
 * 全部函数不碰 DOM。
 */
import { seededRandom } from '../kit/anim';

function erf(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t *
      Math.exp(-ax * ax);
  return sign * y;
}

export function normalCdf(z: number): number {
  return 0.5 * (1 + erf(z / Math.SQRT2));
}

export function normalPdf(z: number): number {
  return Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);
}

/** 标准正态分位数（二分法） */
export function normalQuantile(p: number): number {
  let lo = -10;
  let hi = 10;
  for (let i = 0; i < 120; i += 1) {
    const mid = (lo + hi) / 2;
    if (normalCdf(mid) < p) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** 单侧检验的临界值 $z_\alpha$（$\alpha$ 是右尾面积） */
export function zCrit(alpha: number): number {
  return normalQuantile(1 - alpha);
}

/** 非中心参数：真实均值与 $\mu_0$ 相差 $\delta$ 个原单位时的偏移 */
export function lambdaOf(delta: number, n: number, sigma: number): number {
  return (delta * Math.sqrt(n)) / sigma;
}

/**
 * 第二类错误的概率。
 *
 * $\beta=\Phi(z_\alpha-\lambda)$ —— 真值已经偏到 $\mu_1$，但样本均值还不够大，
 * 没能落进拒绝域。
 */
export function betaOf(alpha: number, lambda: number): number {
  return normalCdf(zCrit(alpha) - lambda);
}

/** 功效 $=1-\beta$ */
export function powerOf(alpha: number, lambda: number): number {
  return 1 - betaOf(alpha, lambda);
}

/** 双侧检验的临界值 $z_{\alpha/2}$ */
export function zCritTwo(alpha: number): number {
  return normalQuantile(1 - alpha / 2);
}

/**
 * 双侧检验的第二类错误：$H_1:\mu\ne\mu_0$、真实偏移 $\delta>0$ 时，
 * 区间 $(\mu_0-z_{\alpha/2}\sigma/\sqrt n,\ \mu_0+z_{\alpha/2}\sigma/\sqrt n)$
 * 把 $\bar x$ 罩住的概率。
 */
export function betaTwoSided(alpha: number, lambda: number): number {
  const z = zCritTwo(alpha);
  return normalCdf(z - lambda) - normalCdf(-z - lambda);
}

/**
 * 给定一个 $\bar x$ 的观测值，单侧检验的 p 值。
 * p 值 = 「如果 $H_0$ 为真，看到比现在更极端的结果」的概率。
 */
export function pValue(z: number): number {
  return 1 - normalCdf(z);
}

/** 结论：p 值小于 α 就拒绝 */
export function rejectAt(p: number, alpha: number): boolean {
  return p < alpha;
}

/**
 * 固定 $\delta$、$\sigma$ 时，为达到给定功效需要的样本量。
 * 由 $\beta=\Phi(z_\alpha-\lambda)$ 反解 $\lambda$，再 $\lambda=\delta\sqrt n/\sigma$。
 */
export function requiredN(alpha: number, betaTarget: number, delta: number, sigma: number): number {
  const lambda = zCrit(alpha) - normalQuantile(betaTarget);
  const n = ((lambda * sigma) / delta) ** 2;
  return Math.max(1, Math.ceil(n));
}

/** 抽一组固定种子的样本，用于「一次实验」的演示 */
export function sampleZ(seed: number, lambda = 0): number {
  const rand = seededRandom(seed);
  const u1 = Math.max(rand(), 1e-9);
  const u2 = rand();
  return lambda + Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

/** 观测统计量（由样本均值换算） */
export function zFromXbar(xbar: number, mu0: number, sigma: number, n: number): number {
  return ((xbar - mu0) / sigma) * Math.sqrt(n);
}
