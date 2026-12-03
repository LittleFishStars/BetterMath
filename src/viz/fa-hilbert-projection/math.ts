/**
 * 投影定理的纯数学（不碰 DOM）
 *
 * 平面上的向量、内积，以及「到直线 / 到闭圆盘」的最近点。
 * 直线情形给出正交分解 x = p + d，且 d ⟂ M、勾股关系成立；
 * 圆盘情形演示「闭凸集上的唯一最近点」（点在内部时最近点就是它自己）。
 */

export interface Vec2 {
  x: number;
  y: number;
}

export const addv = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x + b.x, y: a.y + b.y });
export const subv = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x - b.x, y: a.y - b.y });
export const scale = (a: Vec2, k: number): Vec2 => ({ x: a.x * k, y: a.y * k });
export const dot = (a: Vec2, b: Vec2): number => a.x * b.x + a.y * b.y;
export const norm = (a: Vec2): number => Math.hypot(a.x, a.y);

export function unit(v: Vec2): Vec2 {
  const n = norm(v) || 1;
  return scale(v, 1 / n);
}

export interface Decomposition {
  /** 垂足（M 上的最近点） */
  p: Vec2;
  /** x − p，垂直于 M */
  d: Vec2;
  /** 投影标量 t，使 p = t·u */
  t: number;
  /** 两项平方和与 x 的平方是否相等（浮点误差内） */
  pythagoras: boolean;
}

/**
 * 到过原点、方向为 u（单位向量）的直线 M 的正交投影。
 * p = (x·u)u，d = x − p，且 ‖x‖² = ‖p‖² + ‖d‖²。
 */
export function projectOnLine(x: Vec2, u: Vec2): Decomposition {
  const t = dot(x, u);
  const p = scale(u, t);
  const d = subv(x, p);
  const lhs = dot(x, x);
  const rhs = dot(p, p) + dot(d, d);
  return { p, d, t, pythagoras: Math.abs(lhs - rhs) < 1e-9 };
}

export interface DiskProjection {
  p: Vec2;
  inside: boolean;
  distance: number;
}

/**
 * 到闭圆盘 {‖z − c‖ ≤ r} 的最近点。
 * 点在盘内时最近点是它自己；否则沿径向压到圆周上。
 */
export function projectOnDisk(x: Vec2, c: Vec2, r: number): DiskProjection {
  const rel = subv(x, c);
  const len = norm(rel);
  if (len <= r) return { p: x, inside: true, distance: 0 };
  const p = addv(c, scale(rel, r / len));
  return { p, inside: false, distance: len - r };
}
