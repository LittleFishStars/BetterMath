/**
 * 一致连续性：纯数学（不碰 DOM）
 *
 * 两个对照例子：
 *   · 1/x 在 (0,1] 上不一致连续 —— 所需 δ 随 x₀→0⁺ 一起趋于 0
 *   · x² 在 [0,2] 上一致连续 —— 所需 δ 有正的下界 √(4+ε)−2
 *
 * 「所需 δ」取的是**最大**的那个：再大一点，ε 带就会在窗口端点被顶破。
 * 于是「存在与点无关的 δ」等价于 δ(x₀) 在全域有正下界。
 */

export type Kind = 'reciprocal' | 'square';

/** 教材式的导数/函数名，用于面板标题 */
export const FUNC_LABEL: Record<Kind, string> = {
  reciprocal: 'f(x) = 1/x',
  square: 'f(x) = x²',
};

export const EPS_DEFAULT = 0.5;

export const reciprocal = (x: number): number => 1 / x;

export const square = (x: number): number => x * x;

export function valueOf(kind: Kind, x: number): number {
  return kind === 'reciprocal' ? reciprocal(x) : square(x);
}

/** 画图用的定义域（1/x 避开 0 附近的无穷） */
export function domainOf(kind: Kind): readonly [number, number] {
  return kind === 'reciprocal' ? [0.02, 1] : [0, 2];
}

/**
 * f(x)=1/x 在 x₀ 处所需的最大 δ。
 *
 * f 在 x₀ 左侧更陡：由 1/(x₀−δ) = 1/x₀ + ε 解出
 *   δ = εx₀² / (1 + εx₀)
 * （此时 x₀−δ = x₀/(1+εx₀) > 0，窗口不会越过 0。）
 */
export function deltaReciprocal(x0: number, eps: number): number {
  if (x0 <= 0 || eps <= 0) return 0;
  return (eps * x0 * x0) / (1 + eps * x0);
}

/**
 * f(x)=x² 在 x₀≥0 处所需的最大 δ。
 *
 * 右侧端点决定： (x₀+δ)² − x₀² = ε ⇒ δ = √(x₀²+ε) − x₀。
 * x₀ 很小时窗口会越过 0，但那里 |x²−x₀²| ≤ x₀² < ε，仍是右侧先到界。
 */
export function deltaSquare(x0: number, eps: number): number {
  if (eps <= 0) return 0;
  const x = Math.max(0, x0);
  return Math.sqrt(x * x + eps) - x;
}

/** 某个函数在某点所需的最大 δ */
export function neededDelta(kind: Kind, x0: number, eps: number): number {
  return kind === 'reciprocal' ? deltaReciprocal(x0, eps) : deltaSquare(x0, eps);
}

/**
 * 全域所需 δ 的下确界（决定「能不能找到统一的 δ」）。
 *
 *   1/x 在 (0,1]：x₀→0⁺ 时 δ→0，下确界是 0（取不到）
 *   x² 在 [0,2]：δ 随 x₀ 递减，最小值在 x₀=2 处
 */
export function deltaInfimum(kind: Kind, eps: number): number {
  return kind === 'reciprocal' ? 0 : deltaSquare(2, eps);
}
