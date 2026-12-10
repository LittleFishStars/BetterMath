/**
 * 全概率公式与贝叶斯公式 · 纯数学
 *
 * 一句话：先验 P(患病) 经过证据「检测阳性」更新成后验 P(患病|阳性)；
 * 后验 = 真阳性 / (真阳性 + 假阳性)，所以先验很低时，假阳性会把后验死死压住。
 * 灵敏度 P(+|病) = 0.9、特异度 P(−|健康) = 0.9 固定。
 */
import type { ExplorePart, ExploreFrame } from '../kit/explore';

const L = 'var(--bm-chart-line)';
const O = 'var(--bm-chart-outline)';
const D = 'var(--bm-chart-dot)';
const G = 'var(--bm-chart-gap)';
const MUTED = 'var(--bm-fg-muted)';
const FG = 'var(--bm-fg-default)';

/** 灵敏度 P(阳性 | 患病) */
export const SENS = 0.9;
/** 特异度 P(阴性 | 健康) */
export const SPEC = 0.9;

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

/** 阳性里误报的占比 1 − 后验 */
export function falseShare(prior: number, sens: number, spec: number): number {
  return 1 - bayesPosterior(prior, sens, spec);
}

const fmt = (v: number): string => v.toFixed(3);

/** 幕 0 固定中等患病率；幕 1 把患病率扫到 1%；其后保持 1% */
const baseRateSweep = (index: number, local: number): number => {
  if (index === 0) return 0.5;
  if (index === 1) return Number((0.5 - 0.49 * local).toFixed(2));
  return 0.01;
};

/** 第一节：先验柱 vs 后验柱（bars 对比），看证据把概率拉高多少 */
export const partA: ExplorePart = {
  title: '先验变后验',
  intro: '检测呈阳性之后，患病概率从「先验」跳到「后验」。拖先验，看两根柱子差多远。',
  seconds: [3.0, 4.2, 3.8],
  captions: [
    '左边柱子是先验 $P(患病)$，右边柱子是由阳性证据更新出的后验 $P(患病\\mid 阳性)$。',
    '拖高先验：后验跟着被拉高，两条水平虚线之间就是证据带来的增量。',
    '把先验拖到 $0.01$：灵敏度 $0.9$ 也救不了它，后验只剩约 $8\\%$，阳性里九成是误报。',
  ],
  pauseAtSegments: [0],
  xDomain: [-0.6, 3.1],
  yDomain: [0, 1.06],
  xLabel: '',
  yLabel: '概率',
  param: {
    label: '先验 P(患病)',
    min: 0.01,
    max: 0.9,
    step: 0.01,
    value: 0.01,
    format: (v) => v.toFixed(2),
  },
  auto: baseRateSweep,
  frame: (u): ExploreFrame => {
    const post = bayesPosterior(u, SENS, SPEC);
    const share = falseShare(u, SENS, SPEC);
    const lift = post - u;
    return {
      bars: [
        { x: 1, y: u, w: 0.66, color: O, opacity: 0.55 },
        { x: 2, y: post, w: 0.66, color: L, opacity: 0.75 },
      ],
      segments: [
        // 先验水平线：后验柱高出它的部分就是「更新」
        { a: [0.55, u], b: [2.55, u], color: O, width: 1.4, dash: '5 4' },
        // 后验水平线
        { a: [1.45, post], b: [2.85, post], color: L, width: 1.4, dash: '5 4' },
        // 增量：在两根柱子之间量出后验−先验
        { a: [2.62, u], b: [2.62, post], color: G, width: 2, dash: '4 3' },
      ],
      dots: [
        { x: 1, y: u, color: O, r: 4 },
        { x: 2, y: post, color: D, r: 4.5 },
      ],
      notes: [
        { x: 1, y: -0.06, text: '先验 P(病)', color: O, anchor: 'middle' },
        { x: 2, y: -0.06, text: '后验 P(病|阳)', color: L, anchor: 'middle' },
        { x: 1, y: u + 0.045, text: fmt(u), color: FG, anchor: 'middle' },
        { x: 2, y: post + 0.045, text: fmt(post), color: FG, anchor: 'middle' },
        { x: 2.72, y: (u + post) / 2, text: `+${(lift * 100).toFixed(1)}pp`, color: G, anchor: 'start' },
        { x: 1.5, y: 1.0, text: `灵敏度 ${SENS}，特异度 ${SPEC}`, color: MUTED, anchor: 'middle' },
      ],
      values: {
        '先验 P(患病)': fmt(u),
        '后验 P(患病|阳性)': fmt(post),
        '假阳性占比': fmt(share),
      },
    };
  },
  card: {
    title: '贝叶斯更新',
    formula: 'P(A\\mid B)=\\frac{P(B\\mid A)P(A)}{P(B)}=\\frac{0.9u}{0.9u+0.1(1-u)}',
    body: '分子是真阳性、分母是「真阳性 + 假阳性」；$u$ 很小时分母几乎全由假阳性撑着。',
  },
  hint: '拖先验 $u$：两根柱子的高度差就是证据带来的增量，$u$ 越小差得越少。',
  legend: [
    { color: O, label: '先验柱' },
    { color: L, label: '后验柱' },
    { color: G, label: '增量（后验−先验）' },
  ],
};

