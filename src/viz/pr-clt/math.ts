/**
 * 中心极限定理 · 纯数学
 *
 * 一句话：n 个独立 U(0,1) 之和标准化后，密度随 n 增大贴向标准正态；
 * 误差按「两条曲线的最大竖直距离」度量，随 n 单调缩小。
 * S_n = ΣX_i，E S_n = n/2，Var S_n = n/12；Z_n = (S_n − n/2)/√(n/12)。
 */
import type { ExplorePart, ExploreFrame } from '../kit/explore';

const L = 'var(--bm-chart-line)';
const O = 'var(--bm-chart-outline)';
const D = 'var(--bm-chart-dot)';
const G = 'var(--bm-chart-gap)';
const MUTED = 'var(--bm-fg-muted)';
const FG = 'var(--bm-fg-default)';

/** 曲线采样范围：标准正态在 |z|>4 处已经贴地 */
const Z_MIN = -4;
const Z_MAX = 4;
/** 采样点数（两条曲线合计 322 点，SVG 无压力） */
const Z_STEPS = 161;

/** 采样网格，预先算好，两条曲线共用同一组横坐标 */
const Z_GRID: readonly number[] = Array.from(
  { length: Z_STEPS },
  (_, i) => Z_MIN + ((Z_MAX - Z_MIN) * i) / (Z_STEPS - 1),
);

/** 组合数 C(n,k)，连乘避免阶乘溢出 */
function choose(n: number, k: number): number {
  const kk = Math.min(k, n - k);
  let out = 1;
  for (let i = 1; i <= kk; i += 1) out = (out * (n - kk + i)) / i;
  return out;
}

/** 小整数阶乘 */
function factorial(n: number): number {
  let out = 1;
  for (let i = 2; i <= n; i += 1) out *= i;
  return out;
}

/** 标准正态密度 φ(x) */
export function normalPdf(x: number): number {
  return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
}

/** 标准化后的均值恒为 0 */
export function cltMean(n: number): number {
  void n;
  return 0;
}

/** 标准化后的方差恒为 1 */
export function cltVar(n: number): number {
  void n;
  return 1;
}

/**
 * 标准化和 Z_n 的密度：Irwin–Hall 密度换元并乘雅可比 √(n/12)。
 * n > 12 时交错求和的有效位损失明显，按中心极限定理改用正态近似。
 */
export function irwinHallPdf(z: number, n: number): number {
  const nn = Math.max(1, Math.round(n));
  if (nn > 12) return normalPdf(z); // n 大：正态近似（CLT）
  const scale = Math.sqrt(nn / 12);
  const s = nn / 2 + z * scale;
  if (s <= 0 || s >= nn) return 0;
  let sum = 0;
  const top = Math.floor(s);
  for (let k = 0; k <= top; k += 1) {
    sum += (k % 2 === 0 ? 1 : -1) * choose(nn, k) * (s - k) ** (nn - 1);
  }
  return (sum / factorial(nn - 1)) * scale;
}

/** 两条曲线在采样网格上的最大竖直距离，以及取得它的 z */
export function maxDeviationAt(n: number): { dev: number; z: number } {
  let dev = 0;
  let z = 0;
  for (const g of Z_GRID) {
    const d = Math.abs(irwinHallPdf(g, n) - normalPdf(g));
    if (d > dev) {
      dev = d;
      z = g;
    }
  }
  return { dev, z };
}

