/**
 * 数学期望 · 纯数学
 *
 * 一句话：E X = Σ x·p(x) 是概率分布的重心（加权平均）。
 * 取 X ∈ {1,2,3,4,5}，p(x) ∝ e^{s x}/Z；s 控制偏斜：s<0 压向左端，s>0 压向右端。
 */
import type { ExplorePart, ExploreFrame } from '../kit/explore';

const L = 'var(--bm-chart-line)';
const O = 'var(--bm-chart-outline)';
const D = 'var(--bm-chart-dot)';
const G = 'var(--bm-chart-gap)';
const FG = 'var(--bm-fg-default)';

/** X 的取值集合 */
export const SUPPORT: readonly number[] = [1, 2, 3, 4, 5];

/** 把任意非负权重归一化成概率：p_i = w_i / Σ w */
export function normalize(weights: readonly number[]): number[] {
  let z = 0;
  for (const w of weights) z += w;
  if (!(z > 0) || weights.length === 0) return weights.map(() => 1 / Math.max(1, weights.length));
  return weights.map((w) => w / z);
}

/** 指数倾斜分布：p(x) = e^{s x} / Z(s)，Z(s)=Σ_{k=1}^5 e^{s k} */
export function tiltedPmf(x: number, s: number): number {
  const p = normalize(SUPPORT.map((k) => Math.exp(s * k)));
  const i = SUPPORT.indexOf(x);
  return i < 0 ? 0 : p[i];
}

/** 期望 E X = Σ x·p(x)；pmf 按 SUPPORT 的顺序一一对应 */
export function expectation(pmf: readonly number[], support: readonly number[] = SUPPORT): number {
  let out = 0;
  for (let i = 0; i < pmf.length; i += 1) out += support[i] * pmf[i];
  return out;
}

/** 概率最大的取值，并列时取较小者 */
export function argMaxPmf(pmf: readonly number[], support: readonly number[] = SUPPORT): number {
  let best = 0;
  for (let i = 1; i < pmf.length; i += 1) if (pmf[i] > pmf[best]) best = i;
  return support[best];
}

/** 第一节：概率柱（bars）+ 重心虚线（segments），直观看到期望就是重心 */
export const partShape: ExplorePart = {
  title: '概率柱与重心',
  intro: '把概率当成挂在 1~5 上的质量，拖动偏斜参数 s —— 重心会往哪边挪？',
  seconds: [2.8, 4.0, 3.2],
  captions: [
    '五根概率柱立在取值 1~5 上，$s=0$ 时等概率，重心落在正中间 $E X=3$。',
    '柱高由 $p(x)\\propto e^{s x}$ 决定；$s$ 变大，右边柱子变高，重心随之右移。',
    '竖直虚线标出重心 $E X=\\sum_x x\\,p(x)$ —— 期望就是这排柱子的平衡点。',
  ],
  pauseAtSegments: [0],
  xDomain: [0.2, 5.8],
  yDomain: [0, 0.8],
  xLabel: '取值 x',
  yLabel: 'P(X = x)',
  param: { label: '偏斜参数 s', min: -2, max: 2, step: 0.01, value: 0, format: (v) => v.toFixed(2) },
  auto: (index, local) => {
    if (index <= 0) return 0;
    if (index === 1) return 1.6 * local;
    return 1.6 - 1.6 * local;
  },
  frame: (s): ExploreFrame => {
    const pmf = SUPPORT.map((x) => tiltedPmf(x, s));
    const mean = expectation(pmf);
    // 概率柱：用 bars 画实心柱
    const bars: NonNullable<ExploreFrame['bars']> = SUPPORT.map((x, i) => ({
      x,
      y: pmf[i],
      w: 0.5,
      color: L,
      opacity: 0.75,
    }));
    // 重心虚线：从 x 轴拉到顶部
    const centroid: NonNullable<ExploreFrame['segments']> = [
      { a: [mean, 0], b: [mean, 0.78], color: G, width: 1.8, dash: '5 4' },
    ];
    return {
      bars,
      segments: centroid,
      notes: [
        // 每根柱顶的概率值
        ...SUPPORT.map((x, i) => ({
          x,
          y: pmf[i] + 0.03,
          text: pmf[i].toFixed(2),
          color: FG,
          anchor: 'middle' as const,
        })),
        { x: mean, y: 0.74, text: `重心 E X = ${mean.toFixed(2)}`, color: G, anchor: 'middle' as const },
        { x: mean, y: -0.06, text: 'E X', color: G, anchor: 'middle' as const },
      ],
      values: {
        '期望 E X': mean.toFixed(3),
        'Σp': pmf.reduce((a, b) => a + b, 0).toFixed(3),
        '最大概率的 k': String(argMaxPmf(pmf)),
      },
    };
  },
  card: {
    title: '数学期望 = 重心',
    formula: 'E X=\\sum_{x} x\\,p(x),\\qquad p(x)=\\frac{e^{s x}}{Z(s)}',
    body: '把质量挂在柱顶上，虚线位置就是让柱排保持平衡的支点。',
  },
  hint: '拖 $s$，看概率柱左右倾斜、重心虚线跟着移动。',
  legend: [
    { color: L, label: 'P(X=x)' },
    { color: G, label: '重心 E X' },
  ],
};

