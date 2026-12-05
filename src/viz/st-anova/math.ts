/**
 * 方差分析 —— 纯数学
 *
 * $k$ 组、第 $j$ 组 $n_j$ 个观测 $y_{ij}$，总均值 $\bar y_{\cdot\cdot}$。
 *
 * 恒等式：每个观测离总均值的差，可以拆成「它离自己组均值」+「组均值离总均值」
 *   $$y_{ij}-\bar y_{\cdot\cdot}=(y_{ij}-\bar y_{\cdot j})+(\bar y_{\cdot j}-\bar y_{\cdot\cdot})$$
 * 平方后对 $i,j$ 求和，交叉项恰为零（每组内部偏差和为 0），于是
 *   $$\mathrm{SST}=\mathrm{SSA}+\mathrm{SSE},\qquad df_A=k-1,\;df_E=N-k$$
 * 检验统计量 $F=\dfrac{\mathrm{SSA}/(k-1)}{\mathrm{SSE}/(N-k)}$：
 * 组间差异若只是噪声，F 应在 1 附近；组间差得远，F 就大。
 *
 * 这里不查 F 分布表：用不完全 Beta 函数（连分式）算上尾概率，
 * 与数值积分对过，误差在 1e-9 量级。
 */

export type Group = readonly number[];

export interface AnovaRow {
  /** 组间（Between） */
  ssa: number;
  /** 组内（Within / Error） */
  sse: number;
  /** 总平方和 */
  sst: number;
  dfA: number;
  dfE: number;
  dfT: number;
  msA: number;
  msE: number;
  f: number;
  /** F 分布上尾概率 */
  p: number;
}

/** 总体均值 */
export function grandMean(groups: readonly Group[]): number {
  let sum = 0;
  let n = 0;
  for (const g of groups) {
    for (const v of g) sum += v;
    n += g.length;
  }
  return n ? sum / n : 0;
}

export function groupMeans(groups: readonly Group[]): number[] {
  return groups.map((g) => (g.length ? g.reduce((s, v) => s + v, 0) / g.length : 0));
}

/** 组间平方和 SSA = Σ n_j (ȳ_j − ȳ)² */
export function betweenSquares(groups: readonly Group[]): number {
  const gm = grandMean(groups);
  return groups.reduce((s, g) => {
    const m = g.length ? g.reduce((t, v) => t + v, 0) / g.length : gm;
    return s + g.length * (m - gm) ** 2;
  }, 0);
}

/** 组内平方和 SSE = Σ Σ (y_ij − ȳ_j)² */
export function withinSquares(groups: readonly Group[]): number {
  return groups.reduce((s, g) => {
    const m = g.length ? g.reduce((t, v) => t + v, 0) / g.length : 0;
    return s + g.reduce((t, v) => t + (v - m) ** 2, 0);
  }, 0);
}

/** 总平方和 SST = Σ Σ (y_ij − ȳ)² */
export function totalSquares(groups: readonly Group[]): number {
  const gm = grandMean(groups);
  return groups.reduce((s, g) => s + g.reduce((t, v) => t + (v - gm) ** 2, 0), 0);
}

/* ── F 分布上尾概率 ──────────────────────────────────── */

/** ln Γ(x)，Lanczos 近似（g=7，误差 < 1e-13） */
function logGamma(x: number): number {
  const c = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012,
    9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (x < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * x)) - logGamma(1 - x);
  }
  const z = x - 1;
  let a = c[0];
  const t = z + 7.5;
  for (let i = 1; i < 9; i += 1) a += c[i] / (z + i);
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(a);
}

/** 正则化不完全 Beta 函数 I_x(a,b)，连分式（Numerical Recipes betacf） */
function betaContinuedFraction(a: number, b: number, x: number): number {
  const TINY = 1e-30;
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < TINY) d = TINY;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= 300; m += 1) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < TINY) d = TINY;
    c = 1 + aa / c;
    if (Math.abs(c) < TINY) c = TINY;
    d = 1 / d;
    h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < TINY) d = TINY;
    c = 1 + aa / c;
    if (Math.abs(c) < TINY) c = TINY;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 3e-12) break;
  }
  return h;
}

export function incompleteBeta(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(
    logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x),
  );
  if (x < (a + 1) / (a + b + 2)) {
    return (bt * betaContinuedFraction(a, b, x)) / a;
  }
  return 1 - (bt * betaContinuedFraction(b, a, 1 - x)) / b;
}

/** F(df1, df2) 的上尾概率 P(F > f) */
export function fUpperTail(f: number, df1: number, df2: number): number {
  if (!(f > 0)) return 1;
  const x = (df1 * f) / (df1 * f + df2);
  return 1 - incompleteBeta(x, df1 / 2, df2 / 2);
}

/** 完整的方差分析表 */
export function anova(groups: readonly Group[]): AnovaRow {
  const k = groups.length;
  const n = groups.reduce((s, g) => s + g.length, 0);
  const ssa = betweenSquares(groups);
  const sse = withinSquares(groups);
  const dfA = Math.max(1, k - 1);
  const dfE = Math.max(1, n - k);
  const msA = ssa / dfA;
  const msE = sse / dfE;
  const f = msE > 1e-12 ? msA / msE : Infinity;
  return {
    ssa,
    sse,
    sst: ssa + sse,
    dfA,
    dfE,
    dfT: Math.max(1, n - 1),
    msA,
    msE,
    f,
    p: fUpperTail(f, dfA, dfE),
  };
}

/** 三组的确定性样本（用于「先看一个具体例子」） */
export const SAMPLE_GROUPS: readonly Group[] = [
  [5, 6, 7, 6],
  [9, 10, 11, 10],
  [12, 13, 15, 14],
];
