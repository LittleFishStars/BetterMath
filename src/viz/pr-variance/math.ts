/**
 * 方差与标准差 · 纯数学
 *
 * 平移不变、缩放平方
 */
import type { ExplorePart } from '../kit/explore';
const L = 'var(--bm-chart-line)';
const D = 'var(--bm-chart-dot)';
const G = 'var(--bm-chart-gap)';

/** 平移后的钟形（σ=1） */
export function bellAt(x: number, mu: number): number {
  const z = x - mu;
  return Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);
}
export function varianceOfScale(s: number): number { return s * s; }
export function sdOfScale(s: number): number { return Math.abs(s); }


/** 平移不改变方差 */
export const partA: ExplorePart = {
  title: '平移不改变方差',
  intro: '整体挪动分布，宽窄不变。',
  seconds: [3.0, 4.0],
  captions: [
    '方差只看离均值的距离，平移不改变它。',
    '无论 μ 在哪，曲线形状一样。',
  ],
  xDomain: [-5, 5], yDomain: [0, 0.5],
  xLabel: 'x',
  yLabel: '密度',
  param: { label: '均值 μ', min: -2, max: 2, step: 0.01, value: 0, format: (v) => v.toFixed(2) },
  frame: (u) => {
    return { curves: [{ fn: (x) => bellAt(x, u), from: -5, to: 5, color: L, width: 2.6 }],
             segments: [{ a: [u, 0], b: [u, 0.42], color: G, width: 1.6, dash: '5 4' }],
             values: { '均值 μ': u.toFixed(2), '方差 Var': '1.00', '标准差 SD': '1.00' } };
  },
  card: {
    title: '平移不变',
    formula: '\\operatorname{Var}(X+c)=\\operatorname{Var}(X)',
  },
  hint: '拖 μ，看曲线整体平移、宽窄不变。',
};

/** 缩放改变方差 */
export const partB: ExplorePart = {
  title: '缩放改变方差',
  intro: '拉宽分布，方差按平方增长。',
  seconds: [3.0, 4.0],
  captions: [
    'σ 加倍，方差变成四倍。',
    '标准差与尺度同比例。',
  ],
  xDomain: [0, 3], yDomain: [0, 9],
  xLabel: '尺度 σ',
  yLabel: '方差',
  param: { label: '尺度 σ', min: 0.3, max: 3, step: 0.01, value: 1, format: (v) => v.toFixed(2) },
  frame: (u) => {
    return { curves: [{ fn: (x) => varianceOfScale(x), from: 0, to: 3, color: L, width: 2.6 }],
             dots: [{ x: u, y: varianceOfScale(u), color: D, label: 'Var' }],
             values: { '尺度 σ': u.toFixed(2), '方差 σ²': varianceOfScale(u).toFixed(2), '标准差 σ': sdOfScale(u).toFixed(2) } };
  },
  card: {
    title: '缩放性质',
    formula: '\\operatorname{Var}(aX)=a^2\\operatorname{Var}(X)',
  },
  hint: '拖 σ，看方差按平方上升。',
};
