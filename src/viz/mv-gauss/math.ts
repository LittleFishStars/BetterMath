/**
 * 高斯公式 · 纯数学
 *
 * 一句话：穿过闭曲面的通量，等于里面「散度」的体积分。
 * 场 F=(x,y,z) 的散度 ∂x/∂x+∂y/∂y+∂z/∂z = 3 是常数，于是
 *   ∯_S F·n dS = 3 · (4/3)πR³ = 4πR³.
 *
 * 画面怎么表达这件事：
 *   · 球截面 + 从球心向外辐射的箭头 = 内部处处有「源」（散度的含义）
 *   · 第二节：通量随 R 走三次曲线，比面积曲线陡得多
 */
import type { ExploreArrow, ExplorePart } from '../kit/explore';
import { smoothstep } from '../kit/anim';

const C = {
  line: 'var(--bm-chart-line)',
  outline: 'var(--bm-chart-outline)',
  dot: 'var(--bm-chart-dot)',
  muted: 'var(--bm-fg-muted)',
} as const;

/** 散度 ∇·F，对 F=(x,y,z) 恒等于 3 */
export function divergence(): number {
  return 3;
}

/** 球体积 4πR³/3 */
export function sphereVolume(R: number): number {
  return (4 / 3) * Math.PI * R ** 3;
}

/** 通量 = 散度 × 体积 = 4πR³ */
export function gaussFlux(R: number): number {
  return divergence() * sphereVolume(R);
}

/** 球截面（大圆）的点列 */
export function sphereSection(R: number, steps = 96): Array<readonly [number, number]> {
  const pts: Array<readonly [number, number]> = [];
  for (let k = 0; k <= steps; k += 1) {
    const t = (k / steps) * 2 * Math.PI;
    pts.push([R * Math.cos(t), R * Math.sin(t)]);
  }
  return pts;
}

/** 透视用的「赤道」椭圆 */
export function equator(R: number, steps = 96): Array<readonly [number, number]> {
  const pts: Array<readonly [number, number]> = [];
  for (let k = 0; k <= steps; k += 1) {
    const t = (k / steps) * 2 * Math.PI;
    pts.push([R * Math.cos(t), 0.32 * R * Math.sin(t)]);
  }
  return pts;
}

/**
 * 从球心向外辐射的箭头：这就是 Nabla·F=3 的画面 ——
 * 每一点都在往外「冒」流量，球内处处是源。
 */
