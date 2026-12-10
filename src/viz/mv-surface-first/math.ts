/**
 * 第一型曲面积分 · 纯数学
 *
 * 曲面质量，与侧无关
 */
import type { ExplorePart } from '../kit/explore';
const L = 'var(--bm-chart-line)';
const G = 'var(--bm-chart-gap)';

export function sphereArea(R: number): number { return 4 * Math.PI * R * R; }
export function surfaceFirst(R: number): number { return 4 * Math.PI * R * R; }


/** 球面面积 */
export const partA: ExplorePart = {
  title: '球面面积',
  intro: '半径为 R 的球面面积是 4πR²。',
  seconds: [3.0, 4.0],
  captions: [
    '第一型曲面积分与选哪一侧无关。',
    '常数密度时，积分就是面积乘密度。',
  ],
  xDomain: [-2.2, 2.2], yDomain: [-2.2, 2.2],
  xLabel: 'x',
  yLabel: 'y',
  param: { label: '半径 R', min: 0.5, max: 2, step: 0.01, value: 1, format: (v) => v.toFixed(2) },
  frame: (u) => {
    const pts: Array<readonly [number, number]> = [];
    for (let k = 0; k <= 48; k += 1) { const t = (k / 48) * 2 * Math.PI; pts.push([u * Math.cos(t), u * Math.sin(t)]); }
    return { curves: [{ fn: pts, color: L, width: 2.4 }],
             values: { '半径 R': u.toFixed(2), '球面积 4πR²': sphereArea(u).toFixed(2) } };
  },
  card: {
    title: '第一型曲面积分',
    formula: '\\iint_S f\\,dS=\\iint_S 1\\,dS=4\\pi R^2',
  },
  hint: '拖 R，看大圆与面积一起变。',
};

/** 面积随 R 平方增长 */
export const partB: ExplorePart = {
  title: '面积随 R 平方增长',
  intro: '半径加倍，面积变四倍。',
  seconds: [3.0, 4.0],
  captions: [
    '面积是二维的，所以是平方律。',
    '与方向、侧都无关。',
  ],
  xDomain: [0, 2], yDomain: [0, 52],
  xLabel: '半径 R',
  yLabel: '面积',
  param: { label: '半径 R', min: 0.5, max: 2, step: 0.01, value: 1, format: (v) => v.toFixed(2) },
  frame: (u) => {
    return { curves: [{ fn: (R) => sphereArea(R), from: 0.5, to: 2, color: L, width: 2.6 }],
             dots: [{ x: u, y: sphereArea(u), color: G, label: '面积' }],
             values: { '半径 R': u.toFixed(2), '面积': sphereArea(u).toFixed(2) } };
  },
  card: {
    title: '平方律',
    formula: 'S=4\\pi R^2',
  },
  hint: '拖 R，看面积抛物线上升。',
};
