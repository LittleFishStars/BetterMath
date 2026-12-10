/**
 * 联合分布与独立性 · 纯数学
 *
 * 摊平得边缘，乘积判独立
 */
import type { ExplorePart } from '../kit/explore';
const L = 'var(--bm-chart-line)';
const O = 'var(--bm-chart-outline)';
const G = 'var(--bm-chart-gap)';

/** 3×3 联合分布：ρ 控制对角线权重 */
export function jointTable(rho: number): number[][] {
  const t: number[][] = [[0,0,0],[0,0,0],[0,0,0]];
  let sum = 0;
  for (let i = 0; i < 3; i += 1) for (let j = 0; j < 3; j += 1) {
    const w = Math.exp(rho * (i === j ? 1 : 0));
    t[i][j] = w; sum += w;
  }
  return t.map((row) => row.map((v) => v / sum));
}
export function marginalX(t: number[][]): number[] { return [0,1,2].map((i) => t[i].reduce((a,b)=>a+b,0)); }
export function marginalY(t: number[][]): number[] { return [0,1,2].map((j) => t[0][j]+t[1][j]+t[2][j]); }
export function productTable(t: number[][]): number[][] {
  const px = marginalX(t), py = marginalY(t);
  return t.map((row,i) => row.map((_,j) => px[i]*py[j]));
}
export function maxDeviation(t: number[][]): number {
  const q = productTable(t);
  let m = 0;
  for (let i=0;i<3;i+=1) for (let j=0;j<3;j+=1) m = Math.max(m, Math.abs(t[i][j]-q[i][j]));
  return m;
}


/** 联合分布表 */
export const partA: ExplorePart = {
  title: '联合分布表',
  intro: '三个取值上，ρ 让对角线更重。',
  seconds: [3.0, 4.0],
  captions: [
    '联合分布给每一对 (X,Y) 一个概率。',
    'ρ 越大，X 与 Y 同取一个值的概率越高。',
  ],
  xDomain: [0, 3], yDomain: [0, 0.5],
  xLabel: '(X,Y) 组合',
  yLabel: '概率',
  param: { label: '相关强度 ρ', min: -1, max: 1, step: 0.01, value: 0.5, format: (v) => v.toFixed(2) },
  frame: (u) => {
    const t = jointTable(u); const cols: Array<readonly [number, number]> = [];
    for (let i = 0; i < 3; i += 1) for (let j = 0; j < 3; j += 1) {
      const x = i + 1 + (j - 1) * 0.25;
      cols.push([x, 0], [x, t[i][j]]);
    }
    return { curves: [{ fn: cols, color: L, width: 8 }], values: { 'p(0,0)': t[0][0].toFixed(3), '最大概率': Math.max(...t.flat()).toFixed(3) } };
  },
  card: {
    title: '联合分布',
    formula: 'p_{ij}=P(X=i,Y=j),\\quad \\sum_{ij}p_{ij}=1',
  },
  hint: '拖 ρ，看对角线的柱子长起来。',
};

/** 独立与乘积 */
export const partB: ExplorePart = {
  title: '独立与乘积',
  intro: '若独立，联合表应等于边缘的乘积。',
  seconds: [3.0, 4.0],
  captions: [
    '边缘分布是把联合表摊平。',
    '独立时 $p_{ij}=p_i\cdot p_j$，偏差为零。',
  ],
  xDomain: [-1, 1], yDomain: [0, 0.3],
  xLabel: '相关强度 ρ',
  yLabel: '与独立表的偏差',
  param: { label: '相关强度 ρ', min: -1, max: 1, step: 0.01, value: 0.5, format: (v) => v.toFixed(2) },
  frame: (u) => {
    const t = jointTable(u); const dev = maxDeviation(t);
    return { curves: [{ fn: (x) => Math.abs(x) * 0.12, from: -1, to: 1, color: O, width: 2.4, dash: '6 4' }],
             dots: [{ x: u, y: dev, color: G, label: '偏差' }],
             values: { '最大偏差': dev.toFixed(3), '是否独立': dev < 0.001 ? '是' : '否' } };
  },
  card: {
    title: '独立性判据',
    formula: 'X\\perp Y \\iff p_{ij}=p_X(i)\\,p_Y(j)',
  },
  hint: '拖 ρ，看偏差在 ρ=0 处归零。',
};
