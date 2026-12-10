/**
 * 格林公式 · 纯数学
 *
 * 一句话：沿闭曲线走一圈的环量，等于区域内「旋度」的面积分。
 * P=-y, Q=x 时旋度 ∂Q/∂x − ∂P/∂y = 1 − (−1) = 2 是常数，
 * 所以在 a×b 的矩形上 ∮ = 2ab = 旋度 × 面积。
 *
 * 画面怎么表达这件事：
 *   · 矩形的四条边各一支箭头 = 逆时针绕行方向（算的是环量）
 *   · 矩形里那几支小箭头 = 场 F=(-y,x) 在内部处处打转（旋度恒为 2）
 *   · 第二节：环量随宽度 a 走直线，斜率正是那个旋度 2
 */
import type { ExploreArrow, ExplorePart } from '../kit/explore';
import { smoothstep } from '../kit/anim';

const C = {
  line: 'var(--bm-chart-line)',
  outline: 'var(--bm-chart-outline)',
  dot: 'var(--bm-chart-dot)',
  muted: 'var(--bm-fg-muted)',
} as const;

/** 矩形固定高 b（取 1，面积在数值上就等于宽 a） */
export const RECT_B = 1;

/** 旋度：∂Q/∂x − ∂P/∂y，对 P=-y, Q=x 恒等于 2 */
export function curl(): number {
  return 2;
}

/** 矩形面积 ab */
export function rectArea(a: number, b: number = RECT_B): number {
  return a * b;
}

/** 边界上的环量 = 旋度 × 面积 = 2ab */
export function greenCirculation(a: number, b: number = RECT_B): number {
  return curl() * rectArea(a, b);
}

/** 矩形边界的闭合点列（逆时针） */
export function rectBoundary(a: number, b: number = RECT_B): Array<readonly [number, number]> {
  return [
    [0, 0],
    [a, 0],
    [a, b],
    [0, b],
    [0, 0],
  ];
}

/** 四条边中点的箭头，标出逆时针绕行方向 */
export function edgeArrows(a: number, b: number = RECT_B): ExploreArrow[] {
  const len = Math.min(0.42, 0.28 * a);
  const half = len / 2;
  return [
    { from: [a / 2 - half, 0], to: [a / 2 + half, 0], color: C.line, width: 2.2 },
    { from: [a, b / 2 - half], to: [a, b / 2 + half], color: C.line, width: 2.2 },
    { from: [a / 2 + half, b], to: [a / 2 - half, b], color: C.line, width: 2.2 },
    { from: [0, b / 2 + half], to: [0, b / 2 - half], color: C.line, width: 2.2 },
  ];
}

/**
 * 矩形内部的小箭头：每点画该点处场 F=(-y,x) 的方向。
 * 它们整体绕着一个方向打转 —— 这就是「旋度处处为 2」的画面。
 */
export function interiorArrows(a: number, b: number = RECT_B): ExploreArrow[] {
  const len = 0.16 * Math.min(1, a / 1.1);
  const out: ExploreArrow[] = [];
  for (let i = 0; i < 3; i += 1) {
    for (let j = 0; j < 2; j += 1) {
      const x = ((i + 0.5) / 3) * a;
      const y = ((j + 0.5) / 2) * b;
      const norm = Math.hypot(-y, x) || 1;
      out.push({
        from: [x, y],
        to: [x + (-y / norm) * len, y + (x / norm) * len],
        color: C.outline,
        width: 1.5,
      });
    }
  }
  return out;
}

/**
 * 三幕里 a 从 lo 连续扫到 hi：每幕各推三分之一，边界处首尾接得上，
 * 画面全程在动（没有静止的一幕），滑杆也不会跳。
 */
const sweep = (lo: number, hi: number, segs: number) => (index: number, local: number): number =>
  lo + (hi - lo) * Math.min(1, (index + smoothstep(0, 1, local)) / segs);