/** 第二节：后验随先验变化的曲线，标出「先验很低时后验也不高」这个反直觉点 */
export const partB: ExplorePart = {
  title: '后验随先验变化',
  intro: '把后验画成先验的函数：整条曲线都在对角线上方，但左端贴得很近 —— 先验极低时，一次阳性远不足以翻盘。',
  seconds: [3.2, 4.4, 3.4],
  captions: [
    '曲线是后验 $P(患病\\mid 阳性)$ 随先验变化的函数，斜虚线是「后验=先验」的参照。',
    '曲线全程在对角线上方：阳性总是提高患病概率，但提高多少取决于先验。',
    '左端点 $u=0.01$ 处后验只有 $0.083$ —— 先验极低时，阳性也翻不了盘，这就是反直觉之处。',
  ],
  pauseAtSegments: [1],
  xDomain: [-0.05, 1.03],
  yDomain: [-0.05, 1.05],
  xLabel: '先验 P(患病)',
  yLabel: '后验 P(患病|阳性)',
  param: {
    label: '先验 P(患病)',
    min: 0.01,
    max: 0.9,
    step: 0.01,
    value: 0.3,
    format: (v) => v.toFixed(2),
  },
  auto: (index, local) => (index <= 0 ? 0.3 : 0.01 + 0.89 * local),
  frame: (u): ExploreFrame => {
    const post = bayesPosterior(u, SENS, SPEC);
    const lowPrior = 0.01;
    const lowPost = bayesPosterior(lowPrior, SENS, SPEC);
    const curvePts: Array<readonly [number, number]> = [];
    for (let k = 0; k <= 1.0001; k += 0.02) curvePts.push([k, bayesPosterior(k, SENS, SPEC)]);
    return {
      curves: [
        { fn: curvePts, color: L, width: 2.8 },
        // 「后验 = 先验」参照线：曲线在它上方多远，就是证据的功劳
        { fn: (x) => x, from: 0, to: 1, color: O, width: 1.6, dash: '6 4' },
      ],
      segments: [
        // 当前点的更新量：从对角线拉到曲线
        { a: [u, u], b: [u, post], color: G, width: 1.8, dash: '4 3' },
        // 反直觉点：先验 1% 处
        { a: [lowPrior, 0], b: [lowPrior, lowPost], color: MUTED, width: 1.2, dash: '3 4' },
      ],
      dots: [
        { x: u, y: post, color: D, r: 4.5, label: `后验 ${fmt(post)}` },
        { x: lowPrior, y: lowPost, color: G, r: 4 },
      ],
      notes: [
        { x: 0.34, y: 0.66, text: '曲线在对角线上方 = 阳性提高患病概率', color: MUTED, anchor: 'start' },
        { x: lowPrior + 0.04, y: lowPost + 0.05, text: `u=0.01 → 后验 ${fmt(lowPost)}`, color: G, anchor: 'start' },
        { x: 0.08, y: 0.16, text: '先验极低时，阳性也翻不了盘', color: MUTED, anchor: 'start' },
      ],
      values: {
        '先验': fmt(u),
        '后验': fmt(post),
        '后验÷先验': u > 0 ? (post / u).toFixed(2) : '—',
        '假阳性占比': fmt(falseShare(u, SENS, SPEC)),
      },
    };
  },
  card: {
    title: '先验决定后验的天花板',
    formula: 'P(A\\mid B)=\\frac{s\\,u}{s\\,u+(1-t)(1-u)},\\quad s=t=0.9',
    body: '$u\\to 0$ 时后验趋于 $\\dfrac{s\\,u}{(1-t)}=9u$ —— 只放大 9 倍，先验 1% 也到不了 10%。',
  },
  hint: '拖先验：看曲线如何随 $u$ 增长；左端几乎贴着对角线，右端明显被抬起。',
  legend: [
    { color: L, label: '后验 P(患病|阳性)' },
    { color: O, label: '参照：后验=先验' },
    { color: G, label: '证据带来的提升' },
  ],
};