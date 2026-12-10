/**
 * 随机变量与分布函数 · 纯数学
 *
 * 分布函数从 0 升到 1，每遇一个取值跳 1/n
 */
import type { ExplorePart } from '../kit/explore';
const L = 'var(--bm-chart-line)';
const D = 'var(--bm-chart-dot)';
const G = 'var(--bm-chart-gap)';


/** 离散均匀分布 X∈{1..n} 的分布函数 */
export function uniformCdf(x: number, n: number): number { return Math.max(0, Math.min(1, Math.floor(x) / n)); }
export function uniformPmf(k: number, n: number): number { return k >= 1 && k <= n ? 1 / n : 0; }


/** 分布函数是一架阶梯 */
export const partA: ExplorePart = {
  title: '分布函数是一架阶梯',
  intro: 'X 在 {1,…,5} 上等可能，F 逐级抬升。',
  seconds: [3.0, 4.0],
  captions: [
    '$F(x)=P(X\le x)$ 单调不减。',
    '每遇到一个取值，往上跳 $\frac1n$。',
  ],
  xDomain: [0, 6], yDomain: [0, 1.2],
  xLabel: 'x',
  yLabel: 'F(x)',
  param: { label: '考察点 x', min: 0, max: 6, step: 0.01, value: 2.5, format: (v) => v.toFixed(2) },
  frame: (u) => {
    const n = 5; const pts: Array<readonly [number, number]> = [[0, 0]];
    for (let k = 1; k <= n; k += 1) { pts.push([k - 0.001, (k - 1) / n]); pts.push([k, k / n]); }
    pts.push([6, 1]);
    return { curves: [{ fn: pts, color: L, width: 2.4 }], segments: [{ a: [u, 0], b: [u, uniformCdf(u, n)], color: G, width: 1.6, dash: '4 4' }], values: { 'x': u.toFixed(2), 'F(x)': uniformCdf(u, n).toFixed(2), '台阶高': (1 / n).toFixed(2) } };
  },
  card: {
    title: '分布函数',
    formula: 'F(x)=P(X\\le x)',
  },
  hint: '拖 x，看阶梯高度怎样跳。',
};

/** 概率质量 */
export const partB: ExplorePart = {
  title: '概率质量',
  intro: '每个取值分到相同的概率 1/5。',
  seconds: [3.0, 4.0],
  captions: [
    '五个柱子一样高。',
    '柱高之和恰好是 1。',
  ],
  xDomain: [0, 6], yDomain: [0, 0.5],
  xLabel: '取值 k',
  yLabel: 'P(X=k)',
  param: { label: '取值 k', min: 1, max: 5, step: 1, value: 3 },
  frame: (u) => {
    const cols: Array<readonly [number, number]> = [];
    for (let k = 1; k <= 5; k += 1) { cols.push([k, 0], [k, 1 / 5]); }
    return { curves: [{ fn: cols, color: D, width: 5 }], dots: [{ x: u, y: 1 / 5, color: G, label: 'k=' + u }], values: { 'P(X=k)': uniformPmf(u, 5).toFixed(2) } };
  },
  card: {
    title: '概率质量函数',
    formula: 'P(X=k)=\\frac1n,\\quad k=1,\\dots,n',
  },
  hint: '拖 k，看每个柱子的高度。',
};
