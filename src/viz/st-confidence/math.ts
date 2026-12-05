/**
 * 区间估计与置信区间 —— 纯数学
 *
 * 枢轴量法：找一个含样本、含参数、但分布与参数无关的量 $T$。
 * 正态总体、σ 未知时
 *
 *   $T=\dfrac{\bar x-\mu}{s/\sqrt n}\sim t(n-1)$
 *
 * 于是 $P(-t_{\alpha/2}\le T\le t_{\alpha/2})=1-\alpha$ 反解出
 *
 *   $\left[\bar x-t_{\alpha/2}\dfrac{s}{\sqrt n},\ \bar x+t_{\alpha/2}\dfrac{s}{\sqrt n}\right]$
 *
 * 全部函数不碰 DOM。
 */
import { seededRandom } from '../kit/anim';

/** 对数 Gamma（Lanczos 近似），不完全 Beta 与不完全 Gamma 都要用 */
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

/** 不完全 Beta 的连分式（Lentz 法） */
function betacf(a: number, b: number, x: number): number {
  const MAXIT = 400;
  const EPS = 3e-14;
  const FPMIN = 1e-300;
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= MAXIT; m += 1) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < EPS) break;
  }
  return h;
}

/** 正则化不完全 Beta $I_x(a,b)$ */
export function incompleteBeta(a: number, b: number, x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(gammaln(a + b) - gammaln(a) - gammaln(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2)
    ? (bt * betacf(a, b, x)) / a
    : 1 - (bt * betacf(b, a, 1 - x)) / b;
}

/** t 分布 CDF */
export function tCdf(t: number, df: number): number {
  const p = 0.5 * incompleteBeta(df / 2, 0.5, df / (df + t * t));
  return t <= 0 ? p : 1 - p;
}

/** t 分布密度 */
export function tPdf(t: number, df: number): number {
  return (
    Math.exp(gammaln((df + 1) / 2) - gammaln(df / 2)) /
    Math.sqrt(df * Math.PI) *
    (1 + (t * t) / df) ** (-(df + 1) / 2)
  );
}

/** t 分布分位数：二分法，[0, 40] 足够覆盖 df ≥ 1 的 .999 分位 */
export function tQuantile(p: number, df: number): number {
  let lo = 0;
  let hi = 40;
  for (let i = 0; i < 120; i += 1) {
    const mid = (lo + hi) / 2;
    if (tCdf(mid, df) < p) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** 双侧 α 的临界值 $t_{\alpha/2,df}$ */
export function tCrit(alpha: number, df: number): number {
  return tQuantile(1 - alpha / 2, Math.max(1, df));
}

export interface Interval {
  low: number;
  high: number;
  center: number;
  half: number;
}

/**
 * 均值置信区间。$s$ 是样本标准差（分母 $n-1$）。
 * 手算校验：n=10, x̄=10.2, s=1.4, α=0.05
 *   t 分位 2.2622，半宽 2.2622×1.4/√10 = 1.0015
 *   → [9.1985, 11.2015]
 */
export function meanInterval(xbar: number, s: number, n: number, alpha: number): Interval {
  const half = tCrit(alpha, n - 1) * (s / Math.sqrt(n));
  return { low: xbar - half, high: xbar + half, center: xbar, half };
}

/** 正态样本的标准差 s（分母 n−1） */
export function sampleSd(values: readonly number[]): number {
  if (values.length < 2) return 1;
  const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
  const ss = values.reduce((sum, v) => sum + (v - mean) ** 2, 0);
  return Math.sqrt(ss / (values.length - 1));
}

/** 用固定种子抽一组正态样本 */
export function sampleNormal(n: number, mu: number, sigma: number, seed: number): number[] {
  const rand = seededRandom(seed);
  const out: number[] = [];
  for (let i = 0; i < n; i += 1) {
    const u1 = Math.max(rand(), 1e-9);
    const u2 = rand();
    out.push(mu + sigma * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2));
  }
  return out;
}

export interface CoverRow {
  index: number;
  low: number;
  high: number;
  center: number;
  covered: boolean;
}

/**
 * 重复抽样的覆盖实验。
 *
 * 每一轮都抽 n 个样本、按同样的 α 造区间，记录它盖没盖住 μ。
 * 用固定种子，保证同一组参数下每次重画结果一致。
 */
export function coverageExperiment(
  rounds: number,
  n: number,
  alpha: number,
  mu: number,
  sigma: number,
  seed = 424242,
): CoverRow[] {
  const rows: CoverRow[] = [];
  for (let i = 0; i < rounds; i += 1) {
    const values = sampleNormal(n, mu, sigma, seed + i * 7919);
    const xbar = values.reduce((sum, v) => sum + v, 0) / n;
    const s = sampleSd(values);
    const interval = meanInterval(xbar, s, n, alpha);
    rows.push({
      index: i,
      low: interval.low,
      high: interval.high,
      center: xbar,
      covered: interval.low <= mu && mu <= interval.high,
    });
  }
  return rows;
}

/** 覆盖比例 */
export function coverageRate(rows: readonly CoverRow[]): number {
  if (rows.length === 0) return 0;
  return rows.filter((row) => row.covered).length / rows.length;
}

/**
 * 「置信水平」的正确读法：区间是随机的，μ 固定。
 * 这里给出一个样本下区间盖住 μ 的判定，供图形着色。
 */
export function covers(mu: number, low: number, high: number): boolean {
  return low <= mu && mu <= high;
}
