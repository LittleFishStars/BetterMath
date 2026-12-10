/**
 * 高斯公式 · 纯数学
 *
 * 通量等于散度的体积分
 */
import type { ExplorePart } from '../kit/explore';
const L = 'var(--bm-chart-line)';
const G = 'var(--bm-chart-gap)';

export function sphereVolume(R: number): number { return (4 / 3) * Math.PI * R ** 3; }
export function gaussFlux(R: number): number { return 4 * Math.PI * R ** 3; }


/** 球面的通量 */
export const partA: ExplorePart = {
  title: '球面的通量',
  intro: 'F=(x,y,z)，散度恒为 3。',
  seconds: [3.0, 4.0],
  captions: [
    '高斯公式把面积分换成体积分。',
    '$\oiint F\cdot n\,dS=\iiint \nabla\cdot F\,dV$。',
  ],
  xDomain: [-2.2, 2.2], yDomain: [-2.2, 2.2],
  xLabel: 'x',
  yLabel: 'y',
  param: { label: '半径 R', min: 0.5, max: 2, step: 0.01, value: 1, format: (v) => v.toFixed(2) },
  frame: (u) => {
    const pts: Array<readonly [number, number]> = [];
    for (let k = 0; k <= 48; k += 1) { const t = (k / 48) * 2 * Math.PI; pts.push([u * Math.cos(t), u * Math.sin(t)]); }
    return { curves: [{ fn: pts, color: L, width: 2.4 }],
             segments: [{ a: [u, 0], b: [u + 0.5, 0], color: G, width: 2 }, { a: [-u, 0], b: [-u - 0.5, 0], color: G, width: 2 }],
             values: { '半径 R': u.toFixed(2), '体积 4πR³/3': sphereVolume(u).toFixed(2), '通量 4πR³': gaussFlux(u).toFixed(2) } };
  },
  card: {
    title: '高斯公式',
    formula: '\\oiint_S \\mathbf F\\cdot\\mathbf n\\,dS=\\iiint_\\Omega \\nabla\\cdot\\mathbf F\\,dV',
  },
  hint: '拖 R，看球变大、通量按三次增长。',
};

/** 通量与体积成正比 */
export const partB: ExplorePart = {
  title: '通量与体积成正比',
  intro: '散度是 3，通量就是 3×体积。',
  seconds: [3.0, 4.0],
  captions: [
    '体积按 $R^3$ 增长。',
    '面积按 $R^2$，通量按 $R^3$，两者不矛盾。',
  ],
  xDomain: [0, 2], yDomain: [0, 110],
  xLabel: '半径 R',
  yLabel: '通量',
  param: { label: '半径 R', min: 0.5, max: 2, step: 0.01, value: 1, format: (v) => v.toFixed(2) },
  frame: (u) => {
    return { curves: [{ fn: (R) => gaussFlux(R), from: 0.5, to: 2, color: L, width: 2.6 }],
             dots: [{ x: u, y: gaussFlux(u), color: G, label: '通量' }],
             values: { '半径 R': u.toFixed(2), '通量': gaussFlux(u).toFixed(2) } };
  },
  card: {
    title: '三次律',
    formula: '\\oiint \\mathbf F\\cdot\\mathbf n\\,dS=3\\cdot\\tfrac43\\pi R^3=4\\pi R^3',
  },
  hint: '拖 R，看通量陡峭上升。',
};
