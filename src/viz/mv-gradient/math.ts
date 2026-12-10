/**
 * 方向导数与梯度 · 纯数学
 *
 * 梯度指向升得最快的方向
 */
import type { ExplorePart } from '../kit/explore';
const L = 'var(--bm-chart-line)';
const D = 'var(--bm-chart-dot)';
const G = 'var(--bm-chart-gap)';

export function f(x: number, y: number): number { return x*x + y*y; }
export function grad(x: number, y: number): readonly [number, number] { return [2*x, 2*y]; }
export function directional(x: number, y: number, theta: number): number {
  const [gx, gy] = grad(x, y);
  return gx * Math.cos(theta) + gy * Math.sin(theta);
}
export function gradNorm(x: number, y: number): number { const [gx,gy]=grad(x,y); return Math.hypot(gx,gy); }


/** 方向导数随角度振荡 */
export const partA: ExplorePart = {
  title: '方向导数随角度振荡',
  intro: '同一点，往不同方向走，上升速度不同。',
  seconds: [3.0, 4.0],
  captions: [
    '方向导数是梯度在该方向的投影。',
    '沿梯度方向时达到最大。',
  ],
  xDomain: [0, 6.3], yDomain: [-4, 4],
  xLabel: '方向角 θ',
  yLabel: 'Dᵤf',
  param: { label: '方向角 θ', min: 0, max: 6.28, step: 0.01, value: 0, format: (v) => v.toFixed(2) },
  frame: (u) => {
    return { curves: [{ fn: (t) => directional(1, 1, t), from: 0, to: 6.28, color: L, width: 2.6 }],
             dots: [{ x: u, y: directional(1,1,u), color: G, label: 'Dᵤf' }],
             values: { 'θ': u.toFixed(2), 'Dᵤf': directional(1,1,u).toFixed(2), '|∇f|': gradNorm(1,1).toFixed(2) } };
  },
  card: {
    title: '方向导数',
    formula: 'D_{\\mathbf u}f=\\nabla f\\cdot\\mathbf u',
  },
  hint: '拖 θ，看方向导数在 ±|∇f| 之间振荡。',
};

/** 梯度随离原点的距离增长 */
export const partB: ExplorePart = {
  title: '梯度随离原点的距离增长',
  intro: 'f=x²+y² 的梯度长度是 2r。',
  seconds: [3.0, 4.0],
  captions: [
    '离原点越远，上升越快。',
    '方向始终指向外。',
  ],
  xDomain: [0, 2], yDomain: [0, 5],
  xLabel: '位置 a',
  yLabel: '|∇f|',
  param: { label: '位置 a', min: 0.1, max: 2, step: 0.01, value: 1, format: (v) => v.toFixed(2) },
  frame: (u) => {
    return { curves: [{ fn: (a) => gradNorm(a, 0), from: 0, to: 2, color: L, width: 2.6 }],
             dots: [{ x: u, y: gradNorm(u,0), color: D, label: '|∇f|' }],
             values: { 'a': u.toFixed(2), '|∇f|': gradNorm(u,0).toFixed(2) } };
  },
  card: {
    title: '梯度',
    formula: '\\nabla f=(2x,2y),\\quad |\\nabla f|=2r',
  },
  hint: '拖 a，看梯度长度线性增长。',
};
