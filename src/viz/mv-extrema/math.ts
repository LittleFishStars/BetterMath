/**
 * 极值与拉格朗日乘数 · 纯数学
 *
 * 一句话：无约束极值看驻点；约束 x+y=u 下 f=x²+y² 的最小值在 x=u/2，
 * 几何上就是等高线圆与约束直线相切。
 */
import type { ExplorePart } from '../kit/explore';

/** 沿约束直线 x+y=u 把 f 化成一元函数：2x²-2ux+u² */
export function fOnLine(x: number, u: number): number {
  return x * x + (u - x) * (u - x);
}

/** 这一元函数的最小值 u²/2 */
export function minOnLine(u: number): number {
  return u * u / 2;
}

/** 取得最小值的点 x=u/2 */
export function argminX(u: number): number {
  return u / 2;
}

const C = {
  line: 'var(--bm-chart-line)',
  dot: 'var(--bm-chart-dot)',
  outline: 'var(--bm-chart-outline)',
  muted: 'var(--bm-fg-muted)',
};

/** 以原点为圆心的等高线圆（闭合点数组） */
function circlePoints(r: number, steps = 72): Array<readonly [number, number]> {
  const pts: Array<readonly [number, number]> = [];
  for (let i = 0; i <= steps; i += 1) {
    const th = (2 * Math.PI * i) / steps;
    pts.push([r * Math.cos(th), r * Math.sin(th)]);
  }
  return pts;
}

/** 第一节：沿约束线的抛物线与其最低点 */
export const partA: ExplorePart = {
  title: '沿约束线看抛物线',
  intro: '固定 x+y=u，把 f=x²+y² 化成一元函数 —— 它在哪儿取最小？',
  seconds: [2.8, 4.0, 3.2],
  captions: [
    '沿约束 $x+y=u$ 走，函数变成抛物线 $f(x,u-x)=x^2+(u-x)^2$。',
    '最低点落在 $x=\\frac u2$，此时 $f_{\\min}=\\frac{u^2}{2}$。',
    '把 $u$ 拉向两边，最小值按平方增长。',
  ],
  pauseAtSegments: [0],
  xDomain: [-2.5, 2.5],
  yDomain: [0, 7],
  xLabel: '约束线上的坐标 x',
  yLabel: 'f(x, u−x)',
  param: { label: '约束常数 u', min: -2, max: 2, step: 0.01, value: 0, format: (v) => v.toFixed(2) },
  auto: (index, local) => {
    if (index <= 0) return 0;
    if (index === 1) return -2 + 4 * local;
    return 2 - 4 * local;
  },
  frame: (u) => {
    const xm = argminX(u);
    const ym = minOnLine(u);
    return {
      curves: [{ fn: (x) => fOnLine(x, u), from: xm - 1.4, to: xm + 1.4, color: C.line, width: 2.8 }],
      segments: [{ a: [xm, 0], b: [xm, ym], color: C.outline, width: 1.4, dash: '5 4' }],
      dots: [{ x: xm, y: ym, color: C.dot, label: '最低点', r: 5 }],
      notes: [{ x: xm, y: ym + 0.45, text: `x = ${xm.toFixed(2)}`, color: C.muted, anchor: 'middle' }],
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
  hint: '拖 $u$，看抛物线最低点沿 $x=u/2$ 移动。',
  legend: [
    { color: C.line, label: 'f(x, u−x)' },
    { color: C.dot, label: '最低点' },
  ],
};

/** 第二节：等高线圆与约束直线相切 */
export const partB: ExplorePart = {
  title: '等高线与约束相切',
  intro: '等高线是一族同心圆；把直线 x+y=u 推过去，最先碰到哪一圈？',
  seconds: [2.8, 4.0, 3.2],
  captions: [
    '等高线 $x^2+y^2=c$ 是一族同心圆。',
    '直线 $x+y=u$ 与半径 $|u|/\\sqrt2$ 的那圈圆恰好相切。',
    '切点 $(\\frac u2,\\frac u2)$ 就是约束下的极小点。',
  ],
  pauseAtSegments: [0],
  xDomain: [-2.5, 2.5],
  yDomain: [-2.5, 2.5],
  xLabel: 'x',
  yLabel: 'y',
  param: { label: '约束常数 u', min: -2, max: 2, step: 0.01, value: 0.4, format: (v) => v.toFixed(2) },
  auto: (index, local) => {
    if (index <= 0) return 0.4;
    if (index === 1) return 0.4 + 1.6 * local;
    return 2 - 1.6 * local;
  },
  frame: (u) => {
    const rTangent = Math.abs(u) / Math.SQRT2;
    const x0 = Math.max(-2.5, u - 2.5);
    const x1 = Math.min(2.5, u + 2.5);
    const contours = [0.5, 0.9, 1.3, 1.7, 2.1].map((r) => ({
      fn: circlePoints(r),
      color: C.outline,
      width: 1.4,
      dash: '4 4',
      opacity: 0.75,
    }));
    return {
      curves: [
        ...contours,
        ...(rTangent > 0.12 ? [{ fn: circlePoints(rTangent), color: C.dot, width: 2.6 }] : []),
      ],
      segments: [{ a: [x0, u - x0], b: [x1, u - x1], color: C.line, width: 2.4 }],
      dots: [{ x: u / 2, y: u / 2, color: C.dot, label: '切点', r: 5 }],
      notes: [{ x: -2.3, y: 2.25, text: '同心圆：x²+y²=c', color: C.muted, anchor: 'start' }],
      values: {
        'u': u.toFixed(2),
        '最小 f = u²/2': minOnLine(u).toFixed(3),
        '最优点 x = u/2': argminX(u).toFixed(2),
      },
    };
  },
  card: {
    title: '相切条件',
    formula: 'x^2+y^2=\\frac{u^2}{2},\\qquad x+y=u',
  },
  hint: '拖 $u$，看直线与等高圆始终在 $(\\frac u2,\\frac u2)$ 相切。',
  legend: [
    { color: C.line, label: '约束直线 x+y=u' },
    { color: C.outline, label: '等高圆' },
    { color: C.dot, label: '相切圆 / 切点' },
  ],
};
