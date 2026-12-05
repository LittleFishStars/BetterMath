/**
 * 卡方检验与拟合优度 —— 纯数学
 *
 * 把 $k$ 个类别的观测频数 $O_i$ 与期望频数 $E_i$ 相比：
 *
 *   $\chi^2=\sum_{i=1}^{k}\dfrac{(O_i-E_i)^2}{E_i}\sim\chi^2(k-1-r)$
 *
 * $r$ 是「先用样本估计出来的参数个数」：均匀分布 $r=0$，
 * 若先用样本均值估计泊松的 $\lambda$，则 $r=1$。
 *
 * 全部函数不碰 DOM。
 */
import { seededRandom } from '../kit/anim';

export function gammaln(x: number): number {
  const cof = [
    76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155,
    0.1208650973866179e-2, -0.5395239384953e-5,
  ];
  let y = x;
  let tmp = x + 5.5;
  tmp -= (x + 0.5) * Math.log(tmp);
  let ser = 1.000000000190015;
  for (let j = 0; j < 6; j += 1) {
    y += 1;
    ser += cof[j] / y;
  }
  return -tmp + Math.log((2.5066282746310005 * ser) / x);
}

/** 正则化下不完全 Gamma $P(a,x)$（级数 + 连分式） */
export function lowerGammaReg(a: number, x: number): number {
  if (x <= 0) return 0;
  if (x < a + 1) {
    let sum = 1 / a;
    let term = sum;
    for (let n = 1; n < 600; n += 1) {
      term *= x / (a + n);
      sum += term;
      if (Math.abs(term) < Math.abs(sum) * 1e-16) break;
    }
    return sum * Math.exp(-x + a * Math.log(x) - gammaln(a));
  }
  let b = x + 1 - a;
  let c = 1e300;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i < 600; i += 1) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < 1e-300) d = 1e-300;
    c = b + an / c;
    if (Math.abs(c) < 1e-300) c = 1e-300;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-16) break;
  }
  return 1 - Math.exp(-x + a * Math.log(x) - gammaln(a)) * h;
}

/** 卡方分布 CDF，$k$ 自由度 */
export function chi2Cdf(x: number, k: number): number {
  if (x <= 0) return 0;
  return lowerGammaReg(k / 2, x / 2);
}

/** 卡方分布密度 */
export function chi2Pdf(x: number, k: number): number {
  if (x <= 0) return 0;
  const half = k / 2;
  return Math.exp((half - 1) * Math.log(x) - x / 2 - half * Math.LN2 - gammaln(half));
}

/** 卡方分位数（二分法） */
export function chi2Quantile(p: number, k: number): number {
  let lo = 0;
  let hi = 400;
  for (let i = 0; i < 160; i += 1) {
    const mid = (lo + hi) / 2;
    if (chi2Cdf(mid, k) < p) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** 单尾 p 值 $P(\chi^2_{k}>\chi^2_{\text{obs}})$ */
export function chi2PValue(stat: number, k: number): number {
  return Math.max(0, Math.min(1, 1 - chi2Cdf(stat, k)));
}

export interface Category {
  label: string;
  observed: number;
  expected: number;
}

/** 每一项的贡献 $(O-E)^2/E$ */
export function contribution(category: Category): number {
  const { observed, expected } = category;
  if (expected <= 0) return 0;
  return ((observed - expected) ** 2) / expected;
}

/** 卡方统计量：把各项贡献加起来 */
export function chiSquareOf(categories: readonly Category[]): number {
  return categories.reduce((sum, c) => sum + contribution(c), 0);
}

/** 自由度 $k-1-r$ */
export function degreesOfFreedom(k: number, r = 0): number {
  return Math.max(1, k - 1 - r);
}

export interface FitResult {
  stat: number;
  df: number;
  p: number;
  critical: number;
  total: number;
}

/** 一次完整检验的读数 —— 图形与面板共用 */
export function runFit(categories: readonly Category[], r = 0, alpha = 0.05): FitResult {
  const k = categories.length;
  const df = degreesOfFreedom(k, r);
  const stat = chiSquareOf(categories);
  return {
    stat,
    df,
    p: chi2PValue(stat, df),
    critical: chi2Quantile(1 - alpha, df),
    total: categories.reduce((sum, c) => sum + c.observed, 0),
  };
}

/**
 * 把观测写成「期望 + 偏差比例 × 原始偏差」。
 *
 * $s=0$ 时观测完全等于期望（$\chi^2=0$），$s=1$ 时就是实测值 ——
 * 拖动 $s$ 能看见 $\chi^2$ 按 $s^2$ 增长。
 */
export function scaledCategories(
  base: readonly Category[],
  scale: number,
): Category[] {
  return base.map((c) => ({
    label: c.label,
    observed: c.expected + (c.observed - c.expected) * scale,
    expected: c.expected,
  }));
}

/** 骰子 120 次：六个面，期望各 20 次 */
export const DICE_EXPECTED = 20;

/** 一组合成观测：和恰好 120，χ² = 10.4（df = 5，临界 11.07，p ≈ 0.064） */
export const DICE_BASE: readonly Category[] = [
  { label: '1', observed: 14, expected: 20 },
  { label: '2', observed: 26, expected: 20 },
  { label: '3', observed: 16, expected: 20 },
  { label: '4', observed: 30, expected: 20 },
  { label: '5', observed: 18, expected: 20 },
  { label: '6', observed: 16, expected: 20 },
];

/** 用固定种子真的掷 120 次骰子（演示「真实数据」的对照） */
export function rollDice(rolls: number, seed: number): Category[] {
  const rand = seededRandom(seed);
  const counts = Array.from({ length: 6 }, () => 0);
  for (let i = 0; i < rolls; i += 1) {
    counts[Math.min(5, Math.floor(rand() * 6))] += 1;
  }
  return counts.map((count, i) => ({
    label: String(i + 1),
    observed: count,
    expected: rolls / 6,
  }));
}
