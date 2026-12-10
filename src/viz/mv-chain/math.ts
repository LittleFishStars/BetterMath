/**
 * 复合函数求导 · 纯数学
 *
 * 一句话：f(x,y)=x²+xy，x=t、y=t² 时 z(t)=t²+t³。
 * 链式法则的两条路径：
 *   fₓ·x' = (2t+t²)·1 = 2t+t²，f_y·y' = t·2t = 2t²，
 *   相加得 z'(t)=2t+3t² —— 这正是「路径求和」。
 */
import type { ExplorePart } from '../kit/explore';

const L = 'var(--bm-chart-line)';
const O = 'var(--bm-chart-outline)';
const D = 'var(--bm-chart-dot)';
const G = 'var(--bm-chart-gap)';
const M = 'var(--bm-fg-muted)';

/** f(x,y)=x²+xy */
export function f(x: number, y: number): number {
  return x * x + x * y;
}
/** 沿路径 x=t, y=t² 的复合函数 z(t)=t²+t³ */
export function z(t: number): number {
  return f(t, t * t);
}
/** z'(t)=2t+3t² */
export function zPrime(t: number): number {
  return 2 * t + 3 * t * t;
}
/** x 路径贡献：fₓ·x' = (2x+y)·1 = 2t+t² */
export function termX(t: number): number {
  return (2 * t + t * t) * 1;
}
/** y 路径贡献：f_y·y' = x·2t = 2t² */
export function termY(t: number): number {
  return t * (2 * t);
}

/** 第一节：z(t) 曲线与当前 t 处的切线 */
export const partA: ExplorePart = {
  title: '沿路径看 z(t)',
  intro: 'x=t、y=t² 把二元函数拉成一条曲线；拖 t 看切线斜率。',
  seconds: [3.0, 4.0, 3.0],
  captions: [
    '蓝色曲线是 z(t)=f(t,t²)=t²+t³ —— 复合后只剩一个变量。',
    '橙色虚线是它在当前 t 处的切线，斜率 dz/dt=2t+3t²。',
    '拖 t：切点沿曲线滑动，切线斜率跟着变。',
  ],
  pauseAtSegments: [0],
  xDomain: [-1, 2],
  yDomain: [-1, 13],
  xLabel: 't',
  yLabel: 'z(t)',
  param: {
    label: '参数 t',
    min: -1,
    max: 2,
    step: 0.01,
    value: 0.5,
    format: (v) => v.toFixed(2),
  },
  frame: (u) => {
    const t = u;
    const zt = z(t);
    const slope = zPrime(t);
    return {
      curves: [
        { fn: z, from: -1, to: 2, color: L, width: 2.8 },
        // 切线：过 (t, z(t))、斜率 z'(t)
        { fn: (x) => zt + slope * (x - t), from: Math.max(-1, t - 0.85), to: Math.min(2, t + 0.85), color: O, width: 2.2, dash: '6 4' },
      ],
      segments: [{ a: [t, zt], b: [t + 0.5, zt + slope * 0.5], color: G, width: 2 }],
      dots: [{ x: t, y: zt, color: D, label: `t=${t.toFixed(2)}`, r: 5 }],
      notes: [
        { x: -0.85, y: 10.5, text: 'z(t)=t²+t³', color: M, anchor: 'start' },
        { x: 0.6, y: 1.2, text: 'dz/dt = 2t+3t²', color: M, anchor: 'start' },
      ],
      values: {
        't': t.toFixed(2),
        'z(t)': zt.toFixed(3),
        'dz/dt': slope.toFixed(3),
      },
    };
  },
  card: {
    title: '链式法则（一元切口）',
    formula: '\\frac{dz}{dt}=\\frac{\\partial f}{\\partial x}\\frac{dx}{dt}+\\frac{\\partial f}{\\partial y}\\frac{dy}{dt}',
  },
  hint: '拖 t，看切线斜率如何随位置改变。',
  legend: [
    { color: L, label: '复合曲线 z(t)' },
    { color: O, label: '当前切线' },
    { color: D, label: '切点' },
  ],
};

/** 第二节：两条路径的贡献及其和 */
export const partB: ExplorePart = {
  title: '两条路径求和',
  intro: 'x 路径与 y 路径各贡献一份，把它们画在一起看相加。',
  seconds: [3.0, 4.0, 3.0],
  captions: [
    '蓝色是 x 路径贡献 fₓ·x′=2t+t²，橙色虚线是 y 路径贡献 f_y·y′=2t²。',
    '深蓝色实线是两者之和 2t+3t² —— 恰好就是 dz/dt。',
    '拖 t：小 t 时 x 路径占主导，大 t 时 y 路径反超。',
  ],
  pauseAtSegments: [0],
  xDomain: [-1, 2],
  yDomain: [-2, 13],
  xLabel: 't',
  yLabel: '导数贡献',
  param: {
    label: '参数 t',
    min: -1,
    max: 2,
    step: 0.01,
    value: 0.5,
    format: (v) => v.toFixed(2),
  },
  frame: (u) => {
    const t = u;
    const tx = termX(t);
    const ty = termY(t);
    const total = zPrime(t);
    return {
      curves: [
        { fn: termX, from: -1, to: 2, color: L, width: 2.6 },
        { fn: termY, from: -1, to: 2, color: O, width: 2.2, dash: '6 4' },
        { fn: zPrime, from: -1, to: 2, color: D, width: 2.8 },
      ],
      segments: [
        { a: [t, 0], b: [t, tx], color: L, width: 1.6, dash: '3 3' },
        { a: [t, tx], b: [t, total], color: G, width: 2.4 },
      ],
      dots: [
        { x: t, y: tx, color: L, r: 4 },
        { x: t, y: ty, color: O, r: 4 },
        { x: t, y: total, color: D, r: 5, label: '和' },
      ],
      notes: [
        { x: 1.05, y: 6.6, text: 'x 路径 2t+t²', color: M, anchor: 'start' },
        { x: 1.05, y: 5.7, text: 'y 路径 2t²', color: M, anchor: 'start' },
        { x: 1.05, y: 4.8, text: '和 2t+3t²', color: M, anchor: 'start' },
      ],
      values: {
        't': t.toFixed(2),
        'fₓ·x\'': tx.toFixed(3),
        'f_y·y\'': ty.toFixed(3),
        'dz/dt（和）': total.toFixed(3),
      },
    };
  },
  card: {
    title: '路径求和',
    formula: '\\frac{dz}{dt}=\\underbrace{(2t+t^2)}_{x\\ \\text{路径}}+\\underbrace{2t^2}_{y\\ \\text{路径}}=2t+3t^2',
  },
  hint: '拖 t，看暖色竖段把两条路径的贡献「接起来」。',
  legend: [
    { color: L, label: 'x 路径 2t+t²' },
    { color: O, label: 'y 路径 2t²' },
    { color: D, label: '和 = dz/dt' },
  ],
};
