/**
 * 随机变量与分布函数 · 纯数学
 *
 * X 是映射；F(x)=P(X≤x) 单调不减，每遇一个取值跳 1/n。
 */
import type { ExplorePart, ExploreFrame } from '../kit/explore';
const L = 'var(--bm-chart-line)';
const O = 'var(--bm-chart-outline)';
const D = 'var(--bm-chart-dot)';
const G = 'var(--bm-chart-gap)';



/** 离散均匀 X∈{1..n} 的分布函数 */
export function uniformCdf(x: number, n: number): number {
  return Math.max(0, Math.min(1, Math.floor(x) / n));
}
export function uniformPmf(k: number, n: number): number {
  return k >= 1 && k <= n ? 1 / n : 0;
}

export const partA: ExplorePart = {
  title: '概率柱与阶梯函数',
  intro: '上面是概率柱，下面是它的累加 —— 分布函数。',
  seconds: [3.0, 3.0, 3.0],
  captions: [
    '五根等高的柱子：$P(X=k)=\\frac15$。',
    '累加起来就是阶梯 $F(x)$，每遇一个取值往上跳 $\\frac15$。',
    '滑杆 $x$ 停在哪，读出那一刻的 $F(x)$。',
  ],
  pauseAtSegments: [0],
  xDomain: [0, 6], yDomain: [-0.05, 1.2],
  xLabel: 'x', yLabel: 'F(x) / P(X=k)',
  param: { label: '考察点 x', min: 0.5, max: 5.5, step: 0.05, value: 2.5, format: (v) => v.toFixed(2) },
  frame: (u): ExploreFrame => {
    const n = 5;
    const pts: Array<readonly [number, number]> = [[0, 0]];
    for (let k = 1; k <= n; k += 1) {
      pts.push([k - 0.02, (k - 1) / n]);
      pts.push([k, k / n]);
    }
    pts.push([6, 1]);
    const bars = [];
    for (let k = 1; k <= n; k += 1) bars.push({ x: k, y: (1 / n) * 0.9, color: D, w: 0.55 });
    return {
      curves: [{ fn: pts, color: L, width: 2.6 }],
      bars,
      segments: [{ a: [u, 0], b: [u, uniformCdf(u, n)], color: G, width: 1.8, dash: '4 4' }],
      dots: [{ x: u, y: uniformCdf(u, n), color: G, label: 'F(x)' }],
      values: { 'x': u.toFixed(2), 'F(x)': uniformCdf(u, n).toFixed(2), '每级跳': '0.20' } };
  },
  card: {
    title: '分布函数',
    formula: 'F(x)=P(X\\le x)',
  },
  hint: '拖 $x$，看竖线与阶梯的交点。',
  legend: [
    { color: L, label: '分布函数 F' },
    { color: D, label: '概率柱 P(X=k)' },
  ],
};

export const partB: ExplorePart = {
  title: '从 0 升到 1',
  intro: '分布函数最终一定会走到 1。',
  seconds: [3.0, 3.0, 3.0],
  captions: [
    '$F$ 单调不减 —— 累加只会越加越多。',
    '走到最大的取值之后，$F(x)=1$，再也不变。',
    '右连续：在跳点上取的是跳之后的值。',
  ],
  pauseAtSegments: [0],
  xDomain: [0, 6], yDomain: [-0.05, 1.2],
  xLabel: 'x', yLabel: 'F(x)',
  param: { label: '考察点 x', min: 0.5, max: 5.5, step: 0.05, value: 3.5, format: (v) => v.toFixed(2) },
  frame: (u): ExploreFrame => {
    const n = 5;
    const pts: Array<readonly [number, number]> = [[0, 0]];
    for (let k = 1; k <= n; k += 1) { pts.push([k - 0.02, (k - 1) / n]); pts.push([k, k / n]); }
    pts.push([6, 1]);
    return {
      curves: [{ fn: pts, color: L, width: 3 }],
      segments: [{ a: [0, 1], b: [6, 1], color: O, width: 1.2, dash: '6 4' }],
      dots: [{ x: u, y: uniformCdf(u, n), color: G, label: 'F(u)' }],
      values: { 'x': u.toFixed(2), 'F(x)': uniformCdf(u, n).toFixed(2), 'F(+∞)': '1.00' } };
  },
  card: {
    title: '三个性质',
    formula: '0\\le F(x)\\le 1,\\quad F\\ \\text{单调不减},\\quad F(+\\infty)=1',
  },
  hint: '拖到最右端，看 $F$ 稳定在 1。',
  legend: [
    { color: L, label: 'F(x)' },
    { color: O, label: '极限 1' },
  ],
};
