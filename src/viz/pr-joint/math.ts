/**
 * 联合分布与独立性 · 纯数学
 *
 * 一句话：联合表给每一对 (X,Y) 一个概率；ρ 就是这两个变量的相关系数。
 * 做法是在「独立」与「完全同增/反向」之间做线性混合：
 *   ρ ≥ 0：p_ij = (1−ρ)/9 + ρ·[i=j]·(1/3)      —— 对角线被抬到 1/3，ρ=1 时完全同增
 *   ρ < 0：p_ij = (1+ρ)/9 + |ρ|·[i+j=2]·(1/3)  —— 反对角线被抬起，ρ=−1 时完全反向
 * 线性混合让 cov 与 ρ 成正比，于是 Pearson 相关系数恰好等于 ρ（±1 时确为 ±1）。
 */
import type { ExplorePart, ExploreFrame } from '../kit/explore';

const L = 'var(--bm-chart-line)';
const O = 'var(--bm-chart-outline)';
const G = 'var(--bm-chart-gap)';
const MUTED = 'var(--bm-fg-muted)';
const FG = 'var(--bm-fg-default)';

/** 3×3 联合分布表：ρ ∈ [−1,1] 是相关系数，ρ=0 时九格各 1/9（独立） */
export function jointTable(rho: number): number[][] {
  const r = Math.max(-1, Math.min(1, rho));
  const t: number[][] = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let i = 0; i < 3; i += 1) {
    for (let j = 0; j < 3; j += 1) {
      if (r >= 0) {
        t[i][j] = (1 - r) / 9 + (i === j ? r / 3 : 0);
      } else {
        t[i][j] = (1 + r) / 9 + (i + j === 2 ? -r / 3 : 0);
      }
    }
  }
  return t;
}

/** X 的边缘分布（行和）—— 恒为 1/3 的均匀分布 */
export function marginalX(t: number[][]): number[] {
  return [0, 1, 2].map((i) => t[i].reduce((a, b) => a + b, 0));
}

/** Y 的边缘分布（列和）—— 同样恒为均匀 */
export function marginalY(t: number[][]): number[] {
  return [0, 1, 2].map((j) => t[0][j] + t[1][j] + t[2][j]);
}

/** 边缘乘积表：独立时联合表应等于它（各格 1/9） */
export function productTable(t: number[][]): number[][] {
  const px = marginalX(t);
  const py = marginalY(t);
  return t.map((row, i) => row.map((_, j) => px[i] * py[j]));
}

/** 联合表与乘积表的最大绝对偏差 */
export function maxDeviation(t: number[][]): number {
  const q = productTable(t);
  let m = 0;
  for (let i = 0; i < 3; i += 1) {
    for (let j = 0; j < 3; j += 1) m = Math.max(m, Math.abs(t[i][j] - q[i][j]));
  }
  return m;
}

/** 联合表与乘积表的总变差距离（0..1），ρ=0 处恰好为 0 */
export function totalVariation(t: number[][]): number {
  const q = productTable(t);
  let s = 0;
  for (let i = 0; i < 3; i += 1) {
    for (let j = 0; j < 3; j += 1) s += Math.abs(t[i][j] - q[i][j]);
  }
  return s / 2;
}

/** 联合表的 Pearson 相关系数 —— 在这个构造下它恰好等于 ρ */
export function tableCorrelation(t: number[][]): number {
  const px = marginalX(t);
  const py = marginalY(t);
  const ex = px.reduce((a, p, i) => a + i * p, 0);
  const ey = py.reduce((a, p, j) => a + j * p, 0);
  let cov = 0;
  let vx = 0;
  let vy = 0;
  for (let i = 0; i < 3; i += 1) {
    for (let j = 0; j < 3; j += 1) {
      cov += t[i][j] * (i - ex) * (j - ey);
      vx += t[i][j] * (i - ex) ** 2;
      vy += t[i][j] * (j - ey) ** 2;
    }
  }
  return vx > 0 && vy > 0 ? cov / Math.sqrt(vx * vy) : 0;
}

/** 格子浓淡：只由概率大小决定 —— 概率越大，格子越深 */
function cellOpacity(p: number): number {
  return Math.min(0.86, 0.05 + 2.4 * p);
}

// 表格几何：9 格排成 3×3，每格边长 1，格间留缝
const CELL = 1;
const GAP = 0.08;

