/**
 * 中值定理：纯数学（不碰 DOM）
 *
 *   f(x) = x³ − 3x + 1，f′(x) = 3x² − 3
 *
 * 拉格朗日：在 [a,b] 上找 ξ 使 f′(ξ) = k =(f(b)−f(a))/(b−a)
 *   ⇒ ξ = √(1 + k/3)（取正根；交互区间的 k 都保证 ξ∈(a,b)）
 *
 * 柯西（g=x²）：(f(b)−f(a))·g′(ξ) = (g(b)−g(a))·f′(ξ)
 *   ⇒ 3Dξ² − 2Δf ξ − 3D = 0，D=b²−a²，Δf=f(b)−f(a)
 *   ⇒ ξ = (Δf + √(Δf² + 9D²)) / (3D)
 */

export const f = (x: number): number => x * x * x - 3 * x + 1;

export const df = (x: number): number => 3 * x * x - 3;

export const g = (x: number): number => x * x;

export const dg = (x: number): number => 2 * x;

export function secantSlope(a: number, b: number): number {
  return (f(b) - f(a)) / (b - a);
}

/** 拉格朗日中值点 */
export function lagrangeXi(a: number, b: number): number {
  const k = secantSlope(a, b);
  return Math.sqrt(Math.max(0, 1 + k / 3));
}

/** 柯西中值点（g=x²） */
export function cauchyXi(a: number, b: number): number {
  const d = b * b - a * a;
  const delta = f(b) - f(a);
  return (delta + Math.sqrt(delta * delta + 9 * d * d)) / (3 * d);
}

/** 演示用的固定区间与中值点 */
export const DEMO = { a: 0, b: 2 } as const;
export const DEMO_K = 1;
export const DEMO_XI = Math.sqrt(4 / 3);
