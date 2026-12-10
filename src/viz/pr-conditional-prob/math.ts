/**
 * 条件概率与乘法公式 · 纯数学
 *
 * 已知 B 发生，就把样本空间缩小到 B；条件概率是 B 内 A 的占比。
 */
import type { ExplorePart, ExploreFrame } from '../kit/explore';
const L = 'var(--bm-chart-line)';
const O = 'var(--bm-chart-outline)';
const G = 'var(--bm-chart-gap)';
const M = 'var(--bm-fg-muted)';



/** 条件概率 P(A|B) = P(A∩B)/P(B) */
export function conditionalProb(pAB: number, pB: number): number {
  return pB > 0 ? pAB / pB : 0;
}
/** 乘法公式 */
export function multiply(pB: number, pABgivenB: number): number { return pB * pABgivenB; }

export const partA: ExplorePart = {
  title: '样本空间缩小到 B',
  intro: '已知 B 发生，样本空间从整个 Ω 缩到 B 那一块。',
  seconds: [3.0, 3.0, 3.0],
  captions: [
    '大框是 $\\Omega$，蓝条是事件 $B$ —— 现在只看它。',
    '暖色是 $A\\cap B$：既在 A 里又在 B 里的部分。',
    '条件概率 = 暖色面积 ÷ 蓝色面积，分母从 1 换成 $P(B)$。',
  ],
  pauseAtSegments: [0],
  xDomain: [-0.1, 1.1], yDomain: [-0.18, 1.12],
  xLabel: '', yLabel: '',
  param: { label: 'P(B)', min: 0.15, max: 0.95, step: 0.01, value: 0.5, format: (v) => v.toFixed(2) },
  frame: (u): ExploreFrame => {
    const pa = 0.45;
    const pAB = Math.min(pa, u * 0.6);
    const bW = u;
    return {
      rects: [
        { x: 0, y: 0, w: 1, h: 1, color: O, opacity: 0.1, fill: true },
        { x: 0, y: 0, w: bW, h: 1, color: L, opacity: 0.35, fill: true },
        { x: 0, y: 0, w: pAB, h: 1, color: G, opacity: 0.7, fill: true },
      ],
      notes: [{ x: 0.5, y: -0.1, text: 'Ω', color: M },
              { x: bW / 2, y: 0.9, text: 'B', color: L, anchor: 'middle' },
              { x: pAB / 2, y: 0.35, text: 'A∩B', color: G, anchor: 'middle' }],
      values: { 'P(B)': u.toFixed(2), 'P(A∩B)': pAB.toFixed(2),
                'P(A|B)': conditionalProb(pAB, u).toFixed(2) } };
  },
  card: {
    title: '条件概率',
    formula: 'P(A|B)=\\frac{P(A\\cap B)}{P(B)}',
  },
  hint: '拖 $P(B)$，看蓝色区域变宽、条件概率怎样变。',
  legend: [
    { color: L, label: '事件 B（新的样本空间）' },
    { color: G, label: 'A∩B' },
  ],
};

export const partB: ExplorePart = {
  title: '乘法公式',
  intro: '把条件概率倒过来写，就得到联合概率。',
  seconds: [3.0, 3.0, 3.0],
  captions: [
    '联合概率 = B 的概率 × 在 B 里看 A 的比例。',
    '$P(A\\cap B)=P(B)\\,P(A|B)$ 是同一件事的两种写法。',
    'B 越大，乘出来的联合概率也越大（暖色面积）。',
  ],
  pauseAtSegments: [0],
  xDomain: [0, 1], yDomain: [0, 1],
  xLabel: 'P(B)', yLabel: 'P(A∩B)',
  param: { label: 'P(A|B) 固定', min: 0.1, max: 0.9, step: 0.01, value: 0.6, format: (v) => v.toFixed(2) },
  frame: (u): ExploreFrame => {
    return {
      curves: [{ fn: (x) => multiply(x, u), from: 0, to: 1, color: L, width: 2.8 }],
      dots: [{ x: 0.5, y: multiply(0.5, u), color: G, label: 'P(A∩B)' }],
      notes: [{ x: 0.5, y: 0.06, text: 'P(B)', color: M, anchor: 'middle' }],
      values: { 'P(B)': '0.50', 'P(A|B)': u.toFixed(2), 'P(A∩B)': multiply(0.5, u).toFixed(2) } };
  },
  card: {
    title: '乘法公式',
    formula: 'P(A\\cap B)=P(B)\\,P(A|B)',
  },
  hint: '拖 $P(A|B)$，看直线斜率怎样变。',
  legend: [
    { color: L, label: '联合概率' },
  ],
};