/** 第一节：矩形边界 + 内部的旋度 */
export const partA: ExplorePart = {
  title: '边界上的环量',
  intro: '在矩形里放一个场 $\\mathbf F=(-y,x)$。沿边界绕一圈记下环量，再往里看：每一点都在打转。',
  seconds: [3.2, 3.8, 3.0],
  captions: [
    '矩形边界 $L$ 逆时针绕一圈，四条边上各一支箭头指示方向。',
    '框内那六支小箭头是场 $\\mathbf F=(-y,x)$ 的方向 —— 它们整体在同一个方向打转。',
    '打转的强度就是旋度 $2$，处处相同；所以环量 $\\oint=2ab$，正好是「旋度 × 面积」。',
  ],
  pauseAtSegments: [0, 1],
  xDomain: [-0.35, 3.35],
  yDomain: [-0.55, 1.69],
  xLabel: 'x',
  yLabel: 'y',
  param: { label: '宽 a', min: 0.6, max: 3, step: 0.01, value: 1, format: (v) => v.toFixed(2) },
  auto: sweep(1, 3, 3),
  frame: (a) => {
    const area = rectArea(a);
    const flow = greenCirculation(a);
    return {
      areas: [{ fn: () => RECT_B, from: 0, to: a, baseline: 0, color: C.outline, opacity: 0.1 }],
      curves: [{ fn: rectBoundary(a), color: C.line, width: 2.8 }],
      arrows: [...interiorArrows(a), ...edgeArrows(a)],
      notes: [
        { x: 0.08, y: 1.5, text: '∇×F = 2（处处相同）', color: C.muted, anchor: 'start' },
        { x: 3.28, y: 1.5, text: '高 b = 1', color: C.muted, anchor: 'end' },
      ],
      values: {
        '宽 a': a.toFixed(2),
        '面积 ab': area.toFixed(2),
        '旋度': curl().toFixed(0),
        '环量 2ab': flow.toFixed(2),
      },
    };
  },
  card: {
    title: '格林公式',
    formula:
      '\\oint_L P\\,dx+Q\\,dy=\\iint_D\\left(\\frac{\\partial Q}{\\partial x}-\\frac{\\partial P}{\\partial y}\\right)dA',
    body: '右边被积函数是 $1-(-1)=2$ 这个常数，所以它就是一个数乘上面积。',
  },
  hint: '拖 $a$：矩形变宽，框内箭头数目不变但整体在转 —— 环量随面积一起涨。',
  legend: [
    { color: C.line, label: '边界 L 与绕行方向' },
    { color: C.outline, label: '内部场 F（旋度处处为 2）' },
  ],
};

/** 第二节：环量与面积成正比 */
export const partB: ExplorePart = {
  title: '环量 = 旋度 × 面积',
  intro: '固定高 b=1，只把宽 a 拉开：环量 2ab 是一条过原点的直线，斜率就是旋度。',
  seconds: [3.0, 3.6, 3.0],
  captions: [
    '固定高 $b=1$，只把宽 $a$ 拉开：环量 $2ab$ 是一条过原点的直线。',
    '面积每多 1，环量就多 2 —— 那个 2 就是旋度。',
    '格林公式说的就是这件事：环量 = 旋度在面积上的累加。',
  ],
  pauseAtSegments: [0],
  xDomain: [0, 3.2],
  yDomain: [0, 7],
  xLabel: '宽 a（高 b = 1）',
  yLabel: '环量',
  param: { label: '宽 a', min: 0.6, max: 3, step: 0.01, value: 1, format: (v) => v.toFixed(2) },
  auto: sweep(1, 3, 3),
  frame: (a) => {
    const area = rectArea(a);
    const flow = greenCirculation(a);
    return {
      curves: [{ fn: (x) => greenCirculation(x), from: 0.02, to: 3.05, color: C.line, width: 3 }],
      segments: [
        { a: [a, 0], b: [a, flow], color: C.outline, width: 1.4, dash: '5 4' },
        { a: [0, flow], b: [a, flow], color: C.outline, width: 1.4, dash: '5 4' },
      ],
      dots: [{ x: a, y: flow, color: C.dot, label: '2ab', r: 5 }],
      notes: [
        { x: 0.12, y: 6.45, text: '环量 = 旋度 × 面积', color: C.muted, anchor: 'start' },
        { x: 3.1, y: 1.1, text: '斜率 = 2 = 旋度', color: C.muted, anchor: 'end' },
      ],
      values: {
        '宽 a': a.toFixed(2),
        '面积 ab': area.toFixed(2),
        '环量 2ab': flow.toFixed(2),
      },
    };
  },
  card: {
    title: '线性关系',
    formula: '\\oint_L = 2ab = 2\\cdot\\text{Area}(D)',
    body: '旋度是常数时，环量与面积严格成正比；斜率就是那个常数。',
  },
  hint: '拖 $a$，看点沿直线移动：x 每加 1，y 就加 2。',
  legend: [
    { color: C.line, label: '环量 2ab' },
    { color: C.dot, label: '当前宽度对应的环量' },
  ],
};
