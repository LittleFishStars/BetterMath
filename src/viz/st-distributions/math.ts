/**
 * 常用抽样分布 · 纯数学
 *
 * 卡方 χ²(n)、t(n)、F(n₁,n₂) 的密度与分布函数，全部只用 lnΓ，
 * 不用零散的系数表，便于逐项验算。
 */
import { normalCdf, normalQuantile } from '../st-sample/math';

// ── 特殊函数 ─────────────────────────────────────────────

/** Lanczos 近似的 lnΓ(z)，z > 0，相对误差 < 1e-15 */
export function lnGamma(z: number): number {
  const g = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028,
    771.32342877765313, -176.61502916214059, 12.507343278686905,
    -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (z < 0.5) {
    // 反射公式
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - lnGamma(1 - z);
  }
  const zz = z - 1;
  let x = g[0];
  for (let i = 1; i < 9; i += 1) x += g[i] / (zz + i);
  const t = zz + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (zz + 0.5) * Math.log(t) - t + Math.log(x);
}

/** 正则化不完全 Gamma 函数 P(a, x)（级数展开，x < a+1） */
function gammaSeries(a: number, x: number): number {
  let ap = a;
  let sum = 1 / a;
  let del = sum;
  for (let n = 0; n < 500; n += 1) {
    ap += 1;
    del *= x / ap;
    sum += del;
    if (Math.abs(del) < Math.abs(sum) * 1e-16) break;
  }
  return sum * Math.exp(-x + a * Math.log(x) - lnGamma(a));
}

/** 正则化不完全 Gamma 函数 Q(a, x)（连分式，x ≥ a+1） */
function gammaContinuedFraction(a: number, x: number): number {
  const tiny = 1e-300;
  let b = x + 1 - a;
  let c = 1 / tiny;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i < 500; i += 1) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < tiny) d = tiny;
    c = b + an / c;
    if (Math.abs(c) < tiny) c = tiny;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-16) break;
  }
  return Math.exp(-x + a * Math.log(x) - lnGamma(a)) * h;
}

/** 正则化下不完全 Gamma：P(a, x) = γ(a,x)/Γ(a) */
export function lowerGammaP(a: number, x: number): number {
  if (x <= 0) return 0;
  return x < a + 1 ? gammaSeries(a, x) : 1 - gammaContinuedFraction(a, x);
}

/** 正则化不完全 Beta 函数 I_x(a, b)（连分式，Numerical Recipes 6.4） */
function betaContinuedFraction(a: number, b: number, x: number): number {
  const tiny = 1e-300;
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < tiny) d = tiny;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= 300; m += 1) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < tiny) d = tiny;
    c = 1 + aa / c;
    if (Math.abs(c) < tiny) c = tiny;
    d = 1 / d;
    h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < tiny) d = tiny;
    c = 1 + aa / c;
    if (Math.abs(c) < tiny) c = tiny;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-16) break;
  }
  return h;
}

