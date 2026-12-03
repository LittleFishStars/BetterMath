/**
 * 洛必达法则 · 纯数学（不碰 DOM）
 *
 * 0/0 型不定式：lim f/g 由 f、g 在 a 处的导数值之比决定。
 * 只放数值与符号计算，图形在 definition.ts 里画。
 */

/** 示例函数：分子 f，分母 g，展开中心 a */
export interface LHRCase {
  id: string;
  f: (x: number) => number;
  g: (x: number) => number;
  df: (x: number) => number;
  dg: (x: number) => number;
  /** 极限值（洛必达给出的答案） */
  limit: number;
  /** 面板里展示的 TeX */
  fTex: string;
  gTex: string;
  limitTex: string;
  /** 建议的展示区间 */
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

/** 例 1：sin x / x → 1 */
export const CASE_SINC: LHRCase = {
  id: 'sinc',
  f: (x) => Math.sin(x),
  g: (x) => x,
  df: (x) => Math.cos(x),
  dg: () => 1,
  limit: 1,
  fTex: '\\sin x',
  gTex: 'x',
  limitTex: '\\dfrac{\\cos x}{1} \\to 1',
  xMin: -4,
  xMax: 4,
  yMin: -1.4,
  yMax: 2.2,
};

/** 例 2：sin(3x)/x → 3 */
export const CASE_SIN3: LHRCase = {
  id: 'sin3',
  f: (x) => Math.sin(3 * x),
  g: (x) => x,
  df: (x) => 3 * Math.cos(3 * x),
  dg: () => 1,
  limit: 3,
  fTex: '\\sin(3x)',
  gTex: 'x',
  limitTex: '\\dfrac{3\\cos(3x)}{1} \\to 3',
  xMin: -3,
  xMax: 3,
  yMin: -3.4,
  yMax: 3.4,
};

/** 例 3：(1−cos x)/x² → 1/2，二阶不定式 */
export const CASE_COS1: LHRCase = {
  id: 'cos1',
  f: (x) => 1 - Math.cos(x),
  g: (x) => x * x,
  df: (x) => Math.sin(x),
  dg: (x) => 2 * x,
  limit: 0.5,
  fTex: '1-\\cos x',
  gTex: 'x^2',
  limitTex: '\\dfrac{\\sin x}{2x} \\to \\tfrac12',
  xMin: -4,
  xMax: 4,
  yMin: -0.4,
  yMax: 1.6,
};

export const CASES: readonly LHRCase[] = [CASE_SINC, CASE_SIN3, CASE_COS1];

/**
 * 求 f/g 在 a 处的比值。a 处 f=g=0 时退化为导数之比（洛必达）；
 * 否则直接做除法。避免 0/0 直接 NaN，用导数比兜底。
 */
export function ratio(c: LHRCase, x: number, a = 0): number {
  const f = c.f(x);
  const g = c.g(x);
  if (Math.abs(g) > 1e-12) return f / g;
  const df = c.df(a);
  const dg = c.dg(a);
  return Math.abs(dg) > 1e-12 ? df / dg : NaN;
}

/** 切线：y = f(a) + f'(a)(x − a) */
export function tangent(c: LHRCase, at: number, pick: 'f' | 'g'): (x: number) => number {
  const fn = pick === 'f' ? c.f : c.g;
  const dfn = pick === 'f' ? c.df : c.dg;
  const slope = dfn(at);
  const intercept = fn(at) - slope * at;
  return (x: number) => slope * x + intercept;
}
