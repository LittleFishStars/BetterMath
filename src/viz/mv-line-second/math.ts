/**
 * 第二型曲线积分 · 纯数学
 *
 * 沿曲线的功，与方向有关
 */
import type { ExplorePart } from '../kit/explore';
const L = 'var(--bm-chart-line)';
const O = 'var(--bm-chart-outline)';
const G = 'var(--bm-chart-gap)';

export function workCCW(a: number): number { return 2 * Math.PI * a * a; }
export function workCW(a: number): number { return -workCCW(a); }
export function circle(a: number): Array<readonly [number, number]> {
  const pts: Array<readonly [number, number]> = [];
  for (let k = 0; k <= 48; k += 1) { const t = (k / 48) * 2 * Math.PI; pts.push([a * Math.cos(t), a * Math.sin(t)]); }
  return pts;
}


/** 逆时针的功为正 */
export const partA: ExplorePart = {
  title: '逆时针的功为正',
  intro: 'F=(-y,x) 绕圆一周的功是 2πa²。',
  seconds: [3.0, 4.0],
  captions: [
    '第二型积分与方向有关。',
    '逆时针为正，顺时针为负。',
  ],
  xDomain: [-2.5, 2.5], yDomain: [-2.5, 2.5],
  xLabel: 'x',
  yLabel: 'y',
  param: { label: '半径 a', min: 0.5, max: 2, step: 0.01, value: 1, format: (v) => v.toFixed(2) },
  frame: (u) => {
    return { curves: [{ fn: circle(u), color: L, width: 2.6 }],
             segments: [{ a: [u, 0], b: [u, u * 0.6], color: G, width: 2 }],
             values: { '半径 a': u.toFixed(2), '逆时针 ∮': workCCW(u).toFixed(2) } };
  },
  card: {
    title: '第二型曲线积分',
    formula: '\\oint_L P\\,dx+Q\\,dy=2\\pi a^2',
  },
  hint: '拖 a，看圆与切向箭头一起变大。',
};

/** 方向反了，功变号 */
export const partB: ExplorePart = {
  title: '方向反了，功变号',
  intro: '同一路径反向走，积分取负。',
  seconds: [3.0, 4.0],
  captions: [
    '第二型积分不是「质量」，是「功」。',
    '方向是它定义的一部分。',
  ],
  xDomain: [-2.5, 2.5], yDomain: [-2.5, 2.5],
  xLabel: 'x',
  yLabel: 'y',
  param: { label: '半径 a', min: 0.5, max: 2, step: 0.01, value: 1, format: (v) => v.toFixed(2) },
  frame: (u) => {
    return { curves: [{ fn: circle(u), color: L, width: 2.6 }],
             dots: [{ x: u, y: 0, color: G, label: '逆时针起点' }, { x: -u, y: 0, color: O, label: '顺时针起点' }],
             values: { '半径 a': u.toFixed(2), '逆时针': workCCW(u).toFixed(2), '顺时针': workCW(u).toFixed(2) } };
  },
  card: {
    title: '方向相反',
    formula: '\\int_{-L}=-\\int_L',
  },
  hint: '拖 a，看两个方向的值始终相反。',
};
