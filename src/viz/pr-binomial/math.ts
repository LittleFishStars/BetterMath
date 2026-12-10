/**
 * 二项分布 · 纯数学
 *
 * 一句话：n 次独立试验、每次成功概率 p，成功次数 X ~ B(n,p)。
 * 期望 np、方差 np(1-p)；p=0.5 时对称，p 偏离 0.5 时拖出长尾。
 */
import type { ExplorePart } from '../kit/explore';

/** 组合数 C(n,k)，用连乘避免阶乘溢出 */
export function choose(n: number, k: number): number {
  const kk = Math.min(k, n - k);
  let out = 1;
  for (let i = 1; i <= kk; i += 1) out = (out * (n - kk + i)) / i;
  return out;
}

/** 二项概率质量函数 P(X=k) */
export function binomialPmf(k: number, n: number, p: number): number {
  if (k < 0 || k > n) return 0;
  return choose(n, k) * p ** k * (1 - p) ** (n - k);
}

/** 期望 np */
export function binomialMean(n: number, p: number): number {
  return n * p;
}

/** 方差 np(1-p) */
export function binomialVar(n: number, p: number): number {
  return n * p * (1 - p);
}

const C = {
  line: 'var(--bm-chart-line)',
  dot: 'var(--bm-chart-dot)',
  outline: 'var(--bm-chart-outline)',
  gap: 'var(--bm-chart-gap)',
};

/** 第一节：概率柱随 p 移动 */
export const partShape: ExplorePart = {
  title: '概率柱随 p 移动',
  intro: '固定试验次数 n，拖动成功概率 p —— 整排概率柱会往哪边挪？',
  seconds: [2.8, 4.0, 3.2],
  captions: [
    '$p=0.5$ 时分布左右对称，峰值落在正中间 $k=\\frac n2$。',
    '$p$ 变大，柱子整体右移，峰值向 $n$ 靠拢。',
    '期望 $np$ 是这排柱子的重心，虚线标出它的位置。',
  ],
  pauseAtSegments: [0],
  xDomain: [-1, 21],
  yDomain: [0, 0.3],
  xLabel: '成功次数 k',
  yLabel: 'P(X = k)',
  param: { label: '成功概率 p', min: 0.05, max: 0.95, step: 0.01, value: 0.5, format: (v) => v.toFixed(2) },
  auto: (index, local) => {
    if (index <= 0) return 0.5;
    if (index === 1) return 0.5 + 0.4 * local;
    return 0.9 - 0.4 * local;
  },
  frame: (p) => {
    const n = 20;
    const bars: Array<{ x: number; y: number }> = [];
    for (let k = 0; k <= n; k += 1) {
      bars.push({ x: k, y: binomialPmf(k, n, p) });
    }
    const mean = binomialMean(n, p);
    return {
      curves: bars.map((b) => ({
        fn: [[b.x, 0], [b.x, b.y]] as Array<readonly [number, number]>,
        color: C.line,
        width: 5,
      })),
      segments: [{ a: [mean, 0], b: [mean, 0.28], color: C.gap, width: 1.6, dash: '5 4' }],
      notes: [
        { x: mean, y: 0.29, text: `重心 np = ${mean.toFixed(2)}`, color: C.gap, anchor: 'middle' },
      ],
      values: {
        '期望 np': mean.toFixed(2),
        '方差 np(1−p)': binomialVar(n, p).toFixed(2),
        '峰值 k': String(Math.floor((n + 1) * p)),
      },
    };
  },
  card: {
    title: '二项分布',
    formula: 'X\\sim B(n,p),\\quad P(X=k)=\\binom nk p^k(1-p)^{n-k}',
  },
  hint: '拖 $p$，看概率柱整体右移、重心 $np$ 跟着走。',
  legend: [
    { color: C.line, label: 'P(X=k)' },
    { color: C.gap, label: '重心 np' },
  ],
};

/** 第二节：期望与方差随 p 变化 */
export const partMoments: ExplorePart = {
  title: '期望与方差',
  intro: '同一个 n 下，期望随 p 线性增长，方差却在中间最大。',
  seconds: [3.0, 4.0],
  captions: [
    '期望 $np$ 是一条直线：$p$ 每涨一点，重心就等比例右移。',
    '方差 $np(1-p)$ 是倒抛物线：$p=\\frac12$ 时最大，两端趋零。',
  ],
  pauseAtSegments: [0],
  xDomain: [0, 1],
  yDomain: [0, 6],
  xLabel: '成功概率 p',
  yLabel: '期望 / 方差',
  param: { label: '成功概率 p', min: 0.05, max: 0.95, step: 0.01, value: 0.5, format: (v) => v.toFixed(2) },
  frame: (p) => {
    const n = 20;
    return {
      curves: [
        { fn: (x) => binomialMean(n, x), from: 0, to: 1, color: C.line, width: 2.8 },
        { fn: (x) => binomialVar(n, x), from: 0, to: 1, color: C.outline, width: 2.4, dash: '6 4' },
      ],
      dots: [
        { x: p, y: binomialMean(n, p), color: C.line, label: 'E', r: 5 },
        { x: p, y: binomialVar(n, p), color: C.outline, label: 'Var', r: 5 },
      ],
      values: {
        '期望 np': binomialMean(n, p).toFixed(2),
        '方差 np(1−p)': binomialVar(n, p).toFixed(2),
      },
    };
  },
  card: {
    title: '两个数字特征',
    formula: 'E X=np,\\qquad \\operatorname{Var}X=np(1-p)',
  },
  hint: '拖 $p$，看蓝线（期望）直线上升、虚线（方差）在中间拱起。',
  legend: [
    { color: C.line, label: '期望 np' },
    { color: C.outline, label: '方差 np(1−p)' },
  ],
};
