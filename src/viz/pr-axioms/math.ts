/**
 * 概率的公理与加法公式 · 纯数学
 *
 * 非负、归一、可加；互斥时相加
 */
import type { ExplorePart } from '../kit/explore';
const L = 'var(--bm-chart-line)';
const O = 'var(--bm-chart-outline)';

/** 二项系数 C(n,k) */
export function choose(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let out = 1;
  const kk = Math.min(k, n - k);
  for (let i = 1; i <= kk; i += 1) out = (out * (n - kk + i)) / i;
  return out;
}
/** 互斥事件并的概率 */
export function unionDisjoint(a: number, b: number): number { return a + b; }
/** 一般并：P(A)+P(B)-P(A∩B) */
export function unionGeneral(a: number, b: number, inter: number): number { return a + b - inter; }


/** 互斥时相加 */
export const partA: ExplorePart = {
  title: '互斥时相加',
  intro: '两个不相交的事件，并的概率就是两者相加。',
  seconds: [3.0, 4.0],
  captions: [
    '概率落在 0 到 1 之间，整体 Ω 的概率是 1。',
    '互斥事件 $P(A\cup B)=P(A)+P(B)$。',
  ],
  xDomain: [0, 1], yDomain: [0, 1.1],
  xLabel: '事件',
  yLabel: '概率',
  param: { label: 'P(A)', min: 0, max: 1, step: 0.01, value: 0.3, format: (v) => v.toFixed(2) },
  frame: (u) => {
    const pb = 0.4;
    return { areas: [{ fn: () => u, from: 0, to: 0.8, baseline: 0, color: L, opacity: 0.6 }, { fn: () => pb, from: 0.8, to: 1.6, baseline: 0, color: O, opacity: 0.6 }], values: { 'P(A)': u.toFixed(2), 'P(B)': pb.toFixed(2), 'P(A∪B)': unionDisjoint(u, pb).toFixed(2) } };
  },
  card: {
    title: '加法公式',
    formula: 'P(A\\cup B)=P(A)+P(B)\\quad(A\\cap B=\\varnothing)',
  },
  hint: '拖 $P(A)$，看两段的和就是并集概率。',
};

/** 一般情形要减去重叠 */
export const partB: ExplorePart = {
  title: '一般情形要减去重叠',
  intro: '若 A、B 相交，直接相加会把重叠部分算两次。',
  seconds: [3.0, 4.0],
  captions: [
    '一般公式减去一次交集。',
    '交集越大，并集越小。',
  ],
  xDomain: [0, 1], yDomain: [0, 1.2],
  param: { label: 'P(A∩B)', min: 0, max: 0.4, step: 0.01, value: 0.1, format: (v) => v.toFixed(2) },
  frame: (u) => {
    const pa = 0.6, pb = 0.5;
    return { curves: [{ fn: (x) => x >= 0 && x <= 1 ? 1 : 0, from: 0, to: 1, color: O, width: 2 }], values: { 'P(A)': pa.toFixed(2), 'P(B)': pb.toFixed(2), 'P(A∩B)': u.toFixed(2), 'P(A∪B)': unionGeneral(pa, pb, u).toFixed(2) } };
  },
  card: {
    title: '容斥原理',
    formula: 'P(A\\cup B)=P(A)+P(B)-P(A\\cap B)',
  },
  hint: '拖交集概率，看并集怎样变小。',
};
