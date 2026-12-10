/**
 * 第一型曲面积分 · 纯数学
 *
 * 一句话：第一型曲面积分只累加「面积」，与选哪一侧无关。
 * 密度取 1 时它就是曲面面积；半径 R 的球面面积为 4πR²。
 *
 * 画面怎么表达这件事：
 *   · 大圆 + 一条透视用的椭圆 = 一个球
 *   · 从球心指向球面的箭头 = 该点的外法向（法向朝外，但积分不问朝哪侧）
 */
import type { ExploreArrow, ExplorePart } from '../kit/explore';
import { smoothstep } from '../kit/anim';

const C = {
  line: 'var(--bm-chart-line)',
  outline: 'var(--bm-chart-outline)',
  dot: 'var(--bm-chart-dot)',
  muted: 'var(--bm-fg-muted)',
} as const;

/** 球面面积 4πR² */
export function sphereArea(R: number): number {
  return 4 * Math.PI * R * R;
}

/** 密度取 1 时的第一型曲面积分：等于面积 */
export function surfaceFirst(R: number): number {
  return sphereArea(R);
}

/** 大圆（球面的轮廓） */
export function greatCircle(R: number, steps = 96): Array<readonly [number, number]> {
  const pts: Array<readonly [number, number]> = [];
  for (let k = 0; k <= steps; k += 1) {
    const t = (k / steps) * 2 * Math.PI;
    pts.push([R * Math.cos(t), R * Math.sin(t)]);
  }
  return pts;
}

/** 透视用的「赤道」椭圆：把球画成一个立体的样子 */
export function equator(R: number, steps = 96): Array<readonly [number, number]> {
  const pts: Array<readonly [number, number]> = [];
  for (let k = 0; k <= steps; k += 1) {
    const t = (k / steps) * 2 * Math.PI;
    pts.push([R * Math.cos(t), 0.32 * R * Math.sin(t)]);
  }
  return pts;
}

/** 从球心指向球面的法向箭头（球面上外法向就是半径方向） */
export function normalArrows(R: number, count = 8): ExploreArrow[] {
  const out: ExploreArrow[] = [];
  for (let k = 0; k < count; k += 1) {
    const t = (2 * Math.PI * k) / count;
    out.push({
      from: [0, 0],
      to: [0.94 * R * Math.cos(t), 0.94 * R * Math.sin(t)],
      color: C.dot,
      width: 1.6,
    });
  }
  return out;
}

/**
 * 三幕里 R 从 lo 连续扫到 hi：每幕各推三分之一，边界处首尾接得上，
 * 画面全程在动（没有静止的一幕），滑杆也不会跳。
 */
const sweep = (lo: number, hi: number, segs: number) => (index: number, local: number): number =>
  lo + (hi - lo) * Math.min(1, (index + smoothstep(0, 1, local)) / segs);

/** 第一节：球面 + 法向箭头 */
export const partA: ExplorePart = {
  title: '球面与它的法向',
  intro: '半径 $R$ 的球面，从球心指向球面每一处的箭头都是外法向。第一型积分只问面积，不问朝哪一侧。',
  seconds: [3.2, 3.8, 3.0],
  captions: [
    '半径 $R$ 的球：外面那圈是大圆，里面那条椭圆是赤道的透视。',
    '从球心指向球面的箭头就是外法向 $n$ —— 它处处垂直于曲面。',
    '第一型积分只累加面积；密度取 $1$ 时，$\\iint_S dS=4\\pi R^2$。',
  ],
  pauseAtSegments: [0, 1],
  xDomain: [-3.63, 3.63],
  yDomain: [-2.2, 2.2],
  xLabel: 'x',
  yLabel: 'y',
  param: { label: '半径 R', min: 0.8, max: 2, step: 0.01, value: 1, format: (v) => v.toFixed(2) },
  auto: sweep(1, 2, 3),
  frame: (R) => ({
    curves: [
      { fn: greatCircle(R), color: C.line, width: 2.6 },
      { fn: equator(R), color: C.outline, width: 1.6, dash: '6 5' },
    ],
    dots: [{ x: 0, y: 0, color: C.outline, r: 3 }],
    arrows: normalArrows(R),
    notes: [
      { x: -3.5, y: 1.95, text: '球面 S：半径 R', color: C.muted, anchor: 'start' },
      { x: 3.5, y: 1.95, text: '箭头 = 外法向 n', color: C.muted, anchor: 'end' },
    ],
    values: {
      R: R.toFixed(2),
      '球面积 4πR²': sphereArea(R).toFixed(2),
      '大圆 2πR': (2 * Math.PI * R).toFixed(2),
    },
  }),
  card: {
    title: '第一型曲面积分（对面积）',
    formula: '\\iint_S f\\,dS=\\iint_S 1\\,dS=4\\pi R^2',
    body: '被积的是「面积元 $dS$」，不带方向；所以翻到哪一侧都不影响结果。',
  },
  hint: '拖 $R$：球和法向箭头一起长大，面积按 $R^2$ 增长。',
  legend: [
    { color: C.line, label: '球面 S（大圆）' },
    { color: C.dot, label: '外法向（半径方向）' },
  ],
};

/** 第二节：面积随 R 平方增长 */
export const partB: ExplorePart = {
  title: '面积按平方增长',
  intro: '横轴是 R：面积 4πR² 是抛物线，而大圆周长 2πR 只是一条直线。',
  seconds: [3.0, 3.6, 3.0],
  captions: [
    '把 $R$ 当横轴，球面积 $4\\pi R^2$ 是一条抛物线。',
    '半径翻倍，面积变四倍；而大圆周长 $2\\pi R$ 只翻一倍。',
    '所以第一型曲面积分与侧无关，只与曲面本身有多大有关。',
  ],
  pauseAtSegments: [0],
  xDomain: [0, 2.3],
  yDomain: [0, 54],
  xLabel: '半径 R',
  yLabel: '面积',
  param: { label: '半径 R', min: 0.8, max: 2, step: 0.01, value: 1, format: (v) => v.toFixed(2) },
  auto: sweep(1, 2, 3),
  frame: (R) => {
    const value = sphereArea(R);
    return {
      curves: [
        { fn: (x) => 2 * Math.PI * x, from: 0.02, to: 2.15, color: C.outline, width: 1.6, dash: '6 5' },
        { fn: (x) => sphereArea(x), from: 0.02, to: 2.15, color: C.line, width: 3 },
      ],
      segments: [
        { a: [R, 0], b: [R, value], color: C.outline, width: 1.4, dash: '5 4' },
        { a: [0, value], b: [R, value], color: C.outline, width: 1.4, dash: '5 4' },
      ],
      dots: [{ x: R, y: value, color: C.dot, label: '4πR²', r: 5 }],
      notes: [
        { x: 2.25, y: 47, text: '面积 4πR²（二次）', color: C.muted, anchor: 'end' },
        { x: 2.25, y: 16, text: '大圆 2πR（一次）', color: C.muted, anchor: 'end' },
      ],
      values: {
        R: R.toFixed(2),
        '球面积 4πR²': value.toFixed(2),
        '大圆 2πR': (2 * Math.PI * R).toFixed(2),
      },
    };
  },
  card: {
    title: '平方律',
    formula: 'S=4\\pi R^2',
    body: '面积是「长度 × 长度」，所以半径放大 $k$ 倍，面积放大 $k^2$ 倍。',
  },
  hint: '拖 $R$，看点沿抛物线上升，浅色直线始终低平。',
  legend: [
    { color: C.line, label: '球面积 4πR²' },
    { color: C.outline, label: '大圆周长 2πR（对照）' },
  ],
};
