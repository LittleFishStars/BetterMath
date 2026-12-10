/**
 * 正态分布 · 纯数学
 *
 * 一句话：密度 φ(x) 是以 μ 为对称轴、由 σ 控制宽窄的钟形曲线。
 * 峰高 1/(σ√(2π))，分布函数用 Abramowitz–Stegun 7.1.26 的 erf 近似。
 */
import type { ExplorePart } from '../kit/explore';

/** 误差函数近似：Abramowitz & Stegun 7.1.26，最大绝对误差约 1.5e-7 */
function erf(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const poly = (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t);
  return sign * (1 - poly * Math.exp(-ax * ax));
}

/** 正态密度 φ(x) = (2πσ²)^(-1/2) exp(-(x-μ)²/(2σ²)) */
export function normalPdf(x: number, mu: number, sigma: number): number {
  if (sigma <= 0) return 0;
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
}

/** 正态分布函数 Φ(x)，用 erf 近似 */
export function normalCdf(x: number, mu: number, sigma: number): number {
  if (sigma <= 0) return x >= mu ? 1 : 0;
  return 0.5 * (1 + erf((x - mu) / (sigma * Math.SQRT2)));
}

/** 峰高 1/(σ√(2π)) */
export function normalPeak(sigma: number): number {
  return sigma > 0 ? 1 / (sigma * Math.sqrt(2 * Math.PI)) : 0;
}

const C = {
  line: 'var(--bm-chart-line)',
  dot: 'var(--bm-chart-dot)',
  outline: 'var(--bm-chart-outline)',
  area: 'var(--bm-chart-area)',
  gap: 'var(--bm-chart-gap)',
};

/** 第一节：固定 μ=0，拖 σ 看钟形宽窄与峰高 */
export const partShape: ExplorePart = {
  title: 'σ 控制宽窄',
  intro: 'μ=0 固定：拖动 σ，钟形曲线一边变宽，一边按 1/σ 变矮。',
  seconds: [2.8, 4.2, 3.0],
  captions: [
    'σ 很小时，密度挤在 0 附近，峰高 $1/(\\sigma\\sqrt{2\\pi})$ 很大。',
    'σ 增大，曲线向两侧摊开，峰顶下降，但曲线下面积始终是 1。',
    '虚线是标准正态 $N(0,1)$，读数给出区间概率 $P(|X|<1)$。',
  ],
  pauseAtSegments: [0],
  xDomain: [-6, 6],
  yDomain: [-0.02, 1.06],
  xLabel: 'x',
  yLabel: 'φ(x)',
  param: { label: '标准差 σ', min: 0.4, max: 2.5, step: 0.05, value: 1, format: (v) => v.toFixed(2) },
  auto: (index, local) => {
    if (index <= 0) return 0.5;
    if (index === 1) return 0.5 + 2 * local;
    return 2.5 - 1.7 * local;
  },
  frame: (sigma) => {
    const mu = 0;
    const peak = normalPeak(sigma);
    return {
      areas: [
        { fn: (x) => normalPdf(x, mu, sigma), from: -6, to: 6, baseline: 0, color: C.area, opacity: 0.35 },
      ],
      curves: [
        { fn: (x) => normalPdf(x, mu, 1), from: -6, to: 6, color: C.outline, width: 1.8, dash: '6 4' },
        { fn: (x) => normalPdf(x, mu, sigma), from: -6, to: 6, color: C.line, width: 2.8 },
      ],
      dots: [{ x: mu, y: peak, color: C.dot, r: 4 }],
      notes: [{ x: mu + 0.35, y: peak + 0.06, text: `峰高 ${peak.toFixed(3)}`, color: C.dot, anchor: 'start' }],
      values: {
        '标准差 σ': sigma.toFixed(2),
        '均值 μ': mu.toFixed(1),
        '峰高 1/(σ√(2π))': peak.toFixed(4),
        'P(|X|<1)': (normalCdf(1, mu, sigma) - normalCdf(-1, mu, sigma)).toFixed(4),
      },
    };
  },
  card: {
    title: '正态密度',
    formula: '\\varphi(x)=\\frac{1}{\\sigma\\sqrt{2\\pi}}e^{-\\frac{(x-\\mu)^2}{2\\sigma^2}}',
  },
  hint: '拖 $σ$，看钟形摊开、峰高按 $1/σ$ 下降；虚线是标准正态作参照。',
  legend: [
    { color: C.line, label: 'N(0, σ²)' },
    { color: C.outline, label: '标准正态 N(0,1)' },
  ],
};

