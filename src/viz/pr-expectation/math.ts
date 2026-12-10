/**
 * 数学期望 · 纯数学
 *
 * 一句话：E X = Σ x·p(x) 是概率分布的重心（加权平均）。
 * 取 X ∈ {1,2,3,4,5}，p(x) ∝ e^{s x}/Z；s 控制偏斜：s<0 压向左端，s>0 压向右端。
 */
import type { ExplorePart } from '../kit/explore';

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

const C = {
  line: 'var(--bm-chart-line)',
  dot: 'var(--bm-chart-dot)',
  outline: 'var(--bm-chart-outline)',
  gap: 'var(--bm-chart-gap)',
};

/** 第一节：概率柱与重心 */
export const partShape: ExplorePart = {
  title: '概率柱与重心',
  intro: '把概率当成挂在 1~5 上的质量，拖动偏斜参数 s —— 重心会往哪边挪？',
  seconds: [2.8, 4.0, 3.2],
  captions: [
    '$s=0$ 时五个取值等概率，重心落在正中间 $E X=3$。',
    '$s$ 变大，右边的柱子变高，重心随之右移。',
    '$E X=\\sum_x x\\,p(x)$ 是这排柱子的重心，虚线标出它的位置。',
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
  frame: (s) => {
    const pmf = SUPPORT.map((x) => tiltedPmf(x, s));
    const mean = expectation(pmf);
    return {
      curves: SUPPORT.map((x, i) => ({
        fn: [[x, 0], [x, pmf[i]]] as Array<readonly [number, number]>,
        color: C.line,
        width: 6,
      })),
      dots: SUPPORT.map((x, i) => ({ x, y: pmf[i], color: C.dot, r: 3.5 })),
      segments: [{ a: [mean, 0], b: [mean, 0.8], color: C.gap, width: 1.6, dash: '5 4' }],
      notes: [
        { x: mean, y: 0.77, text: `重心 E X = ${mean.toFixed(2)}`, color: C.gap, anchor: 'middle' },
      ],
      values: {
        '期望 E X': mean.toFixed(2),
        'Σp': pmf.reduce((a, b) => a + b, 0).toFixed(3),
        '最大概率的 k': String(argMaxPmf(pmf)),
      },
    };
  },
  card: {
    title: '数学期望 = 重心',
    formula: 'E X=\\sum_{x} x\\,p(x),\\qquad p(x)=\\frac{e^{s x}}{Z(s)}',
  },
  hint: '拖 $s$，看概率柱左右倾斜、重心虚线跟着移动。',
  legend: [
    { color: C.line, label: 'P(X=x)' },
    { color: C.gap, label: '重心 E X' },
  ],
};

/** 第二节：期望随 s 变化的曲线 */
export const partCurve: ExplorePart = {
  title: '期望随 s 变化',
  intro: '同样五个取值，改变偏斜参数 s，重心 E(s) 会沿一条曲线移动。',
  seconds: [3.0, 4.0],
  captions: [
    '$E(s)=\\sum_x x\\,e^{s x}/Z(s)$ 是一条单调递增的 S 形曲线。',
    '$s=0$ 时等概率、$E=3$；$s$ 越大越集中在 $x=5$。',
  ],
  pauseAtSegments: [0],
  xDomain: [-2, 2],
  yDomain: [1, 5],
  xLabel: '偏斜参数 s',
  yLabel: '期望 E X',
  param: { label: '偏斜参数 s', min: -2, max: 2, step: 0.01, value: 0, format: (v) => v.toFixed(2) },
  frame: (s) => {
    const eOf = (v: number): number => expectation(SUPPORT.map((x) => tiltedPmf(x, v)));
    const pmf = SUPPORT.map((x) => tiltedPmf(x, s));
    const mean = expectation(pmf);
    return {
      curves: [
        { fn: eOf, from: -2, to: 2, color: C.line, width: 2.8 },
        { fn: (_x) => 3, from: -2, to: 2, color: C.outline, width: 1.6, dash: '5 4' },
      ],
      dots: [{ x: s, y: mean, color: C.dot, label: 'E', r: 5 }],
      segments: [{ a: [s, 3], b: [s, mean], color: C.gap, width: 1.6, dash: '5 4' }],
      notes: [{ x: 0, y: 3.18, text: 's=0, E=3', color: C.outline, anchor: 'middle' }],
      values: {
        '期望 E X': mean.toFixed(2),
        'Σp': pmf.reduce((a, b) => a + b, 0).toFixed(3),
        '最大概率的 k': String(argMaxPmf(pmf)),
      },
    };
  },
  card: {
    title: '重心随参数移动',
    formula: 'E(s)=\\frac{\\sum_x x\\,e^{s x}}{\\sum_x e^{s x}}',
  },
  hint: '拖 $s$，看点沿曲线滑动：等概率时 $E=3$，偏斜后重心移向大概率的一侧。',
  legend: [
    { color: C.line, label: 'E(s)' },
    { color: C.outline, label: '等概率基准 E=3' },
  ],
};
