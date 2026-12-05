/**
 * 常数变易法（纯数学，不碰 DOM）
 *
 * 非齐次方程
 *
 *     y'' − 3y' + 2y = q(x)
 *
 * 齐次部分 λ² − 3λ + 2 = (λ−1)(λ−2)，两个线性无关解
 *
 *     y₁ = e^{x},   y₂ = e^{2x}.
 *
 * 常数变易法把特解写成
 *
 *     y_p = C₁(x) y₁ + C₂(x) y₂,
 *
 * 附加约束 y₁C₁' + y₂C₂' = 0（让「变易」不产生一阶项的额外贡献），
 * 代回方程后剩下
 *
 *     y₁'C₁' + y₂'C₂' = q,
 *
 * 于是
 *
 *     C₁' = −y₂ q / W,   C₂' = y₁ q / W,   W = y₁y₂' − y₂y₁' = e^{3x}.
 *
 * 本页固定右端 q(x) = e^{2x}，此时
 *
 *     C₁' = −1,        C₁ = −x,
 *     C₂' = e^{−x},    C₂ = −e^{−x},
 *
 *     y_p = −x e^{x} − e^{2x}·e^{−x} = −(x+1)e^{x}.
 *
 * 验算：y_p' = −(x+2)e^{x}，y_p'' = −(x+3)e^{x}，代入
 *
 *     −(x+3)e^{x} + 3(x+2)e^{x} − 2(x+1)e^{x} = e^{x}·(−x−3+3x+6−2x−2) = e^{x},
 *
 * 正好等于 q(x)。通解 y = A e^{x} + B e^{2x} − (x+1)e^{x}。
 *
 * 页面里为了让曲线留在画面内，画的是 y / e^{x} 这一层：
 *
 *     y_p = −(x+1)e^{x}  →  −(x+1)
 *     y₁  = e^{x}        →  1
 *     y₂  = e^{2x}       →  e^{x}
 *
 * 纵向按 1/e^{x} 缩放不改变线性关系，所以 C₁、C₂ 的构造在图上照样看得见。
 */

/** 特征根 */
export const ROOTS = [1, 2] as const;

/** 齐次基解在「缩放层」里的值：y₁ → 1，y₂ → e^{x} */
export function basisScaled(k: 0 | 1, x: number): number {
  return k === 0 ? 1 : Math.exp(x);
}

/** 真正的解（不缩放），面板里给精确值用 */
export function basis(k: 0 | 1, x: number): number {
  return k === 0 ? Math.exp(x) : Math.exp(2 * x);
}

/** 朗斯基行列式 W = y₁y₂' − y₂y₁' = e^{3x} */
export function wronskian(x: number): number {
  return Math.exp(3 * x);
}

/** 本页固定的右端项 q(x) = e^{2x} */
export function forcing(x: number): number {
  return Math.exp(2 * x);
}

/** C₁'(x) = −y₂ q / W = −1 */
export function c1Prime(x: number): number {
  return -1 + 0 * x;
}

/** C₂'(x) = y₁ q / W = e^{−x} */
export function c2Prime(x: number): number {
  return Math.exp(-x);
}

/** 从 0 积到 x 的 C₁：−x */
export function c1(x: number): number {
  return -x;
}

/** 从 0 积到 x 的 C₂：e^{−x} − 1 */
export function c2(x: number): number {
  return Math.exp(-x) - 1;
}

/** 特解（缩放层）：y_p / e^{x} = −(x+1) */
export function particularScaled(x: number): number {
  return -(x + 1);
}

/** 特解（真实值）：−(x+1)e^{x} */
export function particular(x: number): number {
  return -(x + 1) * Math.exp(x);
}

/** 通解（真实值）：A e^{x} + B e^{2x} − (x+1)e^{x} */
export function generalSolution(x: number, a: number, b: number): number {
  return a * Math.exp(x) + b * Math.exp(2 * x) - (x + 1) * Math.exp(x);
}

/** 通解（缩放层） */
export function generalSolutionScaled(x: number, a: number, b: number): number {
  return a + b * Math.exp(x) - (x + 1);
}

/**
 * 验算残差：把 y_p 代回 y'' − 3y' + 2y − q，应当恒为 0。
 * 面板上显示「残差」时用真实值算，不做缩放。
 */
export function residual(x: number): number {
  const y = particular(x);
  const y1 = -(x + 2) * Math.exp(x); // y_p'
  const y2 = -(x + 3) * Math.exp(x); // y_p''
  return y2 - 3 * y1 + 2 * y - forcing(x);
}

/** 常数变易的两步：先算导函数，再积分。给面板读数用 */
export function variationTable(x: number): {
  w: number;
  c1p: number;
  c2p: number;
  c1: number;
  c2: number;
} {
  return {
    w: wronskian(x),
    c1p: c1Prime(x),
    c2p: c2Prime(x),
    c1: c1(x),
    c2: c2(x),
  };
}
