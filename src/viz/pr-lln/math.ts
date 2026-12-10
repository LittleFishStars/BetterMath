/**
 * 大数定律 · 纯数学
 *
 * 一句话：试验次数越多，频率越贴近真实概率；偏差按 1/√n 的速度缩小。
 * 用确定性伪随机（固定种子）生成伯努利(p=0.5) 试验：每条路径是一条独立的 LCG 流，
 * 拖动进度条不会抖，也不会因为「按试验序号重新播种」而退化成规律序列。
 */
import type { ExplorePart, ExploreFrame } from '../kit/explore';

const L = 'var(--bm-chart-line)';
const O = 'var(--bm-chart-outline)';
const D = 'var(--bm-chart-dot)';
const G = 'var(--bm-chart-gap)';
const MUTED = 'var(--bm-fg-muted)';

/** 试验次数上限（滑杆范围） */
export const N_MAX = 500;
/** 真实概率 */
export const P_TRUE = 0.5;
/** 平均偏差用的独立路径条数 */
const PATHS = 24;
/** 展示给读者的那一条路径 */
const SHOWN_PATH = 0;

/** 线性同余伪随机（Numerical Recipes 常数），确定性、跨平台一致 */
function nextSeed(seed: number): number {
  return (Math.imul(seed, 1664525) + 1013904223) >>> 0;
}

/**
 * 每条路径的前 k 次试验里成功了多少次（前缀和，索引 0..N_MAX）。
 * 模块加载时算一次：拖动滑杆只做数组切片，不重复采样。
 */
const HIT_PREFIX: readonly Uint16Array[] = (() => {
  const out: Uint16Array[] = [];
  for (let path = 0; path < PATHS; path += 1) {
    const pref = new Uint16Array(N_MAX + 1);
    let s = (Math.imul(path + 1, 2654435761) ^ 0x9e3779b9) >>> 0;
    for (let k = 1; k <= N_MAX; k += 1) {
      s = nextSeed(s);
      pref[k] = pref[k - 1] + (s / 4294967296 < P_TRUE ? 1 : 0);
    }
    out.push(pref);
  }
  return out;
})();

/** 第 n 次试验时的频率 S_n/n（默认展示路径） */
export function frequencyAt(n: number, path = SHOWN_PATH): number {
  const k = Math.max(1, Math.min(N_MAX, Math.round(n)));
  return HIT_PREFIX[path][k] / k;
}

/** 前 n 次试验的频率序列 f_1..f_n */
export function frequencies(n: number, path = SHOWN_PATH): number[] {
  const k = Math.max(1, Math.min(N_MAX, Math.round(n)));
  const pref = HIT_PREFIX[path];
  const out: number[] = [];
  for (let i = 1; i <= k; i += 1) out.push(pref[i] / i);
  return out;
}

/**
 * 多条独立路径的平均偏差 E|f_n − p|（n = 1..N_MAX）。
 * 单条路径的偏差会乱跳；取平均后才是那条干净的 ~0.4/√n 曲线。
 */
const MEAN_DEV: readonly number[] = (() => {
  const sums = new Array<number>(N_MAX + 1).fill(0);
  for (const pref of HIT_PREFIX) {
    for (let i = 1; i <= N_MAX; i += 1) sums[i] += Math.abs(pref[i] / i - P_TRUE);
  }
  return sums.map((s) => s / PATHS);
})();

/** 平均偏差曲线在 n ≤ k 处的点列 */
function meanDeviationPoints(k: number): Array<readonly [number, number]> {
  const out: Array<readonly [number, number]> = [];
  for (let i = 1; i <= k; i += 1) out.push([i, MEAN_DEV[i]]);
  return out;
}

/** 1/√n 参考曲线在 n ≤ k 处的点列 */
function referencePoints(k: number): Array<readonly [number, number]> {
  const out: Array<readonly [number, number]> = [];
  for (let i = 1; i <= k; i += 1) out.push([i, 1 / Math.sqrt(i)]);
  return out;
}

