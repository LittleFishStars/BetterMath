/**
 * 全概率公式与贝叶斯公式 · 纯数学
 *
 * 一句话：先验 P(A_i) 经过证据 B 更新成后验 P(A_i|B)；两类人群、一次阳性检测。
 */
import type { ExplorePart } from '../kit/explore';

const SENS = 0.9; // 灵敏度 P(阳性 | 患病)
const SPEC = 0.9; // 特异度 P(阴性 | 健康)

/** 证据的全概率 P(B)=P(B|A₁)P(A₁)+P(B|A₂)P(A₂) */
export function bayesEvidence(prior: number, sens: number, spec: number): number {
  return sens * prior + (1 - spec) * (1 - prior);
}

/** 后验 P(A|B)=P(B|A)P(A)/P(B)；分母为零时约定返回 0 */
export function bayesPosterior(prior: number, sens: number, spec: number): number {
  const evidence = bayesEvidence(prior, sens, spec);
  return evidence <= 0 ? 0 : (sens * prior) / evidence;
}

/** 真阳性的联合概率 P(患病 ∩ 阳性) */
export function truePositive(prior: number, sens: number): number {
  return sens * prior;
}

/** 假阳性的联合概率 P(健康 ∩ 阳性) */
export function falsePositive(prior: number, spec: number): number {
  return (1 - spec) * (1 - prior);
}

const C = {
  line: 'var(--bm-chart-line)',
  dot: 'var(--bm-chart-dot)',
  outline: 'var(--bm-chart-outline)',
  gap: 'var(--bm-chart-gap)',
};

const fmt = (v: number): string => v.toFixed(3);

/** 幕 0 固定中等患病率；幕 1 把患病率扫到 1%；其后保持 1% */
const baseRateSweep = (index: number, local: number): number => {
  if (index === 0) return 0.5;
  if (index === 1) return Number((0.5 - 0.49 * local).toFixed(2));
  return 0.01;
};

/** 第一节：先验条与后验条对比 */
export const partA: ExplorePart = {
  title: '先验变后验',
  intro: '检测呈阳性之后，患病概率该从多少改到多少？拖先验，看后验条跟着走。',
  seconds: [3.0, 4.2, 3.8],
  captions: [
    '先验 $P(A_1)=u$：检测前，患病率就是那根灰条。',
    '阳性是证据 $B$；后验 $P(A_1\\mid B)$ 由贝叶斯公式给出，蓝条被拉高。',
    '把 $u$ 拖到 $0.01$：即使灵敏度 $0.9$，后验也只剩约 $8\\%$。',
  ],
  pauseAtSegments: [0],
  xDomain: [0, 1],
  yDomain: [0, 1.05],
  xLabel: '概率条位置（先验 / 后验）',
  yLabel: '概率',
  param: {
    label: '先验 P(患病) = u',
    min: 0.01,
    max: 0.9,
    step: 0.01,
    value: 0.01,
    format: (v) => v.toFixed(2),
  },
  auto: baseRateSweep,
  frame: (u) => {
    const post = bayesPosterior(u, SENS, SPEC);
    return {
      curves: [
        { fn: [[0.28, 0], [0.28, u]] as Array<readonly [number, number]>, color: C.outline, width: 26 },
        { fn: [[0.72, 0], [0.72, post]] as Array<readonly [number, number]>, color: C.line, width: 26 },
      ],
      segments: [
        { a: [0.08, u], b: [0.92, u], color: C.outline, width: 1.4, dash: '5 4' },
        { a: [0.08, post], b: [0.92, post], color: C.line, width: 1.4, dash: '5 4' },
      ],
      dots: [
        { x: 0.28, y: u, color: C.outline, label: `u=${u.toFixed(2)}`, r: 5 },
        { x: 0.72, y: post, color: C.dot, label: `后验=${post.toFixed(3)}`, r: 5 },
      ],
      notes: [
        { x: 0.28, y: 1.0, text: '先验', color: C.outline },
        { x: 0.72, y: 1.0, text: '后验', color: C.line },
      ],
      values: {
        '先验 P(患病)': fmt(u),
        '后验 P(患病|阳性)': fmt(post),
        '假阳性占比': fmt(1 - post),
      },
    };
  },
  card: {
    title: '贝叶斯更新',
    formula: 'P(A_i\\mid B)=\\frac{P(B\\mid A_i)P(A_i)}{\\sum_j P(B\\mid A_j)P(A_j)}',
    body: '两类人群：患病占 $u$，健康占 $1-u$；灵敏度与特异度都是 $0.9$。',
  },
  hint: '拖先验 $u$，看后验条怎样被证据 $B$ 拉开；$u$ 越小，拉开得越有限。',
  legend: [
    { color: C.outline, label: '先验条' },
    { color: C.line, label: '后验条' },
  ],
};

/** 第二节：证据 P(B) 由真阳性与假阳性两部分构成 */
export const partB: ExplorePart = {
  title: '阳性从哪来',
  intro: '一次阳性可能真、也可能假；拖患病率，看两根来源条此消彼长。',
  seconds: [3.2, 4.4],
  captions: [
    '全概率：$P(B)=0.9u+0.1(1-u)$，两根条加起来就是证据。',
    '患病率降到 $0.01$：假阳性条反超，阳性里九成以上是误报。',
  ],
  pauseAtSegments: [0],
  xDomain: [0, 1],
  yDomain: [0, 0.9],
  xLabel: '概率条位置（真阳性 / 假阳性）',
  yLabel: '联合概率',
  param: {
    label: '先验 P(患病) = u',
    min: 0.01,
    max: 0.9,
    step: 0.01,
    value: 0.01,
    format: (v) => v.toFixed(2),
  },
  auto: baseRateSweep,
  frame: (u) => {
    const tp = truePositive(u, SENS);
    const fp = falsePositive(u, SPEC);
    const evidence = bayesEvidence(u, SENS, SPEC);
    const fpShare = evidence <= 0 ? 0 : fp / evidence;
    return {
      curves: [
        { fn: [[0.3, 0], [0.3, tp]] as Array<readonly [number, number]>, color: C.line, width: 26 },
        { fn: [[0.7, 0], [0.7, fp]] as Array<readonly [number, number]>, color: C.gap, width: 26 },
      ],
      segments: [{ a: [0.08, evidence], b: [0.92, evidence], color: C.outline, width: 1.4, dash: '5 4' }],
      dots: [
        { x: 0.3, y: tp, color: C.line, label: `真阳性 ${tp.toFixed(3)}`, r: 5 },
        { x: 0.7, y: fp, color: C.gap, label: `假阳性 ${fp.toFixed(3)}`, r: 5 },
      ],
      notes: [
        { x: 0.5, y: Math.min(0.87, evidence + 0.06), text: `P(阳性) = ${evidence.toFixed(3)}`, color: C.outline },
      ],
      values: {
        '证据 P(阳性)': fmt(evidence),
        '真阳性占比': fmt(1 - fpShare),
        '假阳性占比': fmt(fpShare),
      },
    };
  },
  card: {
    title: '全概率公式',
    formula: 'P(B)=\\sum_j P(B\\mid A_j)P(A_j)=0.9u+0.1(1-u)',
  },
  hint: '拖 $u$，看暖色的假阳性条怎样随患病率下降反超真阳性条。',
  legend: [
    { color: C.line, label: '真阳性 P(患病∩阳性)' },
    { color: C.gap, label: '假阳性 P(健康∩阳性)' },
  ],
};