/** 第二节：E[X] 随 s 变化的曲线，标注线性关系与等概率基准 */
export const partCurve: ExplorePart = {
  title: '期望随 s 变化',
  intro: '改变偏斜参数 s，重心 E(s) 沿一条 S 形曲线移动；s=0 时恰好是等概率中心 3。',
  seconds: [3.0, 4.0, 3.0],
  captions: [
    '曲线 $E(s)=\\sum_x x\\,e^{s x}/Z(s)$ 单调递增，是 s 的 S 形函数。',
    '水平虚线是等概率基准 $E=3$；$s=0$ 时曲线恰好穿过它。',
    '竖直虚线标出当前 $E(s)-3$ 的偏移量 —— 这就是偏斜带来的重心移动。',
  ],
  pauseAtSegments: [0],
  xDomain: [-2.2, 2.2],
  yDomain: [0.9, 5.1],
  xLabel: '偏斜参数 s',
  yLabel: '期望 E X',
  param: { label: '偏斜参数 s', min: -2, max: 2, step: 0.01, value: 0, format: (v) => v.toFixed(2) },
  frame: (s): ExploreFrame => {
    const eOf = (v: number): number => expectation(SUPPORT.map((x) => tiltedPmf(x, v)));
    const pmf = SUPPORT.map((x) => tiltedPmf(x, s));
    const mean = expectation(pmf);
    const curvePts: Array<readonly [number, number]> = [];
    for (let k = -2; k <= 2.0001; k += 0.04) curvePts.push([k, eOf(k)]);
    return {
      curves: [
        { fn: curvePts, color: L, width: 2.8 },
        // 等概率基准 E=3
        { fn: (_x) => 3, from: -2, to: 2, color: O, width: 1.6, dash: '6 4' },
      ],
      segments: [
        // 当前点与基准之间的偏移量
        { a: [s, 3], b: [s, mean], color: G, width: 1.6, dash: '5 4' },
        // 等概率基准的横线（重复以加强可见）
        { a: [-2, 3], b: [2, 3], color: O, width: 1.2, dash: '4 4' },
      ],
      dots: [{ x: s, y: mean, color: D, label: `E=${mean.toFixed(2)}`, r: 5 }],
      notes: [
        { x: 0, y: 3.16, text: 's=0, E=3（等概率）', color: O, anchor: 'middle' },
        { x: s + 0.12, y: (3 + mean) / 2, text: `Δ=${(mean - 3).toFixed(2)}`, color: G, anchor: 'start' },
      ],
      values: {
        '期望 E(s)': mean.toFixed(3),
        'Σp': pmf.reduce((a, b) => a + b, 0).toFixed(3),
        '偏移 E-3': (mean - 3).toFixed(3),
      },
    };
  },
  card: {
    title: '重心随参数移动',
    formula: 'E(s)=\\frac{\\sum_x x\\,e^{s x}}{\\sum_x e^{s x}}',
    body: 'E(s) 单调递增；s 越大越集中在 x=5，s 越小越集中在 x=1。',
  },
  hint: '拖 $s$，看点沿曲线滑动：等概率时 $E=3$，偏斜后重心移向大概率一侧。',
  legend: [
    { color: L, label: 'E(s)' },
    { color: O, label: '等概率基准 E=3' },
    { color: G, label: '偏移量 Δ' },
  ],
};