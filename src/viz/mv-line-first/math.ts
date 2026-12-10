/**
 * 第一型曲线积分 · 纯数学
 *
 * 沿曲线的质量，与方向无关
 */
import type { ExplorePart } from '../kit/explore';
const L = 'var(--bm-chart-line)';
const O = 'var(--bm-chart-outline)';
const G = 'var(--bm-chart-gap)';

export function arcLength(a: number): number { return Math.PI * a; }
export function lineIntegralFirst(a: number): number { return Math.PI * a ** 3; }
export function semiCircle(a: number): Array<readonly [number, number]> {
  const pts: Array<readonly [number, number]> = [];
  for (let k = 0; k <= 40; k += 1) { const t = (k / 40) * Math.PI; pts.push([a * Math.cos(t), a * Math.sin(t)]); }
  return pts;
}


/** 沿半圆的弧长与积分 */
export const partA: ExplorePart = {
  title: '沿半圆的弧长与积分',
  intro: 'f=x²+y²=a² 在半圆上是常数。',
  seconds: [3.0, 4.0],
  captions: [
    '第一型积分与方向无关。',
    '弧长 $\pi a$，被积函数恒为 $a^2$。',
  ],
  xDomain: [-2.5, 2.5], yDomain: [-0.3, 2.5],
  xLabel: 'x',
  yLabel: 'y',
  param: { label: '半径 a', min: 0.5, max: 2, step: 0.01, value: 1, format: (v) => v.toFixed(2) },
  frame: (u) => {
    return { curves: [{ fn: semiCircle(u), color: L, width: 2.8 }],
             dots: [{ x: 0, y: 0, color: O, r: 3 }],
             values: { '半径 a': u.toFixed(2), '弧长 πa': arcLength(u).toFixed(2), '∫f ds': lineIntegralFirst(u).toFixed(2) } };
  },
  card: {
    title: '第一型曲线积分',
    formula: '\\int_L f\\,ds=\\int_0^{\\pi}a^2\\cdot a\\,dt=\\pi a^3',
  },
  hint: '拖 a，看半圆长大、积分按三次增长。',
};

/** 积分随 a 三次增长 */
export const partB: ExplorePart = {
  title: '积分随 a 三次增长',
  intro: '弧长线性、被积函数平方，合起来是三次。',
  seconds: [3.0, 4.0],
  captions: [
    '$a$ 加倍，积分变成八倍。',
    '量纲上说得通：曲线长度×面密度。',
  ],
  xDomain: [0, 2], yDomain: [0, 30],
  xLabel: '半径 a',
  yLabel: '∫f ds',
  param: { label: '半径 a', min: 0.5, max: 2, step: 0.01, value: 1, format: (v) => v.toFixed(2) },
  frame: (u) => {
    return { curves: [{ fn: (a) => lineIntegralFirst(a), from: 0.5, to: 2, color: L, width: 2.6 }],
             dots: [{ x: u, y: lineIntegralFirst(u), color: G, label: '∫f ds' }],
             values: { '半径 a': u.toFixed(2), '∫f ds': lineIntegralFirst(u).toFixed(2) } };
  },
  card: {
    title: '三次律',
    formula: '\\int_L (x^2+y^2)\\,ds=\\pi a^3',
  },
  hint: '拖 a，看积分曲线陡峭上升。',
};
