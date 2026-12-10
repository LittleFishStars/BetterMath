/**
 * 方差与标准差 · 纯数学
 *
 * 方差只看离均值的距离：平移不变，缩放按平方。
 */
import type { ExplorePart, ExploreFrame } from '../kit/explore';
const L = 'var(--bm-chart-line)';
const O = 'var(--bm-chart-outline)';
const G = 'var(--bm-chart-gap)';



/** 钟形密度 */
export function bellAt(x: number, mu: number, sigma: number): number {
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
}
export function varianceOfScale(s: number): number { return s * s; }

export const partA: ExplorePart = {
  title: '平移不改变宽窄',
  intro: '整体挪动分布，钟形还是那么宽。',
  seconds: [3.0, 3.0, 3.0],
  captions: [
    '$f(x-\\mu)$ 只是把钟形沿 $x$ 轴平移。',
    '离均值的距离没变，所以方差不变。',
    '三条虚线标出 $\\mu-\\sigma,\\ \\mu,\\ \\mu+\\sigma$。',
  ],
  pauseAtSegments: [0],
  xDomain: [-6, 6], yDomain: [0, 0.55],
  xLabel: 'x', yLabel: '密度',
  param: { label: '均值 μ', min: -2, max: 2, step: 0.05, value: 0, format: (v) => v.toFixed(2) },
  frame: (u): ExploreFrame => {
    const sig = 1;
    const segs = [u - sig, u, u + sig].map((v) => ({ a: [v, 0] as const, b: [v, 0.5] as const,
      color: v === u ? G : O, width: v === u ? 1.8 : 1.1, dash: '4 4' }));
    return {
      curves: [{ fn: (x) => bellAt(x, u, sig), from: -6, to: 6, color: L, width: 2.8 }],
      segments: segs,
      values: { '均值 μ': u.toFixed(2), '方差 σ²': '1.00', '标准差 σ': '1.00' } };
  },
  card: {
    title: '平移不变',
    formula: '\\operatorname{Var}(X+c)=\\operatorname{Var}(X)',
  },
  hint: '拖 $\\mu$，看钟形平移但宽窄不变。',
  legend: [
    { color: L, label: '密度' },
    { color: G, label: '均值' },
  ],
};

export const partB: ExplorePart = {
  title: '缩放改变方差',
  intro: '把分布拉宽，方差按平方增长。',
  seconds: [3.0, 3.0, 3.0],
  captions: [
    '实线是标准钟形，虚线是拉宽后的钟形。',
    '$\\sigma$ 加倍，曲线矮一半、宽一倍。',
    '方差是 $\\sigma^2$ —— 按平方涨。',
  ],
  pauseAtSegments: [0],
  xDomain: [-6, 6], yDomain: [0, 0.55],
  xLabel: 'x', yLabel: '密度',
  param: { label: '标准差 σ', min: 0.5, max: 2.2, step: 0.05, value: 1.4, format: (v) => v.toFixed(2) },
  frame: (u): ExploreFrame => {
    return {
      curves: [
        { fn: (x) => bellAt(x, 0, 1), from: -6, to: 6, color: O, width: 1.8, dash: '5 4' },
        { fn: (x) => bellAt(x, 0, u), from: -6, to: 6, color: L, width: 2.8 },
      ],
      dots: [{ x: u, y: bellAt(0, 0, u), color: G, label: '峰值' }],
      values: { '标准差 σ': u.toFixed(2), '方差 σ²': varianceOfScale(u).toFixed(2),
                '峰值高度': bellAt(0, 0, u).toFixed(3) } };
  },
  card: {
    title: '缩放平方',
    formula: '\\operatorname{Var}(aX)=a^2\\operatorname{Var}(X)',
  },
  hint: '拖 $\\sigma$，看虚线（标准）与实线（缩放）的差别。',
  legend: [
    { color: O, label: 'σ=1 基准' },
    { color: L, label: '当前 σ' },
  ],
};
