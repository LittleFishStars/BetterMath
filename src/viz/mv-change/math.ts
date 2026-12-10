/**
 * 重积分换元与雅可比 · 纯数学
 *
 * 一句话：极坐标变换 (r,θ)↦(r cosθ,r sinθ) 的面积放大率是雅可比 |J|=r。
 * 参数平面上的小方块 dr·dθ 被拉成扇形，面积变成 r·dr·dθ。
 */
import type { ExplorePart } from '../kit/explore';

const L = 'var(--bm-chart-line)';
const O = 'var(--bm-chart-outline)';
const D = 'var(--bm-chart-dot)';
const G = 'var(--bm-chart-gap)';
const M = 'var(--bm-fg-muted)';

/** 极坐标雅可比 */
export function jacobianPolar(r: number): number {
  return r;
}
/** 面积元 r·dr·dθ */
export function polarArea(r: number, dr: number, dtheta: number): number {
  return r * dr * dtheta;
}
/** 圆弧采样点（世界坐标） */
function arc(r: number, from: number, to: number, steps = 36): Array<readonly [number, number]> {
  const pts: Array<readonly [number, number]> = [];
  for (let i = 0; i <= steps; i += 1) {
    const a = from + ((to - from) * i) / steps;
    pts.push([r * Math.cos(a), r * Math.sin(a)]);
  }
  return pts;
}

const THETA0 = Math.PI / 6; // 高亮扇区所在角度
const DTHETA = 0.42; // 参数网格的角度步长
const DR = 0.38; // 参数网格的半径步长

/** 第一节：极坐标网格与被拉成扇形的小方块 */
export const partA: ExplorePart = {
  title: '小方块被拉成扇形',
  intro: '参数平面上一块 dr×dθ 的小方格，映到 xy 平面后被拉成一块扇形。',
  seconds: [3.0, 4.0, 3.0],
  captions: [
    '淡蓝虚线是极坐标网格：同心圆弧 r=常数与放射线 θ=常数。',
    '暖色描出的小扇形就是参数小方块 dr×dθ 的像：径向宽 dr、弧长 r·dθ。',
    '拖 r：同样大小的 dr、dθ，扇形随 r 变长，面积按 r 线性放大。',
  ],
  pauseAtSegments: [0],
  // 视野宽高比接近绘图区，保持几何不变形
  xDomain: [-0.2, 5.6],
  yDomain: [-0.2, 3.2],
  xLabel: 'x',
  yLabel: 'y',
  param: {
    label: '半径 r',
    min: 0.3,
    max: 2.4,
    step: 0.01,
    value: 1.1,
    format: (v) => v.toFixed(2),
  },
  frame: (u) => {
    const r = u;
    const rOut = r + DR;
    const a0 = THETA0;
    const a1 = THETA0 + DTHETA;
    const radialGrid = [0, Math.PI / 6, Math.PI / 3, Math.PI / 2].map((a) => ({
      a: [0, 0] as const,
      b: [2.9 * Math.cos(a), 2.9 * Math.sin(a)] as const,
      color: O,
      width: 1.1,
      dash: '3 4',
      opacity: 0.6,
    }));
    const arcGrid = [0.5, 1, 1.5, 2, 2.5].map((rr) => ({
      fn: arc(rr, 0, Math.PI / 2),
      color: O,
      width: 1.2,
      dash: '3 4',
      opacity: 0.55,
    }));
    return {
      curves: [
        ...arcGrid,
        // 高亮小扇形的两条弧
        { fn: arc(r, a0, a1), color: L, width: 2.6 },
        { fn: arc(rOut, a0, a1), color: L, width: 2.6 },
      ],
      segments: [
        ...radialGrid,
        // 扇形的两条径向边
        { a: [r * Math.cos(a0), r * Math.sin(a0)] as const, b: [rOut * Math.cos(a0), rOut * Math.sin(a0)] as const, color: G, width: 2.6 },
        { a: [r * Math.cos(a1), r * Math.sin(a1)] as const, b: [rOut * Math.cos(a1), rOut * Math.sin(a1)] as const, color: G, width: 2.6 },
      ],
      arrows: [
        // 径向：长度 r
        { from: [0, 0], to: [r * Math.cos(a0), r * Math.sin(a0)], color: D, width: 1.8 },
        // 切向：弧长 r·dθ
        {
          from: [r * Math.cos(a0), r * Math.sin(a0)],
          to: [r * Math.cos(a1), r * Math.sin(a1)],
          color: L,
          width: 2.2,
        },
      ],
      dots: [
        { x: r * Math.cos(a0), y: r * Math.sin(a0), color: D, r: 4.5 },
        { x: rOut * Math.cos(a1), y: rOut * Math.sin(a1), color: G, r: 4.5, label: 'r·dr·dθ' },
      ],
      notes: [
        { x: 0.35, y: 0.18, text: 'r', color: M },
        { x: 1.9, y: 2.9, text: 'dr × dθ → 扇形', color: M, anchor: 'start' },
      ],
      values: {
        '半径 r': r.toFixed(2),
        '雅可比 |J| = r': jacobianPolar(r).toFixed(2),
        '面积元 r·dr·dθ': polarArea(r, DR, DTHETA).toFixed(4),
        '参数方块 dr·dθ': (DR * DTHETA).toFixed(4),
      },
    };
  },
  card: {
    title: '极坐标的雅可比',
    formula: '\\left|\\frac{\\partial(x,y)}{\\partial(r,\\theta)}\\right|=r,\\qquad \\mathrm dA=r\\,\\mathrm dr\\,\\mathrm d\\theta',
  },
  hint: '拖 r，看同样的 dr×dθ 在更大半径处扫出更长的弧。',
  legend: [
    { color: O, label: '极坐标网格' },
    { color: G, label: '小扇形边界' },
    { color: L, label: '弧长 r·dθ' },
  ],
};

