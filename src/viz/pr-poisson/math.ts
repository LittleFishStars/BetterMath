/**
 * 泊松分布 · 纯数学
 *
 * 一句话：单位时间/空间内稀有事件的计数 X ~ P(λ)，均值与方差都等于 λ。
 * 用递推 p0=e^{-λ}, pk=p_{k-1}·λ/k 代替阶乘，避免大 λ 时溢出。
 */
import type { ExplorePart } from '../kit/explore';

/** 泊松概率质量函数 P(X=k)，用递推避免阶乘溢出 */
export function poissonPmf(k: number, lambda: number): number {
  if (!Number.isInteger(k) || k < 0 || lambda <= 0) return 0;
  let p = Math.exp(-lambda);
  for (let i = 1; i <= k; i += 1) p = (p * lambda) / i;
  return p;
}

/** 期望 E X = λ */
export function poissonMean(lambda: number): number {
  return lambda;
}

/** 方差 Var X = λ */
export function poissonVar(lambda: number): number {
  return lambda;
}

/** 累计概率 P(X ≤ k) */
export function poissonCdf(k: number, lambda: number): number {
  let sum = 0;
  for (let i = 0; i <= k; i += 1) sum += poissonPmf(i, lambda);
  return sum;
}

const C = {
  line: 'var(--bm-chart-line)',
  dot: 'var(--bm-chart-dot)',
  outline: 'var(--bm-chart-outline)',
  gap: 'var(--bm-chart-gap)',
};

/** 第一节：概率柱随 λ 移动 */
export const partShape: ExplorePart = {
  title: '概率柱随 λ 移动',
  intro: '单位时间里的稀有事件次数服从泊松分布；拖动 λ，看整排概率柱怎么变形。',
  seconds: [2.8, 4.0, 3.2],
  captions: [
    'λ 很小时事件几乎不发生，$P(X=0)=e^{-\\lambda}$ 一枝独秀。',
    'λ 增大，柱峰右移，离散的柱形渐渐显出钟形轮廓。',
    '重心 $EX=\\lambda$，虚线标出它的位置；方差也恰好等于 $\\lambda$。',
  ],
  pauseAtSegments: [0],
  xDomain: [-0.8, 16],
  yDomain: [0, 0.7],
  xLabel: '事件数 k',
  yLabel: 'P(X = k)',
  param: { label: '强度 λ', min: 0.5, max: 10, step: 0.1, value: 2, format: (v) => v.toFixed(1) },
  auto: (index, local) => {
    if (index <= 0) return 1;
    if (index === 1) return 1 + 8 * local;
    return 9 - 8 * local;
  },
  frame: (lambda) => {
    const bars: Array<{ x: number; y: number }> = [];
    for (let k = 0; k <= 15; k += 1) bars.push({ x: k, y: poissonPmf(k, lambda) });
    const mean = poissonMean(lambda);
    return {
      curves: bars.map((b) => ({
        fn: [[b.x, 0], [b.x, b.y]] as Array<readonly [number, number]>,
        color: C.line,
        width: 5,
      })),
      dots: [{ x: lambda, y: poissonPmf(Math.round(lambda), lambda), color: C.dot, r: 4 }],
      segments: [{ a: [mean, 0], b: [mean, 0.66], color: C.gap, width: 1.6, dash: '5 4' }],
      notes: [{ x: mean, y: 0.69, text: `均值 λ = ${mean.toFixed(1)}`, color: C.gap, anchor: 'middle' }],
      values: {
        '强度 λ': lambda.toFixed(1),
        '期望 E': poissonMean(lambda).toFixed(2),
        '方差 Var': poissonVar(lambda).toFixed(2),
      },
    };
  },
  card: {
    title: '泊松分布',
    formula: 'P(X=k)=\\frac{\\lambda^k e^{-\\lambda}}{k!},\\qquad EX=\\operatorname{Var}X=\\lambda',
  },
  hint: '拖 $λ$，看柱峰右移、均值虚线同步移动；$E$ 与 $\\mathrm{Var}$ 始终相等。',
  legend: [
    { color: C.line, label: 'P(X=k)' },
    { color: C.gap, label: '均值 λ' },
  ],
};

/** 第二节：固定 λ=4，沿 k 逐柱查看，峰顶在 ⌊λ⌋ */
export const partPeak: ExplorePart = {
  title: '峰值落在 ⌊λ⌋',
  intro: '固定 λ=4：沿 k 逐柱读概率，最高的柱子就在 ⌊λ⌋ 处。',
  seconds: [3.0, 4.0],
  captions: [
    'λ=4 时柱形先升后降，峰值落在 $k=\\lfloor\\lambda\\rfloor=4$。',
    '递推 $p_k=p_{k-1}\\lambda/k$ 把相邻两根柱子串起来，选中位置显示 $P(X=k)$。',
  ],
  pauseAtSegments: [0],
  xDomain: [-0.8, 16],
  yDomain: [0, 0.25],
  xLabel: '事件数 k',
  yLabel: 'P(X = k)',
  param: { label: '观察位置 k', min: 0, max: 15, step: 1, value: 4, format: (v) => `k = ${v.toFixed(0)}` },
  auto: (index, local) => (index <= 0 ? 0 : 8 * local),
  frame: (k) => {
    const lambda = 4;
    const peak = Math.floor(lambda);
    const bars: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= 15; i += 1) bars.push({ x: i, y: poissonPmf(i, lambda) });
    return {
      curves: bars.map((b) => ({
        fn: [[b.x, 0], [b.x, b.y]] as Array<readonly [number, number]>,
        color: b.x === k ? C.dot : C.outline,
        width: b.x === k ? 6 : 4,
      })),
      segments: [{ a: [peak, 0], b: [peak, 0.23], color: C.gap, width: 1.6, dash: '5 4' }],
      notes: [{ x: peak, y: 0.245, text: `峰值 ⌊λ⌋ = ${peak}`, color: C.gap, anchor: 'middle' }],
      values: {
        '强度 λ': lambda.toFixed(1),
        '峰值 k': String(peak),
        'P(X=k)': poissonPmf(k, lambda).toFixed(4),
        '累计 P(X≤k)': poissonCdf(k, lambda).toFixed(4),
      },
    };
  },
  card: {
    title: '递推与峰值',
    formula: 'p_0=e^{-\\lambda},\\qquad p_k=p_{k-1}\\frac{\\lambda}{k}',
    body: '峰值出现在 $k=\\lfloor\\lambda\\rfloor$ 附近；$\\lambda$ 为整数时，$k=\\lambda-1$ 与 $k=\\lambda$ 两柱同高。',
  },
  hint: '拖 $k$，逐柱查看概率；峰顶虚线始终钉在 $\\lfloor\\lambda\\rfloor=4$。',
  legend: [
    { color: C.outline, label: 'P(X=k)' },
    { color: C.dot, label: '选中位置' },
    { color: C.gap, label: '峰值 ⌊λ⌋' },
  ],
};
