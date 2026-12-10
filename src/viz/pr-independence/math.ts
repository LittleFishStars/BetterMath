/**
 * 事件的独立性 · 纯数学
 *
 * 独立是概率相乘；互斥是交集为零 —— 两者完全不同。
 */
import type { ExplorePart, ExploreFrame } from '../kit/explore';
const L = 'var(--bm-chart-line)';
const G = 'var(--bm-chart-gap)';
const M = 'var(--bm-fg-muted)';



/** 独立时的联合概率 */
export function indepJoint(pa: number, pb: number): number { return pa * pb; }
/** 互斥时的并概率 */
export function exclUnion(pa: number, pb: number): number { return pa + pb; }

export const partA: ExplorePart = {
  title: '独立：四个格子相乘得来',
  intro: '把 Ω 切成 2×2 四格，每格的概率是边缘的乘积。',
  seconds: [3.0, 3.0, 3.0],
  captions: [
    '左列是 A、右列是 $A^c$；上行是 B、下行是 $B^c$。',
    '独立时每格概率恰好 = 行边缘 × 列边缘。',
    '$P(A\\cap B)=P(A)P(B)$ 就是左上角那一格。',
  ],
  pauseAtSegments: [0],
  xDomain: [-0.2, 2.2], yDomain: [-0.7, 2.2],
  xLabel: '', yLabel: '',
  param: { label: 'P(A)', min: 0.1, max: 0.9, step: 0.01, value: 0.4, format: (v) => v.toFixed(2) },
  frame: (u): ExploreFrame => {
    const pb = 0.5;
    const cells = [
      { x: 0, y: 1, v: indepJoint(u, pb), label: 'A∩B' },
      { x: 1, y: 1, v: indepJoint(1 - u, pb), label: 'Aᶜ∩B' },
      { x: 0, y: 0, v: indepJoint(u, 1 - pb), label: 'A∩Bᶜ' },
      { x: 1, y: 0, v: indepJoint(1 - u, 1 - pb), label: 'Aᶜ∩Bᶜ' },
    ];
    const rects = cells.map((c) => ({ x: c.x + 0.05, y: c.y + 0.05, w: 0.9, h: 0.9,
      color: c.label === 'A∩B' ? G : L, opacity: 0.12 + c.v * 1.2, fill: true }));
    const notes = cells.map((c) => ({ x: c.x + 0.5, y: c.y + 0.5,
      text: c.v.toFixed(2), color: M, anchor: 'middle' as const }));
    return { rects, notes,
      values: { 'P(A)': u.toFixed(2), 'P(B)': pb.toFixed(2),
                'P(A∩B)': indepJoint(u, pb).toFixed(2), '四格和': '1.00' } };
  },
  card: {
    title: '独立性',
    formula: 'P(A\\cap B)=P(A)\\,P(B)',
  },
  hint: '拖 $P(A)$，看左上角那一格怎样变。',
  legend: [
    { color: G, label: 'A∩B' },
    { color: L, label: '其余三格' },
  ],
};

export const partB: ExplorePart = {
  title: '互斥：交集那一格是 0',
  intro: '互斥是另一种关系：A 与 B 不能同时发生。',
  seconds: [3.0, 3.0, 3.0],
  captions: [
    '互斥时 $A\\cap B=\\varnothing$，左上角那格恒为 0。',
    '并集概率直接相加：$P(A\\cup B)=P(A)+P(B)$。',
    '只要两者概率都正，互斥就一定不独立。',
  ],
  pauseAtSegments: [0],
  xDomain: [0, 1], yDomain: [0, 1.2],
  xLabel: 'P(A)', yLabel: '并集概率',
  param: { label: 'P(A)', min: 0.1, max: 0.9, step: 0.01, value: 0.4, format: (v) => v.toFixed(2) },
  frame: (u): ExploreFrame => {
    const pb = 0.5;
    return {
      curves: [{ fn: (x) => exclUnion(x, pb), from: 0, to: 0.5, color: L, width: 2.8 }],
      dots: [{ x: u, y: exclUnion(u, pb), color: G, label: 'P(A∪B)' }],
      notes: [{ x: 0.5, y: 0.1, text: 'A∩B 那格 = 0', color: M, anchor: 'middle' }],
      values: { 'P(A∩B)': '0.00', 'P(A∪B)': exclUnion(u, pb).toFixed(2),
                'P(A)P(B)': (u * pb).toFixed(2) } };
  },
  card: {
    title: '互斥≠独立',
    formula: 'A\\cap B=\\varnothing,\\quad P(A\\cup B)=P(A)+P(B)',
  },
  hint: '拖 $P(A)$，对比「并集」和「乘积」两条读数。',
  legend: [
    { color: L, label: '互斥时的并概率' },
  ],
};