/** 第二节：面积元随 r 线性增长 */
export const partB: ExplorePart = {
  title: '面积元随 r 线性增长',
  intro: '固定 dr、dθ，面积元 r·dr·dθ 与 r 成正比 —— 这就是必须乘雅可比的原因。',
  seconds: [3.0, 4.0, 3.0],
  captions: [
    '蓝色直线是面积元 r·dr·dθ（dr、dθ 固定），过原点、斜率为 dr·dθ。',
    '橙色虚线是忘记乘雅可比时的 dr·dθ —— 它是常数，显然不对。',
    '拖 r：两线差距按 r 拉大，读数给出当前面积元。',
  ],
  pauseAtSegments: [0],
  xDomain: [0, 3],
  yDomain: [0, 0.36],
  xLabel: '半径 r',
  yLabel: '面积元 dA',
  param: {
    label: '半径 r',
    min: 0.2,
    max: 2.8,
    step: 0.01,
    value: 1.2,
    format: (v) => v.toFixed(2),
  },
  frame: (u) => {
    const r = u;
    const area = polarArea(r, DR, DTHETA);
    return {
      curves: [
        { fn: (x) => polarArea(x, DR, DTHETA), from: 0, to: 2.9, color: L, width: 2.8 },
        { fn: () => DR * DTHETA, from: 0, to: 2.9, color: O, width: 2, dash: '6 4' },
      ],
      segments: [{ a: [r, DR * DTHETA], b: [r, area], color: G, width: 2.6 }],
      dots: [{ x: r, y: area, color: D, label: 'dA', r: 5 }],
      notes: [
        { x: 1.55, y: 0.3, text: 'dA = r·dr·dθ', color: M, anchor: 'start' },
        { x: 1.55, y: 0.26, text: '虚线：dr·dθ（常数）', color: M, anchor: 'start' },
      ],
      values: {
        'r': r.toFixed(2),
        '雅可比 r': jacobianPolar(r).toFixed(2),
        '面积元 r·dr·dθ': area.toFixed(4),
        '忘记雅可比': (DR * DTHETA).toFixed(4),
      },
    };
  },
  card: {
    title: '面积元',
    formula: '\\mathrm dA=r\\,\\mathrm dr\\,\\mathrm d\\theta,\\qquad \\mathrm dr=%.2f,\\ \\mathrm d\\theta=%.2f'
      .replace('%.2f', DR.toFixed(2)).replace('%.2f', DTHETA.toFixed(2)),
  },
  hint: '拖 r，看暖色竖段（雅可比带来的额外面积）随 r 拉长。',
  legend: [
    { color: L, label: '正确面积元 r·dr·dθ' },
    { color: O, label: '忘记雅可比 dr·dθ' },
    { color: G, label: '雅可比带来的放大' },
  ],
};
