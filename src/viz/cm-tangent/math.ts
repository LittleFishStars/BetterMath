/**
 * 切空间与切向量 —— 纯数学
 *
 * 核心：切向量不是「方向」，而是「过点的曲线的速度」。
 * 取定 p 与一个切向量 v，族
 *   γ_c(s) = normalize(p + s·v + c·s²·w)
 * 里每条曲线形状都不一样，但在 s = 0 处速度都是 v（因为 v ⊥ p，
 * 归一化的导数正好是 v 的切向分量）。这就是「等价类」的可视化。
 *
 * 球面用天顶角 φ（从北极算起）与经度 θ 参数化，半径取 1。
 */

export type V3 = readonly [number, number, number];

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (s: number, a: V3): V3 => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const length = (a: V3): number => Math.hypot(a[0], a[1], a[2]);

/** 归一化；零向量原样返回，避免除零 */
export function unit(a: V3): V3 {
  const l = length(a);
  return l < 1e-9 ? a : [a[0] / l, a[1] / l, a[2] / l];
}

/** 球面上的点：φ 是从北极量起的天顶角，θ 是经度 */
export function spherePoint(phi: number, theta: number): V3 {
  const s = Math.sin(phi);
  return [s * Math.cos(theta), s * Math.sin(theta), Math.cos(phi)];
}

export interface Frame {
  /** 外法向 = 位置向量（半径 1） */
  normal: V3;
  /** ∂/∂φ，单位长 */
  ePhi: V3;
  /** ∂/∂θ，单位长 */
  eTheta: V3;
}

/** p 处的正交标架：两个切向 + 一个法向，三者互相垂直 */
export function frameAt(phi: number, theta: number): Frame {
  const normal = spherePoint(phi, theta);
  const eTheta: V3 = [-Math.sin(theta), Math.cos(theta), 0];
  const ePhi: V3 = [
    Math.cos(phi) * Math.cos(theta),
    Math.cos(phi) * Math.sin(theta),
    -Math.sin(phi),
  ];
  return { normal, ePhi, eTheta };
}

/** p 处切平面上的点：p + u·e1 + v·e2 */
export function planePoint(p: V3, e1: V3, e2: V3, u: number, v: number): V3 {
  return add(p, add(mul(u, e1), mul(v, e2)));
}

/**
 * 过 p、速度为 v 的一条曲线：里层加一个二次弯曲项 c·s²·w，
 * 再归一化回球面。s = 0 处的速度与 c 无关，恒等于 v。
 */
export function curvedPath(
  p: V3,
  v: V3,
  w: V3,
  bend: number,
  s: number,
): V3 {
  return unit(add(add(p, mul(s, v)), mul(bend * s * s, w)));
}

/** 采样一条曲线 */
export function curvedSamples(
  p: V3,
  v: V3,
  w: V3,
  bend: number,
  from = -1.15,
  to = 1.15,
  count = 64,
): V3[] {
  const out: V3[] = [];
  for (let i = 0; i <= count; i += 1) {
    out.push(curvedPath(p, v, w, bend, from + ((to - from) * i) / count));
  }
  return out;
}

/**
 * 数值速度：用中心差分求 γ_c 在 s = 0 的速度。
 * 只给读数用 —— 页面不该「声称」它等于 v，得能算出来。
 */
export function numericVelocity(
  p: V3,
  v: V3,
  w: V3,
  bend: number,
  h = 1e-5,
): V3 {
  return mul(1 / (2 * h), sub(curvedPath(p, v, w, bend, h), curvedPath(p, v, w, bend, -h)));
}

/** 切平面方程 n·x = 1 的三个系数（球面半径 1 时右端恒为 1） */
export function planeEquation(normal: V3): { a: number; b: number; c: number; d: number } {
  const n = unit(normal);
  return { a: n[0], b: n[1], c: n[2], d: dot(n, normal) };
}

/** 把三个数写成 "0.62x + 0.54y + 0.57z = 1.00" */
export function formatPlane(normal: V3): string {
  const { a, b, c, d } = planeEquation(normal);
  const term = (value: number, name: string): string =>
    `${value < 0 ? '−' : '+'} ${Math.abs(value).toFixed(2)}${name}`;
  const head = `${a.toFixed(2)}x ${term(b, 'y')} ${term(c, 'z')}`;
  return `${head} = ${d.toFixed(2)}`;
}
