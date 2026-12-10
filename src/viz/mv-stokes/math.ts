/**
 * 斯托克斯公式 · 纯数学
 *
 * 环量等于旋度的曲面积分
 */
import type { ExplorePart } from '../kit/explore';
const L = 'var(--bm-chart-line)';
const G = 'var(--bm-chart-gap)';

export function diskArea(R: number): number { return 0.5 * Math.PI * R * R; }
export function stokesCirculation(R: number): number { return Math.PI * R * R; }
export function circlePts(R: number): Array<readonly [number, number]> {
  const pts: Array<readonly [number, number]> = [];
  for (let k = 0; k <= 48; k += 1) { const t = (k / 48) * 2 * Math.PI; pts.push([R * Math.cos(t), R * Math.sin(t)]); }
  return pts;
}


/** 圆周上的环量 */
export const partA: ExplorePart = {
  title: '圆周上的环量',
  intro: 'F=(-y,x,0)，旋度 z 分量恒为 2。',
  seconds: [3.0, 4.0],
  captions: [
    '斯托克斯把空间环量换成曲面积分。',
    '$\oint F\cdot dr=\iint(\nabla\times F)\cdot n\,dS$。',
  ],
  xDomain: [-2.2, 2.2], yDomain: [-2.2, 2.2],
  xLabel: 'x',
  yLabel: 'y',
  param: { label: '半径 R', min: 0.5, max: 2, step: 0.01, value: 1, format: (v) => v.toFixed(2) },
  frame: (u) => {
    return { curves: [{ fn: circlePts(u), color: L, width: 2.6 }],
             dots: [{ x: 0, y: 0, color: G, label: '⊙ 旋度朝外' }],
             values: { '半径 R': u.toFixed(2), '圆盘面积 πR²/2': diskArea(u).toFixed(2), '环量 πR²': stokesCirculation(u).toFixed(2) } };
  },
  card: {
    title: '斯托克斯公式',
    formula: '\\oint_L \\mathbf F\\cdot d\\mathbf r=\\iint_S(\\nabla\\times\\mathbf F)\\cdot\\mathbf n\\,dS',
  },
  hint: '拖 R，看圆盘变大、环量按平方增长。',
};

/** 环量随 R 平方增长 */
export const partB: ExplorePart = {
  title: '环量随 R 平方增长',
  intro: '旋度是常数，环量正比于面积。',
  seconds: [3.0, 4.0],
  captions: [
    '面积按 $R^2$，环量同样。',
    '与格林公式在平面上是同一件事。',
  ],
  xDomain: [0, 2], yDomain: [0, 13],
  xLabel: '半径 R',
  yLabel: '环量',
  param: { label: '半径 R', min: 0.5, max: 2, step: 0.01, value: 1, format: (v) => v.toFixed(2) },
  frame: (u) => {
    return { curves: [{ fn: (R) => stokesCirculation(R), from: 0.5, to: 2, color: L, width: 2.6 }],
             dots: [{ x: u, y: stokesCirculation(u), color: G, label: '环量' }],
             values: { '半径 R': u.toFixed(2), '环量': stokesCirculation(u).toFixed(2) } };
  },
  card: {
    title: '平方律',
    formula: '\\oint=2\\cdot\\tfrac12\\pi R^2=\\pi R^2',
  },
  hint: '拖 R，看环量抛物线上升。',
};
