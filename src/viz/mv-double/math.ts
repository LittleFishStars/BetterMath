/**
 * 二重积分 · 纯数学
 *
 * 一句话：∬_D f dA 是曲顶柱体体积；D=[0,a]×[0,1]、f=x+y 时 V=a²/2+a/2。
 */
import type { ExplorePart } from '../kit/explore';

/** 顶面高度 f(x,y)=x+y */
export function f(x: number, y: number): number {
  return x + y;
}

/** 精确体积 ∫₀ᵃ∫₀¹ (x+y) dy dx = a²/2 + a/2 */
export function volume(a: number): number {
  return a * a / 2 + a / 2;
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

const C = {
  line: 'var(--bm-chart-line)',
  dot: 'var(--bm-chart-dot)',
  outline: 'var(--bm-chart-outline)',
  muted: 'var(--bm-fg-muted)',
};

/** 第一节：y=0.5 的截面与它下面的面积 */
export const partA: ExplorePart = {
  title: '切开曲顶柱体',
  intro: '在 y=0.5 处切一刀，截面是 f(x,0.5)=x+0.5 —— 它下面的面积是什么？',
  seconds: [2.8, 4.0, 3.2],
  captions: [
    '二重积分 $\\iint_D f\\,dA$ 是曲顶柱体的体积。',
    '固定 $y=\\frac12$ 切一刀，截面下的面积就是这一条积分。',
    '底域 $[0,a]\\times[0,1]$ 越宽，体积涨到 $\\frac{a^2}{2}+\\frac a2$。',
  ],
  pauseAtSegments: [0],
  xDomain: [0, 3.3],
  yDomain: [0, 4.2],
  xLabel: 'x',
  yLabel: 'f(x, 0.5)',
  param: { label: '上限 a', min: 0.2, max: 3, step: 0.01, value: 0.6, format: (v) => v.toFixed(2) },
  auto: (index, local) => {
    if (index <= 0) return 0.6;
    if (index === 1) return 0.6 + 1.4 * local;
    return 2 + local;
  },
  frame: (a) => {
    const h = f(a, 0.5);
    return {
      areas: [{ fn: (x) => f(x, 0.5), from: 0, to: a, baseline: 0, color: C.line, opacity: 0.18 }],
      curves: [{ fn: (x) => f(x, 0.5), from: 0, to: a, color: C.line, width: 2.8 }],
      segments: [{ a: [a, 0], b: [a, h], color: C.outline, width: 1.4, dash: '5 4' }],
      dots: [{ x: a, y: h, color: C.dot, label: 'f(a,0.5)', r: 5 }],
      notes: [{ x: 0.12, y: 1.15, text: 'y=0.5 截面', color: C.muted, anchor: 'start' }],
      values: {
        'a': a.toFixed(2),
        '体积 a²/2+a/2': volume(a).toFixed(3),
        '数值近似': numericalVolume(a, 32).toFixed(3),
      },
    };
  },
  card: {
    title: '化二重为累次',
    formula: 'V=\\int_0^a\\!\\int_0^1 (x+y)\\,dy\\,dx=\\frac{a^2}{2}+\\frac a2',
  },
  hint: '拖 $a$，看截面的面积和体积一起长大。',
  legend: [
    { color: C.line, label: 'f(x,0.5) 与截面面积' },
    { color: C.dot, label: '右端高度' },
  ],
};

/** 第二节：体积随上限 a 变化的曲线 */
export const partB: ExplorePart = {
  title: '体积随 a 增长',
  intro: '把上限 a 当变量，体积 V(a) 是一条抛物线。',
  seconds: [3.0, 4.0],
  captions: [
    '把体积写成 $a$ 的函数：$V(a)=\\frac{a^2}{2}+\\frac a2$。',
    '开口向上：$a$ 越大，体积增长越快；中点法与精确值吻合。',
  ],
  pauseAtSegments: [0],
  xDomain: [0, 3.3],
  yDomain: [0, 6.5],
  xLabel: '上限 a',
  yLabel: '体积 V(a)',
  param: { label: '上限 a', min: 0.2, max: 3, step: 0.01, value: 1, format: (v) => v.toFixed(2) },
  auto: (index, local) => {
    if (index <= 0) return 1;
    if (index === 1) return 1 + 2 * local;
    return 3 - 2.8 * local;
  },
  frame: (a) => ({
    curves: [{ fn: (x) => volume(x), from: 0, to: 3, color: C.line, width: 2.8 }],
    segments: [
      { a: [a, 0], b: [a, volume(a)], color: C.outline, width: 1.4, dash: '5 4' },
      { a: [0, volume(a)], b: [a, volume(a)], color: C.outline, width: 1.4, dash: '5 4' },
    ],
    dots: [{ x: a, y: volume(a), color: C.dot, label: 'V(a)', r: 5 }],
    notes: [{ x: 1.7, y: 0.7, text: 'V(a)=a²/2+a/2', color: C.muted, anchor: 'start' }],
    values: {
      'a': a.toFixed(2),
      '体积 a²/2+a/2': volume(a).toFixed(3),
      '数值近似': numericalVolume(a, 32).toFixed(3),
    },
  }),
  card: {
    title: '体积函数',
    formula: 'V(a)=\\frac{a^2}{2}+\\frac a2',
  },
  hint: '拖 $a$，沿抛物线看体积如何加速上升。',
  legend: [{ color: C.line, label: 'V(a)' }],
};
