/**
 * 求导法则：纯数学（不碰 DOM）
 *
 * 链式法则的例子：x → u=x² → y=u²，在 x=1 处
 *   du/dx = 2+h，dy/du = 2+Δu，dy/dx = 它们的乘积
 * 反函数的例子：y=x² 在 (x₀,x₀²) 的斜率 2x₀；
 * 反函数 √x 在 (x₀²,x₀) 的斜率 1/(2x₀)。
 */

export const inner = (x: number): number => x * x;

export const outer = (u: number): number => u * u;

export const compose = (x: number): number => x * x * x * x;

export interface Ratios {
  /** Δu/Δx */
  du: number;
  /** Δy/Δu */
  dy: number;
  /** Δy/Δx */
  total: number;
}

export function chainRatios(h: number, x0 = 1): Ratios {
  const u0 = inner(x0);
  const u1 = inner(x0 + h);
  const y0 = outer(u0);
  const y1 = outer(u1);
  const du = (u1 - u0) / h;
  const dy = u1 === u0 ? 0 : (y1 - y0) / (u1 - u0);
  return { du, dy, total: (y1 - y0) / h };
}

/** 解析极限：g′(1)=2，f′(1)=2，复合导数 4 */
export const CHAIN_LIMIT = { du: 2, dy: 2, total: 4 } as const;

/** 反函数在两个对应点处的斜率 */
export function inverseSlopes(x0: number): { atCurve: number; atInverse: number } {
  const atCurve = 2 * x0;
  return { atCurve, atInverse: 1 / atCurve };
}
