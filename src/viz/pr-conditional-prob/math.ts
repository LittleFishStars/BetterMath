/**
 * 条件概率与乘法公式 · 纯数学
 *
 * 条件概率是在 B 里看 A 的占比
 */
import type { ExplorePart } from '../kit/explore';
const L = 'var(--bm-chart-line)';
const O = 'var(--bm-chart-outline)';
const G = 'var(--bm-chart-gap)';


/** 条件概率 P(A|B)=P(A∩B)/P(B) */
export function conditionalProb(inter: number, b: number): number { return b > 0 ? inter / b : 0; }


/** 样本空间缩小到 B */
export const partA: ExplorePart = {
  title: '样本空间缩小到 B',
  intro: '已知 B 发生，只看 B 那一块。',
  seconds: [3.0, 4.0],
  captions: [
    '条件概率把分母从 1 换成 $P(B)$。',
    'A∩B 在 B 中的占比就是条件概率。',
  ],
  xDomain: [0, 1], yDomain: [0, 1],
  param: { label: 'P(B)', min: 0.1, max: 1, step: 0.01, value: 0.5, format: (v) => v.toFixed(2) },
  frame: (u) => {
    const inter = Math.min(u, 0.3);
    return { areas: [{ fn: () => inter, from: 0, to: 1, baseline: 0, color: G, opacity: 0.5 }], segments: [{ a: [u, 0], b: [u, 1], color: O, width: 1.6, dash: '5 4' }], values: { 'P(B)': u.toFixed(2), 'P(A∩B)': inter.toFixed(2), 'P(A|B)': conditionalProb(inter, u).toFixed(2) } };
  },
  card: {
    title: '条件概率',
    formula: 'P(A|B)=\\frac{P(A\\cap B)}{P(B)}',
  },
  hint: '拖 $P(B)$，看条件概率怎样变化。',
};

/** 乘法公式 */
export const partB: ExplorePart = {
  title: '乘法公式',
  intro: '把条件概率改写，就得到乘法公式。',
  seconds: [3.0, 4.0],
  captions: [
    '联合概率等于边缘乘条件。',
    '链式法则可推广到多个事件。',
  ],
  xDomain: [0, 1], yDomain: [0, 1],
  param: { label: 'P(B)', min: 0.1, max: 1, step: 0.01, value: 0.5, format: (v) => v.toFixed(2) },
  frame: (u) => {
    const pa = 0.4, pb = u;
    return { curves: [{ fn: (x) => 1 / (1 + Math.exp(-8 * (x - 0.5))), from: 0, to: 1, color: L, width: 2 }], values: { 'P(A)': pa.toFixed(2), 'P(B)': pb.toFixed(2), 'P(A∩B)': (pa * conditionalProb(pa, pb)).toFixed(2) } };
  },
  card: {
    title: '乘法公式',
    formula: 'P(A\\cap B)=P(B)\\,P(A|B)',
  },
  hint: '拖 $P(B)$，看联合概率的上界。',
};
