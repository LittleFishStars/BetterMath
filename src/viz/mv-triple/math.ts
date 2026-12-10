/**
 * 三重积分 · 纯数学
 *
 * 一句话：∭_Ω 1 dV 就是体积；Ω 为半径 R 的球时 V=4πR³/3，最大截面积 πR²。
 */
import type { ExplorePart } from '../kit/explore';

/** 大圆截面的上半支 z=+√(R²−x²)，越界时钳到 0 */
export function sectionZ(x: number, R: number): number {
  return Math.sqrt(Math.max(0, R * R - x * x));
}

/** 球体积 4πR³/3 */
export function sphereVolume(R: number): number {
  return (4 * Math.PI * R ** 3) / 3;
}

/** 过球心截面积 πR² */
export function sectionArea(R: number): number {
  return Math.PI * R * R;
}

const C = {
  line: 'var(--bm-chart-line)',
  dot: 'var(--bm-chart-dot)',
  outline: 'var(--bm-chart-outline)',
  muted: 'var(--bm-fg-muted)',
};

/** 第一节：球的大圆截面与内填区域 */
export const partA: ExplorePart = {
  title: '球的大圆截面',
  intro: '用 z=0 平面切开球，截面是 z=±√(R²−x²) 围成的圆盘。',
  seconds: [2.8, 4.0, 3.2],
  captions: [
    '球的截面由两条半圆曲线围成：$z=\\pm\\sqrt{R^2-x^2}$。',
    '半径 $R$ 变大，截面圆盘整体张开。',
    '最大截面积是 $\\pi R^2$，沿半径积起来得到球体积。',
  ],
  pauseAtSegments: [0],
  xDomain: [-2.3, 2.3],
  yDomain: [-2.3, 2.3],
  xLabel: 'x',
  yLabel: 'z',
  param: { label: '球半径 R', min: 0.5, max: 2, step: 0.01, value: 0.8, format: (v) => v.toFixed(2) },
  auto: (index, local) => {
    if (index <= 0) return 0.8;
    if (index === 1) return 0.8 + 0.7 * local;
    return 1.5 + 0.5 * local;
  },
  frame: (R) => ({
    areas: [
      { fn: (x) => sectionZ(x, R), from: -R, to: R, baseline: 0, color: C.line, opacity: 0.18 },
      { fn: (x) => -sectionZ(x, R), from: -R, to: R, baseline: 0, color: C.line, opacity: 0.18 },
    ],
    curves: [
      { fn: (x) => sectionZ(x, R), from: -R, to: R, color: C.line, width: 2.8 },
      { fn: (x) => -sectionZ(x, R), from: -R, to: R, color: C.line, width: 2.8 },
    ],
    segments: [{ a: [-R, 0], b: [R, 0], color: C.dot, width: 1.6, dash: '5 4' }],
    dots: [{ x: R, y: 0, color: C.dot, label: 'R', r: 5 }],
    notes: [{ x: 0, y: 0.32, text: '最大截面 πR²', color: C.muted, anchor: 'middle' }],
    values: {
      'R': R.toFixed(2),
      '体积 4πR³/3': sphereVolume(R).toFixed(3),
      '最大截面积 πR²': sectionArea(R).toFixed(3),
    },
  }),
  card: {
    title: '截面积函数',
    formula: 'z=\\pm\\sqrt{R^2-x^2},\\qquad A_{\\max}=\\pi R^2',
  },
  hint: '拖 $R$，看截面圆盘和读数一同放大。',
  legend: [
    { color: C.line, label: '截面边界' },
    { color: C.dot, label: '赤道直径' },
  ],
};

/** 第二节：球体积随 R 的三次曲线 */
export const partB: ExplorePart = {
  title: '体积随 R 增长',
  intro: '把截面面积沿半径累加，得到球体积 V(R)。',
  seconds: [3.0, 4.0],
  captions: [
    '球体积 $V(R)=\\frac{4\\pi R^3}{3}$，随 $R$ 呈三次增长。',
    '$R$ 翻倍，体积变成 8 倍。',
  ],
  pauseAtSegments: [0],
  xDomain: [0, 2.3],
  yDomain: [0, 35],
  xLabel: '球半径 R',
  yLabel: '体积 V(R)',
  param: { label: '球半径 R', min: 0.5, max: 2, step: 0.01, value: 1, format: (v) => v.toFixed(2) },
  auto: (index, local) => {
    if (index <= 0) return 1;
    if (index === 1) return 1 + local;
    return 2 - 1.5 * local;
  },
  frame: (R) => ({
    curves: [{ fn: (x) => sphereVolume(x), from: 0.5, to: 2, color: C.line, width: 2.8 }],
    segments: [
      { a: [R, 0], b: [R, sphereVolume(R)], color: C.outline, width: 1.4, dash: '5 4' },
      { a: [0, sphereVolume(R)], b: [R, sphereVolume(R)], color: C.outline, width: 1.4, dash: '5 4' },
    ],
    dots: [{ x: R, y: sphereVolume(R), color: C.dot, label: 'V(R)', r: 5 }],
    notes: [{ x: 0.25, y: 30, text: 'V(R)=4πR³/3', color: C.muted, anchor: 'start' }],
    values: {
      'R': R.toFixed(2),
      '体积 4πR³/3': sphereVolume(R).toFixed(3),
      '最大截面积 πR²': sectionArea(R).toFixed(3),
    },
  }),
  card: {
    title: '球体积公式',
    formula: 'V(R)=\\int_{-R}^{R}\\pi(R^2-z^2)\\,dz=\\frac{4\\pi R^3}{3}',
  },
  hint: '拖 $R$，沿三次曲线看体积加速上升。',
  legend: [{ color: C.line, label: 'V(R)' }],
};
