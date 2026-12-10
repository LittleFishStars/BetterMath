/**
 * 偏导数 · 纯数学
 *
 * 一句话：f(x,y)=x²+xy+y。固定 y=y₀ 沿 x 切一刀，
 * 截面在 (1,y₀) 处的切线斜率就是 ∂f/∂x；反过来固定 x 得 ∂f/∂y。
 */
import type { ExplorePart } from '../kit/explore';

const L = 'var(--bm-chart-line)';
const O = 'var(--bm-chart-outline)';
const D = 'var(--bm-chart-dot)';
const G = 'var(--bm-chart-gap)';
const M = 'var(--bm-fg-muted)';

/** 原函数 */
export function f(x: number, y: number): number {
  return x * x + x * y + y;
}
/** 对 x 的偏导：2x + y */
export function fx(x: number, y: number): number {
  return 2 * x + y;
}
/** 对 y 的偏导：x + 1 */
export function fy(x: number, _y: number): number {
  return x + 1;
}

/** 第一节：固定 y=y₀，沿 x 方向切一刀 */
export const partA: ExplorePart = {
  title: '固定 y，沿 x 切一刀',
  intro: '求 ∂f/∂x 时把 y 当常数 —— 画面里只保留 y=y₀ 的那条截面。',
  seconds: [3.0, 4.0, 3.0],
  captions: [
    '蓝色抛物线是截面 f(x,y₀)=x²+xy₀+y₀，它由 y=y₀ 这一刀切出。',
    '虚线是它在 (1,y₀) 处的切线，斜率正是 ∂f/∂x=2x+y。',
    '拖 y₀：截面上下平移，切线斜率随之改变。',
  ],
  pauseAtSegments: [0],
  xDomain: [-2, 3],
  yDomain: [-3, 9],
  xLabel: 'x',
  yLabel: 'f(x, y₀)',
  param: {
    label: '固定的 y₀',
    min: -1,
    max: 2,
    step: 0.01,
    value: 0.5,
    format: (v) => v.toFixed(2),
  },
  frame: (u) => {
    const y0 = u;
    const slope = fx(1, y0);
    const val = f(1, y0);
    return {
      curves: [
        { fn: (x) => f(x, y0), from: -2, to: 3, color: L, width: 2.8 },
        // 切线：过 (1, val)，斜率 slope
        { fn: (x) => val + slope * (x - 1), from: -0.6, to: 2.6, color: O, width: 2.2, dash: '6 4' },
      ],
      segments: [{ a: [1, val], b: [2, val + slope], color: G, width: 2 }],
      dots: [{ x: 1, y: val, color: D, label: '(1, y₀)', r: 5 }],
      notes: [
        { x: 1.6, y: val + slope * 0.6 + 0.5, text: `斜率 ${slope.toFixed(2)}`, color: M },
        { x: -1.7, y: f(-1.7, y0) + 0.4, text: `y=y₀=${y0.toFixed(2)}`, color: M, anchor: 'start' },
      ],
      values: {
        'y₀': y0.toFixed(2),
        '∂f/∂x = 2x+y': slope.toFixed(2),
        'f(1, y₀)': val.toFixed(2),
      },
    };
  },
  card: {
    title: '偏导数（对 x）',
    formula: '\\frac{\\partial f}{\\partial x}=\\lim_{h\\to0}\\frac{f(x+h,y)-f(x,y)}{h}',
  },
  hint: '拖 y₀，看截面与切线斜率一起变 —— y 被当成常数。',
  legend: [
    { color: L, label: '截面 f(x,y₀)' },
    { color: O, label: '在 (1,y₀) 的切线' },
    { color: D, label: '切点' },
  ],
};

/** 第二节：固定 x=x₀，沿 y 方向切一刀 */
export const partB: ExplorePart = {
  title: '固定 x，沿 y 切一刀',
  intro: '同一把刀换个方向：固定 x=x₀，看 y 的变化率。',
  seconds: [3.0, 4.0, 3.0],
  captions: [
    '蓝色直线是截面 f(x₀,y)=x₀²+(x₀+1)y —— 对 y 是一次函数。',
    '橙色虚线是它在 (x₀,1) 处的切线 —— 与直线重合，斜率恰是 ∂f/∂y=x₀+1。',
    '拖 x₀：直线平移，斜率同步改变。',
  ],
  pauseAtSegments: [0],
  xDomain: [-2, 3],
  yDomain: [-4, 10],
  xLabel: 'y',
  yLabel: 'f(x₀, y)',
  param: {
    label: '固定的 x₀',
    min: -1,
    max: 2,
    step: 0.01,
    value: 0.5,
    format: (v) => v.toFixed(2),
  },
  frame: (u) => {
    const x0 = u;
    const slope = fy(x0, 0); // x₀ + 1，与 y 无关
    const val = f(x0, 1);
    return {
      curves: [
        { fn: (y) => f(x0, y), from: -2, to: 3, color: L, width: 2.8 },
        // 切线与直线重合（对 y 是一次函数），用橙色虚线强调
        { fn: (y) => f(x0, 1) + slope * (y - 1), from: -1, to: 2, color: O, width: 2.2, dash: '6 4' },
      ],
      segments: [{ a: [1, val], b: [2, val + slope], color: G, width: 2 }],
      dots: [{ x: 1, y: val, color: D, label: '(x₀, 1)', r: 5 }],
      notes: [
        { x: 1.7, y: val + slope + 0.5, text: `斜率 ${slope.toFixed(2)}`, color: M },
      ],
      values: {
        'x₀': x0.toFixed(2),
        '∂f/∂y = x+1': slope.toFixed(2),
        'f(x₀, 1)': val.toFixed(2),
      },
    };
  },
  card: {
    title: '偏导数（对 y）',
    formula: '\\frac{\\partial f}{\\partial y}=\\lim_{h\\to0}\\frac{f(x,y+h)-f(x,y)}{h}',
  },
  hint: '拖 x₀，看直线斜率如何随 x 变 —— 这次 x 被当成常数。',
  legend: [
    { color: L, label: '截面 f(x₀,y)' },
    { color: O, label: '在 (x₀,1) 的切线' },
    { color: G, label: '变化率 Δf/Δy' },
  ],
};
