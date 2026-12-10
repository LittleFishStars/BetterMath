/**
 * 大数定律 · 纯数学
 *
 * 频率稳定到概率
 */
import type { ExplorePart } from '../kit/explore';
const L = 'var(--bm-chart-line)';
const O = 'var(--bm-chart-outline)';
const G = 'var(--bm-chart-gap)';

/** 确定性伪随机 */
function rand(seed: number): number {
  let s = seed >>> 0;
  s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
  return s / 4294967296;
}
/** 前 n 次伯努利试验的频率序列 */
export function frequencies(n: number, p = 0.5, seed = 7): number[] {
  const out: number[] = []; let sum = 0;
  for (let i = 1; i <= n; i += 1) { sum += rand(seed + i * 131) < p ? 1 : 0; out.push(sum / i); }
  return out;
}


/** 频率围绕概率波动 */
export const partA: ExplorePart = {
  title: '频率围绕概率波动',
  intro: '试验越多，频率越贴近真实概率。',
  seconds: [3.0, 4.0],
  captions: [
    '前几十次波动很大。',
    '次数上千后，频率稳定在 $p=0.5$ 附近。',
  ],
  xDomain: [0, 600], yDomain: [0, 1],
  xLabel: '试验次数',
  yLabel: '频率',
  param: { label: '试验次数 n', min: 10, max: 600, step: 10, value: 80 },
  frame: (u) => {
    const pts = frequencies(Math.round(u)).map((v, i) => [i + 1, v] as const);
    return { curves: [{ fn: pts, color: L, width: 2 }],
             segments: [{ a: [0, 0.5], b: [u, 0.5], color: G, width: 1.4, dash: '6 4' }],
             values: { 'n': String(Math.round(u)), '频率': frequencies(Math.round(u)).slice(-1)[0].toFixed(3), '偏差': Math.abs(frequencies(Math.round(u)).slice(-1)[0] - 0.5).toFixed(3) } };
  },
  card: {
    title: '大数定律',
    formula: '\\frac{S_n}{n}\\xrightarrow{P}p',
  },
  hint: '拖 n，看频率折线收窄到虚线。',
};

/** 偏差越来越小 */
export const partB: ExplorePart = {
  title: '偏差越来越小',
  intro: '偏离真实概率的幅度随 n 下降。',
  seconds: [3.0, 4.0],
  captions: [
    '频率的波动幅度随 $1/\sqrt n$ 缩小。',
    '这就是「频率稳定到概率」。',
  ],
  xDomain: [0, 600], yDomain: [0, 0.5],
  xLabel: '试验次数',
  yLabel: '偏差',
  param: { label: '试验次数 n', min: 10, max: 600, step: 10, value: 80 },
  frame: (u) => {
    const pts: Array<readonly [number, number]> = [];
    for (let k = 10; k <= Math.round(u); k += 10) pts.push([k, Math.abs(frequencies(k).slice(-1)[0] - 0.5)]);
    const last = pts[pts.length - 1] ?? [u, 0];
    return { curves: [{ fn: pts, color: O, width: 2 }], dots: [{ x: last[0], y: last[1], color: G, label: '偏差' }],
             values: { 'n': String(Math.round(u)), '偏差': last[1].toFixed(3) } };
  },
  card: {
    title: '收敛速度',
    formula: '\\left|\\frac{S_n}{n}-p\\right|=O\\!\\left(\\frac{1}{\\sqrt n}\\right)',
  },
  hint: '拖 n，看偏差整体下降。',
};
