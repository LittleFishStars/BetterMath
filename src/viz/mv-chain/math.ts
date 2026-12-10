/**
 * 复合函数求导 · 纯数学
 *
 * 链式法则：沿每条路径求导再求和
 */
import type { ExplorePart } from '../kit/explore';
const L = 'var(--bm-chart-line)';
const O = 'var(--bm-chart-outline)';
const D = 'var(--bm-chart-dot)';
const G = 'var(--bm-chart-gap)';

export function f(x: number, y: number): number { return x*x + x*y; }
export function z(t: number): number { return f(t, t*t); }
export function zPrime(t: number): number { return 2*t + 3*t*t; }
export function termX(t: number): number { return 2*t; }
export function termY(t: number): number { return 3*t*t; }


/** 沿路径求导 */
export const partA: ExplorePart = {
  title: '沿路径求导',
  intro: 'x 和 y 都随 t 变，z 的变化沿两条路来。',
  seconds: [3.0, 4.0],
  captions: [
    '链式法则把每条路径的贡献相加。',
    '$dz/dt=f_x\,x\prime+f_y\,y\prime$。',
  ],
  xDomain: [-1, 2], yDomain: [-3, 12],
  xLabel: 't',
  yLabel: 'z(t)',
  param: { label: '参数 t', min: -1, max: 2, step: 0.01, value: 0.5, format: (v) => v.toFixed(2) },
  frame: (u) => {
    const slope = zPrime(u);
    return { curves: [{ fn: z, from: -1, to: 2, color: L, width: 2.6 }],
             dots: [{ x: u, y: z(u), color: G, label: 'dz/dt' }],
             values: { 't': u.toFixed(2), 'z(t)': z(u).toFixed(2), 'dz/dt': slope.toFixed(2) } };
  },
  card: {
    title: '链式法则',
    formula: '\\frac{dz}{dt}=\\frac{\\partial f}{\\partial x}\\frac{dx}{dt}+\\frac{\\partial f}{\\partial y}\\frac{dy}{dt}',
  },
  hint: '拖 t，看导数如何随位置变化。',
};

/** 两条路径的贡献 */
export const partB: ExplorePart = {
  title: '两条路径的贡献',
  intro: 'x 路径与 y 路径各贡献一部分。',
  seconds: [3.0, 4.0],
  captions: [
    '小 t 时 x 路径占主导。',
    '大 t 时 y 路径（$3t^2$）反超。',
  ],
  xDomain: [-1, 2], yDomain: [-3, 12],
  xLabel: 't',
  yLabel: '贡献',
  param: { label: '参数 t', min: -1, max: 2, step: 0.01, value: 0.5, format: (v) => v.toFixed(2) },
  frame: (u) => {
    return { curves: [{ fn: termX, from: -1, to: 2, color: L, width: 2.4 }, { fn: termY, from: -1, to: 2, color: O, width: 2.4, dash: '6 4' }, { fn: zPrime, from: -1, to: 2, color: D, width: 2 }],
             values: { 't': u.toFixed(2), 'x 路径': termX(u).toFixed(2), 'y 路径': termY(u).toFixed(2) } };
  },
  card: {
    title: '路径求和',
    formula: '\\frac{dz}{dt}=\\underbrace{2t}_{x\\ \\text{路径}}+\\underbrace{3t^2}_{y\\ \\text{路径}}',
  },
  hint: '拖 t，看两条路径的贡献谁大。',
};
