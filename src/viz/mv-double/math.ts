/**
 * 二重积分 · 纯数学
 *
 * 一句话：∬_D f dA 是曲顶柱体体积。D=[0,a]×[0,1]、f=x+y 时
 * V(a)=∫₀ᵃ∫₀¹(x+y)dy dx = a²/2 + a/2（a=2 时 V=3）。
 */
import type { ExplorePart } from '../kit/explore';

const L = 'var(--bm-chart-line)';
const O = 'var(--bm-chart-outline)';
const D = 'var(--bm-chart-dot)';
const G = 'var(--bm-chart-gap)';
const M = 'var(--bm-fg-muted)';

/** 顶面高度 f(x,y)=x+y */
export function f(x: number, y: number): number {
  return x + y;
}
/** 精确体积 a²/2 + a/2 */
export function volume(a: number): number {
  return (a * a) / 2 + a / 2;
}
/** 中点法数值二重积分：x∈[0,a], y∈[0,1]，各方向 n 等分 */
export function numericalVolume(a: number, n: number): number {
  const dx = a / n;
  const dy = 1 / n;
  let sum = 0;
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      sum += f((i + 0.5) * dx, (j + 0.5) * dy);
    }
  }
  return sum * dx * dy;
}

/** 第一节：y=0.5 截面与它下面的面积 */
export const partA: ExplorePart = {
  title: '切开曲顶柱体',
  intro: '在 y=0.5 处切一刀，截面是 f(x,0.5)=x+0.5 —— 它下面的面积是什么？',
  seconds: [3.0, 4.0, 3.0],
  captions: [
    '蓝色直线是 y=0.5 截面 f(x,0.5)=x+0.5，淡蓝填充是它在 [0,a] 上的面积。',
    '这条截面积分是 $\\int_0^a(x+0.5)\\,dx$；把 y 从 0 扫到 1 就得到二重积分。',
    '拖 a：底域变宽，体积按 a²/2+a/2 增长，数值近似始终贴着精确值。',
  ],
  pauseAtSegments: [0],
  xDomain: [0, 3.3],
  yDomain: [0, 4.2],
  xLabel: 'x',
  yLabel: 'f(x, 0.5)',
  param: {
    label: '上限 a',
    min: 0.2,
    max: 3,
    step: 0.01,
    value: 0.8,
    format: (v) => v.toFixed(2),
  },
  frame: (a) => {
    const h = f(a, 0.5);
    const exact = volume(a);
    const numeric = numericalVolume(a, 32);
    return {
      areas: [{ fn: (x) => f(x, 0.5), from: 0, to: a, baseline: 0, color: L, opacity: 0.2 }],
      curves: [
        { fn: (x) => f(x, 0.5), from: 0, to: 3, color: O, width: 1.8, dash: '4 4', opacity: 0.8 },
        { fn: (x) => f(x, 0.5), from: 0, to: a, color: L, width: 2.8 },
      ],
      segments: [{ a: [a, 0], b: [a, h], color: G, width: 1.8, dash: '4 3' }],
      dots: [{ x: a, y: h, color: D, label: 'f(a,0.5)', r: 5 }],
      notes: [
        { x: 0.15, y: 3.8, text: 'y=0.5 截面', color: M, anchor: 'start' },
        { x: 0.15, y: 3.35, text: '淡蓝：截面积分', color: M, anchor: 'start' },
      ],
      values: {
        'a': a.toFixed(2),
        '精确体积 a²/2+a/2': exact.toFixed(3),
        '中点法近似': numeric.toFixed(3),
        '差值': Math.abs(exact - numeric).toFixed(4),
      },
    };
  },
  card: {
    title: '化二重为累次',
    formula: 'V=\\int_0^a\\!\\int_0^1 (x+y)\\,dy\\,dx=\\frac{a^2}{2}+\\frac a2',
  },
  hint: '拖 a，看截面的淡蓝面积和体积读数一起长大。',
  legend: [
    { color: L, label: '截面 f(x,0.5)' },
    { color: O, label: '截面延长线' },
    { color: D, label: '右端高度' },
  ],
};

/** 第二节：体积随上限 a 变化的曲线 */
export const partB: ExplorePart = {
  title: '体积随 a 增长',
  intro: '把上限 a 当变量，体积 V(a) 是一条开口向上的抛物线。',
  seconds: [3.0, 4.0, 3.0],
  captions: [
    '蓝色抛物线是 V(a)=a²/2+a/2，橙色虚线是中点法数值近似。',
    '两条曲线几乎重合 —— 中点法在这个线性函数上给的是精确值。',
    '拖 a：红点沿抛物线滑动，读数给出当前体积。',
  ],
  pauseAtSegments: [0],
  xDomain: [0, 3.3],
  yDomain: [0, 6.5],
  xLabel: '上限 a',
  yLabel: '体积 V(a)',
  param: {
    label: '上限 a',
    min: 0.2,
    max: 3,
    step: 0.01,
    value: 1.2,
    format: (v) => v.toFixed(2),
  },
  frame: (a) => ({
    curves: [
      { fn: (x) => volume(x), from: 0, to: 3, color: L, width: 2.8 },
      { fn: (x) => numericalVolume(x, 16), from: 0.02, to: 3, color: O, width: 2, dash: '6 4' },
    ],
    segments: [
      { a: [a, 0], b: [a, volume(a)], color: G, width: 1.6, dash: '4 3' },
      { a: [0, volume(a)], b: [a, volume(a)], color: O, width: 1.6, dash: '4 3' },
    ],
    dots: [{ x: a, y: volume(a), color: D, label: 'V(a)', r: 5 }],
    notes: [{ x: 1.65, y: 1.0, text: 'V(a)=a²/2+a/2', color: M, anchor: 'start' }],
    values: {
      'a': a.toFixed(2),
      '精确体积': volume(a).toFixed(3),
      '中点法近似': numericalVolume(a, 32).toFixed(3),
    },
  }),
  card: {
    title: '体积函数',
    formula: 'V(a)=\\frac{a^2}{2}+\\frac a2,\\qquad V(2)=3',
  },
  hint: '拖 a，沿抛物线看体积如何加速上升。',
  legend: [
    { color: L, label: '精确体积 V(a)' },
    { color: O, label: '数值近似' },
    { color: D, label: '当前 a' },
  ],
};
