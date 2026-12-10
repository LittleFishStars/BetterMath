/**
 * 第一型曲线积分 · 纯数学
 *
 * 一句话：第一型积分把「密度」沿弧长累加，与绕行方向无关。
 * 半圆 L: x²+y²=a² 上的密度 f=x²+y²=a² 沿弧是常数，于是
 *   ∫_L f ds = a²·(πa) = πa³ —— 弧长一次、密度两次，合起来三次。
 *
 * 画面怎么表达这件事：
 *   · 弧上的小箭头 = 每一点的密度高度 f=a²（长度正比于 a²）
 *   · 虚线轮廓 = 把弧沿外法向推出 f 那么远，它与弧之间的宽度就是密度
 */
import type { ExploreArrow, ExplorePart } from '../kit/explore';
import { smoothstep } from '../kit/anim';

const C = {
  line: 'var(--bm-chart-line)',
  outline: 'var(--bm-chart-outline)',
  dot: 'var(--bm-chart-dot)',
  muted: 'var(--bm-fg-muted)',
} as const;

/** 密度箭头的长度系数：箭头长度 = DENSITY_K · f = DENSITY_K · a² */
const DENSITY_K = 0.22;

/** 弧长 πa */
export function arcLength(a: number): number {
  return Math.PI * a;
}

/** 半圆上 f=x²+y²=a² 的第一型曲线积分 πa³ */
export function lineIntegralFirst(a: number): number {
  return Math.PI * a ** 3;
}

/** 上半圆 x²+y²=a² 的点列：t 从 0 到 π，从 (a,0) 逆时针走到 (-a,0) */
export function semiCircle(a: number, steps = 96): Array<readonly [number, number]> {
  const pts: Array<readonly [number, number]> = [];
  for (let k = 0; k <= steps; k += 1) {
    const t = (k / steps) * Math.PI;
    pts.push([a * Math.cos(t), a * Math.sin(t)]);
  }
  return pts;
}

/** 密度轮廓：把弧沿外法向推出 f=a² 的固定倍数，宽度即密度 */
export function densityProfile(a: number, steps = 96): Array<readonly [number, number]> {
  const r = a + DENSITY_K * a * a;
  const pts: Array<readonly [number, number]> = [];
  for (let k = 0; k <= steps; k += 1) {
    const t = (k / steps) * Math.PI;
    pts.push([r * Math.cos(t), r * Math.sin(t)]);
  }
  return pts;
}

/** 沿弧的密度箭头：从弧上一点沿外法向伸出，长度 = 该点的 f */
export function densityArrows(a: number, count = 8): ExploreArrow[] {
  const lift = DENSITY_K * a * a;
  const out: ExploreArrow[] = [];
  for (let k = 1; k <= count; k += 1) {
    // 错开两端，免得箭头压在底的直径上
    const t = (Math.PI * k) / (count + 1);
    const nx = Math.cos(t);
    const ny = Math.sin(t);
    out.push({
      from: [a * nx, a * ny],
      to: [(a + lift) * nx, (a + lift) * ny],
      color: C.dot,
      width: 1.6,
    });
  }
  return out;
}

/**
 * 三幕里 a 从 lo 连续扫到 hi：每幕各推三分之一，边界处首尾接得上，
 * 画面全程在动（没有静止的一幕），滑杆也不会跳。
 */
const sweep = (lo: number, hi: number, segs: number) => (index: number, local: number): number =>
  lo + (hi - lo) * Math.min(1, (index + smoothstep(0, 1, local)) / segs);

