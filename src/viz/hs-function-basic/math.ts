/**
 * 函数概念与三要素 · 纯数学
 *
 * 一句话：一个函数由「定义域 + 对应法则 + 值域」三样东西共同决定，
 * 缺一样，就不是同一个函数。
 *
 * 这里放三类纯计算，不碰任何 DOM：
 *   · 示例函数与其定义域/值域的解析描述；
 *   · 给定定义域限制时，算出真正被允许的 x 区间；
 *   · 在一段 x 上采样，求函数值域的数值区间（用于画值域带）。
 */

/** 一个区间：闭区间 [lo, hi] */
export interface Interval {
  lo: number;
  hi: number;
}

/** 示例函数：高中常见的三种对应法则 */
export interface SampleFunc {
  /** 显示用的短名，例如 $f(x)=\\sqrt{x}$ */
  name: string;
  /** 数学表达式，用于面板公式 */
  formula: string;
  /** 原始定义域（未加限制前的自然定义域） */
  naturalDomain: Interval;
  /** 值域的解析描述 */
  rangeText: string;
  /** 函数值；x 越界时返回 NaN，由调用方按定义域裁剪 */
  at(x: number): number;
}

/** $f(x)=x^2-1$：定义域全体实数，值域 $[-1,+\infty)$ */
const quadratic: SampleFunc = {
  name: '$f(x)=x^2-1$',
  formula: 'f(x)=x^2-1',
  naturalDomain: { lo: -6, hi: 6 },
  rangeText: '$[-1,+\\infty)$',
  at: (x) => x * x - 1,
};

/** $f(x)=\\sqrt{x}$：定义域 $[0,+\infty)$，值域 $[0,+\infty)$ */
const sqrt: SampleFunc = {
  name: '$f(x)=\\sqrt{x}$',
  formula: 'f(x)=\\sqrt{x}',
  naturalDomain: { lo: 0, hi: 6 },
  rangeText: '$[0,+\\infty)$',
  at: (x) => (x >= 0 ? Math.sqrt(x) : Number.NaN),
};

/** $f(x)=\\dfrac{1}{x-1}$：定义域 $x\\neq 1$，值域 $y\\neq 0$ */
const reciprocal: SampleFunc = {
  name: '$f(x)=\\dfrac{1}{x-1}$',
  formula: 'f(x)=\\dfrac{1}{x-1}',
  naturalDomain: { lo: -6, hi: 6 },
  rangeText: '$y\\neq 0$',
  at: (x) => (Math.abs(x - 1) < 1e-9 ? Number.NaN : 1 / (x - 1)),
};

/** 供页面选择的示例函数 */
export const SAMPLE_FUNCS: readonly SampleFunc[] = [quadratic, sqrt, reciprocal];

export const DEFAULT_FUNC = quadratic;

/**
 * 把「自然定义域」与「外加限制」求交，得到真正允许的 x 区间。
 *
 * 高中里求定义域的常见限制：分母不为零、偶次根号下非负、
 * 对数真数为正。这里用一个通用的区间求交来表达「限制把 x 收窄了」。
 */
export function intersect(base: Interval, limit: Interval | null): Interval {
  if (!limit) return { lo: base.lo, hi: base.hi };
  return {
    lo: Math.max(base.lo, limit.lo),
    hi: Math.min(base.hi, limit.hi),
  };
}

/** 区间是否非空（lo <= hi） */
export function isValid(interval: Interval): boolean {
  return interval.lo <= interval.hi;
}

/**
 * 在区间 [lo, hi] 上采样，求函数值域的数值区间。
 *
 * 返回 { min, max }；没有有效样本时返回 null。采样点足够密时，
 * 对连续函数这就是值域的一个可靠近似 —— 可视化里用它来画值域带。
 */
export function numericRange(
  f: (x: number) => number,
  interval: Interval,
  steps = 240,
): { min: number; max: number } | null {
  if (!isValid(interval)) return null;
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  let seen = 0;
  for (let i = 0; i <= steps; i += 1) {
    const x = interval.lo + ((interval.hi - interval.lo) * i) / steps;
    const y = f(x);
    if (!Number.isFinite(y)) continue;
    if (y < min) min = y;
    if (y > max) max = y;
    seen += 1;
  }
  return seen > 0 ? { min, max } : null;
}

/**
 * 把值域 [min, max] 夹到显示范围里，便于画值域带。
 * 显示范围之外的值仍会被如实标注，只是带子不画出界。
 */
export function clampRange(
  range: { min: number; max: number },
  display: Interval,
): Interval {
  return {
    lo: Math.max(range.min, display.lo),
    hi: Math.min(range.max, display.hi),
  };
}