export function sourceArrows(R: number, count = 10): ExploreArrow[] {
  const out: ExploreArrow[] = [];
  for (let k = 0; k < count; k += 1) {
    const t = (2 * Math.PI * k) / count + 0.28;
    const nx = Math.cos(t);
    const ny = Math.sin(t);
    out.push({
      from: [0.14 * R * nx, 0.14 * R * ny],
      to: [0.93 * R * nx, 0.93 * R * ny],
      color: C.dot,
      width: 1.7,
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

/** 第一节：球 + 散度源，通量为正 */
export const partA: ExplorePart = {
  title: '球里的源',
  intro: '把球剖开：球面是边界，从球心向外辐射的箭头就是场 $\\mathbf F=(x,y,z)$。每一点都在往外冒流量。',
  seconds: [3.2, 3.8, 3.0],
  captions: [
    '球截面加上赤道的透视，就是一个半径为 $R$ 的球。',
    '从内部向外辐射的箭头是场 $\\mathbf F=(x,y,z)$：散度 $\\nabla\\cdot\\mathbf F=1+1+1=3$，每一点都在冒流量。',
    '把这些源加满整个球：通量 $=3\\times\\frac43\\pi R^3=4\\pi R^3$。',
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
      { fn: sphereSection(R), color: C.line, width: 2.6 },
      { fn: equator(R), color: C.outline, width: 1.6, dash: '6 5' },
    ],
    arrows: sourceArrows(R),
    notes: [
      { x: -3.5, y: 1.95, text: 'F = (x, y, z)，∇·F = 3', color: C.muted, anchor: 'start' },
      { x: 3.5, y: 1.95, text: '箭头 = 内部的源', color: C.muted, anchor: 'end' },
    ],
    values: {
      R: R.toFixed(2),
      '体积 4πR³/3': sphereVolume(R).toFixed(2),
      '散度': divergence().toFixed(0),
      '通量 4πR³': gaussFlux(R).toFixed(2),
    },
  }),
  card: {
    title: '高斯公式',
    formula:
      '\\oiint_S \\mathbf F\\cdot\\mathbf n\\,dS=\\iiint_\\Omega \\nabla\\cdot\\mathbf F\\,dV=3\\cdot\\tfrac43\\pi R^3=4\\pi R^3',
    body: '左边只看得见球面，右边只看得见球内 —— 两边算的是同一个通量。',
  },
  hint: '拖 $R$：球变大、源变多，通量按 $R^3$ 增长。',
  legend: [
    { color: C.line, label: '闭曲面 S（球面）' },
    { color: C.dot, label: '内部散度源 F' },
  ],
};

/** 第二节：通量随 R 三次增长 */
export const partB: ExplorePart = {
  title: '通量 = 散度 × 体积',
  intro: '横轴是 R：通量 4πR³ 是三次曲线；同图上的 4πR²（面积）明显更平。',
  seconds: [3.0, 3.8, 3.0],
  captions: [
    '把 $R$ 当横轴，通量 $4\\pi R^3$ 是一条陡峭的三次曲线。',
    '同一张图上的浅色曲线是球面积 $4\\pi R^2$ —— 通量比它多一次方。',
    '$R=2$ 时通量 $4\\pi\\cdot 8\\approx 100.5$，正好是 $R=1$ 时的八倍。',
  ],
  pauseAtSegments: [0],
  xDomain: [0, 2.3],
  yDomain: [0, 115],
  xLabel: '半径 R',
  yLabel: '通量',
  param: { label: '半径 R', min: 0.8, max: 2, step: 0.01, value: 1, format: (v) => v.toFixed(2) },
  auto: sweep(1, 2, 3),
  frame: (R) => {
    const value = gaussFlux(R);
    return {
      curves: [
        { fn: (x) => 4 * Math.PI * x * x, from: 0.02, to: 2.15, color: C.outline, width: 1.6, dash: '6 5' },
        { fn: (x) => gaussFlux(x), from: 0.02, to: 2.15, color: C.line, width: 3 },
      ],
      segments: [
        { a: [R, 0], b: [R, value], color: C.outline, width: 1.4, dash: '5 4' },
        { a: [0, value], b: [R, value], color: C.outline, width: 1.4, dash: '5 4' },
      ],
      dots: [{ x: R, y: value, color: C.dot, label: '4πR³', r: 5 }],
      notes: [
        { x: 2.25, y: 61, text: '球面积 4πR²（作对照）', color: C.muted, anchor: 'end' },
        { x: 2.25, y: 106, text: '通量 4πR³（三次）', color: C.muted, anchor: 'end' },
      ],
      values: {
        R: R.toFixed(2),
        '体积 4πR³/3': sphereVolume(R).toFixed(2),
        '通量 4πR³': value.toFixed(2),
      },
    };
  },
  card: {
    title: '三次律',
    formula: '\\oiint_S \\mathbf F\\cdot\\mathbf n\\,dS=\\nabla\\cdot\\mathbf F\\cdot\\text{Vol}(\\Omega)=3\\cdot\\tfrac43\\pi R^3',
    body: '面积按 $R^2$、体积按 $R^3$ —— 通量跟着体积走，所以是三次。',
  },
  hint: '拖 $R$，看点沿三次曲线加速上冲，浅色面积曲线很快被甩开。',
  legend: [
    { color: C.line, label: '通量 4πR³' },
    { color: C.outline, label: '球面积 4πR²（对照）' },
  ],
};
