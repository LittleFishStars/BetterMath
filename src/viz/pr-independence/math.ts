/**
 * 事件的独立性 · 纯数学
 *
 * 独立是概率相乘，互斥是交集为空
 */
import type { ExplorePart } from '../kit/explore';
const L = 'var(--bm-chart-line)';
const O = 'var(--bm-chart-outline)';
const D = 'var(--bm-chart-dot)';
const G = 'var(--bm-chart-gap)';

/** 独立时的联合概率 */
export function independentJoint(pa: number, pb: number): number { return pa * pb; }
/** 互斥时的并概率 */
export function exclusiveUnion(pa: number, pb: number): number { return pa + pb; }

/** 独立：概率相乘 */
export const partA: ExplorePart = {
  title: '独立：概率相乘',
  intro: '独立意味着一个事件不影响另一个。',
  seconds: [3.0, 4.0],
  captions: [
    '$P(A\cap B)=P(A)P(B)$ 就是独立。',
    '固定 $P(B)=0.5$，联合概率随 $P(A)$ 线性增长。',
  ],
  xDomain: [0, 1], yDomain: [0, 1],
  xLabel: 'P(A)',
  yLabel: 'P(A∩B)',
  param: { label: 'P(A)', min: 0, max: 1, step: 0.01, value: 0.4, format: (v) => v.toFixed(2) },
  frame: (u) => {
    const pb = 0.5;
    return { curves: [{ fn: (x) => independentJoint(x, pb), from: 0, to: 1, color: L, width: 2.6 }], dots: [{ x: u, y: independentJoint(u, pb), color: D, label: 'P(A∩B)' }], values: { 'P(A)': u.toFixed(2), 'P(A∩B)': independentJoint(u, pb).toFixed(2) } };
  },
  card: {
    title: '独立性',
    formula: 'P(A\\cap B)=P(A)\\,P(B)',
  },
  hint: '拖 $P(A)$，看联合概率线性增长。',
};

/** 互斥：不能同时发生 */
export const partB: ExplorePart = {
  title: '互斥：不能同时发生',
  intro: '互斥是 $A\cap B=\varnothing$，与独立不同。',
  seconds: [3.0, 4.0],
  captions: [
    '互斥时并的概率直接相加。',
    '互斥且概率都正时，两事件一定不独立。',
  ],
  xDomain: [0, 1], yDomain: [0, 1],
  xLabel: 'P(A)',
  yLabel: 'P(A∪B)',
  param: { label: 'P(A)', min: 0, max: 1, step: 0.01, value: 0.4, format: (v) => v.toFixed(2) },
  frame: (u) => {
    const pb = 0.5;
    return { curves: [{ fn: (x) => exclusiveUnion(x, pb), from: 0, to: 0.5, color: O, width: 2.6, dash: '6 4' }], dots: [{ x: u, y: exclusiveUnion(u, pb), color: G, label: 'P(A∪B)' }], values: { 'P(A∪B)': exclusiveUnion(u, pb).toFixed(2) } };
  },
  card: {
    title: '互斥',
    formula: 'A\\cap B=\\varnothing,\\quad P(A\\cup B)=P(A)+P(B)',
  },
  hint: '拖 $P(A)$，看并概率直线上升。',
};
