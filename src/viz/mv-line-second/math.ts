/**
 * 第二型曲线积分 · 纯数学
 *
 * 一句话：第二型积分是「沿路径做的功」，方向是它定义的一部分。
 * 场 F=(-y,x) 恰好处处与圆周相切，绕半径 a 的圆一圈的功是 2πa²：
 *   逆时针 +2πa²，顺时针 -2πa²。
 *
 * 画面怎么表达这件事：
 *   · 圆上的切向箭头 = 力与前进方向同向，每一小段都做正功
 *   · 第二节两条曲线一正一负 = 同一路径反向走，积分立刻变号
 */
import type { ExploreArrow, ExplorePart } from '../kit/explore';
import { smoothstep } from '../kit/anim';

const C = {
  line: 'var(--bm-chart-line)',
  outline: 'var(--bm-chart-outline)',
  dot: 'var(--bm-chart-dot)',
  muted: 'var(--bm-fg-muted)',
} as const;

/** 逆时针绕圆一周的功：F=(-y,x) 时 |F|=a 且与路径同向，得 2πa² */
export function workCCW(a: number): number {
  return 2 * Math.PI * a * a;
}

/** 反向走：功取相反数 */
export function workCW(a: number): number {
  return -workCCW(a);
}

/** 圆 x²+y²=a² 的点列（闭合，逆时针） */
export function circle(a: number, steps = 96): Array<readonly [number, number]> {
  const pts: Array<readonly [number, number]> = [];
  for (let k = 0; k <= steps; k += 1) {
    const t = (k / steps) * 2 * Math.PI;
    pts.push([a * Math.cos(t), a * Math.sin(t)]);
  }
  return pts;
}

/**
 * 沿圆周的切向箭头。
 * 圆上一点 p=(a cos t, a sin t) 的逆时针切向是 T=(-sin t, cos t)，
 * 而 F=(-y,x) 在该点正是 a·T —— 两者同向，所以箭头画的就是力的方向。
 * 箭头尾巴缩进圆内一段，头落在圆周上，方向看得最清楚。
 */
