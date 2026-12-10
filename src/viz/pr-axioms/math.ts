/**
 * 概率的公理与加法公式 · 纯数学
 *
 * 一句话：概率是「面积」——Ω 的面积是 1，事件占多少面积就是多少概率。
 * 互斥时两块不重叠，直接相加；相交时重叠部分被算了两次，要减掉一次。
 */
import type { ExplorePart, ExploreFrame } from '../kit/explore';

const L = 'var(--bm-chart-line)';
const O = 'var(--bm-chart-outline)';
const D = 'var(--bm-chart-dot)';
const G = 'var(--bm-chart-gap)';

/** Ω 这块画布的几何：左下 (0,0)，边长 1 */
const OMEGA = { x: 0, y: 0, w: 1, h: 1 };

/** 事件 A 的矩形：宽 pa，高占满（这样面积恰好 = pa） */
function rectA(pa: number): { x: number; y: number; w: number; h: number } {
  return { x: OMEGA.x, y: OMEGA.y, w: pa, h: OMEGA.h };
}

/** 互斥时并 = 两块面积之和 */
export function unionDisjoint(a: number, b: number): number {
  return a + b;
}

/** 一般情形：减去一次重叠 */
export function unionGeneral(a: number, b: number, inter: number): number {
  return a + b - inter;
}

/** 把一块矩形变成 Plot 能画的闭合点列 */
function asRect(r: { x: number; y: number; w: number; h: number }) {
  return r;
}

/** 第一节：互斥 —— 两块不重叠，面积直接相加 */
export const partDisjoint: ExplorePart = {
  title: '互斥：两块不重叠',
  intro: '把 Ω 看成面积 1 的正方形，事件就是里面的一块。互斥意味着两块不重叠。',
  seconds: [3.0, 4.0, 3.0],
  captions: [
    '整个正方形是 Ω，面积 1；A 是左边那条，宽就是 $P(A)$。',
    'B 在 A 右边，两块**不重叠** —— 这就是互斥。',
    '并集的面积 = 两块面积相加，正好是 $P(A)+P(B)$。',
  ],
  pauseAtSegments: [1],
  xDomain: [-0.08, 1.62],
  yDomain: [-0.08, 1.12],
  xLabel: '',
  yLabel: '',
  param: {
    label: 'P(A)',
    min: 0.05,
    max: 0.9,
    step: 0.01,
    value: 0.35,
    format: (v) => v.toFixed(2),
  },
  frame: (u): ExploreFrame => {
    const pb = 0.3;
    const a = rectA(u);
    // B 紧贴 A 右边，互不重叠
    const b = { x: u, y: 0, w: pb, h: 1 };
    return {
      rects: [
        { ...OMEGA, color: O, opacity: 0.12, fill: true },
        { ...asRect(a), color: L, opacity: 0.55, fill: true },
        { ...asRect(b), color: D, opacity: 0.55, fill: true },
      ],
      notes: [
        { x: u / 2, y: 0.5, text: 'A', color: 'var(--bm-fg-default)' },
        { x: u + pb / 2, y: 0.5, text: 'B', color: 'var(--bm-fg-default)' },
        { x: 0.5, y: -0.06, text: 'Ω（面积 1）', color: 'var(--bm-fg-muted)', anchor: 'start' },
      ],
      values: {
        'P(A)': u.toFixed(2),
        'P(B)': pb.toFixed(2),
        'P(A∪B)': unionDisjoint(u, pb).toFixed(2),
        '重叠面积': '0.00',
      },
    };
  },
  card: {
    title: '互斥时的加法公式',
    formula: 'A\\cap B=\\varnothing\\;\\Rightarrow\\;P(A\\cup B)=P(A)+P(B)',
  },
  hint: '拖 $P(A)$，看 A 变宽、B 跟着右移，两块始终不重叠。',
  legend: [
    { color: L, label: '事件 A' },
    { color: D, label: '事件 B' },
  ],
};

/** 第二节：相交 —— 重叠被算了两次，要减掉 */
export const partOverlap: ExplorePart = {
  title: '相交：重叠要减一次',
  intro: 'A、B 现在共享一条带子。直接相加会把这条带子算两次。',
  seconds: [3.0, 4.0, 3.0],
  captions: [
    'A 仍是宽 $P(A)$ 的整条，B 从 A 内部「借」走一条高为 $P(A\\cap B)$ 的带。',
    '中间那条深色是重叠部分 —— 它被 A 和 B 各算了一次。',
    '并集 = 相加再减一次重叠，这就是容斥原理。',
  ],
  pauseAtSegments: [1],
  xDomain: [-0.08, 1.12],
  yDomain: [-0.08, 1.12],
  param: {
    label: 'P(A∩B)',
    min: 0,
    max: 0.28,
    step: 0.01,
    value: 0.12,
    format: (v) => v.toFixed(2),
  },
  frame: (u): ExploreFrame => {
    // 设计（Ω = 1×1 正方形，面积 1）：
    //   A = 左竖条：x∈[0, pa]，高 1          → 面积 pa
    //   B = 右竖条：x∈[pa-overlap, pa-overlap+pb]，高 1 → 面积 pb
    //   两竖条相交的带：x∈[pa-overlap, pa]，宽 overlap、高 1
    //   → 重叠面积 = overlap = u（滑杆直接控制它）
    const pa = 0.55;
    const pb = 0.5;
    const overlap = Math.min(u, Math.min(pa, pb) * 0.85);
    const bX = pa - overlap;
    const a = { x: 0, y: 0, w: pa, h: 1 };
    const b = { x: bX, y: 0, w: pb, h: 1 };
    const band = { x: bX, y: 0, w: overlap, h: 1 };
    return {
      rects: [
        { ...OMEGA, color: O, opacity: 0.1, fill: true },
        { ...asRect(a), color: L, opacity: 0.42, fill: true },
        { ...asRect(b), color: D, opacity: 0.42, fill: true },
        // 重叠带：暖色，明确标出「被算了两次」的那块
        { ...asRect(band), color: G, opacity: 0.65, fill: true },
      ],
      notes: [
        { x: (bX) / 2, y: 0.5, text: 'A', color: 'var(--bm-fg-default)' },
        { x: pa + (pb - overlap) / 2, y: 0.5, text: 'B', color: 'var(--bm-fg-default)' },
        { x: bX + overlap / 2, y: -0.07, text: 'A∩B', color: G, anchor: 'middle' },
      ],
      values: {
        'P(A)': pa.toFixed(2),
        'P(B)': pb.toFixed(2),
        'P(A∩B)': overlap.toFixed(2),
        'P(A∪B)': unionGeneral(pa, pb, overlap).toFixed(2),
        '直接相加': (pa + pb).toFixed(2),
      },
    };
  },
  card: {
    title: '容斥原理',
    formula: 'P(A\\cup B)=P(A)+P(B)-P(A\\cap B)',
    body: '「直接相加」那一栏比并集大出的部分，正是被算了两次的重叠。',
  },
  hint: '拖 $P(A\\cap B)$，看深色带子变宽、「直接相加」与并集的差随之变大。',
  legend: [
    { color: L, label: 'A 独有' },
    { color: D, label: 'B 独有' },
    { color: G, label: '重叠 A∩B' },
  ],
};
