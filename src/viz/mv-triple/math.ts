/**
 * 三重积分 · 纯数学
 *
 * 一句话：∭_Ω 1 dV 就是体积。半径 R 的球：
 * 大圆截面由 z=±√(R²−x²) 围出，最大截面积 πR²，体积 4πR³/3。
 */
import type { ExplorePart } from '../kit/explore';

const L = 'var(--bm-chart-line)';
const O = 'var(--bm-chart-outline)';
const D = 'var(--bm-chart-dot)';
const G = 'var(--bm-chart-gap)';
const M = 'var(--bm-fg-muted)';

/** 大圆截面的上半支 z=+√(R²−x²)（越界钳到 0） */
export function sectionZ(x: number, R: number): number {
  return Math.sqrt(Math.max(0, R * R - x * x));
}
/** 球体积 4πR³/3 */
export function sphereVolume(R: number): number {
  return (4 * Math.PI * R ** 3) / 3;
}
/** 过球心的最大截面积 πR² */
export function sectionArea(R: number): number {
  return Math.PI * R * R;
}

/** 第一节：大圆截面（上下半圆 + 填充） */
export const partA: ExplorePart = {
  title: '球的大圆截面',
  intro: '用 z=0 平面切开球，截面是 z=±√(R²−x²) 围出的圆盘。',
  seconds: [3.0, 4.0, 3.0],
  captions: [
    '两条蓝色半圆曲线是 z=±√(R²−x²)，中间淡蓝填充就是大圆截面。',
    '最大截面积 πR²；沿 z 方向累加截面积就得到球体积 4πR³/3。',
    '拖 R：圆盘整体张开，截面积按平方、体积按立方增长。',
  ],
  pauseAtSegments: [0],
  // x 方向视野更宽，补偿绘图区宽高比，让圆看起来是圆
  xDomain: [-4, 4],
  yDomain: [-2.3, 2.3],
  xLabel: 'x',
  yLabel: 'z',
  param: {
    label: '球半径 R',
    min: 0.5,
    max: 2,
    step: 0.01,
    value: 0.9,
    format: (v) => v.toFixed(2),
  },
  frame: (R) => ({
    areas: [
      { fn: (x) => sectionZ(x, R), from: -R, to: R, baseline: 0, color: L, opacity: 0.2 },
      { fn: (x) => -sectionZ(x, R), from: -R, to: R, baseline: 0, color: L, opacity: 0.2 },
    ],
    curves: [
      { fn: (x) => sectionZ(x, R), from: -R, to: R, color: L, width: 2.8 },
      { fn: (x) => -sectionZ(x, R), from: -R, to: R, color: L, width: 2.8 },
    ],
    segments: [{ a: [-R, 0], b: [R, 0], color: D, width: 1.8, dash: '5 4' }],
    dots: [
      { x: R, y: 0, color: D, r: 5, label: 'R' },
      { x: 0, y: 0, color: G, r: 4 },
    ],
    notes: [
      { x: 0, y: 0.35, text: '最大截面 πR²', color: M, anchor: 'middle' },
      { x: -3.7, y: 2.0, text: 'z=±√(R²−x²)', color: M, anchor: 'start' },
    ],
    values: {
      'R': R.toFixed(2),
      '体积 4πR³/3': sphereVolume(R).toFixed(3),
      '最大截面积 πR²': sectionArea(R).toFixed(3),
    },
  }),
  card: {
    title: '截面积函数',
    formula: 'A(z)=\\pi(R^2-z^2),\\qquad A_{\\max}=\\pi R^2',
  },
  hint: '拖 R，看截面圆盘和读数一同放大。',
  legend: [
    { color: L, label: '大圆边界' },
    { color: D, label: '赤道直径' },
    { color: G, label: '球心' },
  ],
};

/** 第二节：球体积随 R 的三次曲线 */
export const partB: ExplorePart = {
  title: '体积随 R 增长',
  intro: '把截面积沿 z 累加，得到球体积 V(R) —— 一条三次曲线。',
  seconds: [3.0, 4.0, 3.0],
  captions: [
    '蓝色三次曲线是 V(R)=4πR³/3，橙色虚线是最大截面积 πR² 作对照。',
    'R 翻倍，体积变成 8 倍 —— 三次函数比面积的二次增长更快。',
    '拖 R：红点沿三次曲线滑动，读数给出当前体积。',
  ],
  pauseAtSegments: [0],
  xDomain: [0, 2.3],
  yDomain: [0, 36],
  xLabel: '球半径 R',
  yLabel: '体积 / 截面积',
  param: {
    label: '球半径 R',
    min: 0.5,
    max: 2,
    step: 0.01,
    value: 1,
    format: (v) => v.toFixed(2),
  },
  frame: (R) => ({
    curves: [
      { fn: (x) => sphereVolume(x), from: 0, to: 2.2, color: L, width: 2.8 },
      { fn: (x) => sectionArea(x), from: 0, to: 2.2, color: O, width: 2, dash: '6 4' },
    ],
    segments: [
      { a: [R, 0], b: [R, sphereVolume(R)], color: G, width: 1.6, dash: '4 3' },
      { a: [0, sphereVolume(R)], b: [R, sphereVolume(R)], color: O, width: 1.6, dash: '4 3' },
    ],
    dots: [{ x: R, y: sphereVolume(R), color: D, label: 'V(R)', r: 5 }],
    notes: [
      { x: 1.6, y: 29, text: 'V(R)=4πR³/3', color: M, anchor: 'start' },
      { x: 1.6, y: 24.5, text: 'πR²（面积）', color: M, anchor: 'start' },
    ],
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
  hint: '拖 R，沿三次曲线看体积加速上升；橙色虚线是平方增长的截面积。',
  legend: [
    { color: L, label: '体积 V(R)' },
    { color: O, label: '最大截面积 πR²' },
    { color: D, label: '当前 R' },
  ],
};
