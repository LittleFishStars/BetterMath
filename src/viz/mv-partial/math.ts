/**
 * 偏导数 · 纯数学
 *
 * 固定其他变量，沿坐标轴的变化率
 */
import type { ExplorePart } from '../kit/explore';
const L = 'var(--bm-chart-line)';
const O = 'var(--bm-chart-outline)';
const G = 'var(--bm-chart-gap)';

export function f(x: number, y: number): number { return x*x + x*y + y; }
export function fx(x: number, y: number): number { return 2*x + y; }
export function fy(x: number, _y: number): number { return x + 1; }


/** 沿 x 方向的变化率 */
export const partA: ExplorePart = {
  title: '沿 x 方向的变化率',
  intro: '固定 y，只看 x 这一条切面。',
  seconds: [3.0, 4.0],
  captions: [
    '偏导数 $\partial f/\partial x$ 把 $y$ 当常数。',
    '在 $x=1$ 处的切线斜率就是 $\partial f/\partial x$。',
  ],
  xDomain: [-2, 3], yDomain: [-3, 9],
  xLabel: 'x',
  yLabel: 'f(x,y₀)',
  param: { label: '固定的 y₀', min: -1, max: 2, step: 0.01, value: 0, format: (v) => v.toFixed(2) },
  frame: (u) => {
    const slope = fx(1, u); const val = f(1, u);
    return { curves: [{ fn: (x) => f(x, u), from: -2, to: 3, color: L, width: 2.6 }, { fn: (x) => val + slope * (x - 1), from: 0, to: 2, color: O, width: 2, dash: '6 4' }],
             dots: [{ x: 1, y: val, color: G, label: '∂f/∂x' }],
             values: { 'y₀': u.toFixed(2), '∂f/∂x': slope.toFixed(2), 'f(1,y₀)': val.toFixed(2) } };
  },
  card: {
    title: '偏导数',
    formula: '\\frac{\\partial f}{\\partial x}=\\lim_{h\\to0}\\frac{f(x+h,y)-f(x,y)}{h}',
  },
  hint: '拖 y₀，看 x 切面与切线斜率一起变。',
};

/** 沿 y 方向的变化率 */
export const partB: ExplorePart = {
  title: '沿 y 方向的变化率',
  intro: '固定 x，看 y 方向的切面。',
  seconds: [3.0, 4.0],
  captions: [
    '$\partial f/\partial y$ 把 $x$ 当常数。',
    '两个偏导合起来就是梯度。',
  ],
  xDomain: [-2, 3], yDomain: [-3, 9],
  xLabel: 'y',
  yLabel: 'f(x₀,y)',
  param: { label: '固定的 x₀', min: -1, max: 2, step: 0.01, value: 0, format: (v) => v.toFixed(2) },
  frame: (u) => {
    const slope = fy(u, 1); const val = f(u, 1);
    return { curves: [{ fn: (y) => f(u, y), from: -2, to: 3, color: L, width: 2.6 }],
             dots: [{ x: 1, y: val, color: G, label: '∂f/∂y' }],
             values: { 'x₀': u.toFixed(2), '∂f/∂y': slope.toFixed(2) } };
  },
  card: {
    title: '两个偏导',
    formula: '\\nabla f=\\left(\\frac{\\partial f}{\\partial x},\\frac{\\partial f}{\\partial y}\\right)',
  },
  hint: '拖 x₀，看 y 切面的斜率。',
};
