/**
 * 均匀分布与指数分布 · 纯数学
 *
 * 一句话：U(0,b) 在区间上密度恒为 1/b；Exp(λ) 密度 λe^{-λx} 且尾部无记忆。
 */
import type { ExplorePart } from '../kit/explore';

/** 均匀 U(0,b) 的密度：区间内恒为 1/b，区间外为 0 */
export function uniformPdf(x: number, b: number): number {
  if (b <= 0 || x < 0 || x > b) return 0;
  return 1 / b;
}

/** 指数 Exp(λ) 的密度 λe^{-λx}（x ≥ 0） */
export function expPdf(x: number, lambda: number): number {
  if (lambda <= 0 || x < 0) return 0;
  return lambda * Math.exp(-lambda * x);
}

/** 指数尾概率 P(X > x) = e^{-λx} */
export function expTail(x: number, lambda: number): number {
  if (lambda <= 0 || x < 0) return 1;
  return Math.exp(-lambda * x);
}

const C = {
  line: 'var(--bm-chart-line)',
  dot: 'var(--bm-chart-dot)',
  outline: 'var(--bm-chart-outline)',
  area: 'var(--bm-chart-area)',
};

/** 第一节：拖 b，看等可能密度的矩形变化 */
export const partUniform: ExplorePart = {
  title: '等可能：一根平顶矩形',
  intro: 'U(0,b) 把概率均匀摊在 [0,b] 上；拖 b，看矩形变宽变矮。',
  seconds: [2.8, 4.0, 3.0],
  captions: [
    'b 很小时矩形又窄又高，密度 $1/b$ 大。',
    'b 增大，底边变宽、高度按 $1/b$ 下降，矩形面积始终为 1。',
    '重心 $E X=b/2$ 永远落在底边中点，虚线标出它。',
  ],
  pauseAtSegments: [0],
  xDomain: [-0.6, 9],
  yDomain: [0, 2.3],
  xLabel: 'x',
  yLabel: 'f(x)',
  param: { label: '上界 b', min: 0.5, max: 8, step: 0.1, value: 4, format: (v) => v.toFixed(1) },
  auto: (index, local) => {
    if (index <= 0) return 1;
    if (index === 1) return 1 + 7 * local;
    return 8 - 5 * local;
  },
  frame: (b) => {
    const h = uniformPdf(b / 2, b);
    const mid = b / 2;
    return {
      areas: [
        { fn: (x) => uniformPdf(x, b), from: 0, to: b, baseline: 0, color: C.area, opacity: 0.4 },
      ],
      curves: [
        { fn: [[0, h], [b, h]] as Array<readonly [number, number]>, color: C.line, width: 3 },
      ],
      segments: [
        { a: [0, 0], b: [0, h], color: C.outline, width: 1.6 },
        { a: [b, 0], b: [b, h], color: C.outline, width: 1.6 },
        { a: [mid, 0], b: [mid, h], color: C.dot, width: 1.4, dash: '5 4' },
      ],
      dots: [{ x: mid, y: h, color: C.dot, r: 4 }],
      notes: [{ x: mid, y: h + 0.12, text: `中点 b/2 = ${mid.toFixed(2)}`, color: C.dot, anchor: 'middle' }],
      values: {
        '上界 b': b.toFixed(1),
        '期望 E=b/2': mid.toFixed(3),
        '方差 Var=b²/12': (b * b / 12).toFixed(3),
      },
    };
  },
  card: {
    title: '均匀分布 U(0,b)',
    formula: 'f(x)=\\frac{1}{b}\\mathbf{1}_{0\\le x\\le b},\\qquad EX=\\frac b2,\\quad \\operatorname{Var}X=\\frac{b^2}{12}',
  },
  hint: '拖 $b$，看矩形变宽变矮、面积恒为 1；中点是 $b/2$。',
  legend: [
    { color: C.line, label: '密度 1/b' },
    { color: C.dot, label: '重心 b/2' },
  ],
};

