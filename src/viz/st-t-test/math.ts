/**
 * 均值 t 检验 —— 纯数学
 *
 * $H_0:\mu=\mu_0$（双侧），σ 未知，用样本标准差 $s$ 代替：
 *
 *   $t=\dfrac{\bar x-\mu_0}{s/\sqrt n}\sim t(n-1)$
 *
 * 双侧 p 值：$p=2\,P(T_{n-1}>|t|)=2\bigl(1-F_{n-1}(|t|)\bigr)$。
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

/** t 分布分位数（双侧 0.999 以内足够） */
export function tQuantile(p: number, df: number): number {
  let lo = 0;
  let hi = 60;
  for (let i = 0; i < 140; i += 1) {
    const mid = (lo + hi) / 2;
    if (tCdf(mid, df) < p) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** 双侧临界值 $t_{\alpha/2,df}$ */
export function tCrit(alpha: number, df: number): number {
  return tQuantile(1 - alpha / 2, Math.max(1, df));
}

/**
 * 检验统计量。
 * 手算校验：n=10, x̄=10.2, μ0=10, s=1.4
 *   t = 0.2 / (1.4/√10) = 0.4518
 */
export function tStatistic(xbar: number, mu0: number, s: number, n: number): number {
  const se = s / Math.sqrt(n);
  return se > 0 ? (xbar - mu0) / se : 0;
}

/** 双侧 p 值 */
export function pValueTwoSided(t: number, df: number): number {
  return Math.min(1, 2 * (1 - tCdf(Math.abs(t), df)));
}

/** 单侧（H1: μ > μ0）p 值 */
export function pValueRight(t: number, df: number): number {
  return 1 - tCdf(t, df);
}

export function meanOf(values: readonly number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

/** 样本标准差（分母 n−1） */
export function sdOf(values: readonly number[]): number {
  if (values.length < 2) return 1;
  const mean = meanOf(values);
  const ss = values.reduce((sum, v) => sum + (v - mean) ** 2, 0);
  return Math.sqrt(ss / (values.length - 1));
}

export interface TestResult {
  xbar: number;
  s: number;
  se: number;
  t: number;
  df: number;
  p: number;
}

/** 一次完整检验的全部读数 —— 图形与面板共用这一个来源 */
export function runTest(values: readonly number[], mu0: number): TestResult {
  const n = values.length;
  const xbar = meanOf(values);
  const s = sdOf(values);
  const df = Math.max(1, n - 1);
  const t = tStatistic(xbar, mu0, s, n);
  return { xbar, s, se: s / Math.sqrt(n), t, df, p: pValueTwoSided(t, df) };
}

/** 固定种子的一组样本，供节一用 */
export function fixedSample(n: number, mu: number, sigma: number, seed: number): number[] {
  const rand = seededRandom(seed);
  const out: number[] = [];
  for (let i = 0; i < n; i += 1) {
    const u1 = Math.max(rand(), 1e-9);
    const u2 = rand();
    out.push(mu + sigma * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2));
  }
  return out;
}

/** 只改一个样本点，其余不动 —— 拖拽时用 */
export function withValue(values: readonly number[], index: number, value: number): number[] {
  const next = [...values];
  if (index >= 0 && index < next.length) next[index] = value;
  return next;
}