/** 第一节：联合分布表 —— rects 九格，格内写概率，颜色深浅就是概率大小 */
export const partA: ExplorePart = {
  title: '联合分布表',
  intro: 'X,Y 各取 0/1/2，ρ 就是它们的相关系数。格子越深代表概率越大：ρ 一高，对角线整条变深。',
  seconds: [3.0, 4.0, 3.2],
  captions: [
    '九格是联合表 $p(i,j)$，每格写着自己的概率；格子越深，概率越大。',
    'ρ 往正的方向拖，对角线整条变深 —— $X$ 与 $Y$ 倾向于同增。',
    'ρ 拖到负数，深色改走反对角线；来到 0 时九格一样深，$p(0,0)$ 回到 $1/9$，两变量独立。',
  ],
  pauseAtSegments: [1],
  xDomain: [-0.8, 3.6],
  yDomain: [-0.8, 3.95],
  xLabel: '',
  yLabel: '',
  param: {
    label: '相关系数 ρ',
    min: -1,
    max: 1,
    step: 0.01,
    value: 0.5,
    format: (v) => v.toFixed(2),
  },
  frame: (u): ExploreFrame => {
    const t = jointTable(u);
    const rects: NonNullable<ExploreFrame['rects']> = [];
    const notes: NonNullable<ExploreFrame['notes']> = [];
    for (let i = 0; i < 3; i += 1) {
      for (let j = 0; j < 3; j += 1) {
        const x = j * (CELL + GAP);
        const y = (2 - i) * (CELL + GAP); // 行 i=0 在顶部
        rects.push({ x, y, w: CELL, h: CELL, color: L, opacity: cellOpacity(t[i][j]), fill: true });
        notes.push({
          x: x + CELL / 2,
          y: y + CELL / 2 - 0.05,
          text: t[i][j].toFixed(3),
          color: FG,
          anchor: 'middle',
        });
      }
    }
    // 行、列标签
    for (let k = 0; k < 3; k += 1) {
      notes.push({ x: -0.22, y: (2 - k) * (CELL + GAP) + CELL / 2, text: `i=${k}`, color: MUTED, anchor: 'end' });
      notes.push({ x: k * (CELL + GAP) + CELL / 2, y: -0.34, text: `j=${k}`, color: MUTED, anchor: 'middle' });
    }
    const p00 = t[0][0];
    const maxP = Math.max(...t.flat());
    return {
      rects,
      notes: [
        ...notes,
        { x: 1.58, y: 3.46, text: '联合分布表 p(i,j)', color: MUTED, anchor: 'middle' },
      ],
      values: {
        'p(0,0)': p00.toFixed(3),
        '最大概率': maxP.toFixed(3),
        '对角线概率和': (t[0][0] + t[1][1] + t[2][2]).toFixed(3),
        '实际相关系数': tableCorrelation(t).toFixed(2),
      },
    };
  },
  card: {
    title: '联合分布',
    formula: 'p_{ij}=P(X=i,Y=j),\\quad \\sum_{i,j}p_{ij}=1',
    body: '行和、列和始终是均匀的 $1/3$：$\\rho$ 只改变「谁跟谁一起出现」，不改边缘分布。',
  },
  hint: '拖 ρ：对角线与反对角线轮流变深；读数「实际相关系数」始终等于 ρ。',
  legend: [
    { color: L, label: '格子越深 = 概率越大' },
  ],
};

/** 第二节：联合表 vs 边缘乘积表 —— 偏差随 ρ 变化的 V 形曲线，ρ=0 处归零 */
export const partB: ExplorePart = {
  title: '独立性与偏差',
  intro: '独立时联合表应等于边缘乘积表。把两者的距离画成 ρ 的函数，ρ=0 处恰好归零。',
  seconds: [3.0, 4.0, 3.2],
  captions: [
    '曲线是总变差距离：联合表与边缘乘积表差多少，两端高、中间触零。',
    'ρ=0 时曲线落到 0 —— 联合表恰好等于边缘乘积表，这就是独立。',
    '点标出当前 ρ；读数给出最大偏差与「是否独立」的判断。',
  ],
  pauseAtSegments: [1],
  xDomain: [-1.15, 1.15],
  yDomain: [-0.03, 0.74],
  xLabel: '相关系数 ρ',
  yLabel: '总变差距离',
  param: {
    label: '相关系数 ρ',
    min: -1,
    max: 1,
    step: 0.01,
    value: 0.5,
    format: (v) => v.toFixed(2),
  },
  frame: (u): ExploreFrame => {
    const curvePts: Array<readonly [number, number]> = [];
    for (let k = -1; k <= 1.0001; k += 0.02) curvePts.push([k, totalVariation(jointTable(k))]);
    const dev = totalVariation(jointTable(u));
    const maxDev = maxDeviation(jointTable(u));
    const independent = dev < 0.001;
    return {
      curves: [
        { fn: curvePts, color: L, width: 2.8 },
        // 独立基准：偏差 = 0
        { fn: (_x) => 0, from: -1, to: 1, color: O, width: 1.6, dash: '6 4' },
      ],
      segments: [
        // 当前 ρ 处的竖直标记
        { a: [u, 0], b: [u, dev], color: G, width: 1.8, dash: '5 4' },
      ],
      dots: [{ x: u, y: dev, color: G, label: `偏差 ${dev.toFixed(3)}`, r: 4.5 }],
      notes: [
        { x: 0.05, y: 0.05, text: 'ρ=0：独立，偏差为 0', color: MUTED, anchor: 'start' },
        { x: -1.06, y: 0.7, text: '|ρ| 越大，两表差得越远', color: MUTED, anchor: 'start' },
      ],
      values: {
        '总变差距离': dev.toFixed(3),
        '最大偏差': maxDev.toFixed(3),
        '是否独立': independent ? '是' : '否',
      },
    };
  },
  card: {
    title: '独立性判据',
    formula: 'X\\perp Y\\iff p_{ij}=p_X(i)\\,p_Y(j)',
    body: '偏差在 ρ=0 处恰好为 0；ρ 偏离 0 越远，联合表与边缘乘积表差得越多。',
  },
  hint: '拖 ρ，看点沿 V 形曲线滑动；ρ=0 时偏差归零，「是否独立」变为「是」。',
  legend: [
    { color: L, label: '总变差距离' },
    { color: O, label: '独立基准（偏差=0）' },
    { color: G, label: '当前偏差' },
  ],
};