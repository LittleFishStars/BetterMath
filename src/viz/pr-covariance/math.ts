/**
 * 协方差与相关系数 · 纯数学
 *
 * 线性相关的度量
 */
import type { ExplorePart } from '../kit/explore';
const L = 'var(--bm-chart-line)';
const O = 'var(--bm-chart-outline)';
const D = 'var(--bm-chart-dot)';

/** 由相关系数生成确定性散点云 */
export function sampleCloud(rho: number): Array<readonly [number, number]> {
  const zs = [-1.4, -0.7, 0, 0.7, 1.4, 0.3];
  const xs = [-1.5, -0.9, -0.3, 0.3, 0.9, 1.5];
  return xs.map((x, i) => [x, rho * x + Math.sqrt(1 - rho * rho) * zs[i]] as const);
}
export function covFromRho(rho: number, sx: number, sy: number): number { return rho * sx * sy; }


/** 散点随 ρ 排布 */
export const partA: ExplorePart = {
  title: '散点随 ρ 排布',
  intro: '相关系数衡量线性相关的方向和强度。',
  seconds: [3.0, 4.0],
  captions: [
    'ρ>0 时点向左上—右下之外：沿上升方向排列。',
    'ρ=0 时看不出线性趋势。',
  ],
  xDomain: [-3, 3], yDomain: [-3, 3],
  xLabel: 'X',
  yLabel: 'Y',
  param: { label: '相关系数 ρ', min: -0.95, max: 0.95, step: 0.01, value: 0.6, format: (v) => v.toFixed(2) },
  frame: (u) => {
    const pts = sampleCloud(u);
    return { dots: pts.map(([x,y]) => ({ x, y, color: L, r: 4 })),
             segments: [{ a: [-2.5, 0], b: [2.5, 0], color: O, width: 1, dash: '4 4' }, { a: [0, -2.5], b: [0, 2.5], color: O, width: 1, dash: '4 4' }],
             values: { 'ρ': u.toFixed(2), 'Cov': covFromRho(u, 2, 2).toFixed(2), '方向': u > 0 ? '同向' : '反向' } };
  },
  card: {
    title: '相关系数',
    formula: '\\rho=\\frac{\\operatorname{Cov}(X,Y)}{\\sigma_X\\sigma_Y}\\in[-1,1]',
  },
  hint: '拖 ρ，看点从反向经无序到同向。',
};

/** 协方差随 ρ 线性 */
export const partB: ExplorePart = {
  title: '协方差随 ρ 线性',
  intro: '固定 σx=σy=2，协方差就是 4ρ。',
  seconds: [3.0, 4.0],
  captions: [
    'ρ 从 -1 到 1，协方差从 -4 到 4。',
    '相关不等于因果。',
  ],
  xDomain: [-1, 1], yDomain: [-4.5, 4.5],
  xLabel: 'ρ',
  yLabel: 'Cov',
  param: { label: '相关系数 ρ', min: -1, max: 1, step: 0.01, value: 0.6, format: (v) => v.toFixed(2) },
  frame: (u) => {
    return { curves: [{ fn: (x) => covFromRho(x, 2, 2), from: -1, to: 1, color: L, width: 2.6 }],
             dots: [{ x: u, y: covFromRho(u, 2, 2), color: D, label: 'Cov' }],
             values: { 'ρ': u.toFixed(2), 'Cov': covFromRho(u, 2, 2).toFixed(2) } };
  },
  card: {
    title: '协方差',
    formula: '\\operatorname{Cov}(X,Y)=E[(X-EX)(Y-EY)]',
  },
  hint: '拖 ρ，看协方差沿直线滑动。',
};
