/**
 * 内积、外积与混合积 · 纯数学
 *
 * 点积的几何意义（投影）、叉积模长 = 平行四边面积、混合积 = 平行六面体体积。
 * 只放纯函数，不碰 DOM。
 */

export type V2 = readonly [number, number];
export type V3 = readonly [number, number, number];

export const dot = (a: V2, b: V2): number => a[0] * b[0] + a[1] * b[1];
export const norm = (a: V2): number => Math.hypot(a[0], a[1]);
export const scale2 = (a: V2, k: number): V2 => [a[0] * k, a[1] * k];

/** （带符号）投影长度：|b|cosθ = a·b / |a| */
export const projLen = (a: V2, b: V2): number => dot(a, b) / norm(a);

/** 把 b 投影到 a 方向上的点（世界坐标） */
export const projPoint = (a: V2, b: V2): V2 => scale2(a, dot(a, b) / (norm(a) * norm(a)));

/**
 * 三维：点积、叉积、模长、（带符号）体积。
 */
export const dot3 = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const norm3 = (a: V3): number => Math.hypot(a[0], a[1], a[2]);

/** 叉积 a×b */
export function cross3(a: V3, b: V3): V3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

/** |a×b| = 平行四边面积 */
export const parallelogramArea3 = (a: V3, b: V3): number => norm3(cross3(a, b));

/** 混合积 (a×b)·c = 平行六面体（带符号）体积 */
export const scalarTriple = (a: V3, b: V3, c: V3): number => dot3(cross3(a, b), c);