export function incompleteBeta(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const front = Math.exp(lnGamma(a + b) - lnGamma(a) - lnGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  if (x < (a + 1) / (a + b + 2)) return (front * betaContinuedFraction(a, b, x)) / a;
  return 1 - (front * betaContinuedFraction(b, a, 1 - x)) / b;
}

// ── 三种分布 ─────────────────────────────────────────────

/** 卡方 χ²(n) 的密度，n ≥ 1，x > 0 */
export function chiSquarePdf(x: number, n: number): number {
  if (x <= 0) return n === 1 ? Infinity : n === 2 ? 0.5 : 0;
  const k = n / 2;
  return Math.exp((k - 1) * Math.log(x) - x / 2 - k * Math.log(2) - lnGamma(k));
}

/** 卡方 χ²(n) 的分布函数 */
export function chiSquareCdf(x: number, n: number): number {
  if (x <= 0) return 0;
  return lowerGammaP(n / 2, x / 2);
}

/** t(n) 的密度 */
export function tPdf(x: number, n: number): number {
  const lnC = lnGamma((n + 1) / 2) - lnGamma(n / 2) - 0.5 * Math.log(n * Math.PI);
  return Math.exp(lnC - ((n + 1) / 2) * Math.log(1 + (x * x) / n));
}

/** t(n) 的分布函数 */
export function tCdf(x: number, n: number): number {
  if (x === 0) return 0.5;
  const p = 0.5 * incompleteBeta(n / (n + x * x), n / 2, 0.5);
  return x > 0 ? 1 - p : p;
}

/** F(n₁, n₂) 的密度 */
export function fPdf(x: number, n1: number, n2: number): number {
  if (x <= 0) return 0;
  const lnB = lnGamma(n1 / 2) + lnGamma(n2 / 2) - lnGamma((n1 + n2) / 2);
  const lnX = Math.log(x);
  return Math.exp(
    (n1 / 2) * lnX + (n1 / 2) * Math.log(n1 / n2) - lnB - ((n1 + n2) / 2) * Math.log(1 + (n1 / n2) * x),
  );
}

/** F(n₁, n₂) 的分布函数 */
export function fCdf(x: number, n1: number, n2: number): number {
  if (x <= 0) return 0;
  const y = (n1 * x) / (n1 * x + n2);
  return incompleteBeta(y, n1 / 2, n2 / 2);
}

/** 分位数：二分求根，单调分布通用 */
function invertCdf(cdf: (x: number) => number, p: number, hi: number): number {
  let lo = 0;
  let up = hi;
  for (let i = 0; i < 200; i += 1) {
    const mid = (lo + up) / 2;
    if (cdf(mid) < p) lo = mid;
    else up = mid;
  }
  return (lo + up) / 2;
}

export const chiSquareQuantile = (p: number, n: number): number =>
  invertCdf((x) => chiSquareCdf(x, n), p, n * 6 + 40);
export const tQuantile = (p: number, n: number): number => {
  if (p === 0.5) return 0;
  const q = p > 0.5 ? p : 1 - p;
  const v = invertCdf((x) => tCdf(x, n), q, 400);
  return p > 0.5 ? v : -v;
};
export const fQuantile = (p: number, n1: number, n2: number): number =>
  invertCdf((x) => fCdf(x, n1, n2), p, 400);

// ── 构造：它们从哪里来 ───────────────────────────────────

/** 标准正态抽样（确定性） */
export { normalCdf, normalQuantile };

/** 三组独立标准正态样本，各自做平方和 / 标准化 / 比值 */
export interface Construction {
  n: number;
  /** Z₁² + … + Zₙ² */
  chiSquare: number;
  /** Z₀ / √(χ²/n)，Z₀ 与这 n 个独立 */
  t: number;
  /** (χ²₁/n₁) / (χ²₂/n₂) */
  f: number;
}

/**
 * 用固定的随机源构造三个统计量的取值。
 * 每次调用都消耗同样多的随机数，保证 t 连续变化时曲线不抖。
 */
export function construct(random: () => number, n: number): Construction {
  const gauss = (): number => {
    const u1 = Math.max(random(), 1e-12);
    const u2 = random();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  };
  let chi = 0;
  for (let i = 0; i < n; i += 1) chi += gauss() ** 2;
  const z0 = gauss();
  // 第二组：n 个平方和，与第一组同自由度
  let chi2 = 0;
  for (let i = 0; i < n; i += 1) chi2 += gauss() ** 2;
  return {
    n,
    chiSquare: chi,
    t: z0 / Math.sqrt(chi / n),
    f: chi2 / n / (chi / n),
  };
}

/** 重复 R 次构造，返回三条经验直方图（等宽分箱） */
export interface Histogram {
  bins: number[];
  counts: number[];
  max: number;
  total: number;
}

export function histogram(values: readonly number[], lo: number, hi: number, bins: number): Histogram {
  const counts = new Array<number>(bins).fill(0);
  const width = (hi - lo) / bins;
  for (const v of values) {
    const i = Math.floor((v - lo) / width);
    if (i >= 0 && i < bins) counts[i] += 1;
  }
  return {
    bins: Array.from({ length: bins }, (_, i) => lo + (i + 0.5) * width),
    counts,
    max: Math.max(1, ...counts),
    total: values.length,
  };
}

/** 密度曲线的采样点，供绘制 */
export function sampleCurve(
  f: (x: number) => number,
  lo: number,
  hi: number,
  steps = 240,
): Array<readonly [number, number]> {
  const out: Array<readonly [number, number]> = [];
  for (let i = 0; i <= steps; i += 1) {
    const x = lo + ((hi - lo) * i) / steps;
    out.push([x, f(x)] as const);
  }
  return out;
}

/** 已知的临界值，写在卡片里做对照 */
export const CRITICAL = {
  chi95: { n1: 3.8415, n3: 7.8147, n5: 11.0705 },
  t975: { n1: 12.706, n5: 2.571, n30: 2.042 },
  f95: { '5,5': 5.0503, '10,5': 4.7351 },
} as const;