/** 第一节：前 n 次试验的频率折线 + p=0.5 水平虚线，看折线收窄贴近虚线 */
export const partA: ExplorePart = {
  title: '频率围绕概率波动',
  intro: '伯努利试验 p=0.5。次数少时频率上下乱跳，次数多了就收窄贴住 p=0.5 这条虚线。',
  seconds: [3.0, 4.0, 3.2],
  captions: [
    '折线是前 n 次试验的频率 $f_k=S_k/k$，水平虚线标出真实概率 $p=0.5$。',
    'n 增大，折线前段那些大幅摆动被留在左边，右端越走越靠近虚线。',
    '竖直虚线标出第 n 次试验，端点读数就是此刻的频率与偏差。',
  ],
  pauseAtSegments: [1],
  xDomain: [0, N_MAX + 22],
  yDomain: [0, 1],
  xLabel: '试验次数 k',
  yLabel: '频率 f_k',
  param: { label: '试验次数 n', min: 10, max: N_MAX, step: 10, value: 80, format: (v) => String(Math.round(v)) },
  frame: (u): ExploreFrame => {
    const n = Math.max(10, Math.min(N_MAX, Math.round(u)));
    const freqs = frequencies(n, SHOWN_PATH);
    const pts: Array<readonly [number, number]> = freqs.map((v, i) => [i + 1, v]);
    const current = freqs[freqs.length - 1] ?? P_TRUE;
    const dev = Math.abs(current - P_TRUE);
    return {
      curves: [{ fn: pts, color: L, width: 2 }],
      segments: [
        // 真实概率 p=0.5 的水平虚线
        { a: [0, P_TRUE], b: [N_MAX, P_TRUE], color: O, width: 1.8, dash: '6 4' },
        // 当前试验次数的竖直标记
        { a: [n, 0], b: [n, current], color: G, width: 1.4, dash: '4 4' },
      ],
      dots: [{ x: n, y: current, color: D, label: `f=${current.toFixed(3)}`, r: 4.5 }],
      notes: [
        { x: N_MAX * 0.74, y: 0.545, text: 'p = 0.5', color: O, anchor: 'middle' },
        { x: N_MAX * 0.06, y: 0.93, text: '前几次摆动大', color: MUTED, anchor: 'start' },
      ],
      values: {
        '试验次数 n': String(n),
        '当前频率': current.toFixed(3),
        '偏差 |f−p|': dev.toFixed(3),
      },
    };
  },
  card: {
    title: '大数定律',
    formula: '\\frac{S_n}{n}\\xrightarrow{P}p',
    body: '$S_n$ 是 $n$ 次试验中成功的次数：频率不会停在 $p$ 上不动，但偏离 $p$ 的幅度随 $n$ 收敛到 0。',
  },
  hint: '拖 n，看频率折线逐渐收窄、贴住 p=0.5 的虚线。',
  legend: [
    { color: L, label: '频率 f_k' },
    { color: O, label: '真实概率 p=0.5' },
    { color: D, label: '当前频率' },
  ],
};

/** 第二节：|频率−p| 随 n 下降的曲线，叠加 1/√n 参考曲线对比收敛速度 */
export const partB: ExplorePart = {
  title: '偏差按 1/√n 下降',
  intro: '单条路径的偏差会乱跳，取 24 条路径的平均就得到一条干净的下降曲线，量级正好是 1/√n。',
  seconds: [3.0, 4.0, 3.2],
  captions: [
    '实线是 24 条独立路径的平均偏差 $E|f_n-p|$，虚线是 $1/\\sqrt n$ 参考曲线。',
    '两条曲线平行下降：偏差的衰减速度就是 $1/\\sqrt n$ 这一档。',
    '点标出当前 n；读数里的比值稳定在 0.4 附近，正是 $\\sqrt{2/\\pi}\\cdot\\sqrt{p(1-p)}$ 的系数。',
  ],
  pauseAtSegments: [1],
  xDomain: [0, N_MAX + 22],
  yDomain: [0, 0.62],
  xLabel: '试验次数 n',
  yLabel: '偏差 |f_n − p|',
  param: { label: '试验次数 n', min: 10, max: N_MAX, step: 10, value: 80, format: (v) => String(Math.round(v)) },
  frame: (u): ExploreFrame => {
    const n = Math.max(10, Math.min(N_MAX, Math.round(u)));
    const meanDev = MEAN_DEV[n];
    const ref = 1 / Math.sqrt(n);
    return {
      curves: [
        { fn: meanDeviationPoints(n), color: L, width: 2.4 },
        { fn: referencePoints(n), color: O, width: 2, dash: '6 4' },
      ],
      segments: [
        // 当前 n 的竖直标记
        { a: [n, 0], b: [n, Math.max(meanDev, ref)], color: G, width: 1.4, dash: '4 4' },
      ],
      dots: [
        { x: n, y: meanDev, color: D, label: `平均偏差 ${meanDev.toFixed(3)}`, r: 4.5 },
        { x: n, y: ref, color: O, r: 3.5 },
      ],
      notes: [
        { x: N_MAX * 0.42, y: 1 / Math.sqrt(N_MAX * 0.42) + 0.055, text: '1/√n', color: O, anchor: 'middle' },
        { x: N_MAX * 0.05, y: 0.58, text: '两条曲线平行 → 同阶收敛', color: MUTED, anchor: 'start' },
      ],
      values: {
        '试验次数 n': String(n),
        '平均偏差 E|f−p|': meanDev.toFixed(3),
        '参考 1/√n': ref.toFixed(3),
        '比值 (偏差÷参考)': ref > 0 ? (meanDev / ref).toFixed(2) : '—',
      },
    };
  },
  card: {
    title: '收敛速度',
    formula: '\\left|\\frac{S_n}{n}-p\\right|=O\\!\\left(\\frac{1}{\\sqrt n}\\right)',
    body: '平均偏差与 $1/\\sqrt n$ 同阶：$n$ 放大 100 倍，偏差只缩小到 $1/10$。',
  },
  hint: '拖 n，看实线跟着虚线一起下降；比值读数稳定在 0.4 左右。',
  legend: [
    { color: L, label: '平均偏差 E|f_n−p|' },
    { color: O, label: '1/√n 参考' },
    { color: D, label: '当前 n' },
  ],
};