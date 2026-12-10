/**
 * 全微分与线性近似 · 纯数学
 *
 * 一句话：f=x²+xy，在 (1,1) 处 f=2、∂f/∂x=3、∂f/∂y=1。
 * 沿 x、y 同时走步长 h：真值 f(1+h,1+h)=2+4h+2h²，
 * 线性近似 2+4h —— 误差恰好是 2h²，二阶小量。
 */
import type { ExplorePart } from '../kit/explore';

const L = 'var(--bm-chart-line)';
const O = 'var(--bm-chart-outline)';
const D = 'var(--bm-chart-dot)';
const G = 'var(--bm-chart-gap)';
const M = 'var(--bm-fg-muted)';

/** 原函数 */
export function f(x: number, y: number): number {
  return x * x + x * y;
}
/** 近似点固定在 (1,1) */
const X0 = 1;
const Y0 = 1;
/** 全微分增量 df = (2x+y)dx + x dy，在 (1,1) 处 dx=dy=h → 4h */
export function dfAt(h: number): number {
  return (2 * X0 + Y0) * h + X0 * h; // 4h
}
/** 真值 f(1+h,1+h) = 2(1+h)² = 2 + 4h + 2h² */
export function trueValue(h: number): number {
  return f(X0 + h, Y0 + h);
}
/** 线性近似 f(1,1) + df = 2 + 4h */
export function approxValue(h: number): number {
  return f(X0, Y0) + dfAt(h);
}
/** 误差 = 2h² */
export function err(h: number): number {
  return trueValue(h) - approxValue(h);
}

/** 第一节：真值曲线与线性近似直线 */
export const partA: ExplorePart = {
  title: '真值曲线 vs 切平面',
  intro: '从 (1,1) 出发，x、y 同时增加 h —— 蓝线是真值，橙色虚线是线性近似。',
  seconds: [3.0, 4.0, 3.0],
  captions: [
    '蓝色曲线是真值 f(1+h,1+h)=2+4h+2h²，橙色虚线是线性近似 2+4h。',
    'h 很小时两线几乎重合 —— 这就是「局部线性化」。',
    '拖 h 拉大：缝隙张开，误差按 2h² 增长。',
  ],
  pauseAtSegments: [0],
  xDomain: [0, 1.2],
  yDomain: [1.5, 10],
  xLabel: '步长 h（x、y 同时增加）',
  yLabel: '函数值',
  param: {
    label: '步长 h',
    min: 0.02,
    max: 1,
    step: 0.01,
    value: 0.3,
    format: (v) => v.toFixed(2),
  },
  frame: (u) => {
    const h = Math.max(u, 0);
    const tv = trueValue(h);
    const av = approxValue(h);
    const ev = err(h);
    return {
      // 真值与近似之间的暖色缝：用两曲线之差填充
      areas: [{ fn: (x) => trueValue(x) - approxValue(x), from: 0, to: 1.2, baseline: 0, color: G, opacity: 0.18 }],
      curves: [
        { fn: trueValue, from: 0, to: 1.2, color: L, width: 2.8 },
        { fn: approxValue, from: 0, to: 1.2, color: O, width: 2.2, dash: '6 4' },
      ],
      segments: [{ a: [h, av], b: [h, tv], color: G, width: 3 }],
      dots: [
        { x: h, y: tv, color: L, r: 4.5 },
        { x: h, y: av, color: O, r: 4.5 },
      ],
      notes: [
        { x: 0.08, y: 3.6, text: '真值 2+4h+2h²', color: M, anchor: 'start' },
        { x: 0.08, y: 3.1, text: '近似 2+4h', color: M, anchor: 'start' },
      ],
      values: {
        'h': h.toFixed(2),
        '真值 f(1+h,1+h)': tv.toFixed(3),
        '线性近似 2+4h': av.toFixed(3),
        '误差 = 2h²': ev.toFixed(3),
      },
    };
  },
  card: {
    title: '全微分',
    formula: '\\mathrm df=f_x\\,\\mathrm dx+f_y\\,\\mathrm dy=3h+h=4h\\quad(\\text{在}(1,1))',
    body: '误差带就是真值曲线与切平面之间的缝，宽 2h²。',
  },
  hint: '拖 h，看橙色虚线怎样从贴合到分离。',
  legend: [
    { color: L, label: '真值曲线' },
    { color: O, label: '线性近似' },
    { color: G, label: '误差缝 2h²' },
  ],
};

/** 第二节：误差曲线与 2h² 参考线 */
export const partB: ExplorePart = {
  title: '误差是二阶小量',
  intro: '把误差单独画出来：它恰好等于 2h² —— 和参考虚线完全重合。',
  seconds: [3.0, 4.0, 3.0],
  captions: [
    '蓝色是误差 真值−近似，橙色虚线是参考曲线 2h²。',
    '两条线完全重合 —— 误差就是 2h²，纯二阶。',
    'h 减半，误差缩到 1/4：这就是「一阶近似」的代价。',
  ],
  pauseAtSegments: [0],
  xDomain: [0, 1.2],
  yDomain: [0, 3.1],
  xLabel: '步长 h',
  yLabel: '误差',
  param: {
    label: '步长 h',
    min: 0.02,
    max: 1,
    step: 0.01,
    value: 0.3,
    format: (v) => v.toFixed(2),
  },
  frame: (u) => {
    const h = Math.max(u, 0);
    const ev = err(h);
    return {
      curves: [
        { fn: err, from: 0, to: 1.2, color: L, width: 2.8 },
        { fn: (x) => 2 * x * x, from: 0, to: 1.2, color: O, width: 2, dash: '6 4' },
        // h 参考线：误差若是一阶，应贴着它
        { fn: (x) => x, from: 0, to: 1.2, color: O, width: 1.4, dash: '2 5', opacity: 0.7 },
      ],
      segments: [{ a: [h, 0], b: [h, ev], color: G, width: 1.6, dash: '4 3' }],
      dots: [{ x: h, y: ev, color: D, label: '误差', r: 4.5 }],
      notes: [
        { x: 0.55, y: 1.6, text: '误差 = 2h²', color: M },
        { x: 0.75, y: 1.15, text: 'h（一阶参考）', color: M },
      ],
      values: {
        'h': h.toFixed(2),
        '误差 = 2h²': ev.toFixed(4),
        '误差/h': (ev / Math.max(h, 1e-9)).toFixed(3),
        '误差/h²（应为 2）': (ev / Math.max(h * h, 1e-9)).toFixed(3),
      },
    };
  },
  card: {
    title: '高阶小量',
    formula: 'f(x_0+\\mathrm dx,y_0+\\mathrm dy)-f(x_0,y_0)-\\mathrm df=o(\\sqrt{\\mathrm dx^2+\\mathrm dy^2})',
    body: '误差/h → 0：相对步长，误差消失得更快。',
  },
  hint: '拖 h，看误差/h 趋零、误差/h² 恒为 2。',
  legend: [
    { color: L, label: '误差 真值−近似' },
    { color: O, label: '参考 2h² 与 h' },
  ],
};
