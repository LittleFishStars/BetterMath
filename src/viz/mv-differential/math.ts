/**
 * 全微分与线性近似 · 纯数学
 *
 * 切平面近似曲面，误差是高阶小量
 */
import type { ExplorePart } from '../kit/explore';
const L = 'var(--bm-chart-line)';
const O = 'var(--bm-chart-outline)';
const G = 'var(--bm-chart-gap)';

export function f(x: number, y: number): number { return x*x + x*y; }
export function approx(x: number, y: number, h: number): number {
  return f(x, y) + (2*x + y) * h + x * h;
}
export function err(x: number, y: number, h: number): number { return Math.abs(f(x+h, y+h) - approx(x, y, h)); }


/** 切平面近似曲面 */
export const partA: ExplorePart = {
  title: '切平面近似曲面',
  intro: '在点附近，曲面几乎就是一张平面。',
  seconds: [3.0, 4.0],
  captions: [
    '全微分是一阶近似。',
    '步长越小，近似越准。',
  ],
  xDomain: [0, 1.2], yDomain: [0, 5],
  xLabel: '步长 h',
  yLabel: '函数值',
  param: { label: '步长 h', min: 0.01, max: 1, step: 0.01, value: 0.3, format: (v) => v.toFixed(2) },
  frame: (u) => {
    return { curves: [{ fn: (h) => f(1+h, 1+h), from: 0, to: 1.2, color: L, width: 2.6 }, { fn: (h) => approx(1, 1, h), from: 0, to: 1.2, color: O, width: 2, dash: '6 4' }],
             dots: [{ x: u, y: f(1+u, 1+u), color: G, label: '真值' }],
             values: { 'h': u.toFixed(2), '真值': f(1+u,1+u).toFixed(2), '线性近似': approx(1,1,u).toFixed(2), '误差': err(1,1,u).toFixed(3) } };
  },
  card: {
    title: '全微分',
    formula: 'df=f_x\\,dx+f_y\\,dy',
  },
  hint: '拖 h，看虚线（近似）怎样贴合实线。',
};

/** 误差是二阶小量 */
export const partB: ExplorePart = {
  title: '误差是二阶小量',
  intro: '步长减半，误差大约变成四分之一。',
  seconds: [3.0, 4.0],
  captions: [
    '误差与 $h^2$ 同阶。',
    '这就是「一阶近似」的含义。',
  ],
  xDomain: [0, 1.2], yDomain: [0, 1],
  xLabel: '步长 h',
  yLabel: '误差',
  param: { label: '步长 h', min: 0.01, max: 1, step: 0.01, value: 0.3, format: (v) => v.toFixed(2) },
  frame: (u) => {
    return { curves: [{ fn: (h) => err(1, 1, h), from: 0, to: 1.2, color: L, width: 2.6 }],
             dots: [{ x: u, y: err(1,1,u), color: G, label: '误差' }],
             values: { 'h': u.toFixed(2), '误差': err(1,1,u).toFixed(3), 'h²': (u*u).toFixed(3) } };
  },
  card: {
    title: '高阶小量',
    formula: 'f(x+h,y+h)-f(x,y)-df=o(h)',
  },
  hint: '拖 h，看误差比 h 缩得更快。',
};
