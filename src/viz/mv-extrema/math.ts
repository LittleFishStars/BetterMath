/**
 * 极值与拉格朗日乘数 · 纯数学
 *
 * 一句话：f=x²+y² 在约束 x+y=u 下的最小值落在 x=y=u/2，
 * 最小值 u²/2；几何上就是等高圆与约束直线相切。
 */
import type { ExplorePart } from '../kit/explore';

const L = 'var(--bm-chart-line)';
const O = 'var(--bm-chart-outline)';
const D = 'var(--bm-chart-dot)';
const G = 'var(--bm-chart-gap)';
const M = 'var(--bm-fg-muted)';

/** 沿约束直线 x+y=u 把 f 化成一元函数：2x²−2ux+u² */
export function fOnLine(x: number, u: number): number {
  return x * x + (u - x) * (u - x);
}
/** 最小值 u²/2 */
export function minOnLine(u: number): number {
  return u * u / 2;
}
/** 最优点 x=u/2 */
export function argminX(u: number): number {
  return u / 2;
}
/** 圆心在原点、半径 r 的等高圆 */
function circlePoints(r: number, steps = 72): Array<readonly [number, number]> {
  const pts: Array<readonly [number, number]> = [];
  for (let i = 0; i <= steps; i += 1) {
    const a = (2 * Math.PI * i) / steps;
    pts.push([r * Math.cos(a), r * Math.sin(a)]);
  }
  return pts;
}

/** 第一节：约束直线 + 沿约束的抛物线 */
export const partA: ExplorePart = {
  title: '沿约束线看抛物线',
  intro: '固定 x+y=u，把 f=x²+y² 化成一元函数 —— 它在哪里取最小？',
  seconds: [3.0, 4.0, 3.0],
  captions: [
    '橙色虚线是约束直线 x+y=u，蓝色抛物线是沿这条线的 f(x,u−x)=x²+(u−x)²。',
    '抛物线最低点落在 x=u/2，用暖色竖段标出 —— 此时 f_min=u²/2。',
    '拖 u：直线平移、抛物线跟着变形，最低点始终在 x=u/2。',
  ],
  pauseAtSegments: [0],
  xDomain: [-2.5, 2.5],
  yDomain: [0, 7],
  xLabel: 'x',
  yLabel: 'f(x, u−x)',
  param: {
    label: '约束常数 u',
    min: -2,
    max: 2,
    step: 0.01,
    value: 0.6,
    format: (v) => v.toFixed(2),
  },
  frame: (u) => {
    const xm = argminX(u);
    const ym = minOnLine(u);
    // 约束直线只画落在视口内的那一段：y=u−x ∈ [0,7]
    const lineEnd = Math.min(2.5, u);
    return {
      curves: [
        // 约束线（与抛物线共用 x 轴：此处画 y=u−x 的轨迹示意）
        { fn: (x) => u - x, from: -2.5, to: lineEnd, color: O, width: 2, dash: '5 4' },
        // 沿约束的一元函数
        { fn: (x) => fOnLine(x, u), from: -2.5, to: 2.5, color: L, width: 2.8 },
      ],
      segments: [{ a: [xm, 0], b: [xm, ym], color: G, width: 2, dash: '4 3' }],
      dots: [{ x: xm, y: ym, color: D, label: '最低点', r: 5 }],
      notes: [
        { x: xm, y: Math.min(ym + 0.45, 6.7), text: `x = ${xm.toFixed(2)}`, color: M, anchor: 'middle' },
        { x: -2.3, y: 6.5, text: '蓝：f(x,u−x)', color: M, anchor: 'start' },
        { x: -2.3, y: 5.9, text: '橙虚线：x+y=u', color: M, anchor: 'start' },
      ],
      values: {
        'u': u.toFixed(2),
        '最小 f = u²/2': ym.toFixed(3),
        '最优点 x = u/2': xm.toFixed(2),
      },
    };
  },
  card: {
    title: '约束下的一元极小',
    formula: 'f_{\\min}(u)=\\frac{u^2}{2},\\qquad x^*=\\frac u2',
  },
  hint: '拖 u，看抛物线最低点沿 x=u/2 移动。',
  legend: [
    { color: L, label: '沿约束的 f(x,u−x)' },
    { color: O, label: '约束直线 x+y=u' },
    { color: D, label: '最低点' },
  ],
};

/** 第二节：等高圆与约束直线相切 */
export const partB: ExplorePart = {
  title: '等高线与约束相切',
  intro: '等高线是一族同心圆；把直线 x+y=u 推过去，最先碰到哪一圈？',
  seconds: [3.0, 4.0, 3.0],
  captions: [
    '淡蓝虚线同心圆是 f=x²+y² 的等高线，深蓝直线是约束 x+y=u。',
    '直线与半径 |u|/√2 的那圈圆恰好相切；暖色箭头指出切点处的梯度方向。',
    '切点 (u/2,u/2) 就是约束下的极小点；拖 u 看切点沿直线滑动。',
  ],
  pauseAtSegments: [0],
  // 近似等比例，保证「圆」看起来是圆
  xDomain: [-2.6, 2.6],
  yDomain: [-1.6, 1.6],
  xLabel: 'x',
  yLabel: 'y',
  param: {
    label: '约束常数 u',
    min: -2,
    max: 2,
    step: 0.01,
    value: 0.8,
    format: (v) => v.toFixed(2),
  },
  frame: (u) => {
    const rTangent = Math.abs(u) / Math.SQRT2;
    const px = u / 2;
    const py = u / 2;
    const x0 = Math.max(-2.6, u - 1.6);
    const x1 = Math.min(2.6, u + 1.6);
    const contours = [0.4, 0.8, 1.2, 1.6, 2.0].map((r) => ({
      fn: circlePoints(r), color: O, width: 1.3, dash: '3 4', opacity: 0.55,
    }));
    return {
      curves: [
        ...contours,
        ...(rTangent > 0.1 ? [{ fn: circlePoints(rTangent), color: D, width: 2.6 }] : []),
        // 约束直线 x+y=u
        { fn: (x: number) => u - x, from: x0, to: x1, color: L, width: 2.4 },
      ],
      arrows: rTangent > 0.1
        ? [{ from: [px, py], to: [px + px * 0.3, py + py * 0.3], color: G, width: 2.2 }]
        : [],
      dots: [{ x: px, y: py, color: D, label: '切点', r: 5 }],
      notes: [
        { x: -2.4, y: 1.4, text: '同心圆：x²+y²=c', color: M, anchor: 'start' },
        { x: 2.4, y: u - 2.4 + 0.2, text: 'x+y=u', color: M, anchor: 'end' },
      ],
      values: {
        'u': u.toFixed(2),
        '切圆半径 |u|/√2': rTangent.toFixed(3),
        '最小 f = u²/2': minOnLine(u).toFixed(3),
        '切点 (u/2,u/2)': `(${px.toFixed(2)}, ${py.toFixed(2)})`,
      },
    };
  },
  card: {
    title: '拉格朗日乘数 · 相切条件',
    formula: '\\nabla f=\\lambda\\nabla g,\\quad g=x+y-u\\;\\Rightarrow\\;x=y=\\frac u2',
  },
  hint: '拖 u，看直线与等高圆始终在 (u/2,u/2) 相切。',
  legend: [
    { color: L, label: '约束直线 x+y=u' },
    { color: O, label: '等高圆' },
    { color: D, label: '相切圆 / 切点' },
    { color: G, label: '梯度方向' },
  ],
};
