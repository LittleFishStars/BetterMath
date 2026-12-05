/**
 * 向量及线性运算 · 纯数学
 *
 * 平面向量的加法、数乘、线性组合与平行四边形法则。
 * 这里只有数与数组，不碰 DOM，也不出现颜色。
 */

export type V2 = readonly [number, number];
export type V3 = readonly [number, number, number];

export const add = (a: V2, b: V2): V2 => [a[0] + b[0], a[1] + b[1]];
export const sub = (a: V2, b: V2): V2 => [a[0] - b[0], a[1] - b[1]];
export const scale = (a: V2, k: number): V2 => [a[0] * k, a[1] * k];
export const dot = (a: V2, b: V2): number => a[0] * b[0] + a[1] * b[1];
/** 二维叉积的标量值：等于平行四边形有向面积 */
export const cross = (a: V2, b: V2): number => a[0] * b[1] - a[1] * b[0];
export const norm = (a: V2): number => Math.hypot(a[0], a[1]);

/** 线性组合 s·a + t·b */
export const combo = (a: V2, b: V2, s: number, t: number): V2 => add(scale(a, s), scale(b, t));

/** 三维的线性组合：s·a + t·b（$s\vec a+t\vec b$ 铺满一张过原点的平面） */
export const combo3 = (a: V3, b: V3, s: number, t: number): V3 => [
  a[0] * s + b[0] * t,
  a[1] * s + b[1] * t,
  a[2] * s + b[2] * t,
];

/** 两个向量是否（近似）共线 */
export const collinear = (a: V2, b: V2, eps = 1e-6): boolean =>
  Math.abs(cross(a, b)) < eps * Math.max(1, norm(a) * norm(b));

/** 把数值写成不带负零的定点字符串 */
export const fmt = (value: number, digits = 1): string => {
  const v = Math.abs(value) < 5e-4 ? 0 : value;
  return v.toFixed(digits);
};

/** 坐标写法 (x, y) */
export const tuple = (a: V2, digits = 1): string => `(${fmt(a[0], digits)}, ${fmt(a[1], digits)})`;

/** 平行四边形 a+b 的四个顶点：原点 → a → a+b → b */
export const parallelogram = (a: V2, b: V2): readonly V2[] => {
  const o: V2 = [0, 0];
  return [o, a, add(a, b), b];
};

/**
 * 平行四边形法则在「当前时刻」的样子：
 *   第一段：b 还没出发，只有 a 一条边；
 *   第二段：b 从原点平移到 a 的端点，闭合出第四边；
 *   第三段起：两条路径都走完，形成完整的平行四边形。
 * 任何一帧都是合法图形：三条边 → 四条边，中间态就是「还在平移的那条边」。
 */
export interface ParallelogramFrame {
  /** 已经画出的边（按顺序，可连成折线） */
  edges: readonly (readonly [V2, V2])[];
  /** b 的平移副本的起点：0 表示还没出发 */
  shiftStart: V2;
  /** b 的平移副本的终点 */
  shiftEnd: V2;
}

export function parallelogramFrame(a: V2, b: V2, p: number): ParallelogramFrame {
  const o: V2 = [0, 0];
  const u = Math.min(1, Math.max(0, p));
  const start = scale(a, u);
  const end = add(start, b);
  const edges: Array<readonly [V2, V2]> = [
    [o, a],
    [o, b],
  ];
  // 第三、四边随平移一起「长出来」：a 的端点之后、b 的端点之前
  if (u > 0.02) {
    edges.push([a, end]);
    edges.push([b, end]);
  }
  return { edges, shiftStart: start, shiftEnd: end };
}

/**
 * 线性组合 s·a + t·b 的系数在单位圆上转一圈。
 * 返回的路径点是连续采样，供「轨迹」用。
 */
export function combinationPath(a: V2, b: V2, s: number, t: number, steps = 96): V2[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const theta = (2 * Math.PI * i) / steps;
    return combo(a, b, s * Math.cos(theta), t * Math.sin(theta));
  });
}

/** 确定性角度：用 index 造一组不重叠的方向 */
export const direction = (angle: number, length: number): V2 => [
  length * Math.cos(angle),
  length * Math.sin(angle),
];