/** 第一节：标准化和的密度贴向钟形，暖色竖线量出两条曲线的最大缝隙 */
export const partA: ExplorePart = {
  title: '标准化和逼近钟形',
  intro: '把 n 个 U(0,1) 相加再标准化：密度从一段平顶，一步步长成钟形。',
  seconds: [2.8, 3.6, 3.4],
  captions: [
    '实线是 $Z_n$ 的密度，虚线是标准正态 $\\varphi(z)$；$n=1$ 时实线还是一段平顶。',
    '增加 $n$：中间拱起、肩部抬起，实线开始贴合虚线。',
    '暖色竖线量出两条曲线的最大缝隙 —— 它随 $n$ 增大而缩短。',
  ],
  pauseAtSegments: [0],
  xDomain: [-4.2, 4.2],
  yDomain: [0, 0.46],
  xLabel: '标准化和 z',
  yLabel: '密度',
  param: { label: '变量个数 n', min: 1, max: 12, step: 1, value: 1, format: (v) => String(Math.round(v)) },
  auto: (index, local) => {
    if (index <= 0) return 1;
    if (index === 1) return Math.round(1 + 4 * local);
    return Math.round(5 + 7 * local);
  },
  frame: (u): ExploreFrame => {
    const n = Math.max(1, Math.min(12, Math.round(u)));
    const actual: Array<readonly [number, number]> = Z_GRID.map((z) => [z, irwinHallPdf(z, n)]);
    const normal: Array<readonly [number, number]> = Z_GRID.map((z) => [z, normalPdf(z)]);
    const { dev, z } = maxDeviationAt(n);
    const yTop = Math.max(irwinHallPdf(z, n), normalPdf(z));
    const yBot = Math.min(irwinHallPdf(z, n), normalPdf(z));
    return {
      curves: [
        { fn: actual, color: L, width: 2.8 },
        { fn: normal, color: O, width: 2.2, dash: '6 4' },
      ],
      segments: [
        // 最大缝隙：两条曲线在这一点的竖直距离
        { a: [z, yBot], b: [z, yTop], color: G, width: 2.4 },
        // z=0 的对称轴
        { a: [0, 0], b: [0, 0.42], color: MUTED, width: 1, dash: '3 5' },
      ],
      dots: [{ x: z, y: yTop, color: G, r: 3.4, label: `最大缝隙 ${dev.toFixed(4)}` }],
      notes: [
        { x: z + 0.12, y: (yTop + yBot) / 2, text: `Δ=${dev.toFixed(4)}`, color: G, anchor: 'start' },
        { x: -3.9, y: 0.4, text: `n = ${n}`, color: FG, anchor: 'start' },
        { x: 3.9, y: 0.4, text: 'φ(z)', color: O, anchor: 'end' },
      ],
      values: {
        '变量个数 n': String(n),
        '最大偏差': dev.toFixed(4),
        '偏差位置 z*': z.toFixed(2),
        '峰值密度': irwinHallPdf(0, n).toFixed(3),
      },
    };
  },
  card: {
    title: '中心极限定理',
    formula:
      'Z_n=\\frac{\\sum_{i=1}^n X_i-n/2}{\\sqrt{n/12}}\\;\\xrightarrow{d}\\;N(0,1),\\quad X_i\\sim U(0,1)',
    body: '独立同分布且方差有限时，标准化和依分布收敛到标准正态 —— 收敛的是整条密度曲线。',
  },
  hint: '拖 $n$，看实线从平顶被「磨」成钟形，暖色缝隙越来越短。',
  legend: [
    { color: L, label: 'Z_n 的密度' },
    { color: O, label: '标准正态 φ(z)' },
    { color: G, label: '最大缝隙' },
  ],
};

/** 第二节：最大偏差随 n 下降 —— 收敛有多快，一条曲线说清 */
export const partB: ExplorePart = {
  title: '偏差随 n 下降',
  intro: '把每个 n 的最大缝隙连成一条曲线：n 越大，两条分布贴得越紧。',
  seconds: [2.8, 3.8, 3.2],
  captions: [
    '每个点是一个 n 的「最大缝隙」，把它们连起来就得到这条下降曲线。',
    '前几个 n 落得很快，后面逐渐变缓 —— 收敛是单调的，但不是线性的。',
    '暖色标记指到当前 n：读数给出这一刻的偏差，以及与 n=1 相比缩小了多少倍。',
  ],
  pauseAtSegments: [1],
  xDomain: [0.4, 12.6],
  yDomain: [0, 0.3],
  xLabel: '变量个数 n',
  yLabel: '与正态的最大偏差',
  param: { label: '变量个数 n', min: 1, max: 12, step: 1, value: 6, format: (v) => String(Math.round(v)) },
  auto: (index, local) => (index <= 0 ? 6 : 1 + 11 * local),
  frame: (u): ExploreFrame => {
    const n = Math.max(1, Math.min(12, Math.round(u)));
    const pts: Array<readonly [number, number]> = [];
    for (let k = 1; k <= 12; k += 1) pts.push([k, maxDeviationAt(k).dev]);
    const { dev } = maxDeviationAt(n);
    const base = maxDeviationAt(1).dev;
    return {
      curves: [{ fn: pts, color: L, width: 2.6 }],
      segments: [
        // 当前 n 的竖直标记
        { a: [n, 0], b: [n, dev], color: G, width: 1.6, dash: '4 3' },
      ],
      dots: [
        // 每个整数 n 都标一个小点，表示这是一个离散的取值
        ...Array.from({ length: 12 }, (_, i) => ({ x: i + 1, y: pts[i][1], color: O, r: 2.6 })),
        { x: n, y: dev, color: D, r: 5, label: `n=${n}，偏差 ${dev.toFixed(4)}` },
      ],
      notes: [
        { x: 1.15, y: base + 0.02, text: `n=1 时 ${base.toFixed(3)}`, color: MUTED, anchor: 'start' },
        { x: 11.4, y: Math.max(0.02, maxDeviationAt(12).dev + 0.03), text: 'n=12 已很贴近', color: MUTED, anchor: 'end' },
      ],
      values: {
        '变量个数 n': String(n),
        '最大偏差': dev.toFixed(4),
        '偏差位置 z*': maxDeviationAt(n).z.toFixed(2),
        '比 n=1 缩小': base > 0 ? `${(base / dev).toFixed(1)}×` : '—',
      },
    };
  },
  card: {
    title: '收敛速度',
    formula: '\\sup_{z}\\left|f_{Z_n}(z)-\\varphi(z)\\right|\\longrightarrow 0',
    body: 'n 从 1 到 12，最大偏差从约 0.29 掉到千分之几：曲线形状的收敛可以量化。',
  },
  hint: '拖 $n$，看暖色竖线在下降曲线上滑动，读数给出当前的偏差与缩小倍数。',
  legend: [
    { color: L, label: '最大偏差曲线' },
    { color: D, label: '当前 n' },
    { color: O, label: '各整数 n 的取值' },
  ],
};