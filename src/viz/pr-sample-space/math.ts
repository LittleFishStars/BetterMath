/**
 * 样本空间与事件 · 纯数学
 *
 * 一句话：样本空间 Ω 是全体可能结果，事件是 Ω 的子集；两个矩形窗口的重叠给出交与并。
 */
import type { ExplorePart } from '../kit/explore';

/** Ω 里的一个格点，即一个可能结果 */
export interface Outcome {
  x: number;
  y: number;
}

/** 用左下角与右上角描述的矩形窗口（一个事件） */
export interface Window {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** 有限样本空间：11×9 个等可能格点 */
export const OMEGA: readonly Outcome[] = Array.from({ length: 9 }, (_, j) =>
  Array.from({ length: 11 }, (_, i) => ({ x: i, y: j })),
).flat();

/** 固定事件 B */
export const B_WINDOW: Window = { x0: 6, y0: 2, x1: 10, y1: 6 };

/** 事件 A：随滑杆 u 水平平移的窗口 */
export function aWindow(u: number): Window {
  return { x0: u, y0: 3, x1: u + 4, y1: 7 };
}

/** 格点是否落在窗口内（含边界） */
export function inWindow(p: Outcome, w: Window): boolean {
  return p.x >= w.x0 && p.x <= w.x1 && p.y >= w.y0 && p.y <= w.y1;
}

/** 交集大小：同时落在两个事件里的结果数 */
export function intersectionSize(a: Window, b: Window): number {
  return OMEGA.reduce((sum, p) => sum + (inWindow(p, a) && inWindow(p, b) ? 1 : 0), 0);
}

/** 并集大小：至少落在一个事件里的结果数 */
export function unionSize(a: Window, b: Window): number {
  return OMEGA.reduce((sum, p) => sum + (inWindow(p, a) || inWindow(p, b) ? 1 : 0), 0);
}

const C = {
  line: 'var(--bm-chart-line)',
  dot: 'var(--bm-chart-dot)',
  outline: 'var(--bm-chart-outline)',
  muted: 'var(--bm-fg-muted)',
};

/** 矩形的闭合折线，用于画窗口轮廓 */
const outlinePoints = (w: Window): Array<readonly [number, number]> => [
  [w.x0, w.y0],
  [w.x1, w.y0],
  [w.x1, w.y1],
  [w.x0, w.y1],
  [w.x0, w.y0],
];

const OMEGA_BORDER: Array<readonly [number, number]> = [
  [0, 0], [10, 0], [10, 8], [0, 8], [0, 0],
];

/** 第一节：窗口 A 在 Ω 里移动，看交集出现与变化 */
export const partA: ExplorePart = {
  title: '样本空间与事件',
  intro: '把每个可能结果画成 Ω 里的一个格点，事件就是圈住一片格点的窗口。',
  seconds: [3.0, 4.2],
  captions: [
    '样本空间 $\\Omega$ 是全体结果，事件 $A,B$ 是它的子集；此刻 $A\\cap B=\\varnothing$。',
    '拖动 $A$，交集 $A\\cap B$ 随位置变化，并集 $A\\cup B$ 始终非空。',
  ],
  pauseAtSegments: [0],
  xDomain: [-0.6, 10.6],
  yDomain: [-0.5, 9.2],
  xLabel: '结果编号 i',
  yLabel: '结果编号 j',
  param: { label: '窗口 A 左边界 u', min: 0, max: 6, step: 1, value: 0, format: (v) => String(v) },
  auto: (index, local) => (index === 0 ? 0 : 6 * local),
  frame: (u) => {
    const a = aWindow(u);
    const inter = intersectionSize(a, B_WINDOW);
    const uni = unionSize(a, B_WINDOW);
    const both = OMEGA.filter((p) => inWindow(p, a) && inWindow(p, B_WINDOW));
    return {
      areas: [
        { fn: () => B_WINDOW.y1, from: B_WINDOW.x0, to: B_WINDOW.x1, baseline: B_WINDOW.y0, color: C.outline, opacity: 0.28 },
        { fn: () => a.y1, from: a.x0, to: a.x1, baseline: a.y0, color: C.line, opacity: 0.22 },
      ],
      curves: [
        { fn: OMEGA_BORDER, color: C.muted, width: 1.6, dash: '4 4' },
        { fn: outlinePoints(B_WINDOW), color: C.outline, width: 2, dash: '6 4' },
        { fn: outlinePoints(a), color: C.line, width: 2.4 },
      ],
      dots: [
        ...OMEGA.map((p) => ({ x: p.x, y: p.y, r: 1.8, color: C.muted })),
        ...both.map((p) => ({ x: p.x, y: p.y, r: 4.2, color: C.dot })),
      ],
      notes: [
        { x: 0, y: 8.55, text: 'Ω：全体等可能结果', color: C.muted, anchor: 'start' },
        { x: (a.x0 + a.x1) / 2, y: a.y1 + 0.45, text: 'A', color: C.line },
        { x: (B_WINDOW.x0 + B_WINDOW.x1) / 2, y: B_WINDOW.y1 + 0.45, text: 'B', color: C.outline },
      ],
      values: {
        '|A∩B|': String(inter),
        '|A∪B|': String(uni),
        'A∩B 为空？': inter === 0 ? '是' : '否',
        'A∪B 为空？': uni === 0 ? '是' : '否',
      },
    };
  },
  card: {
    title: '事件就是子集',
    formula: 'A\\subseteq\\Omega,\\qquad B\\subseteq\\Omega',
    body: '两窗口重叠的格点属于 $A\\cap B$；落在任一窗口里的格点属于 $A\\cup B$。',
  },
  hint: '拖 $u$ 右移窗口 A，看交集从空集逐渐长大。',
  legend: [
    { color: C.line, label: '事件 A' },
    { color: C.outline, label: '事件 B' },
    { color: C.dot, label: 'A∩B 的格点' },
  ],
};

/** 第二节：用容斥原理把交集与并集的大小联系起来 */
export const partB: ExplorePart = {
  title: '交集、并集与容斥',
  intro: '把四根柱子数出来：窗口怎么移，|A∩B| 与 |A∪B| 都逃不出容斥原理。',
  seconds: [3.0, 3.8],
  captions: [
    '先数出 $|A|=|B|=25$，交集的大小随 $u$ 改变。',
    '虚线是 $|A|+|B|=50$；并集的高度恰好是它减去交集。',
  ],
  pauseAtSegments: [0],
  xDomain: [-0.8, 3.8],
  yDomain: [0, 56],
  xLabel: '集合',
  yLabel: '结果数',
  param: { label: '窗口 A 左边界 u', min: 0, max: 6, step: 1, value: 0, format: (v) => String(v) },
  auto: (index, local) => (index === 0 ? 0 : 6 * local),
  frame: (u) => {
    const a = aWindow(u);
    const inter = intersectionSize(a, B_WINDOW);
    const uni = unionSize(a, B_WINDOW);
    const bars: Array<{ x: number; y: number; color: string }> = [
      { x: 0, y: 25, color: C.line },
      { x: 1, y: 25, color: C.outline },
      { x: 2, y: inter, color: C.dot },
      { x: 3, y: uni, color: C.line },
    ];
    return {
      curves: bars.map((b) => ({
        fn: [[b.x, 0], [b.x, b.y]] as Array<readonly [number, number]>,
        color: b.color,
        width: 5,
      })),
      segments: [{ a: [1.5, 50], b: [3.5, 50], color: C.outline, width: 1.4, dash: '5 4' }],
      notes: [
        { x: 0, y: 27, text: '|A| = 25', color: C.line },
        { x: 1, y: 27, text: '|B| = 25', color: C.outline },
        { x: 2, y: inter + 2, text: `|A∩B| = ${inter}`, color: C.dot },
        { x: 3, y: uni + 2, text: `|A∪B| = ${uni}`, color: C.line },
        { x: 2.5, y: 52, text: '|A| + |B| = 50', color: C.outline },
      ],
      values: {
        '|A∩B|': String(inter),
        '|A∪B|': String(uni),
        '|A|+|B|−|A∩B|': String(50 - inter),
      },
    };
  },
  card: {
    title: '容斥原理',
    formula: '|A\\cup B|=|A|+|B|-|A\\cap B|',
    body: '若 $A\\cap B=\\varnothing$，则 $|A\\cup B|=|A|+|B|$；对应概率有 $P(A\\cup B)=P(A)+P(B)$。',
  },
  hint: '拖 $u$ 右移窗口 A，看交集柱升高、并集柱降低。',
  legend: [
    { color: C.line, label: '|A| 与 |A∪B|' },
    { color: C.outline, label: '|B| 与参照线' },
    { color: C.dot, label: '|A∩B|' },
  ],
};
