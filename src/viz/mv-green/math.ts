/**
 * 格林公式 · 纯数学
 *
 * 环量等于旋度的面积分
 */
import type { ExplorePart } from '../kit/explore';
const L = 'var(--bm-chart-line)';
const O = 'var(--bm-chart-outline)';
const G = 'var(--bm-chart-gap)';

export function rectArea(a: number, b: number): number { return a * b; }
export function greenCirculation(a: number, b: number): number { return 2 * a * b; }


/** 矩形边界上的环量 */
export const partA: ExplorePart = {
  title: '矩形边界上的环量',
  intro: 'P=-y, Q=x，旋度恒为 2。',
  seconds: [3.0, 4.0],
  captions: [
    '格林公式把边界积分换成面积分。',
    '$\oint=P\,dx+Q\,dy=\iint(\partial_xQ-\partial_yP)\,dA$。',
  ],
  xDomain: [0, 3.2], yDomain: [0, 1.4],
  xLabel: 'x',
  yLabel: 'y',
  param: { label: '宽 a', min: 0.5, max: 3, step: 0.01, value: 1, format: (v) => v.toFixed(2) },
  frame: (u) => {
    const b = 1;
    const rect: Array<readonly [number, number]> = [[0,0],[u,0],[u,b],[0,b],[0,0]];
    return { curves: [{ fn: rect, color: L, width: 2.6 }],
             areas: [{ fn: () => b, from: 0, to: u, baseline: 0, color: O, opacity: 0.2 }],
             values: { '宽 a': u.toFixed(2), '面积 ab': rectArea(u,b).toFixed(2), '环量 2ab': greenCirculation(u,b).toFixed(2) } };
  },
  card: {
    title: '格林公式',
    formula: '\\oint_L P\\,dx+Q\\,dy=\\iint_D\\left(\\frac{\\partial Q}{\\partial x}-\\frac{\\partial P}{\\partial y}\\right)dA',
  },
  hint: '拖 a，看矩形变宽、环量跟着涨。',
};

/** 环量与面积成正比 */
export const partB: ExplorePart = {
  title: '环量与面积成正比',
  intro: '旋度是常数 2，环量就是 2×面积。',
  seconds: [3.0, 4.0],
  captions: [
    '面积翻倍，环量也翻倍。',
    '这就是「旋度的面积分」。',
  ],
  xDomain: [0, 3], yDomain: [0, 6.5],
  xLabel: '宽 a',
  yLabel: '环量',
  param: { label: '宽 a', min: 0.5, max: 3, step: 0.01, value: 1, format: (v) => v.toFixed(2) },
  frame: (u) => {
    const b = 1;
    return { curves: [{ fn: (a) => greenCirculation(a, b), from: 0, to: 3, color: L, width: 2.6 }],
             dots: [{ x: u, y: greenCirculation(u,b), color: G, label: '环量' }],
             values: { '宽 a': u.toFixed(2), '环量': greenCirculation(u,b).toFixed(2) } };
  },
  card: {
    title: '线性关系',
    formula: '\\oint=2ab=2\\cdot\\text{Area}',
  },
  hint: '拖 a，看环量线性上升。',
};
