/**
 * 第二型曲面积分 · 纯数学
 *
 * 通量，与选哪一侧有关
 */
import type { ExplorePart } from '../kit/explore';
const L = 'var(--bm-chart-line)';
const O = 'var(--bm-chart-outline)';
const G = 'var(--bm-chart-gap)';

export function fluxOutward(R: number): number { return 4 * Math.PI * R * R; }
export function fluxInward(R: number): number { return -fluxOutward(R); }


/** 向外的通量 */
export const partA: ExplorePart = {
  title: '向外的通量',
  intro: 'F=(0,0,z) 穿过上半球面，通量为正。',
  seconds: [3.0, 4.0],
  captions: [
    '第二型曲面积分与选侧有关。',
    '取外法向时通量为正。',
  ],
  xDomain: [-2.2, 2.2], yDomain: [-0.2, 2.4],
  xLabel: 'x',
  yLabel: 'z',
  param: { label: '半径 R', min: 0.5, max: 2, step: 0.01, value: 1, format: (v) => v.toFixed(2) },
  frame: (u) => {
    const pts: Array<readonly [number, number]> = [];
    for (let k = 0; k <= 40; k += 1) { const t = (k / 40) * Math.PI; pts.push([u * Math.cos(t), u * Math.sin(t)]); }
    return { curves: [{ fn: pts, color: L, width: 2.6 }],
             segments: [{ a: [0, u], b: [0, u + 0.5], color: G, width: 2 }],
             values: { '半径 R': u.toFixed(2), '外法向通量': fluxOutward(u).toFixed(2) } };
  },
  card: {
    title: '第二型曲面积分',
    formula: '\\iint_S \\mathbf F\\cdot\\mathbf n\\,dS',
  },
  hint: '拖 R，看半球面与法向箭头一起长。',
};

/** 换一侧，通量变号 */
export const partB: ExplorePart = {
  title: '换一侧，通量变号',
  intro: '同一条曲面，选内侧就得到相反数。',
  seconds: [3.0, 4.0],
  captions: [
    '这就是「侧」的意义。',
    '高斯公式默认取外法向。',
  ],
  xDomain: [-2.2, 2.2], yDomain: [-0.2, 2.4],
  xLabel: '半径 R',
  yLabel: '通量',
  param: { label: '半径 R', min: 0.5, max: 2, step: 0.01, value: 1, format: (v) => v.toFixed(2) },
  frame: (u) => {
    return { curves: [{ fn: (R) => fluxOutward(R), from: 0.5, to: 2, color: L, width: 2.4 }, { fn: (R) => fluxInward(R), from: 0.5, to: 2, color: O, width: 2.4, dash: '6 4' }],
             values: { '半径 R': u.toFixed(2), '外侧': fluxOutward(u).toFixed(2), '内侧': fluxInward(u).toFixed(2) } };
  },
  card: {
    title: '换侧变号',
    formula: '\\iint_{-S}=-\\iint_S',
  },
  hint: '拖 R，看两条曲线始终上下对称。',
};