/** 第二节：拖 λ，看指数衰减与无记忆性（两段相同尾部） */
export const partMemoryless: ExplorePart = {
  title: '无记忆性：两段相同尾部',
  intro: 'Exp(λ) 的密度从 λ 开始指数衰减；拖 λ，比较原地尾部与条件尾部。',
  seconds: [2.8, 4.2, 3.2],
  captions: [
    'λ 越大，起点 $f(0)=\\lambda$ 越高，衰减越快，期望 $1/\\lambda$ 越小。',
    '虚线画出两段尾部：$[0,1]$ 与 $[2,3]$，形状完全一样。',
    '于是 $P(X>3\\mid X>2)=P(X>1)=e^{-\\lambda}$，过去等了多久都「记不住」。',
  ],
  pauseAtSegments: [0],
  xDomain: [-0.2, 8],
  yDomain: [0, 2.8],
  xLabel: 'x',
  yLabel: 'f(x)',
  param: { label: '强度 λ', min: 0.2, max: 2.5, step: 0.05, value: 1, format: (v) => v.toFixed(2) },
  auto: (index, local) => {
    if (index <= 0) return 0.5;
    if (index === 1) return 0.5 + 1.5 * local;
    return 2 - local;
  },
  frame: (lambda) => {
    const t = 1;
    const s = 2;
    const tail = expTail(t, lambda);
    return {
      areas: [
        { fn: (x) => expPdf(x, lambda), from: 0, to: 8, baseline: 0, color: C.area, opacity: 0.18 },
        { fn: (x) => expPdf(x, lambda), from: 0, to: t, baseline: 0, color: C.dot, opacity: 0.3 },
        { fn: (x) => expPdf(x - s, lambda), from: s, to: s + t, baseline: 0, color: C.dot, opacity: 0.3 },
      ],
      curves: [
        { fn: (x) => expPdf(x, lambda), from: 0, to: 8, color: C.line, width: 2.8 },
        { fn: (x) => expPdf(x, lambda), from: 0, to: t, color: C.outline, width: 3, dash: '6 4' },
        { fn: (x) => expPdf(x - s, lambda), from: s, to: s + t, color: C.outline, width: 3, dash: '6 4' },
      ],
      segments: [
        { a: [t, 0], b: [t, expPdf(t, lambda)], color: C.outline, width: 1.3, dash: '3 4' },
        { a: [s, 0], b: [s, expPdf(0, lambda)], color: C.outline, width: 1.3, dash: '3 4' },
        { a: [s + t, 0], b: [s + t, expPdf(t, lambda)], color: C.outline, width: 1.3, dash: '3 4' },
      ],
      notes: [
        { x: t / 2, y: expPdf(t / 2, lambda) + 0.13, text: '尾段 [0,1]', color: C.outline, anchor: 'middle' },
        { x: s + t / 2, y: expPdf(t / 2, lambda) + 0.13, text: '条件尾段 [2,3]', color: C.outline, anchor: 'middle' },
      ],
      values: {
        '强度 λ': lambda.toFixed(2),
        '期望 E=1/λ': (1 / lambda).toFixed(3),
        'P(X>1)': tail.toFixed(4),
        'P(X>3 | X>2)': tail.toFixed(4),
      },
    };
  },
  card: {
    title: '指数分布与无记忆性',
    formula: 'f(x)=\\lambda e^{-\\lambda x},\\qquad P(X>s+t\\mid X>s)=P(X>t)=e^{-\\lambda t}',
    body: '取 $t=1$：$P(X>1)$ 与 $P(X>3\\mid X>2)$ 恒等，两根虚线尾部也一模一样。',
  },
  hint: '拖 $λ$，比较两段虚线尾部；$P(X>3\\mid X>2)$ 始终等于 $P(X>1)$。',
  legend: [
    { color: C.line, label: '密度 λe^{-λx}' },
    { color: C.outline, label: '两段相同尾部' },
  ],
};
