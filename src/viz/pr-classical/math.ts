/**
 * 古典概型与等可能 · 纯数学
 *
 * 掷两颗骰子，36 个格子等可能；概率就是计数比。
 */
import type { ExplorePart, ExploreFrame } from '../kit/explore';
const L = 'var(--bm-chart-line)';
const O = 'var(--bm-chart-outline)';
const M = 'var(--bm-fg-muted)';



/** 点数和为 s 的格子数 */
export function countSum(s: number): number {
  let n = 0;
  for (let i = 1; i <= 6; i += 1) for (let j = 1; j <= 6; j += 1) if (i + j === s) n += 1;
  return n;
}
/** 点数和 ≥ k 的有利结果数 */
export function favorableCount(k: number): number {
  let n = 0;
  for (let s = k; s <= 12; s += 1) n += countSum(s);
  return n;
}
export function classicalProb(k: number): number { return favorableCount(k) / 36; }

export const partA: ExplorePart = {
  title: '36 个等可能的格子',
  intro: '每个格子代表一对骰子点数，36 个格子一样可能。',
  seconds: [3.0, 3.0, 3.0],
  captions: [
    '格子坐标 $(i,j)$ 是两颗骰子的点数，每格概率 $\\frac1{36}$。',
    '点数和不小于 $k$ 的格子被点亮 —— 它们就是「有利结果」。',
    '概率 = 点亮的格子数 ÷ 36。',
  ],
  pauseAtSegments: [0],
  xDomain: [-0.6, 6.6], yDomain: [-0.9, 6.6],
  xLabel: '第一颗 i', yLabel: '第二颗 j',
  param: { label: '点数阈值 k', min: 2, max: 12, step: 1, value: 7 },
  frame: (u): ExploreFrame => {
    const rects: Array<{ x: number; y: number; w: number; h: number; color: string; opacity: number; fill: boolean }> = [];
    const notes: Array<{ x: number; y: number; text: string; color: string }> = [];
    for (let i = 1; i <= 6; i += 1) for (let j = 1; j <= 6; j += 1) {
      const lit = i + j >= u;
      rects.push({ x: i - 0.46, y: j - 0.46, w: 0.92, h: 0.92,
        color: lit ? L : O, opacity: lit ? 0.75 : 0.16, fill: true });
      if (lit && (i + j) % 2 === 0) notes.push({ x: i, y: j, text: String(i + j), color: M });
    }
    return { rects, notes,
      values: { '有利格数': String(favorableCount(u)), '全部格子': '36', 'P(和≥k)': classicalProb(u).toFixed(3) } };
  },
  card: {
    title: '古典概型',
    formula: 'P(A)=\\frac{|A|}{|\\Omega|}=\\frac{\\text{有利格数}}{36}',
  },
  hint: '滑杆移动阈值 $k$，看亮起的格子怎样减少。',
  legend: [
    { color: L, label: '点亮的格子（有利）' },
    { color: O, label: '未点亮' },
  ],
};

export const partB: ExplorePart = {
  title: '概率随阈值下降',
  intro: '点数和的分布关于 7 对称。',
  seconds: [3.0, 3.0, 3.0],
  captions: [
    '每根柱子的高度是「点数和 = s」的格子数。',
    '分布关于 $s=7$ 对称，7 这一列最高（6 格）。',
    '阈值 k 右移，右侧被切掉的柱子越来越少。',
  ],
  pauseAtSegments: [0],
  xDomain: [1.5, 12.5], yDomain: [0, 7],
  xLabel: '点数和 s', yLabel: '格子数',
  param: { label: '点数阈值 k', min: 2, max: 12, step: 1, value: 7 },
  frame: (u): ExploreFrame => {
    const bars = [];
    for (let s = 2; s <= 12; s += 1) bars.push({ x: s, y: countSum(s), color: s >= u ? L : O, w: 0.7 });
    return { bars,
      notes: [{ x: 7, y: 6.6, text: '对称中心 7', color: M, anchor: 'middle' }],
      values: { 'P(和≥k)': classicalProb(u).toFixed(3), '峰值列': '6 格 (s=7)' } };
  },
  card: {
    title: '分布',
    formula: 'P(S=s)=\\frac{\\#\\{(i,j):i+j=s\\}}{36}',
  },
  hint: '拖 $k$，看右侧柱子被切掉。',
  legend: [
    { color: L, label: '和≥k' },
    { color: O, label: '和<k' },
  ],
};
