/**
 * 样本空间与事件 · 纯数学
 *
 * 一句话：Ω 是一个大方框，事件是里面的矩形；交集是两块的重叠，并集是它们盖住的全部区域，
 * 补集是没被盖住的部分。均匀分布下「面积 = 概率」，所以数格子就是算概率。
 *
 * 格子约定：每个结果占一个 1×1 的格子，格子中心落在整数坐标上。
 * 于是 Ω 的矩形是 [-0.5,10.5]×[-0.5,8.5]，面积 11×9 = 99 = 结果总数，
 * 任何事件的矩形面积都恰好等于它包含的结果数。
 */
import type { ExplorePart, ExploreFrame } from '../kit/explore';

const L = 'var(--bm-chart-line)';
const O = 'var(--bm-chart-outline)';
const D = 'var(--bm-chart-dot)';
const G = 'var(--bm-chart-gap)';
const MUTED = 'var(--bm-fg-muted)';
const FG = 'var(--bm-fg-default)';

/** Ω 的格子数 */
export const OMEGA_W = 11;
export const OMEGA_H = 9;
/** 结果总数 */
export const OMEGA_SIZE = OMEGA_W * OMEGA_H;

/** 事件 A 的格子尺寸（5×5 = 25 个结果） */
export const A_W = 5;
export const A_H = 5;
/** 事件 B 的格子尺寸 */
export const B_W = 5;
export const B_H = 5;

/** 事件 A：随滑杆 u 水平平移；行区间固定 j = 3..7 */
export function aWindow(u: number): { x0: number; y0: number; x1: number; y1: number } {
  return { x0: u, y0: 3, x1: u + A_W - 1, y1: 3 + A_H - 1 };
}

/** 事件 B：固定在右侧 */
export function bWindow(): { x0: number; y0: number; x1: number; y1: number } {
  return { x0: 5, y0: 2, x1: 5 + B_W - 1, y1: 2 + B_H - 1 };
}

/** A∩B 的格子宽度（以格子为单位，随 u 连续变化） */
export function overlapWidth(u: number): number {
  const a = aWindow(u);
  const b = bWindow();
  return Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) + 1);
}

/** A∩B 的格子高度 */
export function overlapHeight(): number {
  const a = aWindow(0);
  const b = bWindow();
  return Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) + 1);
}

/** |A∩B|：重叠区域的结果数 = 重叠矩形的面积 */
export function intersectionSize(u: number): number {
  return overlapWidth(u) * overlapHeight();
}

/** |A∪B|：容斥 —— 两块之和减去被算了两次的重叠 */
export function unionSize(u: number): number {
  return A_W * A_H + B_W * B_H - intersectionSize(u);
}

/** |(A∪B)ᶜ|：没被 A、B 盖住的结果数 */
export function complementSize(u: number): number {
  return OMEGA_SIZE - unionSize(u);
}

/** 一个「格子窗口」对应的屏幕矩形（含 ±0.5 的格子边距） */
function toRect(
  w: { x0: number; y0: number; x1: number; y1: number },
): { x: number; y: number; w: number; h: number } {
  return { x: w.x0 - 0.5, y: w.y0 - 0.5, w: w.x1 - w.x0 + 1, h: w.y1 - w.y0 + 1 };
}

/** Ω 的矩形 */
const OMEGA_RECT = { x: -0.5, y: -0.5, w: OMEGA_W, h: OMEGA_H };

/** A 的补集：Ω 去掉 A 之后剩下的四条带子（精确分解，不重不漏） */
function complementStrips(u: number): Array<{ x: number; y: number; w: number; h: number }> {
  const a = toRect(aWindow(u));
  const ox = OMEGA_RECT.x;
  const oy = OMEGA_RECT.y;
  const or = OMEGA_RECT.x + OMEGA_RECT.w;
  const ot = OMEGA_RECT.y + OMEGA_RECT.h;
  const out: Array<{ x: number; y: number; w: number; h: number }> = [];
  if (a.x > ox) out.push({ x: ox, y: oy, w: a.x - ox, h: OMEGA_RECT.h });
  if (a.x + a.w < or) out.push({ x: a.x + a.w, y: oy, w: or - (a.x + a.w), h: OMEGA_RECT.h });
  if (a.y > oy) out.push({ x: a.x, y: oy, w: a.w, h: a.y - oy });
  if (a.y + a.h < ot) out.push({ x: a.x, y: a.y + a.h, w: a.w, h: ot - (a.y + a.h) });
  return out;
}

