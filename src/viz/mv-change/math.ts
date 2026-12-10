/**
 * 重积分换元与雅可比 · 纯数学
 *
 * 极坐标下面积元多出因子 r
 */
import type { ExplorePart } from '../kit/explore';
const L = 'var(--bm-chart-line)';
const O = 'var(--bm-chart-outline)';
const G = 'var(--bm-chart-gap)';

export function jacobianPolar(r: number): number { return r; }
export function polarArea(r: number, dr: number, dtheta: number): number { return r * dr * dtheta; }


/** 极坐标的面积元 */
export const partA: ExplorePart = {
  title: '极坐标的面积元',
  intro: '小方格在极坐标下被拉成扇形，面积多出 r。',
  seconds: [3.0, 4.0],
  captions: [
    '笛卡尔小方块 $dr\,d\theta$ 在极坐标里是 $r\,dr\,d\theta$。',
    '半径越大，同样的 $d\theta$ 扫过的弧越长。',
  ],
  xDomain: [0, 3], yDomain: [0, 1.2],
  xLabel: 'x',
  yLabel: 'y',
  param: { label: '半径 r', min: 0.1, max: 3, step: 0.01, value: 1, format: (v) => v.toFixed(2) },
  frame: (u) => {
    const pts: Array<readonly [number, number]> = [];
    for (let k = 0; k <= 12; k += 1) { const th = (k / 12) * Math.PI / 2; pts.push([u * Math.cos(th), u * Math.sin(th)]); }
    return { curves: [{ fn: pts, color: L, width: 2.4 }],
             segments: [{ a: [0, 0], b: [u, 0], color: O, width: 1.4, dash: '5 4' }],
             dots: [{ x: u, y: 0, color: G, label: 'r' }],
             values: { '半径 r': u.toFixed(2), '雅可比 r': jacobianPolar(u).toFixed(2) } };
  },
  card: {
    title: '极坐标雅可比',
    formula: 'dx\\,dy=r\\,dr\\,d\\theta',
  },
  hint: '拖 r，看圆弧拉长、雅可比跟着变大。',
};

/** 面积元随 r 放大 */
export const partB: ExplorePart = {
  title: '面积元随 r 放大',
  intro: '同样的小块，离原点越远面积越大。',
  seconds: [3.0, 4.0],
  captions: [
    '$r\,dr\,d\theta$ 与 r 成正比。',
    '这就是换元时必须乘雅可比的原因。',
  ],
  xDomain: [0, 3], yDomain: [0, 1.2],
  xLabel: '半径 r',
  yLabel: '面积元',
  param: { label: '半径 r', min: 0.1, max: 3, step: 0.01, value: 1, format: (v) => v.toFixed(2) },
  frame: (u) => {
    return { curves: [{ fn: (x) => polarArea(x, 0.1, 0.2), from: 0.1, to: 3, color: L, width: 2.6 }],
             dots: [{ x: u, y: polarArea(u, 0.1, 0.2), color: G, label: '面积元' }],
             values: { '半径 r': u.toFixed(2), '面积元': polarArea(u, 0.1, 0.2).toFixed(3) } };
  },
  card: {
    title: '面积元',
    formula: 'dA=r\\,dr\\,d\\theta',
  },
  hint: '拖 r，看面积元线性增大。',
};
