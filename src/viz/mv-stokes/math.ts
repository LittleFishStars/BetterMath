/**
 * 斯托克斯公式 · 纯数学
 *
 * 一句话：沿闭曲线的环量，等于穿过它的「旋度」的通量。
 * 场 F=(-y,x,0) 的旋度是 (0,0,2)：只剩 z 分量（朝纸外），大小恒为 2。
 * 取 xy 平面里的圆盘 S（半径 R），n=(0,0,1)，于是
 *   ∮_L F·dr = ∬_S (∇×F)·n dS = 2·πR² = 2πR².
 *
 * 画面怎么表达这件事：
 *   · 圆上的切向箭头 = 环量的方向（逆时针）
 *   · 盘内的 ⊙ 符号 = 旋度朝纸外、处处等于 2
 */
import type { ExploreArrow, ExplorePart } from '../kit/explore';
import { smoothstep } from '../kit/anim';

const C = {
  line: 'var(--bm-chart-line)',
  outline: 'var(--bm-chart-outline)',
  dot: 'var(--bm-chart-dot)',
  muted: 'var(--bm-fg-muted)',
} as const;

/** 旋度的 z 分量：对 F=(-y,x,0)，∂Q/∂x − ∂P/∂y = 1 − (−1) = 2 */
export function curlZ(): number {
  return 2;
}

/** 圆盘面积 πR² */
export function diskArea(R: number): number {
  return Math.PI * R * R;
}

/** 环量 = 旋度 × 面积 = 2πR² */
export function stokesCirculation(R: number): number {
  return curlZ() * diskArea(R);
}

/** 圆盘边界 L 的点列（逆时针） */
export function boundaryCircle(R: number, steps = 96): Array<readonly [number, number]> {
  const pts: Array<readonly [number, number]> = [];
  for (let k = 0; k <= steps; k += 1) {
    const t = (k / steps) * 2 * Math.PI;
    pts.push([R * Math.cos(t), R * Math.sin(t)]);
  }
  return pts;
}

/** 沿边界的逆时针切向箭头（F 在圆上正好沿切向） */
export function tangentArrows(R: number, count = 8): ExploreArrow[] {
  const len = 0.38 * R;
  const out: ExploreArrow[] = [];
  for (let k = 0; k < count; k += 1) {
    const t = (2 * Math.PI * k) / count + Math.PI / 8;
    const ct = Math.cos(t);
    const st = Math.sin(t);
    out.push({
      from: [R * ct + st * len, R * st - ct * len],
      to: [R * ct, R * st],
      color: C.dot,
      width: 1.8,
    });
  }
  return out;
}

/** 盘内的 ⊙ 位置：表示「旋度朝纸外」的几个采样点 */
export function curlMarks(R: number): Array<readonly [number, number]> {
  return [
    [0, 0.56 * R],
    [-0.52 * R, -0.34 * R],
    [0.52 * R, -0.34 * R],
  ];
}

/**
 * 三幕里 R 从 lo 连续扫到 hi：每幕各推三分之一，边界处首尾接得上，
 * 画面全程在动（没有静止的一幕），滑杆也不会跳。
 */
const sweep = (lo: number, hi: number, segs: number) => (index: number, local: number): number =>
  lo + (hi - lo) * Math.min(1, (index + smoothstep(0, 1, local)) / segs);

