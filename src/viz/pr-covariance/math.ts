/**
 * 协方差与相关系数 · 纯数学
 *
 * 相关系数衡量线性相关的方向与强度，取值在 −1 到 1。
 */
import type { ExplorePart, ExploreFrame } from '../kit/explore';
const L = 'var(--bm-chart-line)';
const O = 'var(--bm-chart-outline)';
const G = 'var(--bm-chart-gap)';
const M = 'var(--bm-fg-muted)';



/** 确定性散点云：y = ρx + 高斯噪声 */
export function sampleCloud(rho: number): Array<readonly [number, number]> {
  const xs = [-1.6, -1.1, -0.7, -0.3, 0.2, 0.6, 1.0, 1.5];
  const zs = [-1.2, 0.8, -0.5, 1.1, -0.9, 0.4, 1.3, -0.7];
  return xs.map((x, i) => [x, rho * x + Math.sqrt(1 - rho * rho) * zs[i]] as const);
}
export function covFromRho(rho: number, sx: number, sy: number): number { return rho * sx * sy; }

export const partA: ExplorePart = {
  title: '散点随 ρ 排布',
  intro: '相关系数为 0 时是一团云；±1 时排成直线。',
  seconds: [3.0, 3.0, 3.0],
  captions: [
    '$\\rho>0$ 时点沿上升方向排布。',
    '$\\rho=0$ 时看不出线性趋势（但可能有非线性关系）。',
    '虚线是最佳拟合直线，斜率随 $\\rho$ 变。',
  ],
  pauseAtSegments: [0],
  xDomain: [-3, 3], yDomain: [-3, 3],
  xLabel: 'X', yLabel: 'Y',
  param: { label: '相关系数 ρ', min: -0.95, max: 0.95, step: 0.01, value: 0.6, format: (v) => v.toFixed(2) },
  frame: (u): ExploreFrame => {
    const pts = sampleCloud(u);
    const arrows = [{ from: [-2.6, -2.6 * u] as const, to: [2.6, 2.6 * u] as const, color: G, width: 1.6 }];
    return {
      dots: pts.map(([x, y]) => ({ x, y, color: L, r: 4 })),
      arrows,
      notes: [{ x: 2.7, y: 2.7, text: 'ρ=' + u.toFixed(2), color: M, anchor: 'end' as const }],
      values: { 'ρ': u.toFixed(2), 'Cov': covFromRho(u, 2, 2).toFixed(2),
                '方向': u > 0.05 ? '同向' : u < -0.05 ? '反向' : '无明显线性' } };
  },
  card: {
    title: '相关系数',
    formula: '\\rho=\\frac{\\operatorname{Cov}(X,Y)}{\\sigma_X\\sigma_Y}\\in[-1,1]',
  },
  hint: '拖 $\\rho$，看点从反向经无序到同向。',
  legend: [
    { color: L, label: '样本点' },
    { color: G, label: '拟合方向' },
  ],
};

export const partB: ExplorePart = {
  title: '协方差与 ρ 成正比',
  intro: '固定 σx=σy=2，协方差就是 4ρ。',
  seconds: [3.0, 3.0, 3.0],
  captions: [
    '$\\rho$ 从 −1 到 1，协方差从 −4 到 4。',
    '相关不等于因果 —— 这只是线性联系的度量。',
    '滑动 $\\rho$，读数与散点同步。',
  ],
  pauseAtSegments: [0],
  xDomain: [-1, 1], yDomain: [-4.5, 4.5],
  xLabel: '相关系数 ρ', yLabel: 'Cov',
  param: { label: '相关系数 ρ', min: -1, max: 1, step: 0.01, value: 0.6, format: (v) => v.toFixed(2) },
  frame: (u): ExploreFrame => {
    return {
      curves: [{ fn: (x) => covFromRho(x, 2, 2), from: -1, to: 1, color: L, width: 2.8 }],
      segments: [{ a: [0, -4.5], b: [0, 4.5], color: O, width: 1.1, dash: '4 4' }],
      dots: [{ x: u, y: covFromRho(u, 2, 2), color: G, label: 'Cov' }],
      values: { 'ρ': u.toFixed(2), 'Cov': covFromRho(u, 2, 2).toFixed(2),
                '|Cov| 上限': '4.00' } };
  },
  card: {
    title: '协方差',
    formula: '\\operatorname{Cov}(X,Y)=E[(X-EX)(Y-EY)]',
  },
  hint: '拖 $\\rho$，看点沿直线滑动。',
  legend: [
    { color: L, label: 'Cov = 4ρ' },
  ],
};