/** 第一节：Ω 大方框 + 事件 A、B + 交集 + 补集带，展示交/并/补的区域关系 */
export const partA: ExplorePart = {
  title: '样本空间与事件',
  intro: '大方框是样本空间 Ω。里面两个矩形是事件 A 与 B：重叠处是交集，两块盖住的总区域是并集，没盖住的是补集。',
  seconds: [3.2, 4.2, 3.4],
  captions: [
    '大方框是 $\\Omega$，11×9 个格子共 99 个结果；虚线圈出的矩形是事件 $A$ 与 $B$。',
    '拖动 $A$：两块矩形的重叠长成暖色区域，那就是交集 $A\\cap B$。',
    '两块盖住的全部区域是并集 $A\\cup B$；剩下没被盖住的浅带是补集 $(A\\cup B)^{\\complement}$。',
  ],
  pauseAtSegments: [1],
  xDomain: [-1.4, 11.4],
  yDomain: [-1.4, 9.6],
  xLabel: '结果编号 i',
  yLabel: '结果编号 j',
  param: { label: '窗口 A 左边界 u', min: 0, max: 6, step: 0.05, value: 0, format: (v) => v.toFixed(2) },
  auto: (index, local) => (index === 0 ? 0 : 6 * local),
  frame: (u): ExploreFrame => {
    const A = toRect(aWindow(u));
    const B = toRect(bWindow());
    const inter = intersectionSize(u);
    const uni = unionSize(u);
    const a = aWindow(u);
    const b = bWindow();
    // 交集矩形：两块重叠的那部分
    const ix0 = Math.max(a.x0, b.x0) - 0.5;
    const ix1 = Math.min(a.x1, b.x1) + 0.5;
    const iy0 = Math.max(a.y0, b.y0) - 0.5;
    const iy1 = Math.min(a.y1, b.y1) + 0.5;
    const hasInter = ix1 > ix0 && iy1 > iy0;
    return {
      rects: [
        // Ω：大方框
        { ...OMEGA_RECT, color: O, opacity: 0.07, fill: true },
        // Aᶜ：四条浅带（精确分解）
        ...complementStrips(u).map((r) => ({ ...r, color: MUTED, opacity: 0.05, fill: true, dash: '2 6' })),
        // 事件 A
        { ...A, color: L, opacity: 0.3, fill: true },
        // 事件 B
        { ...B, color: D, opacity: 0.24, fill: true },
        // 交集：强调，压在最上面
        ...(hasInter
          ? [{ x: ix0, y: iy0, w: ix1 - ix0, h: iy1 - iy0, color: G, opacity: 0.5, fill: true }]
          : []),
      ],
      notes: [
        { x: -0.5, y: 8.85, text: 'Ω：99 个结果（面积 = 结果数）', color: MUTED, anchor: 'start' },
        { x: A.x + A.w / 2, y: A.y + A.h + 0.35, text: 'A', color: L, anchor: 'middle' },
        { x: B.x + B.w / 2, y: B.y - 0.55, text: 'B', color: D, anchor: 'middle' },
        ...(hasInter && inter > 0
          ? [{ x: (ix0 + ix1) / 2, y: (iy0 + iy1) / 2, text: 'A∩B', color: FG, anchor: 'middle' as const }]
          : []),
        { x: 0.5, y: -0.95, text: '浅带 = Aᶜ', color: MUTED, anchor: 'start' },
        { x: 10.4, y: 8.6, text: `(A∪B)ᶜ = ${complementSize(u)}`, color: MUTED, anchor: 'end' },
      ],
      values: {
        '|Ω|': String(OMEGA_SIZE),
        '|A|': String(A_W * A_H),
        '|A∩B|': String(inter),
        '|A∪B|': String(uni),
        '|(A∪B)ᶜ|': String(complementSize(u)),
      },
    };
  },
  card: {
    title: '事件就是子集',
    formula: 'A\\subseteq\\Omega,\\qquad B\\subseteq\\Omega',
    body: '均匀分布下面积就是概率：$|A\\cap B|$ 是重叠的格子数，$|A\\cup B|$ 是两块盖住的格子数。',
  },
  hint: '拖 $u$ 让窗口 A 右移：交集先变成空集，再长成暖色区域。',
  legend: [
    { color: L, label: '事件 A' },
    { color: D, label: '事件 B' },
    { color: G, label: '交集 A∩B' },
    { color: MUTED, label: '补集 Aᶜ' },
  ],
};