export function tangentArrows(a: number, count = 12): ExploreArrow[] {
  const len = 0.42 * a;
  const out: ExploreArrow[] = [];
  for (let k = 0; k < count; k += 1) {
    const t = (2 * Math.PI * k) / count;
    const ct = Math.cos(t);
    const st = Math.sin(t);
    out.push({
      from: [a * ct + st * len, a * st - ct * len],
      to: [a * ct, a * st],
      color: C.dot,
      width: 1.8,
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

/** 第一节：圆 + 切向箭头，力与路径同向 */
export const partA: ExplorePart = {
  title: '力与路径同向',
  intro: '路径是圆 $x^2+y^2=a^2$，场 $\\mathbf F=(-y,x)$。圆上画满切向箭头，看力和前进方向是不是一回事。',
  seconds: [3.2, 3.8, 3.0],
  captions: [
    '圆 $x^2+y^2=a^2$ 就是路径，圆上每一处都画了一支箭头。',
    '场 $\\mathbf F=(-y,x)$ 恰好处处沿逆时针切向，与前进方向同向 —— 每一小段都做正功。',
    '绕一圈累加得 $\\oint=2\\pi a^2$：半径翻倍，功变四倍。',
  ],
  pauseAtSegments: [0, 1],
  xDomain: [-3.63, 3.63],
  yDomain: [-2.2, 2.2],
  xLabel: 'x',
  yLabel: 'y',
  param: { label: '半径 a', min: 0.8, max: 2, step: 0.01, value: 1, format: (v) => v.toFixed(2) },
  auto: sweep(1, 2, 3),
  frame: (a) => ({
    curves: [{ fn: circle(a), color: C.line, width: 2.8 }],
    dots: [{ x: 0, y: 0, color: C.outline, r: 3 }],
    arrows: tangentArrows(a),
    notes: [
      { x: -3.5, y: 0.42, text: 'F = (−y, x)', color: C.muted, anchor: 'start' },
      { x: -3.5, y: -0.42, text: '处处沿逆时针切向', color: C.muted, anchor: 'start' },
      { x: 3.5, y: 0.42, text: '|F| = a', color: C.muted, anchor: 'end' },
    ],
    values: {
      a: a.toFixed(2),
      '周长 2πa': (2 * Math.PI * a).toFixed(2),
      '逆时针环量': workCCW(a).toFixed(2),
    },
  }),
  card: {
    title: '第二型曲线积分（对坐标）',
    formula: '\\oint_L P\\,dx+Q\\,dy=\\oint_L \\mathbf F\\cdot d\\mathbf r=2\\pi a^2',
    body: '力与路径同向时每一项 $\\mathbf F\\cdot d\\mathbf r>0$，所以整圈做的是正功。',
  },
  hint: '拖 $a$：圆和切向箭头一起放大，环量按 $a^2$ 增长。',
  legend: [
    { color: C.line, label: '路径 L（圆）' },
    { color: C.dot, label: '切向箭头 = 力 F 的方向' },
  ],
};

/** 第二节：正向 / 反向两条曲线，一正一负 */
export const partB: ExplorePart = {
  title: '方向反了，积分变号',
  intro: '同一条圆、同一个场，只是绕行方向相反：一条曲线在横轴之上，一条在之下。',
  seconds: [3.0, 3.6, 3.0],
  captions: [
    '同一条圆、同一个场 $F=(-y,x)$，只是绕行方向相反 —— 两条曲线一上一下。',
    '逆时针得 $+2\\pi a^2$，顺时针得 $-2\\pi a^2$，绝对值一模一样。',
    '第二型积分把方向写进了定义：路径反向，积分立刻变号。',
  ],
  pauseAtSegments: [0],
  xDomain: [0, 2.35],
  yDomain: [-30, 30],
  xLabel: '半径 a',
  yLabel: '沿圆的功',
  param: { label: '半径 a', min: 0.8, max: 2, step: 0.01, value: 1, format: (v) => v.toFixed(2) },
  auto: sweep(1, 2, 3),
  frame: (a) => {
    const forward = workCCW(a);
    const backward = workCW(a);
    return {
      curves: [
        { fn: (x) => workCCW(x), from: 0.02, to: 2.18, color: C.line, width: 3 },
        { fn: (x) => workCW(x), from: 0.02, to: 2.18, color: C.outline, width: 2.2, dash: '6 5' },
      ],
      segments: [
        { a: [a, backward], b: [a, forward], color: C.outline, width: 1.3, dash: '4 4' },
        { a: [0, forward], b: [a, forward], color: C.outline, width: 1.3, dash: '4 4' },
        { a: [0, backward], b: [a, backward], color: C.outline, width: 1.3, dash: '4 4' },
      ],
      dots: [
        { x: a, y: forward, color: C.dot, label: '+2πa²', r: 5 },
        { x: a, y: backward, color: C.dot, label: '−2πa²', r: 5 },
      ],
      notes: [
        { x: 0.12, y: 25.5, text: '逆时针（与力同向）', color: C.muted, anchor: 'start' },
        { x: 0.12, y: -27, text: '顺时针（与力反向）', color: C.muted, anchor: 'start' },
      ],
      values: {
        a: a.toFixed(2),
        '正向 2πa²': forward.toFixed(2),
        '反向 −2πa²': backward.toFixed(2),
      },
    };
  },
  card: {
    title: '方向是定义的一部分',
    formula: '\\int_{-L}=-\\int_L \\qquad \\oint_{\\text{顺时针}}=-2\\pi a^2',
    body: '第一型积分与方向无关；第二型一旦反过来走，每个 $\\mathbf F\\cdot d\\mathbf r$ 都变号。',
  },
  hint: '拖 $a$，看两条曲线始终上下对称，数值互为相反数。',
  legend: [
    { color: C.line, label: '逆时针（正功）' },
    { color: C.outline, label: '顺时针（负功）' },
  ],
};
