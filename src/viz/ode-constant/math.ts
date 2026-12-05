/**
 * 常系数线性方程 · 纯数学（不碰 DOM）
 *
 * 二阶常系数齐次方程  y'' + p y' + q y = 0。
 * 把 y = e^{rx} 代进去，约掉 e^{rx}，得到**特征方程**：
 *   r² + p r + q = 0，判别式 Δ = p² − 4q。
 *
 * 三种根型，对应三种解：
 *   Δ > 0 相异实根 r₁ ≠ r₂ : y = C₁ e^{r₁x} + C₂ e^{r₂x}
 *   Δ = 0 重根     r       : y = (C₁ + C₂ x) e^{rx}
 *   Δ < 0 共轭复根 α ± iβ   : y = e^{αx}(C₁ cos βx + C₂ sin βx)
 *
 * 本页三例：
 *   y'' − y = 0      → r = ±1        (相异实根)
 *   y'' − 2y' + y = 0 → r = 1（二重） (重根)
 *   y'' + y = 0      → r = ±i        (复根)
 */

export type RootType = 'real-distinct' | 'repeated' | 'complex';

export interface CharRoots {
  p: number;
  q: number;
  disc: number;
  type: RootType;
  /** 实部的两个值（复根时相同） */
  real: readonly [number, number];
  /** 复根时的虚部 β（其余为 0） */
  imag: number;
}

/** 求特征方程 r² + p r + q = 0 的根并分类 */
export function characteristic(p: number, q: number): CharRoots {
  const disc = p * p - 4 * q;
  if (disc > 1e-12) {
    const s = Math.sqrt(disc);
    return { p, q, disc, type: 'real-distinct', real: [(-p + s) / 2, (-p - s) / 2], imag: 0 };
  }
  if (disc < -1e-12) {
    return { p, q, disc, type: 'complex', real: [-p / 2, -p / 2], imag: Math.sqrt(-disc) / 2 };
  }
  return { p, q, disc: 0, type: 'repeated', real: [-p / 2, -p / 2], imag: 0 };
}

/** 相异实根：C₁ e^{r₁x} + C₂ e^{r₂x} */
export function realSolution(c1: number, c2: number, r1: number, r2: number, x: number): number {
  return c1 * Math.exp(r1 * x) + c2 * Math.exp(r2 * x);
}

/** 重根：(C₁ + C₂ x) e^{rx} */
export function repeatedSolution(c1: number, c2: number, r: number, x: number): number {
  return (c1 + c2 * x) * Math.exp(r * x);
}

/** 共轭复根 α±iβ：e^{αx}(C₁ cos βx + C₂ sin βx) */
export function complexSolution(
  c1: number,
  c2: number,
  alpha: number,
  beta: number,
  x: number,
): number {
  return Math.exp(alpha * x) * (c1 * Math.cos(beta * x) + c2 * Math.sin(beta * x));
}

/** 三种根的展示文本：r = ±1 / r = 1（二重） / r = ±i */
export function rootLabel(roots: CharRoots): string {
  if (roots.type === 'real-distinct') {
    return `r = ${fmtSigned(roots.real[0])}, ${fmtSigned(roots.real[1])}`;
  }
  if (roots.type === 'repeated') {
    return `r = ${fmtSigned(roots.real[0])}（二重）`;
  }
  const re = roots.real[0];
  const im = roots.imag;
  const head = Math.abs(re) < 1e-9 ? '' : `${fmtSigned(re)} `;
  return `r = ${head}± ${im.toFixed(2)}i`.replace('± -', '± ');
}

function fmtSigned(v: number): string {
  const r = Number(v.toFixed(3));
  if (Object.is(r, -0)) return '0';
  return String(r);
}

/** 按根型给出通解公式（TeX），供面板卡片显示 */
export function solutionTeX(roots: CharRoots): string {
  if (roots.type === 'real-distinct') {
    return `y=C_1 e^{${fmtSigned(roots.real[0])}x}+C_2 e^{${fmtSigned(roots.real[1])}x}`;
  }
  if (roots.type === 'repeated') {
    return `y=(C_1+C_2 x)\\,e^{${fmtSigned(roots.real[0])}x}`;
  }
  const re = roots.real[0];
  const im = roots.imag;
  const head = Math.abs(re) < 1e-9 ? '' : `e^{${fmtSigned(re)}x}`;
  return `y=${head}\\big(C_1\\cos ${im.toFixed(0)}x+C_2\\sin ${im.toFixed(0)}x\\big)`;
}