/** 第二节：|A∩B| 与 |A∪B| 随 A 位置变化的曲线 */
export const partB: ExplorePart = {
  title: '交集与并集随位置变化',
  intro: '把窗口 A 左边界 u 当横轴：交集随重叠增大，并集始终等于两块之和减去交集。',
  seconds: [3.2, 4.2, 3.4],
  captions: [
    '横轴是 A 的左边界 $u$，两条曲线分别是 $|A\\cap B|$ 与 $|A\\cup B|$。',
    '水平虚线是 $|A|+|B|=50$；并集曲线正好在它下方，差多少就是交集。',
    '暖色竖线量出被重复计算的重叠：$|A|+|B|-|A\\cup B|=|A\\cap B|$，这就是容斥原理。',
  ],
  pauseAtSegments: [1],
  xDomain: [-0.2, 6.4],
  yDomain: [0, 56],
  xLabel: '窗口 A 左边界 u',
  yLabel: '结果数',
  param: { label: '窗口 A 左边界 u', min: 0, max: 6, step: 0.05, value: 0, format: (v) => v.toFixed(2) },
  auto: (index, local) => (index === 0 ? 0 : 6 * local),
  frame: (u): ExploreFrame => {
    const inter = intersectionSize(u);
    const uni = unionSize(u);
    const total = A_W * A_H + B_W * B_H;
    const interPts: Array<readonly [number, number]> = [];
    const unionPts: Array<readonly [number, number]> = [];
    for (let k = 0; k <= 6.0001; k += 0.1) {
      const t = Math.min(6, k);
      interPts.push([t, intersectionSize(t)]);
      unionPts.push([t, unionSize(t)]);
    }
    return {
      curves: [
        { fn: unionPts, color: L, width: 2.6 },
        { fn: interPts, color: D, width: 2.6 },
        // |A|+|B| 的常数参照
        { fn: (_x) => total, from: 0, to: 6, color: O, width: 1.6, dash: '6 4' },
      ],
      segments: [
        // 被重复计算的重叠：从并集拉到 |A|+|B|
        { a: [u, uni], b: [u, total], color: G, width: 2.2, dash: '4 3' },
      ],
      dots: [
        { x: u, y: uni, color: L, label: `|A∪B|=${uni}`, r: 4 },
        { x: u, y: inter, color: D, label: `|A∩B|=${inter}`, r: 4 },
      ],
      notes: [
        { x: 3.1, y: total + 1.6, text: '|A|+|B| = 50', color: O, anchor: 'middle' },
        { x: u + 0.12, y: (uni + total) / 2, text: `重叠 ${inter}`, color: G, anchor: 'start' },
      ],
      values: {
        '|A∩B|': String(inter),
        '|A∪B|': String(uni),
        '|A|+|B|': String(total),
        '|A|+|B|−|A∪B|': String(total - uni),
      },
    };
  },
  card: {
    title: '容斥原理',
    formula: '|A\\cup B|=|A|+|B|-|A\\cap B|',
    body: '并集曲线与 $|A|+|B|$ 之间的那道落差，宽度恰好是交集 —— 它被两块各数了一次。',
  },
  hint: '拖 $u$：交集曲线先平在 0，进入重叠区后拱起；并集曲线同步下降。',
  legend: [
    { color: L, label: '|A∪B|' },
    { color: D, label: '|A∩B|' },
    { color: O, label: '|A|+|B| = 50' },
    { color: G, label: '被重复计算的重叠' },
  ],
};