/**
 * Jacobi 与 Gauss-Seidel 迭代 —— 纯数学（不碰 DOM）
 *
 * 线性方程组：3x+y=5，x+4y=9，精确解 (x*,y*)=(1,2)。
 * 从 (0,0) 出发：
 *   Jacobi：x⁺=(5-y)/3，y⁺=(9-x)/4 —— 两个坐标都用上一轮的旧值。
 *   G-S：   x⁺=(5-y)/3，y⁺=(9-x⁺)/4 —— y 立刻用刚算出的新 x。
 * 迭代矩阵谱半径：Jacobi ρ=√(1/12)≈0.2887；G-S ρ=1/12≈0.0833，后者快得多。
 */

export interface Point2 {
  x: number;
  y: number;
}

export const X_STAR = 1;
export const Y_STAR = 2;

/** Jacobi 迭代矩阵谱半径 √(1/12) */
export const JACOBI_RHO = 1 / Math.sqrt(12);
/** Gauss-Seidel 迭代矩阵谱半径 1/12 */
export const GS_RHO = 1 / 12;

/** Jacobi：两个新坐标都只用旧值 */
export function jacobiStep(p: Point2): Point2 {
  return { x: (5 - p.y) / 3, y: (9 - p.x) / 4 };
}

/** Gauss-Seidel：先更新 x，再用新 x 更新 y */
export function gsStep(p: Point2): Point2 {
  const x = (5 - p.y) / 3;
  return { x, y: (9 - x) / 4 };
}

export type Method = 'jacobi' | 'gs';

export interface IterStep extends Point2 {
  /** 迭代轮数，从 1 起 */
  k: number;
  /** 到精确解的欧氏距离 */
  err: number;
}

const distance = (p: Point2): number => Math.hypot(p.x - X_STAR, p.y - Y_STAR);

/** 从 start 起迭代 count 轮 */
export function iterate(start: Point2, count: number, method: Method): IterStep[] {
  const out: IterStep[] = [];
  let p = { ...start };
  for (let k = 1; k <= count; k += 1) {
    p = method === 'gs' ? gsStep(p) : jacobiStep(p);
    out.push({ k, x: p.x, y: p.y, err: distance(p) });
  }
  return out;
}

/** 起点 (0,0) 的序列（面板读数与动画都用它） */
export const START: Point2 = { x: 0, y: 0 };
