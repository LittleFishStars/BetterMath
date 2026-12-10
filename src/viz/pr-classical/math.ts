/**
 * 古典概型与等可能 · 纯数学
 *
 * 有限、等可能：概率就是计数比
 */
import type { ExplorePart } from '../kit/explore';
const L = 'var(--bm-chart-line)';
const G = 'var(--bm-chart-gap)';

/** 二项系数 C(n,k) */
export function choose(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let out = 1;
  const kk = Math.min(k, n - k);
  for (let i = 1; i <= kk; i += 1) out = (out * (n - kk + i)) / i;
  return out;
}
/** 两颗骰子和 ≥ k 的有利结果数 */
export function favorableCount(k: number): number {
  let n = 0;
  for (let i = 1; i <= 6; i += 1) for (let j = 1; j <= 6; j += 1) if (i + j >= k) n += 1;
  return n;
}
export function classicalProb(k: number): number { return favorableCount(k) / 36; }


/** 36 个等可能结果 */
export const partA: ExplorePart = {
  title: '36 个等可能结果',
  intro: '掷两颗骰子，36 个格子一样可能。',
  seconds: [3.0, 4.0],
  captions: [
    '每个格子概率相同，都是 1/36。',
    '点数和不小于 k 的格子被高亮。',
  ],
  xDomain: [1, 12], yDomain: [0, 36],
  xLabel: '点数之和',
  yLabel: '结果数',
  param: { label: '点数阈值 k', min: 2, max: 12, step: 1, value: 7 },
  frame: (u) => {
    const rows: Array<readonly [number, number]> = [];
    for (let s = 2; s <= 12; s += 1) { let c = 0; for (let i = 1; i <= 6; i += 1) for (let j = 1; j <= 6; j += 1) if (i + j === s) c += 1; rows.push([s, c]); }
    return { curves: [{ fn: rows, color: L, width: 6 }], notes: [{ x: u, y: 4, text: 'k=' + u, color: G }], values: { '有利结果': String(favorableCount(u)), 'P(和≥k)': classicalProb(u).toFixed(3) } };
  },
  card: {
    title: '古典概型',
    formula: 'P(A)=\\frac{|A|}{|\\Omega|}',
  },
  hint: '拖阈值 k，看高亮的格子数怎样变化。',
};

/** 概率随阈值下降 */
export const partB: ExplorePart = {
  title: '概率随阈值下降',
  intro: '阈值越高，满足的结果越少。',
  seconds: [3.0, 4.0],
  captions: [
    'k 从 2 到 12，概率一路降到 0。',
    '分布关于 7 对称。',
  ],
  xDomain: [2, 12], yDomain: [0, 1],
  xLabel: '点数阈值 k',
  yLabel: '概率',
  param: { label: '点数阈值 k', min: 2, max: 12, step: 1, value: 7 },
  frame: (u) => {
    const pts: Array<readonly [number, number]> = [];
    for (let k = 2; k <= 12; k += 1) pts.push([k, classicalProb(k)]);
    return { curves: [{ fn: pts, color: L, width: 2.6 }], dots: [{ x: u, y: classicalProb(u), color: G, label: 'k=' + u }], values: { 'P(和≥k)': classicalProb(u).toFixed(3) } };
  },
  card: {
    title: '计数的结果',
    formula: 'P(X\\ge k)=\\frac{\\#\\{(i,j):i+j\\ge k\\}}{36}',
  },
  hint: '拖 k，看点怎样沿曲线滑动。',
};