/** 第二节：固定 σ=1，拖 μ 看曲线整体平移 */
export const partShift: ExplorePart = {
  title: 'μ 只管平移',
  intro: 'σ=1 固定：拖动 μ，整条钟形曲线左右滑动，形状一点不变。',
  seconds: [2.6, 4.2, 3.2],
  captions: [
    'μ=−2 时曲线偏在左侧，峰仍在 $x=\\mu$ 处。',
    'μ 增大，整条曲线向右平移；峰高始终是 $1/\\sqrt{2\\pi}$。',
    '相对峰值的区间概率 $P(|X-\\mu|<1\\sigma)\\approx0.683$，与 μ 无关。',
  ],
  pauseAtSegments: [0],
  xDomain: [-6, 6],
  yDomain: [0, 0.5],
  xLabel: 'x',
  yLabel: 'φ(x)',
  param: { label: '均值 μ', min: -2, max: 2, step: 0.05, value: 0, format: (v) => v.toFixed(2) },
  auto: (index, local) => {
    if (index <= 0) return -1.5;
    if (index === 1) return -1.5 + 3 * local;
    return 1.5 - 1.5 * local;
  },
  frame: (mu) => {
    const sigma = 1;
    const peak = normalPeak(sigma);
    return {
      areas: [
        { fn: (x) => normalPdf(x, mu, sigma), from: mu - 3, to: mu + 3, baseline: 0, color: C.area, opacity: 0.3 },
      ],
      curves: [
        { fn: (x) => normalPdf(x, 0, 1), from: -6, to: 6, color: C.outline, width: 1.8, dash: '6 4' },
        { fn: (x) => normalPdf(x, mu, sigma), from: -6, to: 6, color: C.line, width: 2.8 },
      ],
      segments: [{ a: [mu, 0], b: [mu, peak], color: C.gap, width: 1.6, dash: '5 4' }],
      dots: [{ x: mu, y: peak, color: C.dot, r: 4 }],
      notes: [{ x: mu, y: peak + 0.045, text: `x = μ = ${mu.toFixed(2)}`, color: C.gap, anchor: 'middle' }],
      values: {
        '均值 μ': mu.toFixed(2),
        '标准差 σ': sigma.toFixed(2),
        '峰高 1/(σ√(2π))': peak.toFixed(4),
        'P(|X−μ|<1σ)': (normalCdf(mu + sigma, mu, sigma) - normalCdf(mu - sigma, mu, sigma)).toFixed(4),
      },
    };
  },
  card: {
    title: '位置参数 μ',
    formula: '\\varphi(x)=\\frac{1}{\\sqrt{2\\pi}}e^{-\\frac{(x-\\mu)^2}{2}},\\qquad \\mu\\ \\text{只平移不变形}',
    body: '$\\sigma=1$ 固定；$\\mu$ 从 $-2$ 走到 $2$，峰高恒为 $\\frac{1}{\\sqrt{2\\pi}}\\approx0.399$。',
  },
  hint: '拖 $μ$，看钟形整体右移；虚线是 μ=0 的位置，峰高读数不变。',
  legend: [
    { color: C.line, label: 'N(μ, 1)' },
    { color: C.outline, label: 'μ=0 参照' },
    { color: C.gap, label: '对称轴 x=μ' },
  ],
};
