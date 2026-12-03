/**
 * 欧氏空间里的三种积（纯数学，不碰 DOM）
 *
 * 向量一律写成不可变三元组，渲染层直接拿去投影。
 * 三个积的几何含义：
 *   · 内积 a·b      —— 投影长度（决定夹角）
 *   · 外积 |a×b|    —— 张开的平行四边形面积
 *   · 混合积 a·(b×c) —— 围出的平行六面体体积
 */
export type V3 = readonly [number, number, number];

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

export const scale = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];

export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

export const norm = (a: V3): number => Math.sqrt(dot(a, a));

/** 单位化；零向量返回 0 向量，避免除零 */
export function unit(a: V3): V3 {
  const n = norm(a);
  return n < 1e-12 ? [0, 0, 0] : scale(a, 1 / n);
}

/** 两向量夹角，值域 [0, π] */
export function angle(a: V3, b: V3): number {
  const denom = norm(a) * norm(b);
  if (denom < 1e-12) return Math.PI / 2;
  return Math.acos(Math.min(1, Math.max(-1, dot(a, b) / denom)));
}

/** 平行四边形面积 = |a×b| */
export const areaOf = (a: V3, b: V3): number => norm(cross(a, b));

/** 平行六面体体积 = |a·(b×c)| */
export const volumeOf = (a: V3, b: V3, c: V3): number => Math.abs(dot(a, cross(b, c)));

/** 原点、a、a+b、b 四个顶点 */
export const parallelogram = (a: V3, b: V3): V3[] => [
  [0, 0, 0],
  a,
  add(a, b),
  b,
];

/**
 * 由 a、b、c 张成的平行六面体的 12 条棱。
 *
 * 只画棱不填面 —— 六张半透明面片叠起来会糊成一块灰（见 AGENTS 10.15）。
 */
export function boxEdges(a: V3, b: V3, c: V3): Array<readonly [V3, V3]> {
  const corner = (i: number, j: number, k: number): V3 => [
    a[0] * i + b[0] * j + c[0] * k,
    a[1] * i + b[1] * j + c[1] * k,
    a[2] * i + b[2] * j + c[2] * k,
  ];
  const corners: V3[] = [];
  for (let index = 0; index < 8; index += 1) {
    corners.push(corner(index & 1, (index >> 1) & 1, (index >> 2) & 1));
  }
  const edges: Array<readonly [V3, V3]> = [];
  for (let index = 0; index < 8; index += 1) {
    for (const bit of [1, 2, 4]) {
      const other = index | bit;
      if (other !== index) edges.push([corners[index], corners[other]]);
    }
  }
  return edges;
}

/**
 * 拉格朗日恒等式 |a|²|b|² = (a·b)² + |a×b|² 的残差。
 *
 * 交互页每帧都算一次，用来验证「内积与外积把 |a|²|b|² 分干净了」。
 */
export function lagrangeResidual(a: V3, b: V3): number {
  const left = dot(a, a) * dot(b, b);
  const right = dot(a, b) ** 2 + areaOf(a, b) ** 2;
  return Math.abs(left - right);
}