/** 第一节：半圆 + 沿弧的密度 */
export const partA: ExplorePart = {
  title: '半圆与它的密度',
  intro: '路径是半圆 $x^2+y^2=a^2$。每一点都摊着一份密度 $f=x^2+y^2=a^2$，问题是把它沿弧累加。',
  seconds: [3.2, 3.6, 3.0],
  captions: [
    '半圆 $L:x^2+y^2=a^2$ 就是积分路径，$ds$ 是弧上的一小段。',
    '弧外那几支箭头是每一点的密度：长度正比于 $f=x^2+y^2=a^2$，虚线轮廓就是它连成的边。',
    '密度沿弧处处相同，所以 $\int_L f\\,ds=a^2\cdot\pi a=\pi a^3$。',
  ],
  pauseAtSegments: [0, 1],
  xDomain: [-3.15, 3.15],
  yDomain: [-0.62, 3.2],
  xLabel: 'x',
  yLabel: 'y',
  param: { label: '半径 a', min: 0.8, max: 2, step: 0.01, value: 1, format: (v) => v.toFixed(2) },
  auto: sweep(1, 2, 3),
  frame: (a) => ({
    segments: [{ a: [-a, 0], b: [a, 0], color: C.outline, width: 1.4, dash: '5 4' }],
    curves: [
      { fn: semiCircle(a), color: C.line, width: 2.8 },
      { fn: densityProfile(a), color: C.dot, width: 1.8, dash: '6 5' },
    ],
    dots: [{ x: 0, y: 0, color: C.outline, r: 3 }],
    arrows: densityArrows(a),
    notes: [
      { x: -3.05, y: 3.0, text: 'L：上半圆 x²+y²=a²', color: C.muted, anchor: 'start' },
      { x: 3.05, y: 3.0, text: '箭头长 = 密度 f=a²', color: C.muted, anchor: 'end' },
    ],
    values: {
      a: a.toFixed(2),
      '弧长 πa': arcLength(a).toFixed(2),
      '密度 a²': (a * a).toFixed(2),
      '∫f ds': lineIntegralFirst(a).toFixed(2),
    },
  }),
  card: {
    title: '第一型曲线积分（对弧长）',
    formula: '\\int_L f\\,ds=\\int_0^{\\pi}a^2\\cdot a\\,dt=\\pi a^3',
    body: '弧长 $\\pi a$ 只有一次方，密度 $a^2$ 是两次方 —— 乘起来是三次方。',
  },
  hint: '拖 $a$：弧变长、密度箭头一起变高，积分按 $a^3$ 增长。',
  legend: [
    { color: C.line, label: '路径 L（半圆）' },
    { color: C.dot, label: '密度 f=a² 与它的轮廓' },
  ],
};

/** 第二节：积分值随 a 三次增长 */
export const partB: ExplorePart = {
  title: '三次：弧长 × 密度',
  intro: '把上限 a 当横轴，积分值 πa³ 是一条越来越陡的曲线；同图上的 πa 只是一条直线。',
  seconds: [3.0, 3.6, 3.0],
  captions: [
    '把 $a$ 当横轴，积分值 $\\pi a^3$ 是一条越来越陡的曲线。',
    '同一张图上那条浅色直线是弧长 $\\pi a$ —— 它对 $a$ 只有一次方。',
    '多出来的两次方全来自密度 $a^2$：$a^2\\times\\pi a=\\pi a^3$。',
  ],
  pauseAtSegments: [0],
  xDomain: [0, 2.35],
  yDomain: [0, 33],
  xLabel: '半径 a',
  yLabel: '∫f ds',
  param: { label: '半径 a', min: 0.8, max: 2, step: 0.01, value: 1, format: (v) => v.toFixed(2) },
  auto: sweep(1, 2, 3),
  frame: (a) => {
    const value = lineIntegralFirst(a);
    return {
      curves: [
        { fn: (x) => Math.PI * x, from: 0.02, to: 2.18, color: C.outline, width: 1.6, dash: '6 5' },
        { fn: (x) => lineIntegralFirst(x), from: 0.02, to: 2.18, color: C.line, width: 3 },
      ],
      segments: [
        { a: [a, 0], b: [a, value], color: C.outline, width: 1.4, dash: '5 4' },
        { a: [0, value], b: [a, value], color: C.outline, width: 1.4, dash: '5 4' },
      ],
      dots: [{ x: a, y: value, color: C.dot, label: 'πa³', r: 5 }],
      notes: [
        { x: 2.3, y: 8.4, text: '弧长 πa（一次）', color: C.muted, anchor: 'end' },
        { x: 0.1, y: 31, text: '密度 × 弧长 → 三次', color: C.muted, anchor: 'start' },
      ],
      values: {
        a: a.toFixed(2),
        '弧长 πa': arcLength(a).toFixed(2),
        '密度 a²': (a * a).toFixed(2),
        '∫f ds': value.toFixed(2),
      },
    };
  },
  card: {
    title: '三次律',
    formula: '\\int_L (x^2+y^2)\\,ds=\\pi a^3',
    body: '点线是弧长 $\\pi a$；把它按密度 $a^2$ 抬高，就得到三次曲线。',
  },
  hint: '拖 $a$，看点沿三次曲线加速上升，而浅色直线始终平缓。',
  legend: [
    { color: C.line, label: 'πa³（积分值）' },
    { color: C.outline, label: 'πa（弧长，作对照）' },
  ],
};