/** 第一节：圆盘边界 + 旋度朝纸外 */
export const partA: ExplorePart = {
  title: '盘内的旋度朝纸外',
  intro: '场 $\\mathbf F=(-y,x,0)$ 让平面上的箭头绕着中心转。盘内每个 $\\odot$ 都在说：这里的旋度指向纸外。',
  seconds: [3.2, 3.8, 3.0],
  captions: [
    '圆盘边界上的圆就是路径 $L$，箭头沿逆时针切向。',
    '盘内每个 $\\odot$ 都表示旋度指向纸外，大小处处是 $2$ —— 所以面积越大，环量越大。',
    '环量 $=\\iint_S 2\\,dS=2\\pi R^2$：旋度乘上圆盘面积。',
  ],
  pauseAtSegments: [0, 1],
  xDomain: [-3.63, 3.63],
  yDomain: [-2.2, 2.2],
  xLabel: 'x',
  yLabel: 'y',
  param: { label: '半径 R', min: 0.8, max: 2, step: 0.01, value: 1, format: (v) => v.toFixed(2) },
  auto: sweep(1, 2, 3),
  frame: (R) => ({
    curves: [{ fn: boundaryCircle(R), color: C.line, width: 2.8 }],
    arrows: tangentArrows(R),
    dots: curlMarks(R).map(([x, y]) => ({ x, y, color: C.outline, r: 2.5 })),
    notes: [
      ...curlMarks(R).map(([x, y]) => ({ x, y: y + 0.16, text: '⊙', color: C.dot, anchor: 'middle' as const })),
      { x: -3.5, y: 1.95, text: 'F = (−y, x, 0)', color: C.muted, anchor: 'start' as const },
      { x: 3.5, y: 1.95, text: '⊙ 旋度朝纸外，恒为 2', color: C.muted, anchor: 'end' as const },
    ],
    values: {
      R: R.toFixed(2),
      '圆盘面积 πR²': diskArea(R).toFixed(2),
      '旋度 z 分量': curlZ().toFixed(0),
      '环量 2πR²': stokesCirculation(R).toFixed(2),
    },
  }),
  card: {
    title: '斯托克斯公式',
    formula:
      '\\oint_L \\mathbf F\\cdot d\\mathbf r=\\iint_S(\\nabla\\times\\mathbf F)\\cdot\\mathbf n\\,dS=2\\cdot\\pi R^2=2\\pi R^2',
    body: '边界上的环量与盘内的旋度，是同一个量的两种算法 —— 这正是斯托克斯公式。',
  },
  hint: '拖 $R$：圆和切向箭头一起放大，盘内的 ⊙ 数目不变、面积在涨。',
  legend: [
    { color: C.line, label: '边界 L（逆时针）' },
    { color: C.dot, label: '⊙ = 旋度朝纸外' },
  ],
};

/** 第二节：环量随 R 平方增长 */
export const partB: ExplorePart = {
  title: '环量 = 旋度 × 面积',
  intro: '横轴是 R：环量 2πR² 是抛物线；同图上的 πR²（圆盘面积）恰好在它一半高处。',
  seconds: [3.0, 3.8, 3.0],
  captions: [
    '把 $R$ 当横轴，环量 $2\\pi R^2$ 是一条抛物线。',
    '浅色那条是圆盘面积 $\\pi R^2$ —— 环量始终是它的两倍。',
    '倍数 2 就是旋度：面积不变时，旋度翻倍，环量才翻倍。',
  ],
  pauseAtSegments: [0],
  xDomain: [0, 2.3],
  yDomain: [0, 31],
  xLabel: '半径 R',
  yLabel: '环量',
  param: { label: '半径 R', min: 0.8, max: 2, step: 0.01, value: 1, format: (v) => v.toFixed(2) },
  auto: sweep(1, 2, 3),
  frame: (R) => {
    const value = stokesCirculation(R);
    return {
      curves: [
        { fn: (x) => diskArea(x), from: 0.02, to: 2.15, color: C.outline, width: 1.6, dash: '6 5' },
        { fn: (x) => stokesCirculation(x), from: 0.02, to: 2.15, color: C.line, width: 3 },
      ],
      segments: [
        { a: [R, 0], b: [R, value], color: C.outline, width: 1.4, dash: '5 4' },
        { a: [0, value], b: [R, value], color: C.outline, width: 1.4, dash: '5 4' },
      ],
      dots: [{ x: R, y: value, color: C.dot, label: '2πR²', r: 5 }],
      notes: [
        { x: 2.25, y: 25.5, text: '环量 2πR²（二次）', color: C.muted, anchor: 'end' },
        { x: 2.25, y: 13, text: '面积 πR²（环量的一半）', color: C.muted, anchor: 'end' },
      ],
      values: {
        R: R.toFixed(2),
        '圆盘面积 πR²': diskArea(R).toFixed(2),
        '环量 2πR²': value.toFixed(2),
      },
    };
  },
  card: {
    title: '平方律',
    formula: '\\oint_L \\mathbf F\\cdot d\\mathbf r=2\\cdot\\pi R^2',
    body: '旋度是常数，环量就正比于面积；把圆盘换成任意形状，只要面积相同，环量也一样。',
  },
  hint: '拖 $R$，看点沿抛物线上升，浅色面积曲线正好在它一半高处。',
  legend: [
    { color: C.line, label: '环量 2πR²' },
    { color: C.outline, label: '圆盘面积 πR²（对照）' },
  ],
};
